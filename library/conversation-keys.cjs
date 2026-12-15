// Join conversation lists to their indexes and script keys. Local replay needs the private cache.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {joaat,name64}=require('./archive-names.cjs'),file=s=>path.join(__dirname,s);
const read=s=>fs.readFileSync(file(s),'utf8').replaceAll('\r',''),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 conversation_lists:['Conversation-lists.csv','file_hash list_id index_hash joaat root_offset records name','d37e50d88446eaa3b97519e79b93d084e0e405f77f52bf39ef48f46ccaae41e5'],
 conversation_keys:['Conversation-keys.csv','key_id list_id file_hash entry_offset index_hash index_offset variants table_id field_64 index_field candidate method','195fba3c0459ac8689670c2aae3f5a7e23d27c1451edd202148ab9d4f7322f10']
};
function unpack(b){
 const u=i=>b.readUInt32LE(i),hx=i=>u(i).toString(16).padStart(8,'0'),a=[null];let off=8;
 while(off+16<=b.length&&u(off+8)===0xaaaaaaaa&&u(off+12)===0xaaaaaaaa){a.push({id:hx(off),n:u(off+4)});off+=16}
 assert.equal(b.toString('ascii',0,4),'PSIN');
 let p=b.readUInt32BE(4);while(p+8<=b.length&&b.toString('ascii',p,p+4)!=='LRSC'){const n=b.readUInt32BE(p+4);assert(n>=8);p+=n}
 assert(p+28<=b.length);
 let root=u(p+24);
 for(let block of a.slice(1)){off=Math.ceil(off/16)*16;block.at=off;off+=block.n}
 assert(off<=b.readUInt32BE(4));
 let from=(addr,size)=>{const ptr=Number(b.readBigUInt64LE(addr)),block=a[ptr&0xfffff],delta=Math.floor(ptr/1048576);if(!block||delta+size>block.n)throw Error('array bounds '+[addr,ptr,delta,size,block?.n]);return block.at+delta};
 return {a,b,u,hx,from,root,s:a[root].at};
}
function oneEdit(a,b){
 if(a.length<b.length)return oneEdit(b,a);
 if(a.length-b.length>1)return false;
 let i=0;while(i<b.length&&a[i]===b[i])i++;
 return i<a.length&&a.slice(i+1)===b.slice(i+(a.length===b.length?1:0));
}
function replay(files,lists,keys){
 let indexed=0,listed=0,variants=0,labels=0;
 const fileKeys=new Set(),indexKeys=new Set(),indexes=new Set(),seenLists=new Set();
 for(const [h,f] of files){
  const b=fs.readFileSync(file('../Lab/bench/conv118/'+h+'.zmt'));
  assert.equal(sha(b),f.sha256);assert.equal(b.length,+f.bytes);
  const {a,s,root,hx,from}=unpack(b),count=p=>b.readUInt16LE(p);
  if(a[root].id==='cc6a5960'){
   assert.equal(a[root].n,416);assert.equal(a[1].n%8,0);assert.equal(a[2].n%12,0);
   for(let p=a[1].at;p<a[1].at+a[1].n;p+=8){
    const id=hx(p),row=lists.get(id);assert.equal(row[2],h);assert.equal(row[3],hx(p+4));
    assert(!indexes.has(id));indexes.add(id)
   }
   for(let p=a[2].at;p<a[2].at+a[2].n;p+=12){
    const key=hx(p),row=keys.get(key);assert.equal(row[1],hx(p+4));assert.equal(row[4],h);
    assert.equal(+row[5],p);assert.equal(row[9],hx(p+8));assert(!indexKeys.has(key));indexKeys.add(key);indexed++
   }
   continue;
  }
  assert.equal(a[root].id,'f1c424e4');assert.equal(a[root].n,32);
  const id=hx(s),list=lists.get(id),n=count(s+24);
  assert.equal(list[0],h);assert.equal(+list[4],s);assert.equal(+list[5],n);seenLists.add(id);
  if(!n)continue;
  const start=from(s+16,n*96);
  for(let i=0;i<n;i++){
   const p=start+i*96,k=hx(p),r=keys.get(k),v=count(p+16),at=from(p+8,v*88);
   assert.equal(r[1],id);assert.equal(r[2],h);assert.equal(+r[3],p);assert.equal(+r[6],v);
   assert.equal(hx(p+56),k);assert.equal(hx(p+60),r[7]);assert.equal(hx(p+64),r[8]);
   assert(!fileKeys.has(k));fileKeys.add(k);listed++;variants+=v;
   const words=new Set();
   for(let j=0;j<v;j++){
    const e=at+88*j,m=count(e+40);if(!m)continue;
    const line=from(e+32,m*64);
    for(let t=line;t<line+m*64;t+=64){
     assert.equal(count(t+8),1);
     const ptr=from(t,40),addr=from(ptr+8,1),end=b.indexOf(0,addr);
     assert(end>addr);from(ptr+8,end+1-addr);
     words.add(b.toString('latin1',addr,end).toLowerCase());labels++
    }
   }
   const name=r[10],method=r[11],w=[...words];
   if(method==='segment')assert(w.some(x=>x===name||x.startsWith(name+'_')));
   else if(method==='prefix')assert(w.some(x=>x.startsWith(name)));
   else if(method==='edit')assert(w.some(x=>[name.length-1,name.length,name.length+1].some(len=>oneEdit(x.slice(0,len),name))));
   else if(method==='manual'){assert.equal(k,'08db9547');assert.equal(name,'rob_bank_killcrowd_psy');assert(w.includes('rob_bank_kill_hi_psycho_bj_01'))}
   else{assert.equal(method,'unresolved');assert.equal(name,'')}
  }
 }
 assert.equal(indexes.size,741);assert.deepEqual(indexes,seenLists);assert.deepEqual(fileKeys,indexKeys);
 assert.deepEqual([indexed,listed,variants,labels],[68695,68695,76889,180346]);
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#4972406c'},window={};
 new Function('window','location','document',js+'\n'+read('Conversation-keys.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('ie_secdd_v2_ig2_intro')&&details().includes('Text-calls.html#f826e688.015aff')&&details().includes('Language-tables.html#454faa53a3035fb8'));
 els.second.onclick();assert(details().includes('rob_bank_killcrowd_psy')&&details().includes('MANUAL CANDIDATE'));
 els.third.onclick();assert(details().includes('Unresolved label'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',68695],['direct',684],['segment',68012],['prefix',351],['edit',88],['manual',1],['unresolved',243],['noTable',2]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='303860ab 4972406c';els.q.oninput();assert(details().includes('ie_secdd_v2_ig2_intro'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
function derive(db,local){
 const q=s=>db.prepare(s).all(),data={};
 for(const [t,[fn,header,pin]] of Object.entries(tables)){
  const raw=read(fn);assert.equal(sha(raw),pin);
  const lines=raw.trimEnd().split('\n');assert.equal(lines.shift(),header.replaceAll(' ',','));
  data[t]=lines.map(l=>l.split(','));
 }
 const files=new Map(q('select * from conversation_files').map(x=>[x.file_hash,x]));
 const lists=new Map(),keys=new Map(),counts={},methods={};
 const lang=Object.fromEntries(q("select table_id,file_hash from text_key_sources").map(x=>[x.table_id,x.file_hash]));
 for(const row of data.conversation_lists){
  const [h,id,index,j,at,n,name]=row,f=files.get(h);
  assert.equal(j,f.joaat);assert.equal(f.name,name?name+'_convlist':'');if(name)assert.equal(joaat(name),id);
  assert.equal(files.get(index).schema_bytes,'440');assert.equal(f.schema_bytes,+n?'1208':'504');
  assert(+at+32<=+f.psin_bytes);assert(!lists.has(id));lists.set(id,row);
 }
 let linkedTables=0;
 for(const row of data.conversation_keys){
  const [k,id,h,at,index,off,n,table,, ,name,method]=row,r=lists.get(id);
  assert.equal(r[0],h);assert.equal(r[2],index);assert(+n>0);
  assert(+at+96<=+files.get(h).psin_bytes&&+off+12<=+files.get(index).psin_bytes);
  if(name)assert.equal(joaat(name),k);assert.equal(!name,method==='unresolved');
  if(lang[table])linkedTables++;
  assert(!keys.has(k));keys.set(k,row);
  counts[id]=(counts[id]||0)+1;methods[method]=(methods[method]||0)+1;
 }
 for(const [id,row] of lists)assert.equal(counts[id]||0,+row[5]);
 assert.equal(lists.size,741);assert.equal(keys.size,68695);assert.equal(linkedTables,68693);
 assert.deepEqual(methods,{segment:68012,prefix:351,edit:88,manual:1,unresolved:243});
 if(local)replay(files,lists,keys);
 const direct={},textCalls={},catalog=[];
 for(const x of q("select program,site,key_id from conversation_sites where key_id!='' order by program,site")){
  (direct[x.key_id]??=[]).push([x.program,x.site]);
 }
 const missing=Object.keys(direct).filter(k=>!keys.has(k)).sort();
 assert.deepEqual(missing,['030ebac6','03636b17','d271cf43']);
 for(const x of q("select key,program,site from text_call_inputs where key!='' order by program,site")){
  if(lists.has(x.key))(textCalls[x.key]??=[]).push([x.program,x.site]);
 }
 assert.equal(Object.values(textCalls).flat().length,106);assert.equal(Object.keys(textCalls).length,29);
 const occurrences=new Set(q('select key_id,file_hash,byte_offset from conversation_occurrences').map(x=>[x.key_id,x.file_hash,x.byte_offset].join('.')));
 for(const [k,sites] of Object.entries(direct)){
  const row=keys.get(k);if(!row)continue;
  const [,id,h,at,index,off,,,,,name,method]=row;
  assert(name);assert(occurrences.has([k,h,at].join('.'))&&occurrences.has([k,index,off].join('.')));
  catalog.push([k,[name,id,method,...new Set(sites.map(x=>x[0]))].join(' ')]);
 }
 assert.equal(catalog.length,684);assert.equal(keys.get('4972406c')[10],'ie_secdd_v2_ig2_intro');
 assert.equal(lists.get('cb832294')[6],'con_ptfr');assert.equal(lists.get('303860ab')[6],'ie_secdd');
 const js='window.dialogueIndex='+JSON.stringify({rows:data.conversation_keys,lists:Object.fromEntries(lists),lang,direct,textCalls})+';\n';
 return {js,catalog,data}
}
function check(db,out){
 for(const [t,rows] of Object.entries(out.data))assert.deepEqual(db.prepare('select * from '+t+' order by rowid').all().map(Object.values),rows);
 assert.deepEqual(db.prepare("select ref,title from catalog where kind='dialoguekey' order by rowid").all().map(Object.values),out.catalog);
 assert.equal(read('Conversation-keys-data.js'),out.js);browser(out.js);
 console.log('Checked 741 lists, 68,695 keys, 68,452 candidate names, 684 direct script keys and 106 text-call inputs.');
}
exports.verify=(db,local=false)=>check(db,derive(db,local));
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),out=derive(db,true);
 browser(out.js);db.exec('BEGIN IMMEDIATE');
 try{
  for(const [t,[fn,head]] of Object.entries(tables)){
   const cols=head.split(' '),key=cols[0];
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+cols.map(c=>c+' TEXT NOT NULL').join(',')+',UNIQUE('+key+'));DELETE FROM '+t);
   const add=db.prepare('INSERT INTO '+t+' VALUES('+cols.map(()=>'?').join(',')+')');
   for(const row of out.data[t])add.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,out.data[t].length,'Conversation list and index records. See Conversation-keys.md.');
  }
  db.exec("DELETE FROM catalog WHERE kind='dialoguekey'");
  const cat=db.prepare("INSERT INTO catalog VALUES('dialoguekey',?,?)");for(const row of out.catalog)cat.run(...row);
  fs.writeFileSync(file('Conversation-keys-data.js'),out.js);
  check(db,out);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
