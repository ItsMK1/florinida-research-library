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
   const p=Number(b.readBigUInt64LE(r+96)-0x50000000n),n=u(r+128);
   assert(p>=0&&p+n*8+4<=b.length);assert.equal(u(p+n*8),0xffffffff);
   const pairs=Array.from({length:n},(_,k)=>hex(u(p+k*8))+':'+u(p+k*8+4));
   raw.push([id,String(i),pairs.join(' ')]);
  }
 }
 return raw;
}

function analyse(db,raw){
 const q=s=>db.prepare(s).all(),imp=Object.groupBy(q('SELECT * FROM script_imports ORDER BY program,module_index'),r=>r.program);
 const modules=new Map(q('SELECT id,metadata FROM programs').map(x=>[x.id,JSON.parse(x.metadata).modules]));
 const slots=q('SELECT program,local_index,slots FROM script_slots ORDER BY program,local_index');
 const names=new Map(q('SELECT id,name FROM program_names').map(x=>[x.id,x.name]));
 const types=new Map(q('SELECT * FROM script_types').map(t=>[t.program+'.'+t.local_index,t]));
 const bases=new Map(q('SELECT * FROM type_links').map(t=>[t.program+'.'+t.local_index,t.base_program+'.'+t.base_index]));
 assert.equal(raw.length,167026);assert.equal(raw.length,slots.length);
 const methods=new Map(slots.map(({program,local_index,slots})=>[program+'.'+local_index,slots?slots.split(' ').map(token=>{
   const m=token.match(/^(?:(\d+):|(\*))?([0-9a-f]+)$/);
   if(!m)return token;
   const module=modules.get(program)[+(m[1]||0)];assert(module);
   return module+'.'+m[3];
  }):[]]));
 let total=0,ancestors=0,other=0,markers=0;
 const rows=[];
 for(const [j,[id,i,packed]] of raw.entries()){
  const ref=id+'.'+i;assert.equal(ref,slots[j].program+'.'+slots[j].local_index);
  const list=methods.get(ref),line=new Set();
  for(let p=bases.get(ref);p;p=bases.get(p))line.add(p);
  const pairs=packed?packed.split(' ').map(s=>{const [code,n]=s.split(':');return [code,+n]}):[];
  assert.equal(new Set(pairs.map(x=>x[0])).size,pairs.length);
  total+=pairs.length;
  for(const [k,[code,start]] of pairs.entries()){
   if(k)assert(start>=pairs[k-1][1]);
   const ptr=addr(code);if(ptr>=0x80000000){markers++;continue}
   const m=imp[id]?.find(t=>t.first_type<=ptr&&ptr<t.end_type);
   const target=m?m.target+'.'+(ptr-m.first_type):id+'.'+ptr;
   const width=methods.get(target).length;
   if(!start){if(line.delete(target))ancestors++;else other++;continue}
   const limit=pairs.find(x=>x[1]>start)?.[1]??list.length;
   const valid=list.length&&width;
   const block=valid?list.slice(start,start+width):[];
   if(valid){assert.equal(block.length,width);assert(start+width<=limit)}
   const status=!list.length?'empty':!width?'zero':start+width===limit?'exact':'gap';
   rows.push([ref,k,code,target,start,width,list.length,limit,status,block.join(' ')].map(String));
  }
  assert.equal(line.size,0);
 }
 assert.deepEqual([total,markers,ancestors,other,rows.length],[490568,333970,31392,31592,93614]);
 return {rows,types,names};
}

const tables={
 type_maps:['Type-maps.csv','program local_index pairs_hex_decimal'],
 type_windows:['Type-windows.csv','owner_ref pair_index raw_type target_ref slot_start target_width owner_slots next_boundary status slot_values'],
 type_window_sites:['Type-window-sites.csv','program routine site native_hash review_status']
};
function csv(t,rows){return tables[t][1].replaceAll(' ',',')+'\n'+rows.map(row=>row.join(',')).join('\n')+'\n'}
function derive(db,raw){
 const {rows,names,types}=analyse(db,raw);
 const named=rows.filter(x=>types.get(x[3]).name),routines=new Set(named.flatMap(x=>x[9].split(' ')).filter(x=>x.includes('.')));
 const sites=[],labels={},calls={};
 for(const row of db.prepare('SELECT c.program,c.routine,c.site,r.hash,r.status,r.label FROM routine_calls c JOIN native_label_review r USING(rva) ORDER BY c.program,c.routine,c.site,r.hash').iterate()){
  const {program:p,routine:f,site,hash,status,label}=row,ref=p+'.'+f;
  if(!routines.has(ref))continue;
  sites.push([p,f,site,hash,status]);(calls[ref]??=[]).push([site,hash]);labels[hash]=[status,label];
 }
 const catalog=[],items=[];
 for(const [ref,k,code,target,start,width,n,limit,status,body] of named){
  const id=ref.slice(0,8),r=ref+'.'+k,owner=names.get(id)||'Unnamed',type=types.get(target).name,methods=body?body.split(' '):[];
  const native=unique(methods.flatMap(m=>(calls[m]||[]).map(([,h])=>h)));
  const tags=[status];if(native.length)tags.push('annotated');
  if(native.some(h=>labels[h][0]==='review'))tags.push('review');
  if(!names.has(id))tags.push('unnamed');
  if(methods.some(m=>m.startsWith(id+'.')))tags.push('local');
  if(methods.some(m=>m.includes('.')&&!m.startsWith(id+'.')))tags.push('imported');
  const title=[type,owner,ref,target,'slot '+start,...tags,...native.filter(h=>labels[h][0]==='review')].join(' ');
  catalog.push([r,title]);items.push([r,ref,owner,types.get(ref).name,target,type,code,+start,+width,+n,+limit,methods,tags]);
 }
 const data={type_maps:raw,type_windows:rows,type_window_sites:sites};
 return {catalog,items,labels,calls,js:'window.typeWindows='+JSON.stringify({items,labels,calls})+';\n',data};
}

function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#57612abc.3.5'},window={};
 new Function('window','location','document',js+'\n'+read('Type-windows.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);

 assert(details().includes('IOnDynamicUpdate')&&details().includes('28810676.13fa'));
 els.local.onclick();assert(details().includes('eb70469c.53ee1'));
 els.event.onclick();assert(details().includes('IOnDynamicUpdateWithEvent')&&details().includes('28810676.5e0'));
 els.route.onclick();assert(details().includes('TASK_VEHICLE_FOLLOW_WAYPOINT_RECORDING'));
 els.empty.onclick();assert(details().includes('EMPTY OWNER'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',5176],['exact',5169],['empty',7],['unnamed',30],['annotated',552],['review',20],['local',4404],['imported',1209]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='57612abc.3 28810676.13fa';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
}
const pins={
 type_maps:'d6d2e4b0b71a40ce4a9d53311c013fcbd93ec0e55003d64201e8f870fb6abd28',
 type_windows:'b697d9ed76ef58b6305c92277aa91d186b8307a9d6452da5718c760c538ad004',
 type_window_sites:'992da94329298c8f17329fdfa5fdcd2d22175d815a42643f8f541738e38abf3f'};
function verify(db,privateScan=false){
 const raw=db.prepare('SELECT * FROM type_maps ORDER BY rowid').all().map(Object.values);
 if(privateScan)assert.deepEqual(scan(db),raw);
 const out=derive(db,raw);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  if(t!=='type_maps')assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='typewindow' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Type-window-data.js')===out.js);browser(out.js);
 console.log('Verified 93,614 slot ranges, 5,176 named references and 2,029 annotated call sites.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,scan(db)),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='typewindow'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Interface slots. See Type-windows.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS type_maps_key ON type_maps(program,local_index);CREATE UNIQUE INDEX IF NOT EXISTS type_windows_key ON type_windows(owner_ref,pair_index);CREATE UNIQUE INDEX IF NOT EXISTS type_window_site_key ON type_window_sites(program,site)');
  const add=db.prepare("INSERT INTO catalog VALUES('typewindow',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Type-window-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
