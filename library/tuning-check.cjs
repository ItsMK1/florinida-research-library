'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
function crosscheck(){
 const data=JSON.parse(read('Tuning.json')),members=read('Enum-members.csv').trim().split(/\r?\n/).slice(1).map(l=>l.split(','));
 const {rows,targets}=data;
 assert.equal(data.build,'1.0.2.1');assert.equal(targets.length,54);assert.equal(new Set(targets.map(t=>t.id)).size,54);
 assert.equal(new Set(rows.map(x=>JSON.stringify([x.id,x.struct,x.name]))).size,828);assert.equal(rows.length,828);
 assert.equal(rows.filter(x=>x.verified===true).length,805);
 for(const t of targets){
  assert.equal(Boolean(t.path),t.kind==='file');assert(data.inputs[t.source]);
  for(const r of rows.filter(x=>x.id===t.id)){
   Object.assign(r,t);r.definition='';r.member='';
   if(t.kind!=='enum'||!r.tableHash)continue;
   const id=r.tableHash.slice(2).toLowerCase(),group=members.filter(([def])=>def.startsWith(id+'.'));
   r.member=r.description.match(/JOAAT32 0x([a-f0-9]{8})/i)[1].toLowerCase();
   if(!group.length)continue;
   const found=group.filter(([,slot,h,v])=>h===r.member&&BigInt('0x'+v)===BigInt.asUintN(64,BigInt(r.value)));
   assert.equal(found.length,1,r.id+' '+r.name);r.definition=found[0][0];
  }
 }
 assert(rows.every(x=>x.domain));
 const matched=rows.filter(r=>r.definition);
 assert.equal(matched.length,91);assert.equal(matched.filter(x=>x.verified).length,79);
 for(const def of new Set(matched.map(r=>r.definition))){
  const a=matched.filter(r=>r.definition===def);
  assert.equal(new Set(a.map(x=>x.member)).size,members.filter(m=>m[0]===def).length);
 }
 const columns=['domain','id','kind','path','struct','tableHash','name','type','value','member','definition','verified','description','source'];
 const cell=s=>{s=String(s);if(/^[=@+\-]/.test(s)&&!/^-\d+(\.\d+)?$/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const csv=columns.join(',')+'\r\n'+rows.map(r=>columns.map(k=>cell(r[k])).join(',')).join('\r\n')+'\r\n';
 return {data,csv};
}
function verify(){
 const {csv,data}=crosscheck();
 assert.equal(read('Tuning.csv').replaceAll('\r\n','\n'),csv.replaceAll('\r\n','\n'));
 const html=read('Tuning.html').replaceAll('\r\n','\n');
 assert.deepEqual(JSON.parse(html.split('const records=')[1].split(';\nconst rootUrl=')[0]),data.rows);
 assert(read('Library.html').includes('href="Tuning.html"'));
 assert(read('Tuning.md').replaceAll('\r\n','\n').includes(data.license.replaceAll('\r\n','\n')));
}
module.exports={crosscheck,verify};
if(require.main===module)verify();
