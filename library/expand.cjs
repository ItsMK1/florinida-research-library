// Add read-only tool observations to the versioned local SixNG catalog.
const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
process.chdir(path.resolve(__dirname,'../Lab/bench'));
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').trim();
const rows=p=>read(p).split(/\r?\n/).map(s=>JSON.parse(s)),json=p=>JSON.parse(read(p));
const db=new DatabaseSync(path.join(__dirname,'events.sqlite'));
const get=(sql,...a)=>db.prepare(sql).get(...a),all=(sql,...a)=>db.prepare(sql).all(...a);
const put=(tbl,n)=>{const s=db.prepare('INSERT INTO '+tbl+' VALUES ('+Array(n).fill('?').join(',')+')');return (...a)=>s.run(...a)};
const info=put('coverage',3),cat=put('catalog',3);
db.exec('BEGIN IMMEDIATE');
try {
assert.equal(get('select count(*) n from scenes').n,346423);
db.exec('CREATE TABLE program_names(id TEXT PRIMARY KEY,name TEXT UNIQUE,name64 TEXT,source TEXT); CREATE TABLE motion_inventory(source TEXT PRIMARY KEY, hash TEXT,name TEXT,decoded INTEGER,header_version INTEGER); CREATE TABLE archive_entries(source TEXT,payload TEXT,path TEXT,kind TEXT,name TEXT,hash TEXT,joaat TEXT,size INTEGER); CREATE TABLE liveries(vehicle TEXT,model TEXT,part TEXT,texture TEXT,pack TEXT,slot INTEGER,resolution TEXT,format TEXT,read_status TEXT,model_count INTEGER,part_count INTEGER,models TEXT,PRIMARY KEY(model,part,texture));CREATE TABLE prefetch(source TEXT,scene_hash TEXT,seconds REAL,sections INTEGER,frames INTEGER)');
const v=rows('named-story.jsonl').filter(e=>e.type==='zscript'),r=new Map(json('rage-inner.json').map(e=>[e.hash.slice(2),e])),t=new Set(json('two-scripts.json').map(e=>e.path.split('_').at(-1).split('.')[0]));
assert.deepEqual([v.length,r.size,t.size],[745,745,745]);
const names=[],program=put('program_names',4);
for(const e of v){
 const x=r.get(e.hash);
 assert(x&&t.has(e.hash)&&x.start===e.offset&&x.name32.slice(2)===e.joaat);
 assert(get('select source from programs where id=?',e.joaat).source.endsWith('@'+e.offset.toString(16)));
 if(e.name&&x.name)assert.equal(x.name,e.name);
 if(e.name||x.name)names.push({...e,name:e.name||x.name,origin:e.name?'RageTools program list + ViceRPF':'RageTools archive reader + ViceRPF'});
}
assert.equal(names.length,454);
for(const [method,key] of [['joaat','joaat'],['name64','hash']]){
 const h=execFileSync(path.resolve('../0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe'),['hash',method,...names.map(e=>e.name)],{windowsHide:true,encoding:'utf8'}).trim().toLowerCase().split(/\s+/);
 assert.deepEqual(h.map(s=>s.slice(2)),names.map(e=>e[key]));
}
const update=db.prepare("update catalog set title=? || ' / ' || title where kind in ('script','event') and ref=?");
for(const e of names){program(e.joaat,e.name,e.hash,e.origin);update.run(e.name,e.joaat)}
info('program_names',names.length,'Story programs matching both hashes');
const scene=put('scenes',4),file=put('scene_files',2),network=put('networks',2),pre=put('prefetch',5);
for(const {scenes,...entry} of rows('../story-motion/anim_scenes/anim_scenes.jsonl')){
 file(entry.entry_id,JSON.stringify(entry));
 for(const s of scenes||[])scene(s.key_hash??null,entry.entry_id,s.entities?.peds??null,JSON.stringify(s));
}
for(const n of rows('../story-motion/move_networks/networks.jsonl'))network(n.entry_id,JSON.stringify(n));
for(const p of rows('../story-motion/anim_scenes/prefetch_manifests.jsonl'))pre(p.entry_id,p.scene_hash,p.duration_s??null,p.section_count??null,p.frame_count??null);
db.exec('CREATE UNIQUE INDEX file_src ON scene_files(source); CREATE INDEX scene_src ON scenes(source); CREATE UNIQUE INDEX network_src ON networks(source); CREATE INDEX prefetch_hash ON prefetch(scene_hash)');
for(const [dataset,count] of [['scenes',516183],['scenes WHERE peds=2',48082],['networks',190]]){
 assert.equal(get('select count(*) n from '+dataset).n,count);
 db.prepare('UPDATE coverage SET records=?,source=? WHERE dataset=?').run(count,'anim.rpf + story000.rpf',dataset);
}
info('prefetch',get('select count(*) n from prefetch').n,'story000.rpf');
const move=put('motion_inventory',5);
for(const e of json('motion-headers.json')){
 assert.equal(!!get('select 1 from networks where source=?',e.ref),e.graph);
 if(!e.graph)assert(e.valid&&e.header==='MoVE'&&e.version===19);
 move(e.ref,e.hash,e.name??null,+e.graph,e.version??null);
 cat('motion',e.hash,[e.name||'Unnamed',e.graph?'SixNG graph':'MoVE header only',e.ref].join(' / '));
}
assert.equal(get('select count(*) n from motion_inventory').n,443);
info('motion_inventory',443,'190 decoded networks and 253 additional headers');
const archive=put('archive_entries',8);
for(const [list,prefix] of [['anim',''],['story000','pack/story000/'],['packs','']]){
 const files=rows(list+'-list.jsonl'),map=new Map(files.map(e=>[e.path,e]));
 function offset(e){const i=e.path.lastIndexOf('/'),parent=i>0&&map.get(e.path.slice(0,i));return e.offset+(parent?offset(parent):0)}
 for(const e of files){
  const src=prefix+e.path.split('/')[0]+'@'+offset(e).toString(16);
  archive(src,prefix+e.path.split('/')[0]+'@'+(offset(e)+16).toString(16),prefix+e.path,e.type??null,e.name??null,e.hash??null,e.joaat??null,e.size??null);
  if(e.name&&e.type!=='mrf'&&/handcuff|arrest|behaviordragged|hands_?up|surrender|robbery|carry_ped|interaction_ped@carry|scenario@carry|scenari.*cower|banana/i.test(e.name)&&!/weapon|rifle|pistol/i.test(e.name))cat('asset',e.hash,prefix+e.path);
 }
}
db.exec('CREATE INDEX archive_src ON archive_entries(source); CREATE INDEX archive_hash ON archive_entries(hash); CREATE INDEX archive_joaat ON archive_entries(joaat); CREATE INDEX archive_payload ON archive_entries(payload); CREATE VIEW scene_paths AS SELECT s.source,a.path,a.hash,a.kind FROM scene_files s JOIN archive_entries a ON a.payload=s.source WHERE a.kind IN (\'zas\',\'zascd\')');
info('archive_entries',get('select count(*) n from archive_entries').n,'ViceRPF listings for anim, story000 and packs');

const vehicles=json('../../../TKFR-work/out/vehicle-research/data/vehicles/liveries.json').vehicles;
const uses=new Map(),packs=new Map();
for(const [id,groups] of Object.entries(vehicles))for(const {stickers} of groups)for(const s of stickers){
 if(!uses.has(s.texture))uses.set(s.texture,{models:new Set(),parts:new Set()});
 const u=uses.get(s.texture);u.models.add(id);u.parts.add(s.part);
}
for(const [key,pack] of [['0','ttdb_vehicles_loose_0_1'],['1','ttdb_vehicles_loose_1_1'],['info','ttdb_vehicles']]){
 for(const line of read('vehicle-'+key+'.txt').split(/\r?\n/)){
  const m=line.match(/^\s*(\d+)\s+hash_([0-9a-f]{16})\s+(\d+x\d+)\s+(\S+)/i);
  if(m)packs.set(m[2].toLowerCase(),[pack+'.ttpf',Number(m[1]),m[3],m[4],line.includes('NOT called exact')?'partial':line.includes('yes,')?'readable':'verify']);
 }
}
const lv=put('liveries',12);
for(const [name,id,part,n] of [['Lowline','57a536c6','4e51be6b',6],['Montagne','e1b7c320','95751f71',8]]){
 const textures=new Set(vehicles[id].flatMap(g=>g.stickers).filter(s=>s.part===part).map(s=>s.texture));assert.equal(textures.size,n);
 for(const hash of textures){
  const u=uses.get(hash),p=packs.get(hash);assert(p,hash);
  lv(name,id,part,hash,...p,u.models.size,u.parts.size,[...u.models].sort().join(' '));
  cat('livery',hash,name+' / '+id+' / livery '+part+' / '+p.join(' ')+' / '+u.models.size+' model(s) in sticker catalog');
 }
}
info('liveries',14,'Lowline and Montagne sticker texture mappings');
assert.equal(get('pragma integrity_check').integrity_check,'ok');
db.exec('COMMIT');
} catch(e){db.exec('ROLLBACK');throw e}
const csv=all('select * from liveries order by vehicle,slot');
fs.writeFileSync(path.join(__dirname,'Patrol-liveries.csv'),[Object.keys(csv[0]),...csv.map(r=>Object.values(r))].map(row=>row.join(',')).join('\r\n')+'\r\n');
console.table(all('select * from coverage'));db.close();
