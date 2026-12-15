const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(path.resolve(__dirname,'../Lab/bench'));
const db=new DatabaseSync(path.join(__dirname,'events.sqlite'));
const loadFile=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s));
const all=(s,...a)=>db.prepare(s).all(...a);
const scan=rows('vehicle-refs/metadata-links.jsonl');assert.equal(new Set(scan.filter(e=>e.ok).map(e=>e.path)).size,1962);
const master=json('config-meta/meta/packs/a934010.json').instances['51019114'];
for(const [file,n] of [['b1f4010',10],['b386010',25]]){
 const records=json('vehicle-details/meta/packs/'+file+'.json').instances['51019114'];
 assert.equal(records.length,n);
 for(const p of records){
  const m=master.find(e=>e.name===p.name);
  assert.equal(p.colour,m.colour);assert.deepEqual(p.defaultMods,m.defaultMods);
 }
}
const more=['774bf99e','92e4b039','974213cc','7e299cb7','9513bb24','315f9c5f','ed912b03','9edaab12'];
const custody=loadFile('custody-selected.txt').split(',');
const folder=id=>custody.includes(id)?'custody-refs':more.includes(id)?'carry-refs':'local-audit';
const selected=[...custody,...more,'e27526d0','b4d0c0e0','ca6d261c','354022b2','3dbf3026','9d877d9e','1bd90394','7a8ee38d'];
assert.equal(new Set(selected).size,52);
let names=new Map(db.prepare('select name,rva from natives').all().map(e=>[e.rva,e.name]));
function routines(id){let a=loadFile(folder(id)+'/script_code/'+id+'.txt');return a.split(/^function 0x/m).slice(1).map(t=>({id:t.match(/^([a-f0-9]+)/)[1],refs:[...t.matchAll(/^\s*([a-f0-9]+)\s+.*?native 0x([a-f0-9]+) args=(\d+) results=(\d+)/gm)].map(m=>({at:m[1],name:names.get(m[2]),rva:m[2],args:+m[3],res:+m[4]}))}))}

db.exec('BEGIN IMMEDIATE');
try {
const tables=['layout_refs','routine_calls','routine_edges'];
for(const t of tables){db.exec('drop table if exists '+t);db.prepare('delete from coverage where dataset=?').run(t)}
db.exec("DELETE FROM catalog WHERE kind IN ('link','routine'); CREATE TABLE layout_refs(program TEXT,layout TEXT,routine TEXT,site TEXT); CREATE INDEX layout_link ON layout_refs(layout,program);CREATE INDEX program_layout ON layout_refs(program,layout); CREATE TABLE routine_calls(program TEXT,routine TEXT,site TEXT,rva TEXT,argc INTEGER,results INTEGER); CREATE INDEX routine_name ON routine_calls(rva,program);CREATE INDEX routine_program ON routine_calls(program,routine); CREATE TABLE routine_edges(program TEXT,caller TEXT,callee TEXT)");
const link=db.prepare('insert into layout_refs values(?,?,?,?)'),call=db.prepare('insert into routine_calls values(?,?,?,?,?,?)'),cat=db.prepare('insert into catalog values(?,?,?)'),edge=db.prepare('insert into routine_edges values(?,?,?)');
if(all("SELECT name FROM sqlite_master WHERE type='table' AND name='layout_inputs'").length)db.exec('INSERT INTO layout_refs SELECT program,layout,routine,site FROM layout_inputs');
else for(const r of rows('layout-refs/script_code/find.jsonl'))link.run(r.script,r.value,r.function,r.offset);
for(const id of selected){
 const list=routines(id);
 const refs=all('select rva from calls where program=?',id).map(e=>e.rva);
 const observed=new Set();
 const name=all('select name from program_names where id=?',id)[0]?.name||({'9d877d9e':'Banana robbery candidate','b4d0c0e0':'Arrest candidate'})[id]||'Unnamed';
 for(const r of list){
  for(const x of r.refs){call.run(id,r.id,x.at,x.rva,x.args,x.res);observed.add(x.rva)}
  const keys=[...new Set(r.refs.map(x=>x.name).filter(n=>/^(?:SET_DRIVER_RACING|SET_DRIVER_AGGRESS|SET_DRIVER_ABILITY|TASK_VEHICLE_MISSION|TASK_ARREST_PED|TASK_HANDS_UP|_GET_OPTIMAL_CARRY_CONFIG|_REQUEST_CARRIABLE_CONFIG|TASK_CARRIABLE|CUFF_PED|UNCUFF_PED|GET_IS_WAYPOINT_RECORDING_LOADED|SET_DRIVE_TASK_DRIVING_STYLE|TASK_VEHICLE_DRIVE_WANDER|TASK_FLEE_PED$)/.test(n)))];
  if(keys.length)cat.run('routine',id+'@'+r.id,name+' / same routine references / '+keys.join(' · '));
 }
 assert.deepEqual([...observed].sort(),refs.sort(),id);
 const bodies=loadFile(folder(id)+'/script_code/'+id+'.txt').split(/^function 0x/m).slice(1);
 for(const f of bodies)for(const x of f.matchAll(/\bcall 0x([0-9a-f]+)\b/g))edge.run(id,f.match(/^[0-9a-f]+/)[0],x[1]);
}
assert.equal(all("select * from routine_edges where program='e27526d0' and caller='2dbb5' and callee='21c43'").length>0,true);
for(const r of all("select distinct l.program,l.layout,p.name from layout_refs l left join program_names p on p.id=l.program where l.program in ('e27526d0','ed912b03','354022b2','b4d0c0e0','ca6d261c','3dbf3026','9d877d9e','7a8ee38d','1bd90394')")){
 const models=all('select distinct preset,model,rgb from placed_presets where layout=?',r.layout);
 cat.run('link',r.layout,(r.name||r.program)+' / '+r.program+' / layout ID in script constants'+(models.length?' / '+models.length+' distinct vehicle presets':'')+(models.length>0&&models.length<=5?' / '+models.map(m=>m.preset+' '+m.model+' '+m.rgb).join(', '):''));
}
for(const table of tables){
 const n=all('select count(*) n from '+table)[0].n;
 db.prepare('insert into coverage values(?,?,?)').run(table,n,table==='layout_refs'?'Layout ID constants in 746 programs':'Selected program metadata / '+selected.length+' programs');
 console.log(table,n);
}
db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
db.close();
