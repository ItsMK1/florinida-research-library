const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const q=(sql,...params)=>db.prepare(sql).all(...params);
const ids=q('select program,routines from routine_totals order by program');
assert.equal(ids.length,746);
db.exec("pragma cache_size=-65536;pragma temp_store=file;begin immediate");
try{
db.exec('drop table if exists procedures;drop table if exists direct_calls;create table procedures(program text,routine text,primary key(program,routine)) without rowid;create table direct_calls(program text,caller text,callee_program text,callee text,short integer,sites integer)');
const add=db.prepare('insert into procedures values(?,?)'),link=db.prepare('insert into direct_calls values(?,?,?,?,?,?)');
function index({program,routines}){
 const source=fs.readFileSync('../Lab/bench/all-routines/script_code/'+program+'.txt','utf8');
 let r,n=0;
 const batch=new Map();
 function save(){
  for(const [k,count] of batch){
   const [p,f,s]=k.split('/');
   link.run(program,r,p,f,+s,count);
  }
  batch.clear();
 }
 for(const m of source.matchAll(/^function 0x([a-f0-9]+)|\bcall(\.s)? (?:([a-f0-9]+):)?0x([a-f0-9]+)\b/gm)){
  if(m[1]){save();r=m[1];add.run(program,r);n++;continue}
  const k=[m[3]||program,m[4],m[2]?1:0].join('/');
  batch.set(k,1+(batch.get(k)||0));
 }
 save();assert.equal(n,routines);
}
for(const x of ids)index(x);
db.exec('create index from_proc on direct_calls(program,caller);create index to_proc on direct_calls(callee_program,callee)');
console.log(q('select program=callee_program local,short,sum(sites) n from direct_calls group by 1,2'));
console.log('unmatched',q("select count(*) n from direct_calls d where not exists(select 1 from procedures p where p.program=d.callee_program and p.routine=d.callee)"));
assert.equal(q("select sum(sites) n from direct_calls where program=callee_program and short=0")[0].n,q("select count(*) n from routine_edges")[0].n);
for(const t of ['procedures','direct_calls']){
 db.prepare('delete from coverage where dataset=?').run(t);
 db.prepare('insert into coverage values(?,?,?)').run(t,q('select count(*) n from '+t)[0].n,'SixNG / direct calls including short and explicit module targets, grouped by caller and callee');
}
db.exec('commit');
}catch(e){db.exec('rollback');throw e}
db.close();
