// Re-index local references from ViceRPF table listings and SixNG PSO metadata.
// No game or network access. Rerunning replaces only tables owned here.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(path.resolve(__dirname,'../Lab/bench'));
const db=new DatabaseSync(path.join(__dirname,'events.sqlite'));
const loadFile=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s));
const all=(s,...a)=>db.prepare(s).all(...a);
const hex=i=>(i>>>0).toString(16).padStart(8,'0');
function key32(s){
 if(/^0x[\da-f]{8}$/i.test(s))return s.slice(2).toLowerCase();
 assert(/^[\w@. -]+$/.test(s),s);
 let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}
 h+=h<<3;h^=h>>>11;h+=h<<15;return hex(h);
}
assert.equal(key32('elegy'),'0bba2261');
const sets=[];
for(const mode of ['scenario','custom','population','trailers']){
 const xml=loadFile('metadata/data.rpf/data/ai/vehiclemodelsets_'+mode+'.zmt.xml');
 for(const row of xml.split('<Item type="_0x3F3BE9C5">').slice(1)){
  const key=key32(row.match(/<_0xACEC22BE>([^<]+)/)[1]);
  for(const item of row.split('<Item type="_0x5FD3E106">').slice(1)){
   const raw=item.match(/<_0xACEC22BE hex="1">([0-9a-f]{16})</i)[1];
   const asset=Buffer.from(raw,'hex').reverse().toString('hex');
   const options=item.match(/<_0xF9639B06 n="[1-9]\d*">([\s\S]*?)<\/_0xF9639B06>/)?.[1]||'';
   const opts=[...options.matchAll(/<Item>([^<]+)<\/Item>/g)].map(m=>key32(m[1]));
   sets.push({mode,key,asset,opts});
  }
 }
}
assert.equal(sets.length,7039);
let md=h=>json('md-probe/pso/data/'+h+'.json'), dispatch=md('1af3d000').root;const dispatchLinks=dispatch.VehicleSets.flatMap(e=>e.Item.a5d828e0.map(i=>({group:hex(e.Key),set:hex(i.ee482379),other:hex(i['136e3bbd']),matches:sets.filter(s=>s.key===hex(i.ee482379))})));
assert.equal(dispatchLinks.length,82);
assert(dispatchLinks.every(e=>e.matches.length));
const modelNames={e72c86983fef4c16:'Lowline',ab8a9425d879b1c4:'Montagne','3b0670bea7102573':'Ambulance','3f0d910b190db6fc':'Towtruck',d3a19cece719c563:'Elegy'};
const topics=['dispatch','model','scene','service','lead','audio'];
const datasets=['vehicle_sets','dispatch_vehicles','tow_links','service_entries','vehicle_configs','scanner_topics'];
const put=(tbl,n)=>{const st=db.prepare('INSERT INTO '+tbl+' VALUES ('+Array(n).fill('?').join(',')+')');return (...a)=>st.run(...a)};
db.exec('BEGIN IMMEDIATE');
try{
for(const k of topics)db.prepare('DELETE FROM catalog WHERE kind=?').run(k);
for(const name of datasets){
 db.prepare('DELETE FROM coverage WHERE dataset=?').run(name);
 db.exec('DROP TABLE IF EXISTS '+name);
}
db.exec('CREATE TABLE vehicle_sets(pack TEXT,set_id TEXT,asset TEXT,options TEXT); CREATE INDEX set_key ON vehicle_sets(set_id); CREATE INDEX set_asset ON vehicle_sets(asset); CREATE TABLE dispatch_vehicles(group_id TEXT,set_id TEXT,field_136e3bbd TEXT); CREATE TABLE tow_links(tow_model TEXT,subgroup TEXT,other_model TEXT); CREATE TABLE service_entries(archive TEXT,path TEXT,kind TEXT,name TEXT,hash TEXT,joaat TEXT,offset INTEGER); CREATE TABLE vehicle_configs(model TEXT,ordinal INTEGER,parts_key TEXT,stored_colour TEXT,parts INTEGER,light_patterns INTEGER); CREATE TABLE scanner_topics(bank TEXT,topic TEXT,labels INTEGER)');
const cat=put('catalog',3),link=put('dispatch_vehicles',3),vehicle=put('vehicle_sets',4),tow=put('tow_links',3),archive=put('service_entries',7),config=put('vehicle_configs',6),scanner=put('scanner_topics',3);
for(const row of sets)vehicle(row.mode,row.key,row.asset,row.opts.join(' '));
for(const row of dispatchLinks){
 link(row.group,row.set,row.other);
 const tags=[...new Set(row.matches.map(e=>[modelNames[e.asset],e.asset,...e.opts].filter(Boolean).join(' ')))];
 cat('dispatch',row.group,'Vehicle set '+row.set+' / '+tags.join(', '));
}
for(const e of Object.values(md('1af3d000').enums).flat().filter(e=>e.name?.startsWith('DT_')))cat('dispatch',e.hash,e.name+' / dispatch enum '+e.value+' / data/dispatch.zmt');
for(const e of md('1ace1000').root['1100a0ae'])for(const g of e.value['03bd7a73']||[])for(const v of g.value||[]){
 tow(e.key,hex(g.key),v.key);
 if(e.key==='3f0d910b190db6fc'&&modelNames[v.key])cat('service',v.key,'Towtruck 3f0d910b190db6fc / towing table entry / '+modelNames[v.key]+' / no loading test');
}
assert.equal(all("SELECT * FROM tow_links WHERE tow_model='3f0d910b190db6fc'").length,124);
for(const pack of ['data','common','audio']){
 for(const e of rows(pack+'-list.jsonl')){
  archive(pack,e.path,e.type??null,e.name??null,e.hash??null,e.joaat??null,e.offset);
  if(e.name&&/handcuffs\.awc|alarms\.awc|siren\.awc|^data\/(ai\/(vehicletowinginfo|vehiclemodelsets_|robbery\/|wanted\/dispatchbehaviors)|dispatch$|audio\/police_scanner)/i.test(e.name))cat(pack==='audio'?'audio':'service',e.hash,e.path);
 }
}
for(const [bank,id] of [['police_scanner','1ad43000'],['police_scanner_dispatch_01','1ad85000']]){
 const labels=md(id).root['0d826399'];
 for(const topic of ['custody','robbery','pursuit','ambulance','backup','alarm','medical','arrest','vehicle','suspect','location','helicopter','dispatch']){
  const n=labels.filter(l=>String(l).toLowerCase().includes(topic)).length;
  scanner(bank,topic,n);
  if(n)cat('audio',id,bank+' / '+n+' labels containing '+topic+' / metadata only');
 }
}
for(const m of json('../../../TKFR-work/out/vehicle-research/data/vehicles/vehicles.json').vehicles){
 for(const [i,c] of m.configurations.entries()){
  config(m.model_hash,i,c.parts_key??null,c.colour?.rgb??null,c.parts.length,c.light_patterns?.length??0);
  if(c.parts.includes('4e51be6b')||c.parts.includes('95751f71'))cat('model',m.model_hash,(m.model_hash==='57a536c6'?'Lowline':'Montagne police')+' / configuration index '+i+' / parts key '+c.parts_key+' / stored colour '+c.colour?.rgb+' / rendering unverified');
 }
}

for(const s of all("SELECT a.path,a.hash,s.key_hash,s.peds FROM scene_paths a JOIN scenes s USING(source) WHERE a.path LIKE '%arrest%' OR a.path LIKE '%scenario@carry.rpf/%' OR a.path LIKE '%robbery%'")){
 cat('scene',s.key_hash,s.peds+' ped(s) / '+s.path+' / '+s.hash);
}
for(const [id,topic] of Object.entries({
 '354022b2':'Cuff and uncuff in pat-down',
 'b4d0c0e0':'Arrest plus cuff and uncuff',
 'ca6d261c':'Surrender and arrest',
 '974213cc':'Surrender and arrest',
 '92e4b039':'Cuff state and release',
 'ed912b03':'Street racer meet / scenario staging',
 'e27526d0':'Freeway challenge / driver style and flee references',
 '3dbf3026':'Mission 8 escape / robbery mission context',
 '1bd90394':'Flash robbery',
 '9513bb24':'Emergent robbery',
 '7a8ee38d':'Smash and grab / vehicle departure',
 '9d877d9e':'Banana robbery / inferred from labels',
 '7e299cb7':'Cop scatter',
 '054f6c98':'Motel ambulance',
 '315f9c5f':'Free roam robbery'
})){
 const name=all('select name from program_names where id=?',id)[0]?.name||'Unnamed';
 const tasks=all('SELECT DISTINCT n.name FROM natives n JOIN calls c USING(rva) WHERE c.program=? ORDER BY n.name',id).map(e=>e.name).filter(n=>/^(?:_?TASK_(?:VEHICLE_(?:DRIVE|FOLLOW|MISSION|TEMP)|FLEE|HANDS_UP|ARREST|START_SCENARIO|USE_SCENARIO)|SET_DRIVE_TASK|CUFF_PED|UNCUFF_PED|SET_ENABLE_HANDCUFFS|IS_PED_CUFFED|_CREATE_LAW_DISPATCH_RESPONSE)/.test(n));
 cat('lead',id,name+' / '+topic+(tasks.length?' / references '+tasks.join(', '):''));
}
for(const [i,name] of datasets.entries()){
 const count=all('SELECT count(*) n FROM '+name)[0].n;
 put('coverage',3)(name,count,['ViceRPF vehiclemodelsets','SixNG dispatch VehicleSets','SixNG vehicletowinginfo / 1100a0ae','data + common + audio listings','SixNG vehicle configurations','Scanner label counts'][i]);
 console.log(name,count);
}
assert.equal(all('pragma integrity_check')[0].integrity_check,'ok');
db.exec('COMMIT');
} catch(err){db.exec('ROLLBACK');throw err}
db.close();
