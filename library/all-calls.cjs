const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const q=s=>db.prepare(s).all();
const sources=q("select id,json_extract(metadata,'$.functions') as total from programs order by id");
const refs=new Map(sources.map(r=>[r.id,new Set()]));
for(const r of q('select program,rva from calls'))refs.get(r.program).add(r.rva);
const names=new Map(q('select rva,name from natives').map(r=>[r.rva,r.name]));
const titles=new Map(q("select id,name from program_names").map(r=>[r.id,r.name]));
const rows=s=>db.prepare('select count(*) n from '+s).get().n;
assert.equal(sources.length,746);
db.exec('pragma cache_size=-65536; pragma temp_store=file; begin immediate;');
try{
db.exec("drop table routine_calls; drop table routine_edges;drop table if exists routine_totals; create table routine_calls(program text,routine text,site text,rva text,argc integer,results integer);create table routine_edges(program text,caller text,callee text);create table routine_totals(program text primary key,routines integer,calls integer,edges integer);delete from catalog where kind='routine';");
const insert=db.prepare('insert into routine_calls values(?,?,?,?,?,?)'),edge=db.prepare('insert into routine_edges values(?,?,?)'),add=db.prepare("insert into catalog values('routine',?,?)"),info=db.prepare('insert into routine_totals values(?,?,?,?)');
let count=0,sites=0,edges=0;
const important=/^(?:SET_DRIVER_RACING|SET_DRIVER_AGGRESS|SET_DRIVER_ABILITY|TASK_VEHICLE_MISSION|TASK_ARREST_PED|TASK_HANDS_UP|_GET_OPTIMAL_CARRY_CONFIG|_REQUEST_CARRIABLE_CONFIG|TASK_CARRIABLE|CUFF_PED|UNCUFF_PED|GET_IS_WAYPOINT_RECORDING_LOADED|SET_DRIVE_TASK_DRIVING_STYLE|TASK_VEHICLE_DRIVE_WANDER|TASK_FLEE_PED$|TASK_VEHICLE_PARK|TASK_VEHICLE_CHASE|TASK_SMART_FLEE|TASK_VEHICLE_ESCORT|TASK_VEHICLE_PULL|TASK_VEHICLE_FLEE|TASK_VEHICLE_FOLLOW|TASK_VEHICLE_BLOCK|SET_VEHICLE_SIREN|SET_SIREN_WITHOUT_DRIVER|SET_VEHICLE_HAS_MUTED_SIRENS|TASK_REVIVE|TASK_TREAT|TASK_DRAG|TASK_RESPOND|CREATE_INCIDENT|START_ALARM$|PREPARE_ALARM$|STOP_ALARM$)/;
function index({id,total}){
 const text=fs.readFileSync('../Lab/bench/all-routines/script_code/'+id+'.txt','utf8');
 const observed=new Set(),keys=new Set();
 const title=titles.get(id)||({'9d877d9e':'Banana robbery candidate','b4d0c0e0':'Arrest candidate'})[id]||'Unnamed';
 let r='',n=0,c=0,e=0;
 function save(){if(keys.size)add.run(id+'@'+r,title+' / same routine references / '+[...keys].join(' · '));keys.clear()}
 for(const m of text.matchAll(/^function 0x([a-f0-9]+)|^[ \t]*([a-f0-9]+)[ \t]+[^\r\n]*?\bnative 0x([a-f0-9]+) args=(\d+) results=(\d+)|\bcall 0x([0-9a-f]+)\b/gm)){
  if(m[1]){save();r=m[1];n++;continue}
  assert(r);
  if(m[6]){edge.run(id,r,m[6]);e++;continue}
  insert.run(id,r,m[2],m[3],+m[4],+m[5]);c++;
  observed.add(m[3]);
  const name=names.get(m[3]);if(name&&important.test(name))keys.add(name);
 }
 save();
 assert.equal(n,total,id);
 assert.deepEqual(observed,refs.get(id),id);
 count+=n;sites+=c;edges+=e;info.run(id,n,c,e);
}
for(const s of sources)index(s);
assert.equal(count,572590);
console.log({count,sites,edges});
db.exec('create index routine_name on routine_calls(rva,program);create index routine_program on routine_calls(program,routine);create index routine_caller on routine_edges(program,caller);create index routine_callee on routine_edges(program,callee)');
for(const t of ['routine_calls','routine_edges','routine_totals']){
 db.prepare('delete from coverage where dataset=?').run(t);
 db.prepare('insert into coverage values(?,?,?)').run(t,rows(t),'SixNG / all 746 programs checked against native reference lists');
}
db.exec('commit');
}catch(e){db.exec('rollback');throw e}
db.close();
