// Script enum candidates. Private script bodies are needed only to replay the extraction.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r',''),lab=n=>file('../Lab/bench/'+n);
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const addr=x=>parseInt(x,16),hex=n=>n.toString(16).padStart(8,'0');
const unique=a=>[...new Set(a)].sort();

function scan(db){
 const root=lab('label-audit'),paths=new Map(fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.zscript')).map(f=>[path.basename(f,'.zscript'),f]));
 const files=new Map(read('Native-program-checks.csv').trim().split('\n').slice(1).map(l=>l.split(',')).map(([id,key,sum])=>[id,[key,sum]]));
 assert.equal(files.size,746);const raw=[];
 for(const id of [...files.keys()].sort()){
  const [key,sum]=files.get(id),b=fs.readFileSync(path.join(root,paths.get(key)));
  assert.equal(sha(b),sum);const u=x=>b.readUInt32LE(x),s=x=>b.readUInt16LE(x);
  assert.equal(hex(u(16)),id);
  const base=Number(b.readBigUInt64LE(48)-0x50000000n);
  for(let i=0;i<u(40);i++){
   const r=base+136*i;assert.equal(u(r+28),i);

   if(u(r+32)!==0x80000029)continue;
   const n=u(r+48),w=s(r+112),flag=hex(u(r+108)),values=[],keys=[];
   assert([1,2,4,8].includes(w));
   if(n){
    const ptr=k=>Number(b.readBigUInt64LE(k)-0x50000000n);
    const d=ptr(r+40),data=ptr(240);
    assert(d>=0&&data>=0&&d+8===ptr(r+96));
    const start=data+u(d),end=start+n*w;
    const extra=u(d+4)!==0xffffffff;
    assert(start>=data&&end+(extra?n*4:0)===d);
    if(extra)assert.equal(data+u(d+4),end);
    for(let j=0;j<n;j++){
     const p=start+j*w,v=w===8?b.readBigUInt64LE(p):b.readUIntLE(p,w);
     values.push(v.toString(16).padStart(w*2,'0'));
     if(extra)keys.push(hex(u(end+4*j)));
    }
   }else assert.equal(b.readBigUInt64LE(r+40),0n);
   raw.push([id,String(i),String(w),flag,String(n),values.join(' '),keys.join(' ')]);
  }
 }
 return raw;
}

const tables={
 script_enum_lists:['Script-enum-lists.csv','program local_index width field108 count values_hex keys_hex'],
 script_enum_keys:['Script-enum-keys.csv','program local_index position value_hex key_hex candidate'],
 script_enum_programs:['Script-enum-programs.csv','program types positions nonempty named_types repeated_values']
};
function csv(t,rows){return tables[t][1].replaceAll(' ',',')+'\n'+rows.map(row=>row.join(',')).join('\n')+'\n'}
function joaat(s){
 let h=0;
 for(const ch of Buffer.from(s.toLowerCase())){h=Math.imul(h+ch,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;
 return hex(Math.imul(h,32769)>>>0);
}
function derive(db,raw){
 const q=s=>db.prepare(s).all(),names=new Map(q('SELECT id,name FROM program_names').map(x=>[x.id,x.name]));
 const types=q("SELECT t.*,f.field112 FROM type_fields f JOIN script_types t ON t.program=f.program AND t.local_index=CAST(f.local_index AS INTEGER) WHERE field32='80000029' ORDER BY t.program,t.local_index");
 assert.equal(raw.length,27663);assert.equal(types.length,raw.length);
 const vocabulary=['activation','maintenance','join','none'],candidates=Object.fromEntries(vocabulary.map(s=>[joaat(s),s]));
 const items=[],catalog=[],keys=[],summaries=[],counts=new Map();
 for(const [j,[id,i,w,flag,n,values,extra]] of raw.entries()){
  const t=types[j],ref=id+'.'+i;
  assert.equal(t.program+'.'+t.local_index,ref);assert.equal(t.field112,w);
  const vals=values?values.split(' '):[],labels=extra?extra.split(' '):[];
  assert.equal(vals.length,+n);if(extra)assert.equal(labels.length,+n);
  const tags=[];
  if(!+n)tags.push('empty');
  if(+n&&vals.every((v,k)=>v===k.toString(16).padStart(+w*2,'0')))tags.push('sequential');
  if(+n>1&&+n<=+w*8&&vals.every((v,k)=>BigInt('0x'+v)===(1n<<BigInt(k))))tags.push('bits');
  if(vals.length>new Set(vals).size)tags.push('repeated');
  if(extra)tags.push('keys');
  if(t.name)tags.push('named');
  if(!names.has(id))tags.push('unnamed');
  if(w==='8')tags.push('wide');
  for(const [k,key] of labels.entries())keys.push([id,i,String(k),vals[k],key,candidates[key]||'']);
  items.push([ref,names.get(id)||'Unnamed',t.name,t.joaat,t.name64,+w,+n,values,labels,tags]);
  if(!counts.has(id))counts.set(id,[0,0,0,0,0]);
  const v=counts.get(id);v[0]++;v[1]+=+n;if(+n)v[2]++;if(t.name)v[3]++;if(tags.includes('repeated'))v[4]++;
 }
 for(const [id,v] of counts){
  summaries.push([id,...v.map(String)]);
  catalog.push([id,[names.get(id)||'Unnamed',id,v[0]+' enum types',v[1]+' positions',...items.filter(x=>x[0].startsWith(id+'.')&&x[2]).map(x=>x[2]),...(id==='48391b87'?vocabulary:[])].join(' ')]);
 }
 const data={script_enum_lists:raw,script_enum_keys:keys,script_enum_programs:summaries};
 return {catalog,items,data,js:'window.enumLists='+JSON.stringify({items,candidates})+';\n'};
}

function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#48391b87.638'},window={};
 new Function('window','location','document',js+'\n'+read('Script-enums.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);



 assert(details().includes('activation')&&details().includes('join')&&details().includes('#48391b87.1557'));
 els.flags.onclick();assert(details().includes('none')&&details().includes('maintenance'));
 els.byte.onclick();assert(details().includes('8 bits per value')&&details().includes('NetworkOwnershipBehaviour'));
 els.large.onclick();assert(details().includes('41,210 positions')&&details().includes('80054033'));
 const controls=els.info.children.find(x=>x.className==='paging').children;
 controls[2].onclick();assert(controls[0].textContent.startsWith('51'));controls[1].onclick();
 els.anon.onclick();assert(details().includes('eb70469c.6'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',27663],['sequential',12604],['bits',3030],['wide',1609],['repeated',233],['empty',93],['unnamed',153],['keys',3],['named',6]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 location.hash='#eb70469c';window.onhashchange();assert(els.total.textContent.endsWith(' of 72'));
 els.clear.onclick();els.q.value='48391b87.2225';els.value.value='0x8000df75e55c8e96';els.value.oninput();assert(els.total.textContent.endsWith(' of 1'));assert(details().includes(String(0x8000df75e55c8e96n)));
 els.value.value='invalid';els.value.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 script_enum_lists:'5d57a388be12d85fb6dc5f1fb45e581e3e6647ee5595e7f0824e8279378dadf5',
 script_enum_keys:'6d21f42afa1f9b440c2cc68f12548cdd2df74772a38ce019cb073aff60dddfe0',
 script_enum_programs:'3fd222cd40d5c4f721734f36f52651aa52a11ff54198035bacc180f19f1c3bcd'};
function verify(db,privateScan=false){
 const raw=db.prepare('SELECT * FROM script_enum_lists ORDER BY rowid').all().map(Object.values);
 if(privateScan)assert.deepEqual(scan(db),raw);
 const out=derive(db,raw);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  if(t!=='script_enum_lists')assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='scriptenum' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Script-enum-data.js')===out.js);browser(out.js);
 console.log('Verified 27,663 script enum records, 605,352 values and ten associated keys.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,scan(db)),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='scriptenum'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Script enum lists. See Script-enums.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS script_enum_lists_key ON script_enum_lists(program,local_index);CREATE UNIQUE INDEX IF NOT EXISTS script_enum_keys_key ON script_enum_keys(program,local_index,position);CREATE UNIQUE INDEX IF NOT EXISTS script_enum_programs_key ON script_enum_programs(program)');
  const add=db.prepare("INSERT INTO catalog VALUES('scriptenum',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Script-enum-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
