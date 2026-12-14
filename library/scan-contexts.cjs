// Derived site metadata only. Source listings are local and read-only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const roles={'3c04220':'activate','3c06ea0':'deactivate','3c10460':'register','3c12c20':'current','3c10b60':'remove','3c070e0':'delete','3c04490':'add'};
const loc=(s,op)=>Number(s?.match(new RegExp('^'+op+'(?:[.]s |[.])([0-9]+)$'))?.[1]);
function wrapped(a){
 const n=loc(a[1],'stloc');
 return a[0]==='initobj.stk slots=1 args=2'&&n>=1&&a[4]==='stptr.u32 +0x0'&&
 ((loc(a[2],'stloc')===n-1&&a[3]==='ldloc.vec '+(n-1)+' count=2')||
 (a[2]==='stloc.peek '+(n-1)&&loc(a[3],'ldloc')===n));
}
function take(a){
 const literal=s=>s?.match(/^const\.u32 0x([a-f0-9]+)$/)?.[1]?.padStart(8,'0');
 if(literal(a.at(-1)))return [literal(a.at(-1)),'direct',1];
 if(literal(a.at(-11))&&wrapped(a.slice(-10))&&wrapped(a.slice(-5)))return [literal(a.at(-11)),'wrapped',11];
 return ['','',0];
}
function decode(a,role,program){
 let pair=['',''],flag='',left=['',''],right=['',''];
 if(role==='register'){
  for(let i=1;i>=0;i--){
   if(a.at(-1)!=='newobj.eng')return ['','','','','','',''];
   const direct=a.at(-2)?.match(/^ldftn (?:([0-9a-f]{8}):)?0x([0-9a-f]+)$/),virtual=a.at(-2)?.match(/^ldvirtftn type=0x(\w+) slot=(\d+)$/);
   const receiver=a.at(-3);
   if(!/^ld(?:(?:arg|loc)\.(?:\d+|s \d+)|fld\.this\.u64 \+0x\w+)$/.test(receiver))return ['','','','','','',''];
   if(direct)pair[i]=(direct[1]||program)+':'+direct[2];
   else if(virtual&&a.at(-4)===receiver)pair[i]='virtual:'+virtual[1]+':'+virtual[2];
   else return ['','','','','','',''];
   a=a.slice(0,virtual?-4:-3);
  }
 }
 if(role==='add'){
  if(!/^const\.[012]$/.test(a.at(-1)))return ['','','','','','',''];
  flag=a.at(-1).at(-1);a=a.slice(0,-1);
 }
 if(role==='add'||role==='remove'){
  right=take(a);
  if(right[2])left=take(a.slice(0,-right[2]));
 }else left=take(a);
 return [left[0],left[1],right[0],right[1],flag,...pair];
}
const columns='program routine site rva role key_a form_a key_b form_b mode callback_a callback_b'.split(' ');
function scan(db){
 const dir=path.join(__dirname,'../Lab/bench/all-routines/script_code');
 const match=new RegExp('native 0x('+Object.keys(roles).join('|')+') '),out=[];
 for(const {id} of db.prepare('SELECT id FROM programs ORDER BY id').iterate()){
  const txt=fs.readFileSync(path.join(dir,id+'.txt'),'utf8');
  if(!match.test(txt))continue;
  for(const fn of txt.split(/^function 0x/m).slice(1)){
   if(!match.test(fn))continue;
   const routine=fn.match(/^\w+/)[0],ops=[];
   for(const m of fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)){
    const op=m[3].slice(32).trim(),rva=op.match(/^native 0x(\w+) /)?.[1];
    if(Object.hasOwn(roles,rva)){
     const role=roles[rva];
     out.push([id,routine,m[1],rva,role,...decode(ops.slice(-32),role,id)]);
    }
    ops.push(op);
   }
  }
 }
 return out.sort((a,b)=>a[0].localeCompare(b[0])||a[2].localeCompare(b[2]));
}
function test(){
 const w=['initobj.stk slots=1 args=2','stloc.4','stloc.3','ldloc.vec 3 count=2','stptr.u32 +0x0'];
 const ok=['const.u32 0x1234',...w,...w];
 assert.deepEqual(take(ok),['00001234','wrapped',11]);
 assert(!take(ok.with(3,'stloc.1'))[0]);
 assert(!take(ok.with(4,'ldloc.vec 1 count=2'))[0]);
 assert(!take([...ok,'ldarg.0'])[0]);
 assert(!decode([...ok,'select.u8'],'add')[2]);
 assert(!decode([...ok,'ldarg.0','ldftn 0x2','newobj.eng'],'register','test')[0]);
}
module.exports={columns,roles,scan,test};
