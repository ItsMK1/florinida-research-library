// Read-only listing analysis. Keep routine identities and derived relationships only.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const handlers=["4504ea0","4504f60","4504f00","4504fc0","4504c50","4504d00","4504bf0","450a7d0","450a830","450a890","450a6d0","450a8f0","450a610"];
const scope="SELECT * FROM routine_calls WHERE rva IN ("+handlers.map(h=>"'"+h+"'").join(',')+") ORDER BY program,site";
const check='4503000';
const local=(s,op)=>Number(s?.match(new RegExp('^'+op+'(?:[.]s |[.])([0-9]+)$'))?.[1]);
function ops(fn){
 const a=[...fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)].map(m=>({s:m[1],t:m[3].slice(32).trim()}));
 const jumps=new Set(a.flatMap(x=>{const m=x.t.match(/^(?:br\.|jmp)\S* 0x([a-f0-9]+)$/);return m?[parseInt(m[1],16)]:[]}));
 for(const x of a)x.target=jumps.has(parseInt(x.s,16));
 return a;
}
function field(a,i){
 const m=a[i]?.t.match(/^ldfld\.(this\.)?u32(?:\.w)? \+0x([a-f0-9]+)$/);
 if(!m||(!m[1]&&(a[i-1]?.t!=='ldarg.0'||a[i].target)))return '';
 return m[2];
}
function binding(a,i){
 let end=i-1,via='inline';
 if(a[i].target)return;
 const reload=a[end].t.match(/^ldfld\.(this\.)?u64(?:\.w)? \+0x([a-f0-9]+)$/);
 if(reload){
  if(!reload[1]&&a[end-1]?.t!=='ldarg.0')return;
  let k=end-1;
  while(k>=4&&k>=end-12&&/^(?:ldarg\.|ldloc\.|ldfld\.|const\.|ldelem\.)/.test(a[k].t))k--;
  if(k<4||!/^stfld\.ref(?:\.w)? /.test(a[k].t)||!a[k].t.endsWith(' +0x'+reload[2])||
   a[k-1].t!=='newobj.eng'||!/^ld(?:arg|loc)\./.test(a[k-3].t)||a[k-4].t!=='ldarg.0'||a.slice(k-3,i).some(x=>x.target))return;
  end=k-1;via='field';
 }else if(a[end].t!=='newobj.eng'){
  const n=local(a[end].t,'ldloc');
  if(!Number.isInteger(n))return;
  let k=end-1;
  for(;k>=0&&k>=i-48;k--){
   if(a[k+1].target)return;
   const t=a[k].t;
   if(local(t,'stloc')===n)break;
   if(/^(?:br\.|jmp|ret|throw|switch|leave|stloc|ldloca|enter)/.test(t))return;
  }
  if(k<3||k<i-48||a[k].target||a[k-1].t!=='newobj.eng')return;
  end=k-1;via='saved';
 }
 if(end<2||a[end].target||a[end-1].target)return;
 const direct=a[end-1].t.match(/^ldftn 0x([a-f0-9]+)$/),virtual=a[end-1].t.match(/^ldvirtftn type=0x([a-f0-9]+) slot=(\d+)$/);
 if(!direct&&!virtual)return;
 const self=a[end-2].t==='ldarg.0';
 return {via,site:a[end-1].s,callee:direct?.[1]||'',type:virtual?parseInt(virtual[1],16):'',slot:virtual?+virtual[2]:'',self:self?1:0,
  offset:via==='inline'&&self&&!a[end-2].target?field(a,end-3):'',index:end-3};
}
function earlier(a,i,offset){
 // Require a single block and a recognizable destination receiver on arg0.
 for(let j=i-1;j>=4;j--){
  if(a[j+1].target||/^(?:br\.|jmp|ret|throw|switch|leave|starg)/.test(a[j].t))break;
  if(!a[j].t.match(/^stfld\.u32(?:\.w)? \+0x([a-f0-9]+)$/))continue;
  if(!a[j].t.endsWith(' +0x'+offset))continue;
  if(!/^native 0x(?:44fbfc0|4500eb0|4500f10) args=2 results=1$/.test(a[j-1].t)||!a[j-2].t.startsWith('const.u32 '))break;
  let k=j-3;
  if(/^ldfld\.u32(?:\.w)? /.test(a[k].t)&&a[k-1].t==='ldarg.0')k--;
  else if(!/^(?:ldfld\.this\.u32 |ldloc\.(?:\d+|s \d+)$|ldsfld\.blk)/.test(a[k].t))break;
  if(a[k-1]?.t==='ldarg.0'&&!a.slice(k,j+1).some(x=>x.target))return a[j-1].s;
  break;
 }
 return '';
}
function scan(db){
 const out=[],pairs=[],actions=new Map(db.prepare('SELECT * FROM interaction_calls').all().map(r=>[r.program+'@'+r.site,r]));
 const slots=db.prepare('SELECT slots FROM script_slots WHERE program=? AND local_index=?');
 for(const [id,rows] of Object.entries(Object.groupBy(db.prepare(scope).all(),x=>x.program)).sort(([a],[b])=>a.localeCompare(b))){
  const raw=fs.readFileSync(path.join(__dirname,'../Lab/bench/all-routines/script_code',id+'.txt'),'utf8');
  const fns=new Map(raw.split(/^function 0x/m).slice(1).map(fn=>[fn.match(/^\w+/)[0],fn])),cache=new Map();
  const get=key=>{if(!cache.has(key))cache.set(key,ops(fns.get(key)));return cache.get(key)};
  for(const {routine,site,rva} of rows){
   const a=get(routine),i=a.findIndex(x=>x.s===site);
   assert.equal(a[i].t,'native 0x'+rva+' args=2 results=0');
   const b=binding(a,i);
   if(!b){out.push([id,routine,site,rva,'untraced','','','','','','','','']);continue}
   if(b.type!==''){
    const tok=slots.get(id,b.type).slots.split(' ')[b.slot];
    assert.match(tok,/^[0-9a-f]+$/);b.callee=tok;
   }
   const source=b.offset?earlier(a,b.index,b.offset):'';
   const producer=source?actions.get(id+'@'+source):null;
   if(source)assert.equal(producer.routine,routine);
   out.push([id,routine,site,rva,b.via,b.site,b.callee,b.type,b.slot,b.self,b.offset,source,producer?.input_id||'']);
   if(!b.offset||b.type!=='')continue;
   const body=get(b.callee);
   for(let j=0;j<body.length;j++){
    if(body[j].t!=='native 0x'+check+' args=1 results=1'||body[j].target||field(body,j-1)!==b.offset)continue;
    const matches=[];
    for(let k=1;k<j;k++){
     const m=body[k].t.match(/^br\.eq32 0x([a-f0-9]+)$/);
     if(!m||field(body,k-1)!==b.offset||body[k+1]?.t!=='ret'||parseInt(body[k+2]?.s,16)!==parseInt(m[1],16))continue;
     const arg=k-(body[k-1].t.startsWith('ldfld.this.')?2:3);
     if(body[arg]?.t==='ldarg.1'&&!body.slice(arg+1,k+1).some(x=>x.target))matches.push(body[k].s);
    }
    pairs.push([id,site,b.callee,body[j].s,b.offset,matches.at(-1)||'']);
   }
  }
 }
 return {sites:out,checks:pairs};
}
module.exports={handlers,scope,scan};
