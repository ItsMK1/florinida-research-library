// Offline type relationships. Private script bodies are needed only to replay the extraction.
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
   raw.push([id,String(i),hex(u(r+32)),hex(u(r+52)),String(s(r+112)),String(s(r+126))]);
  }
 }
 return raw;
}
function analyse(db,raw){
 const q=s=>db.prepare(s).all(),imp=Object.groupBy(q('SELECT * FROM script_imports ORDER BY program,module_index'),r=>r.program);
 const modules=new Map(q('SELECT id,metadata FROM programs').map(x=>[x.id,JSON.parse(x.metadata).modules]));
 const slots=q('SELECT program,local_index,slots FROM script_slots ORDER BY program,local_index');
 const names=new Map(q('SELECT id,name FROM program_names').map(x=>[x.id,x.name]));
 assert.equal(raw.length,167026);assert.equal(raw.length,slots.length);
 const rows=raw.map(([id,ix,p,other,size,n],i)=>{
  const ref=id+'.'+ix,m=slots[i];assert.equal(id,m.program);assert.equal(+ix,m.local_index);
  const methods=m.slots?m.slots.split(' ').map(token=>{
   const match=token.match(/^(?:(\d+):|(\*))?([0-9a-f]+)$/);
   return match?modules.get(id)[+(match[1]||0)]+':'+match[3]:'';
  }):[];
  assert.equal(methods.length,+n);
  return {ref,id,i:+ix,ptr:addr(p),p,other:addr(other),size:+size,slots:+n,methods};
 });
 const index=new Map(rows.map(x=>[x.ref,x])),groups=Object.groupBy(rows,x=>x.id+'.'+x.slots);
 const mapped=[],markers={};
 for(const x of rows){
  if(x.ptr>=0x80000000){markers[x.p]=(markers[x.p]||0)+1;continue}
  const m=imp[x.id]?.find(t=>t.first_type<=x.ptr&&x.ptr<t.end_type);
  const target=m?m.target+'.'+(x.ptr-m.first_type):x.id+'.'+x.ptr;
  const parent=index.get(target);assert(parent&&parent!==x);
  x.parent=target;x.module=m?.module_index||0;mapped.push(x);
 }
 const controls=[],edges=[];
 for(const child of mapped){
  const parent=index.get(child.parent),seen=new Set();let z=child;
  while(z.parent){assert(!seen.has(z.ref));seen.add(z.ref);z=index.get(z.parent)}
  if(child.slots){assert(child.slots>=parent.slots);assert(child.size>=parent.size)}
  else{assert.equal(child.size,0);assert.equal(child.i,child.other)}
  const equal=[],different=[],blank=[];
  for(const [i,key]of parent.methods.entries()){
   if(!key)continue;
   if(child.methods[i]===key)equal.push(i);else if(child.methods[i])different.push(i);else blank.push(i);
  }
  const n=equal.length+different.length+blank.length;
  edges.push([child.id,child.i,child.p,child.module,parent.id,parent.i,z.ref,seen.size,child.slots,parent.slots,n,equal.length,different.length,blank.length,equal.join(' '),different.join(' '),blank.join(' ')].map(String));
  const group=groups[parent.id+'.'+parent.slots];
  if(!child.slots||!n||group.length<2)continue;
  const p=group.indexOf(parent);let alt=group[(p+1)%group.length];
  if(alt===child)alt=group[(p+2)%group.length];
  if(alt===parent||alt.parent===child.parent)continue;
  let used=0,hit=0,miss=0;
  for(let i=0;i<parent.slots;i++){
   const a=parent.methods[i],b=alt.methods[i],c=child.methods[i];
   if(!a||!b||!c||a===b)continue;
   used++;if(a===c)hit++;if(b===c)miss++;
  }
  if(used)controls.push([child.ref,parent.ref,alt.ref,used,hit,miss].map(String));
 }
 return {rows,index,names,markers,mapped,edges,controls};
}

const tables={
 type_fields:['Type-fields.csv','program local_index field32 field52 field112 slot_count'],
 type_links:['Type-links.csv','program local_index field32 module_index base_program base_index root_ref depth child_slots base_slots base_methods shared changed other shared_positions changed_positions other_positions'],
 type_controls:['Type-controls.csv','child_ref base_ref comparison_ref positions base_matches comparison_matches']
};
function csv(t,rows){return tables[t][1].replaceAll(' ',',')+'\n'+rows.map(row=>row.join(',')).join('\n')+'\n'}
function derive(db,raw){
 const {names,markers,edges,index,controls}=analyse(db,raw);
 const fields=new Map(db.prepare('SELECT * FROM script_types').all().map(r=>[r.program+'.'+r.local_index,r]));
 const groups=Object.groupBy(edges,e=>e[4]+'.'+e[5]),catalog=[],families=[];
 const sum=(rows,i)=>rows.reduce((a,r)=>a+Number(r[i]),0);
 assert.deepEqual([Object.keys(markers).length,edges.length,controls.length, ...[3,4,5].map(i=>sum(controls,i)),...[10,11,12,13].map(i=>sum(edges,i))],[8,25244,14114,56355,47002,21,202300,154386,47747,167]);
 const witnesses=new Map(controls.map(([r,...v])=>[r,v.slice(1)]));
 for(const [ref,g] of Object.entries(groups).sort(([a],[b])=>a<b?-1:a>b?1:0)){
  const base=fields.get(ref),{id,parent}=index.get(ref),name=names.get(id)||'Unnamed';
  const children=g.map(([p,i,field,m,,,root,d,slots,,n,equal,diff,other])=>{
   const r=p+'.'+i;return [r,names.get(p)||'',fields.get(r).name,field,+m,+slots,+equal,+diff,+other,witnesses.get(r)||null];
  }).sort((a,b)=>Number(!!a[1])-Number(!!b[1])||Number(!a[4])-Number(!b[4]));
  const unknown=children.filter(c=>!c[1]),foreign=children.filter(c=>c[4]);
  const tags=[foreign.length?'imported':'local',unknown.length?'unnamed':'',children.some(c=>!c[5])?'empty':'',g[0][7]==='6'?'deepest':'',unknown.some(c=>c[4])?'lead':''].filter(Boolean);
  const title=[name,ref,base.name,base.joaat,base.name64,g.length+' links',...tags,...unique(children.map(c=>c[0].slice(0,8)))].filter(Boolean).join(' ');
  catalog.push([ref,title]);families.push([ref,title,parent||'',g[0][6],+g[0][7],+g[0][9],+g[0][10],tags,children]);
 }
 assert.equal(catalog.length,8308);
 return {catalog,js:'window.families='+JSON.stringify(families)+';\n',data:{type_fields:raw,type_links:edges,type_controls:controls}};
}

function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#28810676.78'},window={};
 new Function('window','location','document',js+'\n'+read('Type-families.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('57612abc.3')&&details().includes('60 / 11 / 0')&&details().includes('cubanbankrobberydowntown'));
 els.ambient.onclick();assert(details().includes('eb70469c.136'));
 els.explore.onclick();assert(details().includes('3696363d.19'));
 els.open.onclick();assert(details().includes('f826e688.105'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',8308],['lead',3],['unnamed',22],['imported',255],['local',8053],['empty',66],['deepest',1]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='57612abc.3 cubanbankrobberydowntown';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
}
const pins={
 type_fields:'b9bbe5d295ff25b93fe34c9ca7cc4d8c20454de5fb57c589c9de7ba08b798539',
 type_links:'f2c21d3a9e60ebf3167c3c72e09bc00052f44ddb0ab0d9d930e20d54a277952c',
 type_controls:'41b957af10a78009df0d21cfcca076ecd645529678e058bba12fd0fd34aa8340'};
function verify(db,privateScan=false){
 const raw=db.prepare('SELECT * FROM type_fields ORDER BY rowid').all().map(Object.values);
 if(privateScan)assert.deepEqual(scan(db),raw);
 const out=derive(db,raw);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  if(t!=='type_fields')assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='typefamily' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Type-family-data.js')===out.js);browser(out.js);
 console.log('Verified 25,244 type references, 8,308 families and 14,114 comparison rows.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,scan(db)),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='typefamily'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Type references. See Type-families.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS type_fields_key ON type_fields(program,local_index);CREATE UNIQUE INDEX IF NOT EXISTS type_link_key ON type_links(program,local_index);CREATE UNIQUE INDEX IF NOT EXISTS type_control_key ON type_controls(child_ref)');
  const add=db.prepare("INSERT INTO catalog VALUES('typefamily',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Type-family-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
