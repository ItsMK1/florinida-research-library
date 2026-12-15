// Local text-key evidence. Never export the string pool or script bodies.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 language_names:['Language-names.csv','file_hash table_id candidate method'],
 language_name_matches:['Language-name-matches.csv','file_hash locale archive ordinal table_id candidate'],
 language_tables:['Language-tables.csv','file_hash locale parent_hash ordinal bytes sha256 key_count key_digest same_keys'],
 language_differences:['Language-differences.csv','file_hash locale label difference'],
 language_key_links:['Language-key-links.csv','file_hash label english_sites scripts unnamed_programs']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
function inventory(){
 const r=new DatabaseSync(file('Resources.sqlite'),{readOnly:true}),files=r.prepare("select archive,path,hash,joaat,bytes,name,ordinal from files where kind='zldbmt' order by archive,ordinal").all();
 const parents=new Map(r.prepare("select archive,path,hash,bytes from files where kind='rpf' and path like '%/lang/%'").all().map(x=>[x.path,x]));
const dirs=Object.groupBy(files,x=>x.path.split('/').slice(0,-1).join('/'));

 r.close();assert.equal(files.length,30511);assert.equal(parents.size,39);return {parents,dirs};
}
function replay(q){
 const folder=file('../Lab/bench/text-regions109'),{parents,dirs}=inventory();
const readKeys=b=>{
const tab=b.readUInt32LE(56)&0xfffffff,blocks=[],keys=[];
for(let j=0;j<b.readUInt16LE(76);j++){let t=tab+j*16,at=b.readUInt32LE(t+8)&0xfffffff;blocks.push({kind:b.readUInt32LE(t),at,n:b.readUInt32LE(t+4)})}
let refs=blocks.find(r=>r.kind===0xa8478889),index=blocks.find(r=>r.kind===257);
assert(refs&&index&&index.at+index.n<=b.length&&refs.at+refs.n<=b.length);
for(let t=index.at;t<index.at+index.n;t+=16){if(b.readUInt32LE(t+4)||!b.readUInt32LE(t)||(b.readUInt32LE(t+8)&0xffffff)!==1)continue;
 const i=Number(b.readBigUInt64LE(t+8)>>24n);if(i*16>=refs.n)continue;
 const key=b.readUInt32LE(t).toString(16).padStart(8,'0'),ptr=Number(b.readBigUInt64LE(refs.at+i*16+8)),block=blocks[(ptr&0xfffff)-1],start=block.at+Math.floor(ptr/1048576),end=b.indexOf(0,start);
 assert(block.kind===16&&end>=start&&end<=block.at+block.n);keys.push(key);
}
assert.equal(keys.length*16,refs.n);return keys.sort();
};
const english=new Map(q('select * from text_key_sources').map(x=>[x.file_hash,x])),master=new Map(),docs=[],diff=[],missingIDs=[];
for(const dir of Object.keys(dirs).sort((a,b)=>Number(b.includes('/american_'))-Number(a.includes('/american_')))){
 const parent=parents.get(dir),out=path.join(folder,parent.hash),locale=dir.split('/').pop().split('_')[0];
 const byHash=new Map(fs.readdirSync(out,{recursive:true}).filter(n=>n.endsWith('.zldbmt')).map(f=>[path.basename(f,'.zldbmt'),path.join(out,f)]));
 assert.equal(byHash.size,dirs[dir].length);
 for(const item of dirs[dir]){
  const b=fs.readFileSync(byHash.get(item.hash)),sum=sha(b),info=english.get(item.hash);assert.equal(b.length,item.bytes);assert.equal(item.joaat,info.table_id);
  const keys=readKeys(b),set=new Set(keys),sig=sha(keys.join('\n'));assert.equal(set.size,keys.length);
  if(locale==='american'){assert.equal(sum,info.sha256);master.set(item.hash,{sig,set})}
  const baseline=master.get(item.hash);
  if(sig!==baseline.sig){
   for(const k of set)if(!baseline.set.has(k))diff.push([item.hash,locale,k,'added']);
   for(const k of baseline.set)if(!set.has(k))diff.push([item.hash,locale,k,'absent']);
  }
  for(const key of ['cb832294','303860ab'])if(set.has(key))missingIDs.push([key,locale,item.hash]);
  docs.push([item.hash,locale,parent.hash,item.ordinal,item.bytes,sum,keys.length,sig,baseline.sig===sig]);
 }
}

 assert.equal(missingIDs.length,0);assert.equal(master.size,2347);
 return [docs.map(x=>x.map(String)),diff];
}
function derive(db,privateScan=false){
 const q=s=>db.prepare(s).all(),load=t=>read(tables[t][0]).trim().split('\n').slice(1).map(l=>l.split(','));
 const [docs,diff]=privateScan?replay(q):[load('language_tables'),load('language_differences')];
 assert.deepEqual([docs.length,diff.length],[30511,3078]);
 const {parents,dirs}=inventory(),lookup=new Map();
 const english=new Map(q('select * from text_key_sources order by file_hash').map(x=>[x.file_hash,x]));
 const candidate=new Map(q("select distinct hash,name from archive_name_matches where kind='zldbmt'").map(x=>[x.hash,x.name]));
 const proposed=load('language_names'),methods=new Map(),knownNames=new Set([...english.values()].filter(x=>x.name).map(x=>x.name));
 const {joaat,name64}=require('./archive-names.cjs');
 assert.equal(knownNames.size,1126);
 for(const x of english.values())if(x.name){
  assert.equal(name64(x.name),x.file_hash);assert.equal(joaat(x.name),x.table_id);
 }
 assert.equal(candidate.size,1);
 for(const [hash,id,name,method] of proposed){
  assert(/^[a-z0-9_]+$/.test(name)&&!candidate.has(hash)&&!english.get(hash).name);
  assert.equal(english.get(hash).table_id,id);assert.equal(joaat(name),id);assert.equal(name64(name),hash);
  if(method==='append_au')assert(name.endsWith('au')&&knownNames.has(name.slice(0,-2)));
  if(method==='remove_au')assert(knownNames.has(name+'au'));
  candidate.set(hash,name);methods.set(hash,method);
 }
 assert.equal(methods.size,324);assert.equal(new Set(proposed.map(x=>x[2])).size,324);
 const extra=new Map(q("select distinct hash,name from file_name_evidence where kind='zldbmt'").map(x=>[x.hash,x.name]));
 assert.equal(extra.size,8);
 for(const [hash,name] of extra){
  assert(!candidate.has(hash)&&!english.get(hash).name);
  assert.equal(joaat(name),english.get(hash).table_id);assert.equal(name64(name),hash);
  candidate.set(hash,name);
 }
 const matches=[];
 for(const [dir,items] of Object.entries(dirs)){
  const locale=dir.split('/').pop().split('_')[0],parent=parents.get(dir);
  for(const f of items){
   const method=methods.get(f.hash);if(method||extra.has(f.hash))assert(!f.name&&f.joaat===joaat(candidate.get(f.hash))&&f.hash===name64(candidate.get(f.hash)));
   lookup.set(f.hash+'.'+locale,[parent.hash,String(f.ordinal),String(f.bytes),f.joaat,f.archive]);
  }
 }
 assert.equal(lookup.size,30511);
 const changed=Object.groupBy(diff,x=>x[0]+'.'+x[1]),groups=Object.groupBy(docs,x=>x[0]);
 const matched=new Map(q("select f.file_hash,f.label,count(*) n,count(distinct s.program) programs,group_concat(distinct case when p.name is null then s.program end) anon from text_key_sites s join text_key_files f on f.label=s.label left join program_names p on p.id=s.program group by f.file_hash,f.label").map(x=>[x.file_hash+'.'+x.label,x]));
 const links=new Map(),cards=[],catalog=[];
 assert.equal(english.size,2347);
 for(const [hash,meta] of english){
  const rows=groups[hash],base=rows.find(x=>x[1]==='american');
  assert.equal(rows.length,13);assert.equal(base[5],meta.sha256);assert.equal(base[6],meta.label_count);
  const name=meta.name||candidate.get(hash)||'',tags=[name?'named':'unresolved'],keys=new Map();
  if(candidate.has(hash))tags.push('candidate');
  if(extra.has(hash))tags.push('OpenRage');
  if(methods.has(hash)){
   tags.push('recovered',methods.get(hash));
   assert.equal(new Set(rows.map(x=>x[1])).size,13);
   for(const [,locale,,ordinal] of rows)matches.push([hash,locale,meta.archive,ordinal,meta.table_id,name]);
  }
  let differences=0;
  for(const [h,locale,parent,n,bytes,sum,count,sig,same] of rows){
   const id=h+'.'+locale;
   assert.deepEqual(lookup.get(id),[parent,n,bytes,meta.table_id,meta.archive]);lookup.delete(id);
   assert(/^[a-f0-9]{64}$/.test(sum)&&/^[a-f0-9]{64}$/.test(sig));
   const changes=changed[id]||[];
   assert.equal(same,String(sig===base[7]));assert.equal(same,String(!changes.length));
   if(changes.length)differences++;
   let total=+base[6];
   for(const [,,key,kind] of changes){
    assert(['added','absent'].includes(kind));total+=kind==='added'?1:-1;
    const ref=h+'.'+key,x=matched.get(ref),anon=x?.anon?.split(',').sort().join('|')||'';
    const row=[h,key,String(x?.n||0),String(x?.programs||0),anon];
    links.set(ref,row);
    if(!keys.has(key))keys.set(key,[key,kind,[],...row.slice(2)]);
    assert.equal(keys.get(key)[1],kind);keys.get(key)[2].push(locale);
   }
   assert.equal(total,+count);
  }
  const values=[...keys.values()].sort((a,b)=>a[0]<b[0]?-1:1);
  tags.push(differences?'changed':'same');
  if(values.some(x=>x[1]==='added'))tags.push('extra');
  if(values.some(x=>+x[3]))tags.push('script');
  if(values.some(x=>x[5]))tags.push('unnamed');
  cards.push([hash,name,meta.table_id,meta.archive,tags,rows,values,differences]);
  catalog.push([hash,[name,meta.table_id,meta.archive,...tags,base[6]+' English keys',differences+' locales with changes'].filter(Boolean).join(' ')]);
 }
 assert.equal(lookup.size,0);
 assert.equal(matches.length,4212);
 const data={language_names:proposed,language_name_matches:matches,language_tables:docs,language_differences:diff,language_key_links:[...links.values()].sort((a,b)=>a.join(' ')<b.join(' ')?-1:1)};
 return {data,catalog,cards,js:'window.languageTables='+JSON.stringify(cards)+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#5cc2b01908233324'},window={};
 new Function('window','location','document',js+'\n'+read('Language-tables.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('settings')&&details().includes('b4d271a3')&&details().includes('Extra'));
 els.second.onclick();assert(details().includes('global')&&details().includes('11 localized tables')&&details().includes('of 869'));
 els.third.onclick();assert(details().includes('discoscs3')&&details().includes('same keys'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',2347],['named',1459],['unresolved',888],['candidate',333],['OpenRage',8],['recovered',324],['same',2312],['changed',35],['extra',1],['script',18],['unnamed',2]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='global 4fdf20e8';els.q.oninput();assert(details().includes('Text-keys.html#4fdf20e8'));
 els.q.value='snapmatic';els.q.oninput();assert(details().includes('5a40a3009664d604')&&details().includes('Candidate name'));
 els.q.value='collehunttut';els.q.oninput();assert(details().includes('File-names.html#27dd738f5d3893d2'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 language_names:'6373f54dfc6140052878e0129078e92cd046387039d53bd4ecb069441773cae5',
 language_name_matches:'069e07a657aa178c725aab27d80013b074245bcb614610096b5df14a0b8d92ae',
 language_tables:'e483219c65a4e7544d82d673272a09b2a1673b2d67401b31a9ae5dc653d12a14',
 language_differences:'84a39eab45626328781b0b7e619ebd98ff04ba33946dc71657b8f7c14168d01c',
 language_key_links:'652d1462505505d23ec2f4eb06e18d7978a3744b642a659c359cdf75dbc96a96'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='langtable' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Language-data.js')===out.js);browser(out.js);
 console.log('Verified 324 candidate names, 4,212 newly matched files, 30,511 language tables, 3,078 key differences and 1,068 key comparisons.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='langtable'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Language tables. See Language-tables.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({language_names:'file_hash',language_name_matches:'archive,ordinal',language_tables:'file_hash,locale',language_differences:'file_hash,locale,label',language_key_links:'file_hash,label'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('langtable',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Language-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
