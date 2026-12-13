const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(path.resolve(__dirname,'../Lab/bench'));
const db=new DatabaseSync(path.join(__dirname,'events.sqlite'));
const loadFile=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s));
const all=(s,...a)=>db.prepare(s).all(...a);
const j32=s=>{let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return(h>>>0).toString(16).padStart(8,'0')};
const metadataDir='metadata/data.rpf/data/scenario/info/';let families=new Map();
for(const file of fs.readdirSync(metadataDir)){
 const bank=file.split('.')[0],xml=loadFile(metadataDir+file);
 const keys=[...xml.matchAll(/<Item type="_0x4D378A77">\s*<_0xACEC22BE>([^<]+)/gi)].map(e=>e[1].toLowerCase()).map(s=>s.startsWith('0x')?s.slice(2):j32(s));
 for(let k of keys){if(!families.has(k))families.set(k,new Set());families.get(k).add(bank)}
}

const stats=json('../world/scenarios/summary.json');
const sets={ambient_points:stats.scenario_points,ambient_edges:stats.chain_edges,ambient_chains:stats.scenario_chains,ambient_clusters:stats.scenario_clusters,ambient_refs:3989,scenario_families:1017};
const put=(tbl,n)=>{const q=db.prepare('insert into '+tbl+' values('+Array(n).fill('?').join(',')+')');return (...a)=>q.run(...a)};
db.exec('BEGIN IMMEDIATE');
try{
 for(const t of Object.keys(sets)){
  db.exec('drop table if exists '+t);
  db.prepare('delete from coverage where dataset=?').run(t);
 }
 db.exec("DELETE FROM catalog WHERE kind IN ('ambient','role');CREATE TABLE ambient_points(source TEXT,guid TEXT,type TEXT,model_set TEXT,ped_role TEXT,cluster TEXT,x REAL,y REAL,z REAL,heading REAL,flags TEXT); CREATE TABLE ambient_edges(source TEXT,chain TEXT,origin TEXT,destination TEXT,action INTEGER,mode INTEGER,speed REAL); CREATE TABLE ambient_chains(source TEXT,chain TEXT,users INTEGER,flags INTEGER);CREATE TABLE ambient_clusters(source TEXT,guid TEXT,x REAL,y REAL,z REAL,radius REAL,points INTEGER);CREATE TABLE ambient_refs(program TEXT,routine TEXT,site TEXT,id TEXT);CREATE TABLE scenario_families(id TEXT,family TEXT)");
 const point=put('ambient_points',11),chain=put('ambient_chains',4),edge=put('ambient_edges',7),cluster=put('ambient_clusters',7),ref=put('ambient_refs',4),family=put('scenario_families',2),cat=put('catalog',3);
 for(const [key,banks] of families)for(const bank of banks)family(key,bank);
 for(const l of loadFile('../world/scenarios/points.jsonl').split('\n')){
  const r=JSON.parse(l);point(r.entry_id,r.guid,r.scenario_type,r.model_set??null,r.ped_role??null,r.cluster_id??null,...r.position,r.heading_rad??null,(r.flag_names||[]).join(' '));
 }
 for(const r of rows('../world/scenarios/chains.jsonl')){
  chain(r.entry_id,r.chain_id,r.max_users??null,r.flags??null);
  for(const x of r.edges)edge(r.entry_id,r.chain_id,x.from_guid,x.to_guid,x.action??null,x.nav_mode??null,x.speed??null);
 }
 for(const r of rows('../world/scenarios/clusters.jsonl'))cluster(r.entry_id,r.guid,...r.center,r.radius,r.point_count);
 for(const r of rows('world-refs/script_code/find.jsonl'))ref(r.script,r.function,r.offset,r.value);
 db.exec('create index ambient_type on ambient_points(type);create index ambient_role on ambient_points(ped_role);create index ambient_guid on ambient_points(source,guid);create index ambient_idx on ambient_refs(id);create index scenario_key on scenario_families(id)');
 for(const [table,expected] of Object.entries(sets)){
  const n=all('select count(*) n from '+table)[0].n;assert.equal(n,expected,table);console.log(table,n);
  put('coverage',3)(table,n,table==='ambient_refs'?'Script constants matching scenario IDs':table==='scenario_families'?'23 selected scenario info files':'SixNG levels.rpf');
 }
 const counts=new Map(all('select type,count(*) n from ambient_points group by type').map(e=>[e.type,e.n]));
 const scripts=new Map();
 for(const e of all('select distinct id,program from ambient_refs')){
  if(!scripts.has(e.id))scripts.set(e.id,[]);
  scripts.get(e.id).push(e.program);
 }
 for(const id of new Set([...counts.keys(),...families.keys()])){
  const programs=scripts.get(id)||[],count=counts.get(id)||0;
  cat('ambient',id,([...(families.get(id)||['Unclassified'])].join(', '))+' / '+count+' ambient points'+(programs.length?' / '+programs.length+' scripts with a constant match':'')+(programs.includes('9d877d9e')?' / banana robbery candidate':''));
 }
 for(const r of all('select ped_role,type,count(*) n from ambient_points where ped_role is not null group by 1,2'))cat('role',r.type,r.ped_role+' / '+r.n+' ambient points / '+[...(families.get(r.type)||['Unclassified'])].join(', '));
 db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
db.close();
