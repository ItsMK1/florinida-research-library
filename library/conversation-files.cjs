// Compare script literals to conversation files. Raw input is only needed for local replay.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {joaat,name64}=require('./archive-names.cjs'),file=s=>path.join(__dirname,s);
const read=s=>fs.readFileSync(file(s),'utf8').replaceAll('\r',''),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const pins={
 "conversation_files": "4007e736aa398cbe693033dd22f7f616df89ac7f0ed4f4aabf057d0a43082dec",
 "conversation_occurrences": "70366d63bba59d92a1617f38c5e9dc2f9d9676a30eb5ef0e9e6afe6a8e3eb2da",
 "conversation_table_names": "bcd6d9ceeb00c31ff314537bebf92ef7665ad751ffae381e3d64a1f7c943de08"
};
const tables={conversation_files:['Conversation-files.csv','archive ordinal file_hash joaat name origin bytes sha256 psin_bytes schema_bytes'],conversation_occurrences:['Conversation-occurrences.csv','key_id file_hash byte_offset'],conversation_table_names:['Conversation-table-names.csv','archive ordinal file_hash joaat name source_hash']};
const csv=(head,rows)=>[head.replaceAll(' ',','),...rows.map(row=>{assert(!row.some(s=>/[,\r\n"]/.test(s)));return row.join(',')})].join('\n')+'\n';

function derive(db,r,local){
 const q=s=>db.prepare(s).all();
 const found=new Set(q("select archive,ordinal from motion_name_evidence union all select archive,ordinal from embedded_names where origin='recovered' union all select archive,ordinal from archive_name_matches union all select archive,ordinal from world_motion_files where original_name='' union all select 'pack/story000/story000.rpf',ordinal from story_motion_files where original_name='' and file_hash not in(select hash from file_name_evidence) union all select archive,ordinal from file_name_evidence union all select archive,ordinal from language_name_matches union all select archive,ordinal from waypoint_names join waypoint_routes using(route_id,file_hash)").map(x=>x.archive+'@'+x.ordinal));
const unknown=new Map();for(const x of r.prepare("select kind,archive,ordinal,hash,joaat from files where name is null order by archive,ordinal").iterate()){
 if(found.delete(x.archive+'@'+x.ordinal))continue;
 if(!unknown.has(x.hash))unknown.set(x.hash,[]);
 unknown.get(x.hash).push(x)
}
assert.equal(found.size,0);assert.equal(unknown.size,347783);


 const conv=r.prepare("select archive,ordinal,hash,joaat,name,bytes,path from files where kind='zmt' and path like '%conversations%.rpf/%' order by archive,ordinal").all();

 const dir=file('../Lab/bench/conv118/');
 function scan(){
 const matched=new Map(),inputs=[],pool=new Map();
for(const x of conv){
 const b=fs.readFileSync(dir+x.hash+'.zmt');assert.equal(b.length,x.bytes);assert.equal(b.toString('ascii',0,4),'PSIN');
 const words=b.toString('latin1').match(/[a-zA-Z0-9_]{4,}/g)||[],local=new Map();
 for(const word of words){
 const w=word.toLowerCase();if(!w.includes('_'))continue;
 for(const m of w.matchAll(/_/g)){
  const head=w.slice(0,m.index);if(head.length<3)continue;
  const cut=head.endsWith('au')?head.slice(0,-2):head;
  if(cut.length>2&&!local.has(cut))local.set(cut,head.endsWith('au')?'audio':'stem');
  if(!local.has(head))local.set(head,'stem');
 }
 }
 const own=[];
 for(const [stem,method] of local){if(!pool.has(stem))pool.set(stem,[x.hash,method]);const n=stem+'_convlist';if(joaat(n)===x.joaat&&name64(n)===x.hash)own.push(stem)}
 assert(own.length<=1);inputs.push({file:x.hash,sha256:sha(b),name:x.name,known:!unknown.has(x.hash),own:own[0]||''});
}
for(const [stem,[src,method]] of pool){
 for(const suffix of ['_convlist','','_conversations','_conv','au']){
 const n=stem+suffix,h=name64(n);if(!unknown.has(h))continue;
 const j=joaat(n),fs=unknown.get(h);for(const x of fs)if(x.joaat)assert.equal(x.joaat,j);
 matched.set(h,[h,n,suffix,src,method,fs[0].kind,fs.length])
 }
}

 const sources=[],hits=[],names=[];
const keys=new Map(q("select distinct key_id from conversation_sites where key_id!=''").map(x=>[parseInt(x.key_id,16),x.key_id]));assert.equal(keys.size,687);
for(const [i,x] of conv.entries()){
 const entry=inputs[i],b=fs.readFileSync(dir+x.hash+'.zmt');let start=0;const blocks=[];
 while(start<b.length){
  const tag=b.toString('latin1',start,start+4),size=b.readUInt32BE(start+4);
  assert(size>=8&&size%4===0&&start+size<=b.length);blocks.push([tag,size]);
  if(tag==='PSIN')for(let pos=start+8;pos<=start+size-4;pos+=4){
   const k=keys.get(b.readUInt32LE(pos));if(k)hits.push([k,x.hash,String(pos)])
  }
  start+=size
 }
 assert.deepEqual(blocks.map(x=>x[0]),['PSIN','LSCH','LENM','LSNS','LGID','LRSC','CHKS']);
 assert.equal(blocks[1][1]===1208,Boolean(entry.own));
 const n=entry.own?entry.own+'_convlist':'';
 if(n){assert.equal(name64(n),x.hash);assert.equal(joaat(n),x.joaat);if(x.name)assert.equal(x.name,n)}
 sources.push([x.archive,String(x.ordinal),x.hash,x.joaat,n,x.name?'original':n?'recovered':'unresolved',String(x.bytes),entry.sha256,String(blocks[0][1]),String(blocks[1][1])])
}
for(const [h,n,suffix,src,method,kind] of matched.values()){
 if(kind!=='zldbmt')continue;
 for(const f of unknown.get(h)){
  assert.equal(f.kind,kind);assert.equal(joaat(n),f.joaat);
  names.push([f.archive,String(f.ordinal),h,f.joaat,n,src])
 }
}

 return [sources,hits,names]
 }
 const [sources,hits,names]=local?scan():Object.values(tables).map(([fn])=>read(fn).trimEnd().split('\n').slice(1).map(s=>s.split(',')));
 const data={conversation_files:sources,conversation_occurrences:hits,conversation_table_names:names};
 for(const [t,[fn,head]] of Object.entries(tables))assert.equal(sha(csv(head,data[t])),pins[t]);
 const cards=new Map(),byKey=new Map(),language=new Set(),named=new Map();
 const calls=q("select program,site,key_id from conversation_sites where key_id!='' order by program,site");
 for(const x of calls){if(!byKey.has(x.key_id))byKey.set(x.key_id,[]);byKey.get(x.key_id).push([x.program,x.site])}
 assert.equal(calls.length,1459);assert.equal(byKey.size,687);assert.equal(conv.length,745);
 for(const [i,row] of sources.entries()){
  const x=conv[i],[archive,ordinal,h,j,n,origin,bytes,digest,psin,schema]=row;
  assert.deepEqual([archive,ordinal,h,j,bytes],[x.archive,String(x.ordinal),x.hash,x.joaat,String(x.bytes)]);
  assert.equal(origin,x.name?'original':n?'recovered':'unresolved');
  if(x.name)assert.equal(x.name,n);
  if(!x.name)assert(unknown.has(h));
  if(n){assert.equal(joaat(n),j);assert.equal(name64(n),h);assert(n.endsWith('_convlist'))}
  assert.equal(!!n,schema==='1208');assert(+psin<=+bytes);assert.match(digest,/^[0-9a-f]{64}$/);
  cards.set(h,{row,keys:{},tables:{}});
 }
 for(const [key,h,offset] of hits){
  const c=cards.get(h);assert(byKey.has(key)&&+offset>=8&&+offset%4===0&&+offset+4<=+c.row[8]);
  (c.keys[key]??=[]).push(offset);
  if(c.row[4]){if(named.has(key))assert.equal(named.get(key),h);named.set(key,h)}
 }
 for(const [archive,ordinal,h,j,n,src] of names){
  assert.equal(name64(n),h);assert.equal(joaat(n),j);
  assert(unknown.get(h).some(x=>x.kind==='zldbmt'&&x.archive===archive&&String(x.ordinal)===ordinal&&x.joaat===j));
  const c=cards.get(src);c.tables[h]=n;language.add(h)
 }
 assert.equal(language.size,45);assert.equal(names.length,585);
 for(const h of language)assert.equal(names.filter(x=>x[2]===h).length,13);
 assert.equal(named.size,684);assert.equal(new Set(named.values()).size,132);
 assert.equal(calls.filter(x=>named.has(x.key_id)).length,1451);
 assert.equal(named.get('4972406c'),'c4c70031b43a84f0');
 assert.deepEqual(cards.get('c4c70031b43a84f0').keys['4972406c'],['16240','33536','33592']);
 const missing=[...byKey.keys()].filter(x=>!named.has(x)).sort();
 assert.deepEqual(missing,['030ebac6','03636b17','d271cf43']);
 const catalog=[...cards].map(([h,c])=>{
  const keys=Object.keys(c.keys),index=keys.length<=20?keys:[],programs=[...new Set(index.flatMap(k=>byKey.get(k).map(x=>x[0])))];
  return [h,[c.row[4]||'Unnamed conversation file',c.row[3],c.row[5],keys.length+(keys.length===1?' key':' keys'),...index,...programs,...Object.values(c.tables)].join(' ')]
 });
 const js='window.conversationEvidence='+JSON.stringify({files:[...cards.values()],sites:Object.fromEntries(byKey),missing})+';\n';
 return {data,js,catalog}
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#c4c70031b43a84f0'},window={};
 new Function('window','location','document',js+'\n'+read('Conversation-files.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('ie_secdd_convlist')&&details().includes('Conversations.html#4972406c')&&details().includes('Story-motion.html#36e44ebc'));
 els.second.onclick();assert(details().includes('Language-tables.html#c471367291c773f3'));
 els.third.onclick();assert(details().includes('Unnamed conversation file'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',745],['recovered',736],['original',2],['unresolved',7],['linked',132]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='4972406c f826e688';els.q.oninput();assert(details().includes('16240, 33536, 33592'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
function check(db,out){
 for(const [t,[fn,head]] of Object.entries(tables)){
  assert.equal(read(fn),csv(head,out.data[t]));
  assert.deepEqual(db.prepare('select * from '+t+' order by rowid').all().map(Object.values),out.data[t]);
 }
 assert.deepEqual(db.prepare("select ref,title from catalog where kind='conversationfile' order by rowid").all().map(Object.values),out.catalog);
 assert.equal(read('Conversation-files-data.js'),out.js);
 browser(out.js);
 console.log('Checked 745 conversation files, 2,654 aligned key occurrences, 684 list matches and 585 additional language files.');
}
exports.verify=(db,r,local=false)=>check(db,derive(db,r,local));
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),r=new DatabaseSync(file('Resources.sqlite'),{readOnly:true}),out=derive(db,r,true);
 browser(out.js);db.exec('BEGIN IMMEDIATE');
 try{
  for(const [t,[fn,head]] of Object.entries(tables)){
   const cols=head.split(' '),key=t==='conversation_occurrences'?'file_hash,byte_offset':'archive,ordinal';
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+cols.map(c=>c+' TEXT NOT NULL').join(',')+',UNIQUE('+key+'));DELETE FROM '+t);
   const add=db.prepare('INSERT INTO '+t+' VALUES('+cols.map(()=>'?').join(',')+')');
   for(const row of out.data[t])add.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,out.data[t].length,'Conversation file metadata. See Conversation-files.md.');
   fs.writeFileSync(file(fn),csv(head,out.data[t]).replaceAll('\n','\r\n'));
  }
  db.exec("DELETE FROM catalog WHERE kind='conversationfile'");
  const cat=db.prepare("INSERT INTO catalog VALUES('conversationfile',?,?)");for(const row of out.catalog)cat.run(...row);
  fs.writeFileSync(file('Conversation-files-data.js'),out.js);
  check(db,out);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();r.close()}
}
