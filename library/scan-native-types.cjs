// Static type references near three native IDs. No runtime tracing.
const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true});
const deps=db.prepare('SELECT target,first_type,end_type FROM script_imports WHERE program=?');
const calls=db.prepare('SELECT routine,site,rva FROM routine_calls WHERE program=?');
const records=['program,routine,site,rva,type_site,encoded_hex,owner,local_index,slot,byte_stores,other_native_calls,pop'];
for(const {program} of db.prepare("SELECT DISTINCT program FROM routine_calls WHERE rva IN ('446a360','3c04220','3c06ea0') ORDER BY program").all()){
 const imports=deps.all(program),index=new Map(calls.all(program).map(x=>[x.site,x]));
 const body=fs.readFileSync('../Lab/bench/all-routines/script_code/'+program+'.txt','utf8');
 for(const fn of body.split(/^function 0x/m).slice(1)){
  if(!/native 0x(446a360|3c04220|3c06ea0) /.test(fn))continue;
  const routine=fn.match(/^\w+/)[0],ops=[];
  for(const m of fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)){
   ops.push({site:m[1],op:m[3].slice(32).trim()});
  }
  for(let i=0;i<ops.length;i++){
   const {op,site}=ops[i],v=op.match(/^native 0x(446a360|3c04220|3c06ea0) /)?.[1];if(!v)continue;
   const call=index.get(site);assert.equal(call.routine,routine);assert.equal(call.rva,v);
   const flags=v==='446a360';
   let k;
   if(flags){
    k=i-1;
    while(k>=0&&!ops[k].op.startsWith('newobj type='))k--;
    assert(k>=0);
   }else{
    k=i-12;
    if(k<1||ops[k-1].op!=='native 0x4468ff0 args=0 results=1'||ops[k+1].op!=='const.u32 0x6bf475d4')continue;
    if(!/^callvirt\.s type=0x\w+ slot=\d+ args=2$/.test(ops[k].op))continue;
    if(![2,7].every(n=>ops[k+n].op==='initobj.stk slots=1 args=2'&&ops[k+n+4].op==='stptr.u32 +0x0'))continue;
   }
   const m=ops[k].op.match(/type=0x(\w+)(?: slot=(\d+))? args=/);assert(m);
   const number=parseInt(m[1],16),dep=imports.find(d=>d.first_type<=number&&d.end_type>number);
   const gap=ops.slice(k+1,i);
   const fields=gap.flatMap(x=>x.op.match(/^stfld\.u8 \+0x(\w+)$/)?.[1]||[]);
   records.push([program,routine,site,v,ops[k].site,m[1],dep?.target||program,number-(dep?.first_type||0),m[2]||'',fields.join(' '),gap.filter(x=>x.op.startsWith('native ')).length,ops[i+1]?.op==='pop'?1:0].join(','));
  }
 }
}
fs.writeFileSync('Native-type-sites.csv',records.join('\r\n')+'\r\n');db.close();
