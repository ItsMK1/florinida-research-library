const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {scan,links,keyMap}=require('./scan-enumerations.cjs');
const file=f=>path.join(__dirname,f),read=f=>fs.readFileSync(file(f),'utf8');
const headers={members:'definition slot member value_hex64',inventory:'archive ordinal file_hash definitions sha256',sources:'definition archive ordinal slot',calls:'program routine site rva enum_id value_hex32'};
const csv=(k,rows)=>[headers[k].split(' '),...rows].map(row=>{assert.equal(row.length,headers[k].split(' ').length);assert(row.every(x=>typeof x==='string'&&!/[,\r\n]/.test(x)));return row.join(',')}).join('\r\n')+'\r\n';
const hex=/^[0-9a-f]{8}$/,wide=/^[0-9a-f]{16}$/;
function build(db,res,{members,inventory,sources,calls}){
 const refs=new Map(),files=[],idx=new Map(),sourceRows=[],used=new Set(),by=new Map(),flags=new Map(),aliases=new Map(),families=new Map();
 const getFile=res.prepare("SELECT hash,kind FROM files WHERE archive=? AND ordinal=?");
 assert.deepEqual([inventory.length,sources.length,members.length,calls.length],[18729,54817,33900,4340]);
 for(const [archive,ordinal,hash,count,digest] of inventory){
  const f=getFile.get(archive,+ordinal);assert(f&&f.kind==='zmt'&&f.hash===hash);
  const key=archive+'/'+ordinal;assert(!idx.has(key)&&/^[0-9a-f]{64}$/.test(digest));idx.set(key,{i:files.length,n:+count,seen:0});files.push([archive,ordinal,hash]);
 }
 for(const [ref,archive,ordinal,slot] of sources){
  const f=idx.get(archive+'/'+ordinal);assert(f&&+slot===f.seen++);
  if(!refs.has(ref))refs.set(ref,[]);
  refs.get(ref).push(f.i);sourceRows.push([ref,f.i,slot]);
 }
 for(const f of idx.values())assert.equal(f.n,f.seen);
 const zero=inventory.filter(r=>r[3]==='0').length;assert.equal(zero,6385);
 for(const [ref,slot,member,v] of members){
  assert(/^[0-9a-f]{8}\.[0-9a-f]{8}$/.test(ref)&&hex.test(member)&&wide.test(v)&&refs.has(ref));
  const id=ref.slice(0,8);
  if(!by.has(ref)){
   by.set(ref,[]);
   if(!families.has(id))families.set(id,[]);
   families.get(id).push(ref);
  }
  const a=by.get(ref);assert.equal(+slot,a.length);
  assert(!used.has(ref+member));used.add(ref+member);a.push([member,v]);
  const key=id+member;
  if(!flags.has(key))flags.set(key,new Set());
  flags.get(key).add(v);aliases.set(ref+v,(aliases.get(ref+v)||0)+1);
 }
 const changed=[...flags.keys()].filter(k=>flags.get(k).size>1);
 assert.deepEqual([by.size,refs.size,families.size,[...families.values()].filter(g=>g.length>1).length,new Set(changed.map(k=>k.slice(0,8))).size,changed.length],[1913,1913,1884,25,11,1889]);
 const actions=new Set(db.prepare("SELECT input_id FROM interaction_keys WHERE kind='action'").all().map(x=>x.input_id));
 const overlap=new Set(),memberRows=[],titles=[];
 for(const [ref,slot,m,v] of members){
  const family=ref.slice(0,8),e=[];
  if(flags.get(family+m).size>1)e.push('changed');
  if(aliases.get(ref+v)>1)e.push('shared');
  if(family==='e04a1d44'&&actions.has(v.slice(-8))){overlap.add(v);e.push('action key')}
  memberRows.push([ref,slot,m,v,e.join(' · '),refs.get(ref).length]);
 }
 assert.equal(overlap.size,700);
 const lit=keyMap(members),native=new Map(db.prepare('SELECT rva,hash FROM natives').all().map(x=>[x.rva,x.hash]));
 const at=db.prepare('SELECT rva,argc FROM routine_calls WHERE program=? AND routine=? AND site=?'),seen=new Set(),callRows=[];
 for(const [p,r,s,v,id,k] of calls){
  const site=at.get(p,r,s);assert(site&&site.rva===v&&site.argc>0);
  assert.equal(lit.get(k),id);assert(!seen.has(p+s));seen.add(p+s);
  assert(native.has(v));callRows.push([id,k,p,r,s,native.get(v)]);
 }
 const unknown=new Set(db.prepare('SELECT id FROM programs LEFT JOIN program_names USING(id) WHERE name IS NULL').all().map(x=>x.id));
 const review=new Set(db.prepare("SELECT rva FROM native_label_review WHERE status='review'").all().map(x=>x.rva));
 assert.deepEqual([new Set(calls.map(r=>r[0])).size,new Set(calls.map(r=>r[4])).size,new Set(calls.map(r=>r[3])).size],[434,13,32]);
 for(const [ref,a] of by){
  const id=ref.slice(0,8),versions=families.get(id).length,n=refs.get(ref).length;
  assert.equal(new Set(refs.get(ref)).size,n);
  const delta=a.filter(([m])=>flags.get(id+m).size>1).length;
  const details=versions>1?' / '+versions+' versions / '+delta+' changed members':'';
  const lead=id==='e04a1d44'?' / 700 player action matches':'';
  titles.push([ref,'Enumeration / '+a.length+' members / '+n+(n===1?' source':' sources')+details+lead+' / '+a.map(([m,v])=>m+' '+v.slice(-8)).join(' ')]);
 }
 const payload={members:memberRows,files,sources:sourceRows,calls:callRows};
 const html=require('./enum-page.cjs').replace('/*DATA*/null',()=>JSON.stringify(payload).replaceAll('<','\\u003c'));
 return {titles,html,unknown:calls.filter(x=>unknown.has(x[0])).length,review:calls.filter(x=>review.has(x[3])).length};
}
function verify(db,res,local=false){
 const data={};
 for(const k of Object.keys(headers)){
  data[k]=db.prepare('SELECT * FROM enum_'+k+' ORDER BY rowid').all().map(Object.values);
  assert(read('Enum-'+k+'.csv')===csv(k,data[k]),'Enum-'+k+' export mismatch');
 }
 if(local){
  const fresh=scan(res);fresh.calls=links(db,fresh.members);
  for(const k of Object.keys(headers))assert(csv(k,fresh[k])===csv(k,data[k]),k+' differs from local scan');
 }
 const out=build(db,res,data);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='enumeration' ORDER BY ref").all().map(Object.values),out.titles);
 let html=out.html;
 if(!local){
  const footer=read('Library.html').match(/<footer [^>]+>Source credit by searchable-entry count:[^\r\n]*?<\/footer>(?=<script)/)?.[0];
  assert(footer&&footer.includes('Kerosene')&&footer.includes('ViceHook')&&footer.includes('../ATTRIBUTION.md'));
  html=html.replace('<script>',()=>footer+'<script>');
 }
 assert(read('Enumerations.html')===html);
 require('./enum-tests.cjs')(html);
 console.log('Verified 1913 definitions, 33900 members, 54817 references and 4340 literal matches. Unnamed / disputed sites',out.unknown,out.review);
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),res=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const data=scan(res);data.calls=links(db,data.members);
 const out=build(db,res,data);
 db.exec("BEGIN; DELETE FROM catalog WHERE kind='enumeration'");
 for(const [k,fields] of Object.entries(headers)){
  const cols=fields.split(' '),table='enum_'+k;
  db.exec('CREATE TABLE IF NOT EXISTS '+table+'('+cols.map(c=>c+' TEXT NOT NULL').join(',')+'); DELETE FROM '+table);
  const put=db.prepare('INSERT INTO '+table+' VALUES('+cols.map(()=>'?').join(',')+')');
  for(const row of data[k])put.run(...row);
  fs.writeFileSync(file('Enum-'+k+'.csv'),csv(k,data[k]));
 }
 const put=db.prepare("INSERT INTO catalog VALUES('enumeration',?,?)");
 for(const row of out.titles)put.run(...row);
 fs.writeFileSync(file('Enumerations.html'),out.html);
 console.log('Definitions built. Unnamed / disputed sites',out.unknown,out.review);
 db.exec('COMMIT');res.close();db.close();
}
module.exports={verify};
