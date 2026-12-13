const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const action=process.argv[2], file='events.sqlite';
if(action!=='build'){
  const db=new DatabaseSync(file,{readOnly:true});
  const word=process.argv.slice(2).join(' ').trim().toLowerCase().replace(/^0x/,'');
  if(!word)console.table(db.prepare('select * from coverage').all());
  else {
    const query=db.prepare("select kind,ref,title from catalog where instr(lower(title),?) or instr(lower(ref),?) order by (lower(ref)=?) desc, kind,ref limit 50");
    for(const row of query.all(word,word,word))console.log(row.kind,row.ref,row.title);
    const uses=db.prepare("select distinct s.program,n.name from calls s join natives n using(rva) where s.program=? or instr(lower(n.name),?) or n.hash=? order by n.name, s.program limit 60");
    for(const row of uses.all(word,word,word))console.log('reference',row.program,row.name);
  }
  db.close();process.exit();
}
if(fs.existsSync(file))throw Error('Snapshot exists. Build into a fresh folder for a different version.');
const root=path.resolve(process.argv[3]);
const get=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,'').trim();
const rows=p=>get(p).split(/\r?\n/).map(line=>JSON.parse(line));
const native=JSON.parse(fs.readFileSync('natives.json','utf8'));
if(native.build.pe_timestamp!==1794606036)throw Error('Wrong native database');
const db=new DatabaseSync('staging.sqlite');
db.exec('BEGIN');
function table(name,cols){
  db.exec('CREATE TABLE '+name+' ('+cols+')');
  const query=db.prepare('INSERT INTO '+name+' VALUES('+cols.split(',').map(()=>'?').join(',')+')');
  return (...args)=>query.run(...args);
}
const info=table('coverage','dataset TEXT, records INTEGER, source TEXT');
const cat=table('catalog','kind TEXT,ref TEXT,title TEXT');
const addNative=table('natives','name TEXT, hash TEXT, rva TEXT, confidence TEXT, metadata TEXT');
for(const [name,v] of Object.entries(native.natives)){
  const hash=v.id.toLowerCase().slice(2),rva=v.rva.toLowerCase().slice(2);
  addNative(name,hash,rva,v.confidence||'unknown',JSON.stringify(v));cat('native',hash,name+' '+v.confidence+' '+rva);
}
const addScript=table('programs','id TEXT PRIMARY KEY, source TEXT, metadata TEXT');
const call=table('calls','program TEXT, rva TEXT');
const scripts=rows('script_code/index.jsonl');
for(const s of scripts){
  addScript(s.id,s.file,JSON.stringify(s));cat('script',s.id,s.name_hash+' '+s.file);
  for(const id of new Set(s.natives))call(s.id,id);
}
const addLayout=table('layouts','id TEXT PRIMARY KEY, source TEXT, metadata TEXT');
const entity=table('placements','layout TEXT, kind TEXT, model TEXT, asset TEXT, entity TEXT');
for(const l of rows('story_layouts/layouts.jsonl')){
  addLayout(l.name_hash,l.entry_id,JSON.stringify(l));cat('layout',l.name_hash,l.entry_id);
  for(const k of ['peds','objects','vehicles'])for(const e of l[k]||[])entity(l.name_hash,k,e.model_hash??null,e.asset_id??null,e.entity_hash??null);
}
const addScene=table('scenes','key_hash TEXT,source TEXT,peds INTEGER, metadata TEXT');
const sceneFile=table('scene_files','source TEXT,metadata TEXT');
for(const {scenes,...entry} of rows('motion/anim_scenes/anim_scenes.jsonl')){
  sceneFile(entry.entry_id,JSON.stringify(entry));
  for(const scene of scenes||[])addScene(scene.key_hash??null,entry.entry_id,scene.entities?.peds??null,JSON.stringify(scene));
}
const network=table('networks','source TEXT,metadata TEXT');
for(const n of rows('motion/move_networks/networks.jsonl'))network(n.entry_id,JSON.stringify(n));
const ref=table('label_refs','program TEXT,label TEXT,routine TEXT,site TEXT');
for(const group of ['shop-refs','dialogue-refs'])for(const r of rows(group+'/script_code/find.jsonl'))ref(r.script,r.value,r.function,r.offset);
for(const [id,title] of Object.entries({
  '9d877d9e':'Banana robbery / 11 labels',e27526d0:'Street race / Exit 8 / model unconfirmed',
  '3dbf3026':'Pursuit / escape / mission 8',ca6d261c:'Surrender / hands up / arrest',
  '974213cc':'Surrender / arrest / carry candidate',b4d0c0e0:'Arrest / cuff and uncuff',
  '774bf99e':'Carry / drag candidate only','7a8ee38d':'Robber / intervene / scenario point',
  '7f2a03cf':'Robbery candidate / scenario hash',f731eb9d:'Robbery candidate / vehicle tasks'
}))cat('event',id,title);
db.exec('CREATE INDEX by_code ON calls(rva,program); CREATE INDEX by_program ON calls(program); CREATE INDEX by_rva ON natives(rva); CREATE INDEX by_scene ON scenes(key_hash); CREATE INDEX by_peds ON scenes(peds); CREATE INDEX by_model ON placements(model); CREATE INDEX by_asset ON placements(asset);');
for(const [dataset,source,count] of [['programs','script.rpf + story000_script.rpf',746],['layouts','story000_script.rpf',2275],['scenes','anim.rpf',346423],['scenes WHERE peds=2','anim.rpf (subset)',34217],['networks','anim.rpf',149],['natives','ViceHook 0.3.2',6829]]){
  const actual=db.prepare('SELECT count(*) AS n FROM '+dataset).get().n;
  if(actual!==count)throw Error(dataset+' count '+actual);
  info(dataset,actual,source);
}
db.exec('COMMIT');
if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Integrity check failed');
db.close();fs.renameSync('staging.sqlite',file);
