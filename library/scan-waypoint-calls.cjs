// Read the private, audited script listings. Export only call references and operand evidence.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true}),res=new DatabaseSync('Resources.sqlite',{readOnly:true});
const ids=new Set(res.prepare("SELECT joaat FROM files WHERE path LIKE '%/def54bf3d89232a1.rpf/%.zmt'").all().map(r=>r.joaat));
assert.equal(ids.size,3855);
const targets={'4a8d750':'request','4a83bf0':'loaded','4a8d380':'remove','4a95de0':'vehicle_candidate'};
const root='../Lab/bench/all-routines/script_code/';
function ops(fn){
 const result=[];
 for(const m of fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm))result.push({site:m[1],text:m[3].slice(32).trim()});
 return result;
}
const helper=fs.readFileSync(root+'48391b87.txt','utf8').split(/^function 0x/m);
assert.deepEqual(ops(helper.find(x=>x.startsWith('2b015\n')||x.startsWith('2b015\r'))).map(x=>x.text),['enter args=2 locals=0','ldarg.vec 0 count=2','stptr.u32 +0x0','ret']);
assert.deepEqual(ops(helper.find(x=>x.startsWith('2b042\n')||x.startsWith('2b042\r'))).map(x=>x.text),['enter args=1 locals=0','ldarg.0','initobj.stk slots=1 args=2','stptr.u32 +0x0','ret.1']);
const loc=(s,op)=>Number(s?.match(new RegExp('^'+op+'(?:[.]s |[.])([0-9]+)$'))?.[1]);
assert.equal(loc('stloc.s 18','stloc'),18);assert.equal(loc('ldloc.2','ldloc'),2);assert(Number.isNaN(loc('stloc.peek 4','stloc')));
function wrap(a){
 if(a[0]==='call 48391b87:0x2b042')return ['conversion',1];
 if(a[0]!=='initobj.stk slots=1 args=2')return;
 if(a[1]==='stptr.u32 +0x0')return ['direct',2];
 if(a[1]==='call 48391b87:0x2b015')return ['helper',2];
 const n=loc(a[1],'stloc');
 if(!Number.isInteger(n)||a[4]!=='stptr.u32 +0x0')return;
 if(loc(a[2],'stloc')===n-1&&a[3]==='ldloc.vec '+(n-1)+' count=2')return ['pair',5];
 if(a[2]==='stloc.peek '+(n-1)&&loc(a[3],'ldloc')===n)return ['saved',5];
}
// Require a straight-line construction of exactly 19 trailing cells. Ignore branches and nontrivial expressions.
function tail(a){
 let count=0;
 for(let i=0;i<a.length;i++){
  const s=a[i];
  if(/^const\.(?:u32|u8)x4$/.test(s))count+=4;
  else if(/^const\.(?:\d+|u8 0x\w+|u32 0x\w+)$/.test(s)||/^ld(?:loc|arg)\.(?:\d+|s \d+)$/.test(s)||/^ldfld\.this\.u32 \+0x\w+$/.test(s))count++;
  else if(s.startsWith('ldloca.s ')&&a[i+1]==='initblk size=0x18'&&a[i+2]==='ldloc.vec '+s.split(' ')[1]+' count=3'){count+=3;i+=2}
  else return false;
 }
 return count===19&&a.at(-1)==='const.u32 0xbf800000';
}
const targetsSQL=Object.keys(targets).map(x=>"'"+x+"'").join(',');
const expected=new Map(db.prepare('SELECT * FROM routine_calls WHERE rva IN ('+targetsSQL+')').all().map(x=>[x.program+'@'+x.site,x]));
const result=['program,routine,site,rva,role,route_id,literal_site,construction,vehicle_lookup'],counts={};
for(const p of [...new Set([...expected.values()].map(x=>x.program))].sort()){
 const text=fs.readFileSync(root+p+'.txt','utf8');
 for(const fn of text.split(/^function 0x/m).slice(1)){
  if(!/native 0x(4a8d750|4a83bf0|4a8d380|4a95de0) /.test(fn))continue;
  const routine=fn.match(/^\w+/)[0],code=ops(fn);
  for(let i=0;i<code.length;i++){
   const c=code[i],rv=c.text.match(/^native 0x(\w+) /)?.[1],role=targets[rv];
   if(!role)continue;
   const e=expected.get(p+'@'+c.site);
   assert.equal(e.routine,routine);assert.equal(e.rva,rv);assert.equal(c.text,'native 0x'+rv+' args='+e.argc+' results='+e.results);expected.delete(p+'@'+c.site);
   let match=['','','',''];
   const vehicle=rv==='4a95de0';
   for(let j=i-1;j>=Math.max(0,i-(vehicle?32:6));j--){
    const literal=code[j].text.match(/^const\.u32 0x(\w+)$/)?.[1]?.padStart(8,'0');
    if(!literal||!ids.has(literal))continue;
    const a=code.slice(j+1,i).map(x=>x.text),w=wrap(a);
    if(!w)continue;
    if(vehicle?!tail(a.slice(w[1])):w[1]!==a.length)continue;
    const lookup=vehicle&&code[j-1]?.text==='native 0x4467b80 args=1 results=2'?code[j-1].site:'';
    assert(!match[0]);match=[literal,code[j].site,w[0],lookup];
   }
   const item=counts[role]??={all:0,linked:0,vehicle:0};
   item.all++;if(match[0])item.linked++;if(match[3])item.vehicle++;
   result.push([p,routine,c.site,rv,role,...match].join(','));
  }
 }
}
assert.equal(expected.size,0);
const choices=['program,route_id,branch_routine,literal_site,join_site,store_site,request_site,candidate_call_site,return_routine,return_literal_site'];
const routines=fs.readFileSync(root+'28497506.txt','utf8').split(/^function 0x/m);
const choice=ops(routines.find(x=>x.startsWith('5add\n')||x.startsWith('5add\r'))),returns=ops(routines.find(x=>x.startsWith('a259\n')||x.startsWith('a259\r')));
const at=s=>choice.findIndex(x=>x.site===s);
assert.deepEqual(choice.slice(at('005cd6'),at('005cea')+1).map(x=>x.text),['stloc.peek 12','stfld.u32.w +0x270','ldarg.0','ldfld.u32.w +0x270','initobj.stk slots=1 args=2','stptr.u32 +0x0','native 0x4a8d750 args=1 results=0']);
const pos=at('005daa');
assert.equal(choice[pos].text,'native 0x4a95de0 args=24 results=0');
const read=choice.slice(0,pos).findLastIndex(x=>x.text==='ldfld.u32.w +0x270');
assert(read>at('005cea')&&choice[read-1].text==='ldarg.0');assert(tail(choice.slice(read+3,pos).map(x=>x.text)));
for(let j=0;j<choice.length;j++){
 const key=choice[j].text.match(/^const\.u32 0x(\w+)$/)?.[1].padStart(8,'0');
 if(!ids.has(key))continue;
 assert.equal(wrap(choice.slice(j+1,j+3).map(x=>x.text))[0],'direct');
 assert(/^jmp(?:\.s)? 0x5cd6$/.test(choice[j+3].text));
 const j2=returns.findIndex(x=>x.text===choice[j].text);assert(j2>0);
 assert.equal(wrap(returns.slice(j2+1,j2+3).map(x=>x.text))[0],'direct');
 assert.equal(returns[j2+3].text,'ret.1');
 choices.push(['28497506',key,'5add',choice[j].site,'005cd6','005cd9','005cea','005daa','a259',returns[j2].site].join(','));
}
assert.equal(choices.length,12);fs.writeFileSync('Waypoint-choices.csv',choices.join('\r\n')+'\r\n');

fs.writeFileSync('Waypoint-calls.csv',result.join('\r\n')+'\r\n');console.log(counts);db.close();res.close();
