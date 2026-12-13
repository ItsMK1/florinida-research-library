const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const raw=f=>fs.readFileSync('../Lab/bench/'+f,'utf8');
const status=JSON.parse(raw('task-status.json'));
assert.equal(status.length,5879);
const direct=e=>(e.key===12&&e.next==='TASK_ARREST_PED'||e.key===97&&e.next==='TASK_HANDS_UP'||e.key===227&&e.next?.startsWith('TASK_VEHICLE_MISSION'))&&e.nextGap<250;
const names=new Map(db.prepare('select rva,name from natives').all().map(e=>[e.rva,e.name]));
const programNames=new Map(db.prepare('select id,name from program_names').all().map(e=>[e.id,e.name]));
const cached=new Map();
const csv=['program,name,routine,check_site,task_id,flag,prior_action,next_action,verified_skip_site,branch_target'];
db.exec('begin');
try{
db.exec("drop table if exists task_checks;create table task_checks(program text,routine text,site text,task integer,flag integer,prior text,prior_gap integer,next text,next_gap integer,skipped_site text,branch_target text,primary key(program,site));delete from catalog where kind='status';delete from coverage where dataset='task_checks';");
const save=db.prepare("insert into task_checks values(?,?,?,?,?,?,?,?,?,?,?)"),add=db.prepare("insert into catalog values('status',?,?)");
let count=0;
for(const e of status){
 const {program,routine,site,key,flag,prior,priorGap,next,nextGap}=e;
 let target=null,skipped=null;
 const robberyFoot=key===55&&program==='3dbf3026'&&routine==='70fa'&&next==='TASK_FLEE_PED';
 if(direct(e)||robberyFoot){
  if(!cached.has(program))cached.set(program,raw('all-routines/script_code/'+program+'.txt').split(/\r?\n/));
  const lines=cached.get(program),i=lines.findIndex(l=>l.trim().startsWith(site+' '));
  const b=lines.slice(i-3,i+29).map(v=>v.trim().slice(45));
  assert(b[1]==='const.u8 0x'+key.toString(16)&&b[2]==='const.0');
  assert(b[3].startsWith('native 0x44bf470'));
  assert(b[4].startsWith('stloc.peek ')&&b[5].startsWith('br.z32 ')&&b[7]==='const.1'&&b[8]==='ceq.32'&&b[9].startsWith('jmp.s ')&&b[10]==='const.1'&&b[11].startsWith('br.nz32 '));
  const addr=j=>lines[i+j].trim().split(/\s+/)[0];
  assert.equal(parseInt(b[5].split(' ')[1],16),parseInt(addr(7),16));
  assert.equal(parseInt(b[9].split(' ')[1],16),parseInt(addr(8),16));
  target=b[11].split('0x')[1];skipped=(parseInt(site,16)+nextGap).toString(16).padStart(6,'0');
  assert(parseInt(target,16)>parseInt(skipped,16));
  const call=lines.slice(i+9,i+30).find(l=>l.trim().startsWith(skipped+' '));
  assert.equal(names.get(call.match(/native 0x([a-f0-9]+)/)[1]),next);
  count++;
 }
 save.run(program,routine,site,key,flag,prior,priorGap,next,nextGap,skipped,target);
 if(![97,12,227].includes(key)&&!robberyFoot)continue;
 const label=programNames.get(program)||'Unnamed';
 const note=skipped?'status 0 or 1 skips '+next+' at '+skipped:'other context · '+[prior,next].filter(Boolean).join(' / ');
 add.run(program+'@'+routine+' / '+site,label+' · GET_SCRIPT_TASK_STATUS · task '+key+' · '+note);
 csv.push([program,label,routine,site,key,flag,prior,next,skipped,target].join(','));
}
assert.equal(count,12);
assert.equal(db.prepare("select count(*) n from task_checks where task is not null").get().n,5713);
db.exec("insert into coverage values('task_checks',5879,'Direct status query sites. Twelve skip branches individually checked.');commit");
fs.writeFileSync('Task-status.csv',csv.join('\r\n')+'\r\n');
console.log('Verified',count,'skip branches in',cached.size,'scripts.');
}catch(e){db.exec('rollback');throw e}finally{db.close()}
