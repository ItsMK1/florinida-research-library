const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const q=s=>db.prepare(s).all();
const ns=new Map(q('select rva,name from natives').map(x=>[x.rva,x.name]));
const known=s=>{
 let m=s?.match(/^const\.(\d+)$/);if(m)return m[1];
 m=s?.match(/^const\.(?:u8|u16|u32|u64) 0x([a-f0-9]+)$/);if(m)return BigInt('0x'+m[1]).toString();
 m=s?.match(/^const.bit 1<<(\d+)/);return m?(1n<<BigInt(m[1])).toString():null;
};
const rows=[];
const calls=q("select e.*,g.site as check_site,g.task from extended_calls e left join task_guards g on e.program=g.program and e.site=g.action_site where e.rva='44c5080'");
assert.equal(calls.length,650);
for(const [program,sites] of Object.entries(Object.groupBy(calls,x=>x.program))){
 const lines=fs.readFileSync('../Lab/bench/all-routines/script_code/'+program+'.txt','utf8').split(/\r?\n/);
 const idx=new Map();
 for(let i=0;i<lines.length;i++)if(/native 0x(44bf470|44c5080)/.test(lines[i]))idx.set(lines[i].trim().slice(0,6),i);
 const op=i=>lines[i]?.trim().slice(45).replace(/native 0x([a-f0-9]+).*/,(_,r)=>ns.get(r)||r)||'';
 const ref=i=>op(i).match(/^const.u32 0x([a-f0-9]+)$/)?.[1].padStart(8,'0')||null;
 for(const {site,routine,check_site,task} of sites){
  const i=idx.get(site);assert.equal(op(i),'_0xEEA36FAE7FABEB0A');
  let check=null;
  if(check_site){
   const j=idx.get(check_site);
   if(op(j-11)==='VI_GET_SCRIPT_ENTITY_BY_NAME'&&op(j-10).startsWith('stloc.n ')&&op(j-10).slice(8)===op(j-3).slice(10)&&op(j-3).startsWith('ldloc.vec '))check=ref(j-12);
  }
  const width=Number(op(i-1).match(/^ldloc.vec \d+ count=([23])$/)?.[1]);
  const f=width?i-5+width:0;
  const simple=width&&op(f)==='const.u32 0xbf800000'&&(width===3||/^(ldloc|ldarg|const)\./.test(op(f+1)));
  const a=simple?known(op(f-2)):null,b=simple?known(op(f-1)):null;
  let source=null,target=null,vehicle=null;
  for(let j=i-1;j>=i-36;j--){
    if(/^(?:br|jmp|switch|call|ret|function)/.test(op(j)))break;
    if(!vehicle&&op(j)==='VI_GET_SCRIPT_VEHICLE_BY_NAME')vehicle=ref(j-1);
    if(!vehicle&&op(j)==='GET_VEHICLE_PED_IS_USING')vehicle='current';
    if(!target&&op(j)==='VI_GET_SCRIPT_ENTITY_BY_NAME'&&ref(j-1)){
      const after=op(j+1).startsWith('ldfld.this.')&&op(j+2).startsWith('stloc.s ')?j+3:j+1;
      if(op(after)==='PLAYER_PED_ID'){source=ref(j-1);target='player'}
      else if(op(j+1)!=='GET_VEHICLE_PED_IS_USING'&&op(j-2)==='VI_GET_SCRIPT_ENTITY_BY_NAME'&&ref(j-3)){source=ref(j-3);target=ref(j-1)}
    }
  }
  rows.push([program,routine,site,task,check,source,target,vehicle,a,b,simple?'-1.0':null]);
 }
}
db.exec("begin;drop table if exists escape_patterns;create table escape_patterns(program text,routine text,site text,task integer,checked_ref text,first_ref text,second_ref text,vehicle_ref text,arg3 text,arg4 text,arg5 text,primary key(program,site));delete from catalog where kind='pattern';delete from coverage where dataset='escape_patterns'");
try{
 const save=db.prepare('insert into escape_patterns values(?,?,?,?,?,?,?,?,?,?,?)'),idx=db.prepare("insert into catalog values('pattern',?,?)");
 for(const row of rows){
  save.run(...row);
  const [p,r,s,k,check,a,b,v,x,y,z]=row;
  const pair=x!=null&&y!=null?x+', '+y+' · fourth raw 0x'+BigInt(y).toString(16):'dynamic or unknown';
  idx.run(p+'@'+s,'EEA36FAE7FABEB0A · routine '+r+' · middle values '+pair+' · adjacent references '+[a,b,v].map(e=>e||'?').join(' / ')+(k?' · task '+k+' checked '+(check||'?')+(check&&a===check?' · same first reference':''):''));
 }
 db.prepare('insert into coverage values(?,?,?)').run('escape_patterns',rows.length,'Adjacent actor references and raw numeric constants in calls to unnamed task. Missing matches are unknown.');
 db.exec('commit');
 fs.writeFileSync('Escape-patterns.csv',['program,routine,action_site,task,checked_reference,first_reference,second_reference,vehicle_reference,arg3,arg4,arg5',...rows.map(r=>r.join(','))].join('\r\n')+'\r\n');
 console.log(q("select count(*) n,count(arg3) a,count(arg4) b,sum(checked_ref=first_ref) same,sum(arg3='18' and arg4='0') pairs from escape_patterns"));
}catch(e){db.exec('rollback');throw e}finally{db.close()}
