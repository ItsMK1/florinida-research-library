// Use table IDs together with row hashes. The portable package excludes all language text.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {joaat}=require('./archive-names.cjs'),file=s=>path.join(__dirname,s);
const read=s=>fs.readFileSync(file(s),'utf8').replaceAll('\r',''),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const pin='b78dac6f504425e73b5a5135bc06d7b3a9464cf28643102fc2baf55151b6b299';
const head='key_id variant line record_offset table_id file_hash row_key label code status absent_locales';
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
function replay(q,rows,files){
 let next=0,empty=0;
 for(const x of q("select * from conversation_lists where records!='0' order by rowid")){
  const b=fs.readFileSync(file('../Lab/bench/conv118/'+x.file_hash+'.zmt'));
  assert.equal(sha(b),files.get(x.file_hash).sha256);
  const {s,from,hx}=unpack(b),count=p=>b.readUInt16LE(p);
  const top=from(s+16,+x.records*96);
  for(let pos=top;pos<top+x.records*96;pos+=96){
   const key=hx(pos),table=hx(pos+60),v=count(pos+16),variants=from(pos+8,v*88);
   for(let j=0;j<v;j++){
    const mid=variants+j*88,qty=count(mid+40);if(!qty){empty++;continue}
    const lines=from(mid+32,qty*64);
    for(let i=0;i<qty;i++){
     const ptr=from(lines+i*64,40),value=p=>{
      const start=from(p,1),end=b.indexOf(0,start);assert(end>start);from(p,end-start+1);
      return b.toString('latin1',start,end)
     };
     const r=rows[next++];assert.equal(r[0],key);assert.equal(r[4],table);assert.equal(+r[1],j);assert.equal(+r[2],i);
     assert.equal(+r[3],ptr);assert.equal(r[7],value(ptr+8));assert.equal(r[8],value(ptr));
    }
   }
  }
 }
 assert.equal(next,180346);assert.equal(empty,1);
}
function readKeys(b){
 const tab=b.readUInt32LE(56)&0xfffffff,blocks=[],keys=[];
 for(let j=0;j<b.readUInt16LE(76);j++){const p=tab+j*16;blocks.push({kind:b.readUInt32LE(p),n:b.readUInt32LE(p+4),at:b.readUInt32LE(p+8)&0xfffffff})}
 const refs=blocks.find(x=>x.kind===0xa8478889),index=blocks.find(x=>x.kind===257);
 assert(refs&&index&&index.at+index.n<=b.length&&refs.at+refs.n<=b.length);
 for(let p=index.at;p<index.at+index.n;p+=16){
  if(b.readUInt32LE(p+4)||!b.readUInt32LE(p)||(b.readUInt32LE(p+8)&0xffffff)!==1)continue;
  const i=Number(b.readBigUInt64LE(p+8)>>24n);if(i*16>=refs.n)continue;
  keys.push(b.readUInt32LE(p).toString(16).padStart(8,'0'));
 }
 assert.equal(keys.length*16,refs.n);return keys.sort()
}
function compare(q,needed,local){
 const dirs=new Map(),locales=new Map(),changes=new Map();
 for(const r of q('select * from language_differences'))changes.set([r.file_hash,r.label,r.locale].join('.'),r.difference);
 for(const x of q('select * from language_tables order by parent_hash,ordinal')){
  const h=x.file_hash;if(!needed.has(h))continue;
  if(!locales.has(h))locales.set(h,new Set());
  assert(!locales.get(h).has(x.locale));locales.get(h).add(x.locale);
  let actual;
  if(local){
   const dir=file('../Lab/bench/text-regions109/'+x.parent_hash);
   if(!dirs.has(dir))dirs.set(dir,new Map(fs.readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.zldbmt')).map(f=>[path.basename(f,'.zldbmt'),path.join(dir,f)])));
   const b=fs.readFileSync(dirs.get(dir).get(h));assert.equal(sha(b),x.sha256);
   const ids=readKeys(b);assert.equal(sha(ids.join('\n')),x.key_digest);actual=new Set(ids);assert.equal(actual.size,+x.key_count);
  }
  for(const [key,row] of needed.get(h)){
   const expected=row[9]!=='absent'&&row[10]!==x.locale;
   const delta=changes.get([h,key,x.locale].join('.'));
   assert.equal(delta, row[10]===x.locale?'absent':undefined);
   if(local)assert.equal(actual.has(key),expected);
  }
 }
 assert.equal(locales.size,736);for(const set of locales.values())assert.equal(set.size,13);
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#key-4972406c'},window={};
 new Function('window','location','document',js+'\n'+read('Conversation-lines.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('IE_SECDD_V2_IG2_INTRO_1')&&details().includes('Conversation-keys.html#4972406c')&&details().includes('Language-tables.html#454faa53a3035fb8'));
 assert(els.total.textContent.endsWith(' of 5'));
 els.second.onclick();assert(details().includes('Two different labels')&&els.total.textContent.endsWith(' of 2'));
 els.third.onclick();assert(details().includes('Russian')&&details().includes('Present in 12 of 13'));
 els.fourth.onclick();assert(details().includes('No matching language table'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',180346],['direct',2078],['all',179961],['partial',36],['absent',347],['missing',2],['collision',4]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='89e381dc 096acb8f';els.q.oninput();assert(details().includes('TVPSA_FURR_01_1_6'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
function derive(db,local){
 const q=s=>db.prepare(s).all(),raw=read('Conversation-lines.csv');assert.equal(sha(raw),pin);
 const data=raw.trimEnd().split('\n');assert.equal(data.shift(),head.replaceAll(' ',','));
 const rows=data.map(s=>s.split(','));assert.equal(rows.length,180346);
 const files=new Map(q('select * from conversation_files').map(x=>[x.file_hash,x]));
 const keys=new Map(q('select key_id,table_id,file_hash,variants from conversation_keys').map(x=>[x.key_id,x]));
 const tables=new Map(q('select table_id,file_hash from text_key_sources').map(x=>[x.table_id,x.file_hash]));
 const counts={},scoped=new Map(),first=new Map(),collisions=new Set(),covered=new Set(),needed=new Map(),groups=new Map();
 const direct=new Set(q("select distinct key_id from conversation_sites where key_id!=''").map(x=>x.key_id));let traced=0;
 for(const r of rows){
  assert.equal(r.length,11);const [key,v,i,ptr,t,h,k,label,code,status,locale]=r,x=keys.get(key);
  assert.equal(t,x.table_id);assert.equal(h,tables.get(t)||'');assert(+v>=0&&+v<+x.variants&&+i>=0&&+ptr+40<=+files.get(x.file_hash).psin_bytes);
  assert.equal(joaat(label),k);assert.match(label,/^[a-zA-Z_0-9@+.\-]+$/);assert.match(code,/^[a-zA-Z_0-9@+.\-]+$/);
  if(first.has(k)&&first.get(k)!==label)collisions.add(k);else first.set(k,label);
  const pair=t+'.'+k;
  if(scoped.has(pair))assert.equal(scoped.get(pair),label);else scoped.set(pair,label);
  counts[status]=(counts[status]||0)+1;covered.add(key);
  assert.equal(!h,status==='missing');assert.equal(!!locale,status==='partial');
  if(direct.has(key)){traced++;assert(h&&status!=='absent')}
  if(h){
   if(!needed.has(h))needed.set(h,new Map());
   const rec=needed.get(h);if(rec.has(k)){assert.equal(rec.get(k)[9],status);assert.equal(rec.get(k)[10],locale)}
   rec.set(k,r);
  }
  if(!groups.has(t))groups.set(t,{name:files.get(x.file_hash).name.replace(/_convlist$/,''),hash:h,n:0,flags:new Set()});
  const group=groups.get(t);group.n++;group.flags.add(status);
 }
 assert.deepEqual(counts,{all:179961,absent:347,missing:2,partial:36});assert.equal(scoped.size,153095);
 assert.equal(first.size,153093);assert.deepEqual([...collisions].sort(),['096acb8f','b4a021fb']);assert.equal(traced,2078);
 assert.equal(covered.size,68694);assert.deepEqual([...keys.keys()].filter(k=>!covered.has(k)),['203d8b60']);
 if(local)replay(q,rows,files);compare(q,needed,local);
 const catalog=[...groups].map(([t,g])=>[t,[g.name,g.hash||'no table',g.n+(g.n===1?' reference':' references'),...g.flags].join(' ')]);
 assert.equal(catalog.length,738);
 const names=Object.fromEntries([...groups].map(([t,g])=>[t,g.name]));
 const js='window.lineData='+JSON.stringify({rows,names,collisions:[...collisions],direct:[...direct]})+';\n';
 return {js,catalog,rows};
}
function check(db,out){
 let i=0;
 for(const r of db.prepare('select * from conversation_lines order by rowid').iterate())assert.deepEqual(Object.values(r),out.rows[i++]);
 assert.equal(i,out.rows.length);
 assert.deepEqual(db.prepare("select ref,title from catalog where kind='dialogueline' order by rowid").all().map(Object.values),out.catalog);
 assert.equal(read('Conversation-lines-data.js'),out.js);browser(out.js);
 console.log('Checked 180,346 conversation line references, 153,095 labels and 736 language tables in 13 locales.');
}
exports.verify=(db,local=false)=>check(db,derive(db,local));
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),out=derive(db,true),cols=head.split(' ');
 browser(out.js);db.exec('BEGIN IMMEDIATE');
 try{
  db.exec('CREATE TABLE IF NOT EXISTS conversation_lines('+cols.map(c=>c+' TEXT NOT NULL').join(',')+',UNIQUE(key_id,variant,line));DELETE FROM conversation_lines');
  const add=db.prepare('INSERT INTO conversation_lines VALUES('+cols.map(()=>'?').join(',')+')');
  for(const row of out.rows)add.run(...row);
  db.exec("DELETE FROM coverage WHERE dataset='conversation_lines';DELETE FROM catalog WHERE kind='dialogueline'");
  db.prepare("INSERT INTO coverage VALUES('conversation_lines',?,?)").run(out.rows.length,'Conversation line metadata. See Conversation-lines.md.');
  const cat=db.prepare("INSERT INTO catalog VALUES('dialogueline',?,?)");for(const row of out.catalog)cat.run(...row);
  fs.writeFileSync(file('Conversation-lines-data.js'),out.js);
  check(db,out);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
