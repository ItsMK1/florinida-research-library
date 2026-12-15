// Local-only pass. Store derived site classifications, never script listings.
const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true});
const res=new DatabaseSync('Resources.sqlite',{readOnly:true});
const tables=new Set(res.prepare("SELECT joaat FROM files WHERE kind='zldbmt' AND path LIKE '%/american_%'").all().map(r=>r.joaat));
assert.equal(tables.size,2347);
const rows=[],statics=new Set(),reads=[];
const goal='3c04220',off='3c06ea0',text='44cb470',take='4bf9c50',reg='4bf79f0';
const scope=[goal,off,text,take,reg],calls=db.prepare('SELECT * FROM routine_calls WHERE rva IN (?,?,?,?,?) ORDER BY program,site').all(...scope);
function local(op,kind){
 const m=op?.match(/^(ldloc|stloc)(?:\.s |\.)(\d+)$/);
 return m&&m[1]===kind?+m[2]:-1;
}
// Match a one-slot construction with no unrelated opcode between the literal and store.
function literal(pre,rva){
 const i=pre.lastIndexOf('initobj.stk slots=1 args=2');
 const key=pre[i-1]?.match(/^const\.u32 0x([a-f0-9]+)$/)?.[1];
 if(!key)return '';
 const tail=pre.slice(i+1);
 if(tail[0]!=='stptr.u32 +0x0'){
  const [a,b,c]=tail.splice(0,3),src=local(a,'stloc'),dst=local(b,'stloc');
  if(src<0)return '';
  if(/^stloc\.peek \d+$/.test(b)){
   if(local(c,'ldloc')!==src||+b.split(' ')[1]===src)return '';
  }else if(dst<0||src!==dst+1||c!=='ldloc.vec '+dst+' count=2')return '';
 }
 if(tail.shift()!=='stptr.u32 +0x0')return '';
 if(rva===reg){
  // Registration has a second input. Keep this as proximity evidence only.
  if(!tail.length||tail.length>9||tail.some(t=>!/^(ldloc\.|ldarg\.|ldfld\.|ldsfld\.|stloc\.|br\.(?:nz|z)64 |jmp\.s )/.test(t)))return '';
 }else if(tail.length&&!(rva===take&&tail.length===1&&/^stloc\.peek \d+$/.test(tail[0])))return '';
 return key.padStart(8,'0');
}
for(const [id,sites] of Object.entries(Object.groupBy(calls,r=>r.program))){
 const expected=new Map(sites.map(x=>[x.site,x]));
 const listing=fs.readFileSync('../Lab/bench/all-routines/script_code/'+id+'.txt','utf8');
 for(const fn of listing.split(/^function 0x/m).slice(1)){
  if(!/native 0x(3c04220|3c06ea0|44cb470|4bf9c50|4bf79f0) /.test(fn))continue;
  const routine=fn.match(/^\w+/)[0],ops=[...fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)].map(m=>({site:m[1],text:m[3].slice(32).trim()}));
  for(let j=0;j<ops.length;j++){
   const {site,text:op}=ops[j],call=expected.get(site);
   if(!call)continue;
   const {rva,argc,results}=call;
   assert.equal(op,'native 0x'+rva+' args='+argc+' results='+results);
   assert.equal(call.routine,routine);expected.delete(site);
   const before=ops.slice(Math.max(0,j-16),j).map(x=>x.text),next=ops[j+1]?.text||'',then=ops[j+2]?.text||'';
   let key='',result='',offset='';
   if(rva===off){
    const m=before.at(-2)?.match(/^ldsflda(?:\.w)? 0x([a-f0-9]+)$/);
    if(m&&before.at(-1)==='ldptr.u32 +0x0')reads.push([id,routine,site,rva,'','static_read32',m[1]]);
    continue;
   }
   if(rva===goal){
    const m=next.match(/^stsfld\.blk(?:\.w)? 0x([a-f0-9]+)$/);
    if(m){offset=m[1];statics.add(id+'@'+offset)}
    result=next==='pop'?'discard':/^stfld\.u32/.test(next)?'field32':m?'static_store':/^stloc\./.test(next)?'local':/^st(ptr|ind)\./.test(next)?'indirect':/^callvirt/.test(next)?'virtual_call':'other';
   }else{
    key=literal(before,rva);
    if(rva===reg)result='registration';
    if(rva===text)result=next==='pop'?'discard':next==='box.bi'?'box':next==='ret.1'?'return':/^br\.(nz|z)32 /.test(next)?'test32':'other';
    if(rva===take)result=/^stloc\.peek /.test(next)&&/^br\.(nz|z)64 /.test(then)?'test64':/^stfld\.ref/.test(next)?'field_ref':next==='stelem.ref'?'array_ref':/^stloc\./.test(next)?'local':/^callvirt/.test(next)?'virtual_call':'other';
   }
   assert.notEqual(result,'other');rows.push([id,routine,site,rva,key,result,offset]);
  }
 }
 assert.equal(expected.size,0);
}
rows.push(...reads.filter(r=>statics.has(r[0]+'@'+r[6])));
const regs=new Set(rows.filter(r=>r[3]===reg&&r[4]).map(r=>r[4]));
for(const row of rows)row.push(!row[4]?'':row[3]===text&&tables.has(row[4])?'text_table':row[3]===take&&regs.has(row[4])?'registration_key':'');
rows.sort((a,b)=>a[0].localeCompare(b[0])||parseInt(a[2],16)-parseInt(b[2],16));
for(const rva of scope){
 const list=rows.filter(r=>r[3]===rva);
 console.log(rva,list.length,list.filter(r=>r[4]).length,list.filter(r=>r[7]).length,new Set(list.filter(r=>r[7]).map(r=>r[4])).size,Object.entries(Object.groupBy(list,r=>r[5])).map(([k,v])=>[k,v.length]));
}
const exportText=['program,routine,site,rva,constructed_key,use_kind,static_offset,key_match',...rows.map(r=>r.join(','))].join('\n')+'\n';
console.log(require('node:crypto').createHash('sha256').update(exportText).digest('hex'));
fs.writeFileSync('Native-signature-sites.csv',exportText.replaceAll('\n','\r\n'));
db.close();res.close();
