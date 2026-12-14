// Rebuild static operand links using the private decoded listings.
const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true});
const focus=['44fd680','4bc6130','4466ee0'];
const lookup=db.prepare('SELECT site,routine,rva,argc,results FROM routine_calls WHERE program=?');
const output=['program,routine,site,rva,pattern,key,slot,field,peer_routine,peer_site,peer_rva,consumer_site,consumer_rva'];
const literal=t=>t?.match(/^const\.u32 0x([0-9a-f]+)$/)?.[1]||'';
const field=(t,verb)=>t?.startsWith(verb+'fld.')&&t.match(/^(?:ld|st)fld(?:\.this)?\.u32(?:\.w)? \+0x([a-f0-9]+)$/)?.[1]||'';
const local=t=>t?.match(/^ldloc(?:\.s |\.)(\d+)$/)?.[1];
const peers=new Set(db.prepare("SELECT rva FROM natives WHERE confidence='corroborated' AND (name LIKE 'IS_PED_%' OR name LIKE 'SET_PED_%' OR name LIKE 'GET_PED_%' OR name='SET_BLOCKING_OF_NON_TEMPORARY_EVENTS')").all().map(x=>x.rva));
for(const {program:id} of db.prepare("SELECT DISTINCT program FROM routine_calls WHERE rva IN ('44fd680','4bc6130','4466ee0') ORDER BY program").all()){
 const index=new Map(lookup.all(id).map(x=>[x.site,x]));
 const text=fs.readFileSync('../Lab/bench/all-routines/script_code/'+id+'.txt','utf8');
 const targets=[],pairs=new Map();
 for(const fn of text.split(/^function 0x/m).slice(1)){
  if(!/native 0x(44fd680|4507d60|4bc6130|4bc9180|4466ee0|4467430) /.test(fn))continue;
  const routine=fn.match(/^\w+/)[0],code=[];
  for(const m of fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)){
   const site=m[1],op=m[3].slice(32).trim(),c=index.get(site);
   if(c){assert.equal(c.routine,routine);assert.equal(op,'native 0x'+c.rva+' args='+c.argc+' results='+c.results)}
   code.push({site,op,...c});
  }
  for(let i=0;i<code.length;i++){
   const {rva:v,site}=code[i];if(!v)continue;
   const t=n=>code[i+n]?.op||'',call=n=>code[i+n]?.rva;
   const block=n=>t(-2)==='initblk size=0x'+n&&local(t(-1))!==undefined&&t(-3)==='ldloca.s '+local(t(-1));
   let pattern='other',key='',slot='',offset='',join='',consumer;
   if(v==='44fd680'||v==='4507d60'){
    if(t(-5)==='initobj.stk slots=1 args=2'&&t(-1)==='stptr.u32 +0x0'&&/^const\.[0-7]$/.test(t(-7))&&literal(t(-6))){
     pattern='slot_reason';key=literal(t(-6));slot=t(-7).slice(-1);join='state:'+slot+':'+key;
    }else if(v==='44fd680'&&t(-6)==='ldarg.0'&&field(t(-5),'ld')&&t(-4)==='const.0'&&t(-3)==='ldarg.0'&&/^callvirt\.s .* args=1$/.test(t(-2))&&t(-1)==='ldval.u32 slots=5 +0x10'&&t(1)==='ldarg.0'&&t(2)==='const.0'&&field(t(3),'st')===field(t(-5),'ld')){
     pattern='field_zeroed';offset=field(t(-5),'ld');slot='0';
    }
   }else if(v==='4bc6130'){
    if(block(2)&&t(-4)==='const.2'&&literal(t(-5))){pattern='preset';key=literal(t(-5));slot='2'}
    offset=field(t(1),'st');if(offset)join='field:'+offset;
   }else if(v==='4bc9180'){
    offset=field(t(-1),'ld');if(offset)join='field:'+offset;
   }else if(v==='4466ee0'){
    if(block(7)&&literal(t(-4))&&literal(t(-5))){pattern='tag_scope';key=literal(t(-5));slot=literal(t(-4));join='tag:'+key}
   }else if(v==='4467430'&&literal(t(-1))){
    for(let n=1;n<=4;n++){
     if(call(n)){
      if(peers.has(call(n))&&code[i+n].argc===code[i].results+n-1){consumer=code[i+n];join='tag:'+literal(t(-1))}
      break;
     }
     if(!/^const\.(?:\d|u8 |u32 |bit )/.test(t(n)))break;
    }
   }
   if(focus.includes(v))targets.push({row:[id,routine,site,v,pattern,key,slot,offset],join});
   else if(join){
    if(!pairs.has(join))pairs.set(join,[]);
    pairs.get(join).push([routine,site,v,consumer?.site,consumer?.rva]);
   }
  }
 }
 for(const {row,join} of targets){
  const choices=pairs.get(join)||[],match=choices.find(x=>x[0]===row[1])||choices[0];
  output.push(row.concat(match||['','','','','']).join(','));
 }
}
assert.equal(output.length,1457);
fs.writeFileSync('Native-request-sites.csv',output.join('\r\n')+'\r\n');
db.close();
