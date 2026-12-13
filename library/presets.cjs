const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(path.resolve(__dirname,'../Lab/bench'));
const db=new DatabaseSync(path.join(__dirname,'events.sqlite'));
const loadFile=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s));
const hex=i=>(i>>>0).toString(16).padStart(8,'0'), all=(s,...a)=>db.prepare(s).all(...a);
const recordKey=(a,col)=>a.slice().sort().join(',')+'-'+col;
const matches=new Map();
for(const v of json('../../../TKFR-work/out/vehicle-research/data/vehicles/vehicles.json').vehicles){
 for(const [i,g] of v.configurations.entries()){
  const key=recordKey(g.parts,g.colour.stored);
  if(!matches.has(key))matches.set(key,[]);
  matches.get(key).push([v.model_hash,i,g.colour.rgb]);
 }
}
const meta=json('config-meta/meta/packs/a934010.json');
assert.equal(meta.id,'packs.rpf@a934010');
const records=meta.instances['51019114'];
assert.equal(records.length,3879);
const refs=rows('race-refs/script_code/find.jsonl');
db.exec('BEGIN IMMEDIATE');
try{
db.exec("DROP VIEW IF EXISTS placed_presets; DROP TABLE IF EXISTS presets; DROP TABLE IF EXISTS race_refs; DELETE FROM coverage WHERE dataset IN ('presets','placed_presets','race_refs'); DELETE FROM catalog WHERE kind IN ('preset','race')");
db.exec('CREATE TABLE presets(id TEXT PRIMARY KEY, model TEXT, handling TEXT, rgb TEXT, stored_argb TEXT, ordinals TEXT, has_bar INTEGER, lowline_livery INTEGER, montagne_livery INTEGER); CREATE INDEX preset_model ON presets(model); CREATE VIEW placed_presets AS SELECT x.layout,x.entity,x.model AS preset,p.model,p.handling,p.rgb FROM placements x JOIN presets p ON x.model=p.id WHERE x.kind=\'vehicles\'; CREATE TABLE race_refs(program TEXT, routine TEXT, site TEXT, label TEXT)');
const preset=db.prepare('insert into presets values(?,?,?,?,?,?,?,?,?)');
const cat=db.prepare('insert into catalog values(?,?,?)');
const nick={'57a536c6':'Lowline','e1b7c320':'Montagne','9d45fc69':'Montagne police','0bba2261':'Elegy'};
let unique=0;
for(const r of records){
 const m=matches.get(recordKey(r.defaultMods.map(hex),hex(r.colour)));
 assert(m&&new Set(m.map(e=>e[0])).size===1);
 if(m.length===1)unique++;
 const id=hex(r.name),model=m[0][0],rgb=m[0][2],ord=m.map(e=>e[1]).join(' ');
 const bar=r.defaultMods.includes(0xb7ec0dd7),low=r.defaultMods.includes(0x4e51be6b),mont=r.defaultMods.includes(0x95751f71);
 preset.run(id,model,hex(r.handling),rgb,hex(r.colour),ord,+bar,+low,+mont);
 const note=[nick[model]||'Vehicle',model,'config '+ord,'stored RGB '+rgb];
 if(bar)note.push('roof bar');
 if(low||mont)note.push('marked livery '+(low?'4e51be6b':'95751f71'));
 if(id==='620014af')note.push('green / freewaychallenge');
 if(id==='94e86286')note.push('streetracermeet');
 if(id==='b6213fb3'||id==='25a217e7')note.push('Test 10 motor pool');
 cat.run('preset',id,note.join(' / '));
}
assert.equal(unique,3822);
const add=db.prepare('insert into race_refs values(?,?,?,?)');
for(const r of refs)if(['e27526d0','ed912b03','9edaab12'].includes(r.script))add.run(r.script,r.function,r.offset,r.value);
for(const id of ['004da8b3','43243fe1']){
 assert.equal(all("select * from race_refs where program='e27526d0' and label=? and routine='2526'",id).length,1);
 assert.equal(all("select * from placed_presets where layout=? and preset='620014af' and entity='f9a930dc' and model='0bba2261'",id).length,5);
 const raw=JSON.parse(all('select metadata from layouts where id=?',id)[0].metadata);
 cat.run('race',id,'freewaychallenge e27526d0 / green Elegy 620014af / entity f9a930dc / 5 stages / '+raw.waypoints.length+' waypoint records / layout reference in routine 2526');
}
cat.run('race','ed912b03','streetracermeet / Elegy 94e86286 / stored #020202 / separate encounter');
cat.run('race','9edaab12','Shared module for freewaychallenge and streetracermeet / five meet preset references in routine 65e9 / module name unknown');
for(const table of ['presets','placed_presets','race_refs']){
 const n=all('select count(*) n from '+table)[0].n;
 db.prepare('insert into coverage values(?,?,?)').run(table,n,table==='race_refs'?'Selected label references from three programs':'Vehicle metadata 51019114 / packs.rpf@a934010');
 console.log(table,n);
}
db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
db.close();
