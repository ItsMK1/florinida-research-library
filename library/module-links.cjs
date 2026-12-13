process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:false}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;const {execFileSync}=require('child_process');function metaOnly(path){let d=execFileSync(process.env.VICE,['cat',process.env.GAME+'/'+path,'--names',process.env.VOC],{windowsHide:true,maxBuffer:8000000,stdio:['ignore','pipe','pipe']});return {signature:d.subarray(0,4).toString('hex'),version:d.readUInt32LE(4),length:d.length}}
const assert=require('node:assert/strict');
const q=s=>db.prepare(s).all().map(e=>Object.values(e));
const prog=new Map(q("select id,name from program_names"));
const all=q("select id from programs").flat(),positions=new Map(),data=[];
for(const id of all){
 const str=loadFile('all-routines/script_code/'+id+'.txt');
 let caller=null;
 const funcs=new Set();positions.set(id,funcs);
 for(const m of str.matchAll(/^function 0x([a-f0-9]+)|^[ \t]*([a-f0-9]+)[ \t]+[a-f0-9]+ [a-f0-9]+[ \t]+call ([a-f0-9]+):0x([a-f0-9]+)/gm)){
  if(m[1]){caller=m[1];funcs.add(caller);continue}
  assert(caller);data.push([id,caller,m[2],m[3],m[4]]);
 }
}
const stats=new Map(),issues=[];
for(let row of data){
 const [id,caller,site,target,callee]=row;
 if(!positions.get(target)?.has(callee)){issues.push(row);continue}
 stats.set(target,1+(stats.get(target)||0));
}

assert.equal(issues.length,0);assert.equal(data.length,274782);
db.exec("begin;drop table if exists module_links;create table module_links(program text,caller text,site text,target text,callee text,primary key(program,site));delete from catalog where kind='module';delete from coverage where dataset='module_links'");
try{
 const insert=db.prepare('insert into module_links values(?,?,?,?,?)');
 for(const row of data)insert.run(...row);
 db.exec('create index ml_target on module_links(target,callee);create index ml_caller on module_links(program,caller)');
 const idx=db.prepare("insert into catalog values('module',?,?)");
 const tag=p=>(prog.get(p)||'unnamed')+' '+p;
 const bindings=q("select target,callee,count(*) qty,count(distinct program) programs from module_links group by target,callee");
 const native=new Map();
 for(const [p,r,n] of q("select distinct r.program,r.routine,n.name from routine_calls r join natives n using(rva) where r.program in(select distinct target from module_links)")){
   const k=p+'@'+r;if(!native.has(k))native.set(k,[]);native.get(k).push(n);
 }
 const csv=['target,module_name,callee,call_sites,calling_programs,direct_natives'];
 for(const [p,r,qty,programs] of bindings){
   const ref=p+'@'+r,ns=native.get(ref)||[];
   const selected=ns.filter(n=>/TASK_HANDS_UP|TASK_ARREST_PED|CUFF_PED|IS_PED_CUFFED|TASK_VEHICLE_(MISSION|FOLLOW|CHASE)|TASK_FLEE_|TASK_FOLLOW_TO_OFFSET|TASK_CARRIABLE|SET_DRIVE_TASK|SET_DRIVER_|GET_SCRIPT_TASK_STATUS/.test(n));
   if(selected.length||ns.length===1)idx.run(ref,tag(p)+' · '+qty+' call sites · '+programs+' programs · direct references '+(selected.length?selected:ns).join(' / '));
   csv.push([p,prog.get(p)||'',r,qty,programs,ns.join(' / ')].join(','));
 }
 for(const [target,qty] of stats)idx.run(target,'Module '+tag(target)+' · '+qty+' cross-module calls · '+bindings.filter(b=>b[0]===target).length+' referenced routines');
 db.prepare("insert into coverage values('module_links',?,'All explicit module-qualified calls resolved to a destination routine boundary')").run(data.length);
 db.exec('commit');
 fs.writeFileSync(__dirname+'/Shared-routines.csv',csv.join('\r\n')+'\r\n');
 out(stats.size,bindings.length,q("select count(*) from catalog where kind='module'"),q("select count(distinct program) from module_links"));
}catch(e){db.exec('rollback');throw e}finally{db.close()}
