// Story archive keys and internal layout IDs are separate namespaces.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const local=f=>path.join(__dirname,f),sha=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
const cols={layout_archive_literals:'program layout routine site opcode lane archive_key',layout_pairs:'program layout archive_key archive_hash program_with_both internal_sites archive_sites shared_routines evidence suffix layout_name'};
const csv=(table,rows)=>[cols[table].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
const output=table=>local(table==='layout_pairs'?'Story-layout-pairs.csv':'Story-archive-literals.csv');
function scan(db,res){
 const index=new Map(res.prepare("SELECT hash,joaat FROM files WHERE archive='pack/story000/story000_script.rpf' AND kind='zmt'").all().map(r=>[r.hash,r.joaat]));
 const lut=new Map(db.prepare('SELECT layout,hash FROM layout_files').all().map(r=>[index.get(r.hash),r.layout]));
 assert.equal(lut.size,2309);assert(!lut.has(undefined));
 const rows=[];
 for(const {id} of db.prepare('SELECT id FROM programs ORDER BY id').iterate()){
  const src=fs.readFileSync(path.join(__dirname,'../Lab/bench/all-routines/script_code',id+'.txt'),'utf8');
  let routine;
  for(const m of src.matchAll(/^function 0x([a-f0-9]+)|^[ \t]*([a-f0-9]+)[ \t]+(02e|032) ([a-f0-9]+)/gm)){
   if(m[1]){routine=m[1];continue}
   const op=m[3],bytes=Buffer.from(m[4],'hex');assert.equal(bytes.length,op==='02e'?4:16);
   for(let j=0;j<bytes.length/4;j++){
    const key=bytes.readUInt32LE(j*4).toString(16).padStart(8,'0');
    if(lut.has(key))rows.push([id,lut.get(key),routine,parseInt(m[2],16).toString(16),op,String(j),key]);
   }
  }
 }
 return rows;
}
let inv=x=>{let k=1;for(let i=0;i<5;i++)k=Math.imul(k,2-Math.imul(x,k));return k},c=inv(1025),d=inv(9),e=inv(32769);
const undo=k=>{k=Math.imul(k,e);k^=k>>>11;k^=k>>>22;return Math.imul(k,d)>>>0};
const rev=(h,b)=>{h^=h>>>6;h^=h>>>12;h^=h>>>24;return (Math.imul(h,c)-b)>>>0};

function withoutSuffix(key,s){
 let h=undo(parseInt(key,16));
 for(let j=s.length-1;j>=0;j--)h=rev(h,s.charCodeAt(j));
 return h.toString(16).padStart(8,'0');
}
function checkText(){
 const b=fs.readFileSync(local('../Lab/bench/text-identity/data.rpf/8410e9bb60b98d7e.rpf/0691181643bace08.zldbmt'));
 assert.equal(sha(b),'54785f705e58d312f0347cf289413e19ffb8f150e0791b9f4b3809d522cb6c06');
 const table=b.readUInt32LE(56)&0xfffffff,blocks=[],hits=[];
 for(let i=0;i<b.readUInt16LE(76);i++){
  const t=table+16*i;
  blocks.push({kind:b.readUInt32LE(t),start:b.readUInt32LE(t+8)&0xfffffff,length:b.readUInt32LE(t+4)});
 }
 const refs=blocks.find(x=>x.kind===0xa8478889),index=blocks.find(x=>x.kind===257);
 for(let at=index.start;at<index.start+index.length;at+=16){
  if(b.readUInt32LE(at)!==0x2b180578||b.readUInt32LE(at+4)||(b.readUInt32LE(at+8)&0xffffff)!==1)continue;
  const n=Number(b.readBigUInt64LE(at+8)>>24n);
  assert((n+1)*16<=refs.length);
  const ptr=Number(b.readBigUInt64LE(refs.start+n*16+8)),block=blocks[(ptr&0xfffff)-1];
  const lo=block.start+Math.floor(ptr/1048576),hi=b.indexOf(0,lo);
  assert(block.kind===16&&hi>=lo&&hi<block.start+block.length);hits.push(b.toString('utf8',lo,hi));
 }
 assert.deepEqual(hits,['Fleeca - Ocean Beach']);
}
function fleeca(db,privateScan){
 const modules=new Map(db.prepare('SELECT id,metadata FROM programs').all().map(r=>[r.id,JSON.parse(r.metadata).modules]));
 const candidates=[];
 for(const {program,local_index,slots} of db.prepare('SELECT * FROM script_slots ORDER BY program,local_index').iterate()){
  const tokens=slots.split(' ');if(tokens.length!==77)continue;
  const imports=new Set();
  tokens.forEach((token,j)=>{
   if(!token.includes(':'))return;
   const [m,fn]=token.split(':');imports.add([j,modules.get(program)[+m],fn].join('/'));
  });
  candidates.push({program,local_index,tokens,imports});
 }
 assert.equal(candidates.length,12);
 const input=candidates.find(x=>x.program==='57612abc');
 assert.equal(input.local_index,3);assert.equal(input.imports.size,60);
 const related=candidates.filter(x=>x!==input&&[...x.imports].filter(k=>input.imports.has(k)).length===59);
 assert.deepEqual(related.map(r=>r.program).sort(),['20f3cf59','579326b5','65ae2ca7','8dfa0ed6','df4ef86f']);
 assert.deepEqual(input.tokens.slice(71,73),['21d','239']);
 if(privateScan){
  checkText();
  const src=fs.readFileSync(local('../Lab/bench/all-routines/script_code/57612abc.txt'),'utf8');
  const fns=new Map(src.split(/^function 0x/m).slice(1).map(s=>[s.match(/^\w+/)[0],[...s.matchAll(/^ +[0-9a-f]+ +[0-9a-f]{3} ([^\r\n]*)/gm)].map(m=>m[1].slice(32).trim())]));
  assert.deepEqual(fns.get('21d').slice(0,3),['enter args=1 locals=0','const.vec3 (1798.04, 510.7814, 3.4022)','ret.n 2']);
  assert.deepEqual(fns.get('239').slice(0,8),['enter args=1 locals=0','const.u32 0x2b180578','initobj.stk slots=1 args=2','stloc.1','stloc.peek 0','ldloc.1','stptr.u32 +0x0','ret.1']);
 }
}
function build(db,res,rows){
 const all=s=>db.prepare(s).all();
 const scripts=new Map(all("SELECT p.id,n.name FROM programs p LEFT JOIN program_names n USING(id)").map(r=>[r.id,r.name]));
 const keys=new Map(res.prepare("SELECT hash,joaat FROM files WHERE archive='pack/story000/story000_script.rpf' AND kind='zmt'").all().map(r=>[r.hash,r.joaat]));
 const info=new Map(all('SELECT l.layout,l.hash,coalesce(a.name,r.name) name FROM layout_files l LEFT JOIN archive_name_matches a ON a.hash=l.hash LEFT JOIN refresh_names r ON r.hash=l.hash AND r.name GLOB \'scriptlayout/*\'').map(r=>[r.layout,r]));
 const hasProc=db.prepare('SELECT 1 FROM procedures WHERE program=? AND routine=?');
 const ids=all('SELECT program,layout,routine,site FROM layout_inputs');
 assert.equal(rows.length,2464);assert.equal(sha(JSON.stringify(rows)),'f0ddffdd4408ac775eb62b59571bc272d1a645e35a979c8162adab2162e4114a');
 const callers=new Map(),seen=new Set();
 for(const [id,key,fn,site,op,lane,archive] of rows){
  assert.equal(keys.get(info.get(key).hash),archive);assert.equal(op,'02e');assert.equal(lane,'0');
  assert(hasProc.get(id,fn));assert(!seen.has(id+'.'+site));seen.add(id+'.'+site);
  if(callers.has(key))assert.equal(callers.get(key),id);callers.set(key,id);
 }
 assert.equal(callers.size,2303);assert.equal(new Set(callers.values()).size,709);
 const links=Object.groupBy(rows,r=>r[0]+'.'+r[1]),groups=Object.groupBy(ids,x=>x.program+'.'+x.layout);
 const pairs=[],titles=[],suffixes=new Map();
 for(let j=0;j<12;j++){
  const suffix='_location'+j;
  const hits=[...callers].filter(([id,p])=>p==='28497506'&&withoutSuffix(id,suffix)===withoutSuffix(p,''));
  assert.equal(hits.length,1);const id=hits[0][0];
  assert.equal(withoutSuffix(keys.get(info.get(id).hash),suffix),'2106c706');
  suffixes.set(id,suffix);
 }
 assert.equal(suffixes.size,12);
 for(const key of Object.keys(groups).sort()){
  const [p,id]=key.split('.'),other=callers.get(id),internal=groups[key],external=links[key]||[];
  const {hash,name}=info.get(id),short=keys.get(hash),label=name?.slice('scriptlayout/'.length)||'';
  const common=new Set(external.filter(r=>internal.some(x=>x.routine===r[2])).map(r=>r[2]));
  assert(other&&scripts.has(p));assert.equal(Boolean(external.length),p===other);
  const evidence=common.size?'same_routine':external.length?'same_program':'internal_only';
  const suffix=suffixes.get(id)||'';
  pairs.push([p,id,short,hash,other,String(internal.length),String(external.length),String(common.size),evidence,suffix,label]);
  const clue=p==='57612abc'?' / Fleeca Ocean Beach text key 2b180578 / type 3 slots 71 and 72 / 59 shared imported targets':'';
  const text=[(scripts.get(p)||'Unnamed script')+' '+p,'layout '+(label?label+' ':'')+id,'archive key '+short+' / '+hash,evidence.replaceAll('_',' '),internal.length+' internal sites',external.length+' archive sites',p===other?'':'both keys in '+other,suffix?'candidate suffix '+suffix:''].filter(Boolean).join(' / ');
  titles.push([key,text+clue]);
 }
 assert.deepEqual([pairs.length,pairs.filter(r=>r[8]==='same_routine').length,pairs.filter(r=>r[8]==='internal_only').length],[2597,1194,294]);
 const shared=pairs.filter(r=>r[0]===r[1]);assert.equal(shared.length,531);
 for(const row of shared){assert.equal(row[10],scripts.get(row[0])||'');assert.equal(row[0],row[4])}
 assert.equal(shared.filter(r=>r[10]).length,528);
 return {pairs,titles};
}

function verify(db,res,privateScan=false){
 const data={};
 for(const table of Object.keys(cols)){
  data[table]=db.prepare('SELECT * FROM '+table+' ORDER BY rowid').all().map(Object.values);
  assert.equal(fs.readFileSync(output(table),'utf8').replaceAll('\r','')===csv(table,data[table]),true,table);
 }
 if(privateScan)assert.deepEqual(data.layout_archive_literals,scan(db,res));
 const {pairs,titles}=build(db,res,data.layout_archive_literals);
 assert.deepEqual(data.layout_pairs,pairs);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='layoutpair' ORDER BY ref").all().map(Object.values),titles);
 fleeca(db,privateScan);
 console.log('Verified 2464 archive literals and 2597 program/layout pairs, including twelve numbered locations and the Fleeca type comparison.');
}
if(require.main===module){
 const db=new DatabaseSync(local('events.sqlite')),res=new DatabaseSync(local('Resources.sqlite'),{readOnly:true});
 const rows=scan(db,res),{pairs,titles}=build(db,res,rows);
 fleeca(db,true);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='layoutpair'");
 try{
  for(const [table,values] of Object.entries({layout_archive_literals:rows,layout_pairs:pairs})){
   const fields=cols[table].split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+table+'('+fields.map(s=>s+' TEXT NOT NULL').join(',')+');DELETE FROM '+table);
   const put=db.prepare('INSERT INTO '+table+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of values)put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(table);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(table,values.length,'Story layout archive keys and internal IDs. See Layout-pairs.md.');
   fs.writeFileSync(output(table),csv(table,values).replaceAll('\n','\r\n'));
  }
  const add=db.prepare("INSERT INTO catalog VALUES('layoutpair',?,?)");
  for(const row of titles)add.run(...row);
  verify(db,res);
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();res.close()}
}
module.exports={verify};
