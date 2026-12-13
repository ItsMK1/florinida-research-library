const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const q=s=>db.prepare(s).all();
const ids=new Map(q("select rva,name from natives where json_extract(metadata,'$.namespace')='TASK' and json_extract(metadata,'$.ret') is null").map(x=>[x.rva,x.name]));
assert(ids.has('44c5080'));
const rows=[];
const hex=s=>parseInt(s,16);
for(const [program,checks] of Object.entries(Object.groupBy(q("select * from task_checks where task is not null and flag=0"),e=>e.program))){
 const lines=fs.readFileSync('../Lab/bench/all-routines/script_code/'+program+'.txt','utf8').split(/\r?\n/);
 const indexes=new Map();
 for(let i=0;i<lines.length;i++)if(lines[i].includes('native 0x44bf470'))indexes.set(lines[i].trim().slice(0,6),i);
 for(const {site,task,routine} of checks){
  const i=indexes.get(site);assert(i!=null);
  const inst=n=>lines[i+n]?.trim().slice(45)||'';
  const addr=n=>lines[i+n]?.trim().slice(0,6);
  const branch=n=>hex(inst(n).split(' ')[1]);
  const same=inst(1).match(/^stloc\.peek (\d+)$/);
  let first,skip,target;
  if(same&&inst(2).startsWith('br.z32 ')&&new RegExp('^ldloc(?:\\.s)? '+same[1]+'$').test(inst(3))&&inst(4)==='const.1'&&inst(5)==='ceq.32'&&inst(6).startsWith('jmp.s ')&&inst(7)==='const.1'&&inst(8).startsWith('br.nz32 ')&&branch(2)===hex(addr(7))&&branch(6)===hex(addr(8))){
   first=9;skip='0 or 1';target=branch(8);
  }else if(inst(1)==='const.7'&&inst(2).startsWith('br.ne32 ')){
   first=3;skip='anything except 7';target=branch(2);
  }else continue;
  for(let j=first;j<100&&hex(addr(j))<target;j++){
   const op=inst(j);
   if(!op||/^(br|jmp|call|switch|ret|throw|leave|enter)/.test(op))break;
   const rva=op.match(/^native 0x([0-9a-f]+)/)?.[1];
   if(!ids.has(rva))continue;
   rows.push([program,routine,site,task,skip,addr(j),rva,ids.get(rva),target.toString(16).padStart(6,'0')]);
   break;
  }
 }
}
db.exec("begin;drop table if exists task_guards;create table task_guards(program text,routine text,site text,task integer,skip text,action_site text,rva text,action text,target text,primary key(program,site));delete from catalog where kind='guard';delete from coverage where dataset='task_guards'");
try{
const save=db.prepare('insert into task_guards values(?,?,?,?,?,?,?,?,?)'),idx=db.prepare("insert into catalog values('guard',?,?)");
for(const row of rows){
 save.run(...row);
 const [p,r,s,k,skip,a,v,name,d]=row;
 idx.run(p+'@'+s,'task '+k+' · status '+skip+' skips '+name+' at '+a+' · '+v+' · routine '+r+' · branch to '+d);
}
assert.equal(q("select * from task_guards g left join routine_calls c on c.program=g.program and c.routine=g.routine and c.site=g.action_site and c.rva=g.rva where c.program is null").length,0);
db.prepare('insert into coverage values(?,?,?)').run('task_guards',rows.length,'First TASK command in straight-line path of two recognized status check patterns. Identity of actor not inferred.');
db.exec('commit');
fs.writeFileSync('Task-guards.csv',['program,routine,status_site,task,skip_on_status,action_site,rva,action,branch_target',...rows.map(r=>r.join(','))].join('\r\n')+'\r\n');
console.log(rows.length,q("select task,rva,skip,count(*) n from task_guards where task in(55,12,97,227) or rva='44c5080' group by 1,2,3 order by n desc").map(Object.values));
}catch(e){db.exec('rollback');throw e}finally{db.close()}
