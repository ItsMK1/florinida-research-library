// Local text-key evidence. Never export the string pool or script bodies.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 text_key_sites:['Text-key-sites.csv','label program routine site next_site next_op next_rva'],
 text_key_files:['Text-key-files.csv','label file_hash'],
 text_key_sources:['Text-key-sources.csv','file_hash archive name table_id bytes sha256 label_count']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
function replay(q){
const byKey=new Map(),sources=[];
const root=file('../Lab/bench/text-identity/'),res=new DatabaseSync(file('Resources.sqlite'),{readOnly:true}),all=res.prepare("select joaat,hash,archive,bytes,name from files where kind='zldbmt' and path like '%/american_%'").all();
const table=new Set(),labels=new Set();
const loose=fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.zldbmt'));
for(let f of loose){
 let count=0;const b=fs.readFileSync(path.join(root,f)),tab=b.readUInt32LE(56)&0xfffffff,blocks=[];
 let entry=all.find(r=>r.hash===require('path').basename(f,'.zldbmt')&&r.archive.endsWith(f.split(path.sep)[0]));
 if(!entry||entry.bytes!==b.length)throw Error(f);
 for(let j=0;j<b.readUInt16LE(76);j++){let t=tab+j*16,at=b.readUInt32LE(t+8)&0xfffffff;blocks.push({kind:b.readUInt32LE(t),at,n:b.readUInt32LE(t+4)})}
 let refs=blocks.find(r=>r.kind===0xa8478889),index=blocks.find(r=>r.kind===257);
 if(!refs||!index)throw Error(f);
 table.add(entry.joaat);
 for(let t=index.at;t<index.at+index.n;t+=16){if(b.readUInt32LE(t+4)||!b.readUInt32LE(t)||(b.readUInt32LE(t+8)&0xffffff)!==1)continue;
 let i=Number(b.readBigUInt64LE(t+8)>>24n);if(i*16>=refs.n)continue;
 let key=b.readUInt32LE(t).toString(16).padStart(8,'0'),ptr=Number(b.readBigUInt64LE(refs.at+i*16+8)),block=blocks[(ptr&0xfffff)-1],start=block.at+Math.floor(ptr/1048576),end=b.indexOf(0,start);
 if(block.kind!==16||end<start||end>block.at+block.n)throw Error(f);
 count++;labels.add(key);if(!byKey.has(key))byKey.set(key,[]);byKey.get(key).push(entry);

 }
 sources.push([entry.hash,entry.archive,entry.name||'',entry.joaat,String(entry.bytes),sha(b),String(count)]);
}
res.close();assert.equal(loose.length,2347);assert.equal(table.size,2347);assert.equal(labels.size,579458);

 const order=(a,b)=>a.join(' ')<b.join(' ')?-1:1;
 {
 const root=file('../Lab/bench/label-audit'),paths=new Map(fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.zscript')).map(f=>[path.basename(f,'.zscript'),f]));
 const entries=read('Native-program-checks.csv').trim().split('\n').slice(1).map(l=>l.split(','));
 const ids=new Set(q('SELECT id FROM programs').map(x=>x.id)),pairs=Array.from({length:4},()=>[new Map(),new Map()]);
 const rows=[];let word,n=0;
 for(const [p,key,sum] of entries){
  assert(ids.delete(p));const b=fs.readFileSync(path.join(root,paths.get(key)));assert.equal(sha(b),sum);
  const start=Number(b.readBigUInt64LE(232)-0x50000000n),end=start+b.readUInt32LE(248);
  assert(start>=0&&end<=b.length);
  const raw=read('../Lab/bench/all-routines/script_code/'+p+'.txt');let routine;
  for(const m of raw.matchAll(/^function 0x([0-9a-f]+)|^ +([0-9a-f]+) +02e ([0-9a-f]{8}) +const\.u32 0x([0-9a-f]+)$/gm)){
   if(m[1]){routine=m[1];continue}
   const buf=Buffer.from(m[3],'hex'),id=m[4].padStart(8,'0'),at=start+parseInt(m[2],16);
   assert.equal(buf.readUInt32LE(),parseInt(id,16));assert(at+6<=end);
   word??=b.readUInt16LE(at);assert.equal(b.readUInt16LE(at),word);
   for(let i=0;i<4;i++){
    const [f,r]=pairs[i],a=b[at+i+2],v=buf[i];
    if(!f.has(a)){assert(!r.has(v));f.set(a,v);r.set(v,a)}
    assert.equal(f.get(a),v);
   }
   n++;
   if(!labels.has(id))continue;
   const line=raw.slice(m.index+m[0].length+1,m.index+m[0].length+160).split('\n')[0];
   const next=line.trim().split(' ')[0],op=line.slice(46).trim();
   assert.equal(parseInt(next,16),at-start+6);assert(op);
   rows.push([id,p,routine,m[2],next,op.split(' ')[0],op.match(/^native 0x(\w+)/)?.[1]||'']);
  }
 }
assert.equal(n,1554728);assert.equal(ids.size,0);assert.equal(rows.length,57846);
 const used=[...new Set(rows.map(r=>r[0]))];
 const files=used.flatMap(k=>byKey.get(k).map(e=>[k,e.hash]));
 return [rows.sort(order),files.sort(order),sources.sort(order)];
 }
}
function derive(db,privateScan=false){
 const q=s=>db.prepare(s).all(),load=t=>read(tables[t][0]).trim().split('\n').slice(1).map(l=>l.split(','));
 const [sites,files,sources]=privateScan?replay(q):Object.keys(tables).map(load);
 assert.deepEqual([sites.length,files.length,sources.length],[57846,19821,2347]);
 const R=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const inventory=new Map(R.prepare("select joaat,hash,archive,bytes,name from files where kind='zldbmt' and path like '%/american_%'").all().map(x=>[x.hash,x]));
 R.close();
 const byHash=new Map(sources.map(x=>[x[0],x]));
 assert.equal(inventory.size,2347);assert.equal(byHash.size,2347);
 for(const [hash,archive,name,joaat,bytes,sum,count] of sources){
  const r=inventory.get(hash);assert(r.archive===archive&&(r.name||'')===name&&r.joaat===joaat&&r.bytes===+bytes);
  assert(/^[a-f0-9]{64}$/.test(sum)&&+count>=0);
 }
 const altNames=new Map(q("select distinct hash,name from archive_name_matches where kind='zldbmt' union all select file_hash,candidate from language_names union all select distinct hash,name from file_name_evidence where kind='zldbmt'").map(x=>[x.hash,x.name]));
 const names=new Map(q("select id,name from program_names").map(x=>[x.id,x.name])),ids=new Set(q("select id from programs").map(x=>x.id));
 const native=new Map(q("select n.rva,n.hash,coalesce(v.status,'') status from natives n left join native_label_review v using(hash)").map(x=>[x.rva,x]));
 const routine=db.prepare("select rva from routine_calls where program=? and routine=? and site=?");
 const refs=Object.groupBy(files,x=>x[0]),groups=Object.groupBy(sites,x=>x[0]),ordered=Object.keys(groups).sort(),catalog=[],cards=[];
 assert.deepEqual(ordered,Object.keys(refs).sort());assert.equal(ordered.length,19817);
 for(const key of ordered){
  const rows=groups[key],origins=refs[key].map(([,h])=>[...byHash.get(h).slice(0,4),altNames.get(h)||'']);
  const tags=[],programs=[...new Set(rows.map(x=>x[1]))],people=programs.map(p=>[p,names.get(p)||'']);
  if(programs.some(p=>!names.has(p)))tags.push('unnamed');
  if(programs.length===1)tags.push('single');else tags.push('shared');
  if(origins.length>1)tags.push('ambiguous');
  if(origins.some(x=>!x[2]&&!x[4]))tags.push('unresolved');
  const uses=rows.map(([,p,r,s,next,op,v])=>{
   assert(ids.has(p)&&parseInt(next,16)===parseInt(s,16)+6);
   assert.equal(op==='native',!!v);
   const n=native.get(v);
   if(v){
    assert(n);assert.equal(routine.get(p,r,next).rva,v);
    if(!tags.includes('adjacent'))tags.push('adjacent');
    if(n?.status==='review'&&!tags.includes('disputed'))tags.push('disputed');
   }
   return [p,r,s,next,op,v,n?.hash||'',n?.status||''];
  });
  if(key==='2b180578')assert(uses.some(x=>x[0]==='57612abc'&&x[2]==='00023c'));
  cards.push([key,people,origins,uses,tags]);
  catalog.push([key,[...tags,...origins.map(x=>x[2]||x[4]||x[0]),...people.flat(),...new Set(uses.map(x=>x[6]).filter(Boolean)),rows.length+' sites'].filter(Boolean).join(' ')]);
 }
 assert.equal(new Set(sites.map(x=>x[1])).size,680);
 assert.equal(new Set(files.map(x=>x[1])).size,542);
 const anon=sites.filter(x=>!names.has(x[1]));
 assert.equal(anon.length,652);assert.equal(new Set(anon.map(x=>x[1])).size,10);
 assert.equal(sites.filter(x=>x[6]).length,759);
 const data={text_key_sites:sites,text_key_files:files,text_key_sources:sources};
 return {data,catalog,cards,js:'window.textKeyData='+JSON.stringify(cards)+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#2b180578'},window={};
 new Function('window','location','document',js+'\n'+read('Text-keys.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('57612abc')&&details().includes('00023c')&&details().includes('airportheistdrone'));
 els.second.onclick();assert(details().includes('ie_cjbitau')&&details().includes('544ed23159356b23'));
 els.third.onclick();assert(details().includes('Native-paths.html#81f5674876e7fb8d')&&details().includes('01fc19')&&details().includes('IN REVIEW'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',19817],['single',18119],['shared',1698],['unresolved',502],['unnamed',369],['adjacent',120],['ambiguous',4],['disputed',1]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='28497506 2c3e4deb';els.q.oninput();assert(details().includes('ie_dlsup'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 text_key_sites:'94b8f605d11555e88ff117a1254e3bff38a35bba69700791eec947b15da18688',
 text_key_files:'4877886f74ad6f4367281793e5abdbf81854ffcbe2469f7a7a5133103dbd1c5e',
 text_key_sources:'f8b86cff7bd667497f3d1c7b4af405ca3280ac1fd2d050de7fd40ce78cc56bf8'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='textkey' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Text-key-data.js')===out.js);browser(out.js);
 console.log('Verified 57,846 sites with 19,817 text keys, 19,821 file matches and 2,347 source tables.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='textkey'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Text keys. See Text-keys.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({text_key_sites:'program,site',text_key_files:'label,file_hash',text_key_sources:'file_hash'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('textkey',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Text-key-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
