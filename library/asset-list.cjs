// Cross-check one script type against archive inventory, placement records and existing name sources.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');


function joaat(s){
 let h=0;
 for(const ch of Buffer.from(s.toLowerCase())){h=Math.imul(h+ch,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;
 return (Math.imul(h,32769)>>>0).toString(16).padStart(8,'0');
}
// Asset names are normalized to lowercase before hashing.
function name64(name){
 const u=x=>BigInt.asUintN(64,x),rot=(x,n)=>u((x<<n)|(x>>(64n-n)));
 const mix=x=>{
  x=u((x^(x>>33n))*0xff51afd7ed558ccdn);
  x=u((x^(x>>33n))*0xc4ceb9fe1a85ec53n);
  return x^(x>>33n);
 };
 const data=Buffer.from(name),c=0x87c37b91114253d5n,d=0x4cf5ad432745937fn;
 let a=0n,b=0n;
 for(let i=0;i<data.length;i+=16){
  const chunk=Buffer.alloc(16);
  data.copy(chunk,0,i,i+16);
  a^=u(rot(u(chunk.readBigUInt64LE(0)*c),31n)*d);
  if(i+16<=data.length)a=u((rot(a,27n)+b)*5n+0x52dce729n);
  b^=u(rot(u(chunk.readBigUInt64LE(8)*d),33n)*c);
  if(i+16<=data.length)b=u((rot(b,31n)+a)*5n+0x38495ab5n);
 }
 a^=BigInt(data.length);b^=BigInt(data.length);
 a=u(a+b);b=u(a+b);
 return u(mix(a)+mix(b)).toString(16).padStart(16,'0');
}
const unique=a=>[...new Set(a)].sort();
const tables={
 asset_list_entries:['Asset-list-entries.csv','position asset file_hits placement_rows distinct_layouts name_sources'],
 asset_list_names:['Asset-list-names.csv','asset name hash32 source stored_hash32'],
 asset_list_files:['Asset-list-files.csv','asset archive ordinal kind'],
 asset_list_placements:['Asset-list-placements.csv','asset layout kind entity model records position']
};
function csv(t,rows){return tables[t][1].replaceAll(' ',',')+'\n'+rows.map(row=>row.map(v=>/[,\r\n"]/.test(v)?'"'+v.replaceAll('"','""')+'"':v).join(',')).join('\n')+'\n'}
function derive(db,resources){
 const q=s=>db.prepare(s).all();
 const arr=q("SELECT values_hex FROM script_enum_lists WHERE program='48391b87' AND local_index='2225' AND width='8'")[0].values_hex.split(' ');
 const index=new Map(arr.map((v,i)=>[v,i]));assert.equal(index.size,36510);assert.equal(index.size,arr.length);
 const files=[],spellings=new Map(),catalog=[],items=[],entries=[];
 function add(asset,label,source,stored=''){
  if(!index.has(asset)||!label)return;
  const name=label.toLowerCase();
  if(name64(name)!==asset)return;
  const h=joaat(name);if(stored)assert.equal(h,stored);
  const k=asset+' '+name+' '+source;
  if(!spellings.has(k)||stored)spellings.set(k,[asset,name,h,source,stored]);
 }
 for(const r of resources.prepare("SELECT hash,archive,ordinal,kind,name,joaat FROM files ORDER BY rowid").iterate()){
  if(!index.has(r.hash))continue;
  files.push([r.hash,r.archive,String(r.ordinal),r.kind]);
  add(r.hash,r.name,'Archive',r.joaat||'');
 }
 files.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]<b[1]?-1:a[1]>b[1]?1:a[2]-b[2]);
 for(const r of q("SELECT hash,name,id FROM verified_names WHERE kind IN ('prop','ped')"))add(r.hash,r.name,'Verified',r.id);
 for(const r of q("SELECT key,label FROM menu_entries WHERE menu='ViceMenu' AND kind='spawner'"))add(r.key,r.label,'ViceMenu');
 for(const r of q("SELECT metadata FROM menu_entries WHERE menu='Kerosene' AND kind IN ('ped','vehicle')")){
  const m=JSON.parse(r.metadata);add(m.model_key,m.name,'Kerosene menu');
 }
 for(const r of q("SELECT data FROM kerosene_research WHERE topic IN ('objects','vehicles','peds')")){
  const a=JSON.parse(r.data),clean=v=>v.toLowerCase().replace(/^0x/,'');
  add(clean(a.at(-1)),a[0],'Kerosene research',clean(a.at(-2)));
 }
 for(const r of q("SELECT DISTINCT hash,name,source FROM file_name_evidence WHERE method='text'"))add(r.hash,r.name,'OpenRage '+r.source,r.source==='names-text.tsv'?joaat(r.name):'');
 const names=[...spellings.keys()].sort().map(k=>spellings.get(k));
 const placed=q('SELECT asset,layout,kind,entity,model,count(*) n FROM placements WHERE asset IS NOT NULL GROUP BY asset,layout,kind,entity,model ORDER BY asset,layout,kind,entity,model').map(r=>[r.asset,r.layout,r.kind,r.entity,r.model,String(r.n),String(index.get(r.asset)??'')]);
 const N=Object.groupBy(names,r=>r[0]),F=Object.groupBy(files,r=>r[0]),P=Object.groupBy(placed,r=>r[0]);
 const layouts=Object.fromEntries(q("SELECT layout,layout_name FROM layout_pairs WHERE layout_name<>'' ORDER BY layout,layout_name").map(x=>[x.layout,x.layout_name]));
 const associated=Object.groupBy(q("SELECT l.layout,l.program,n.name FROM layout_pairs l JOIN program_names n ON l.program=n.id ORDER BY l.layout,l.program"),x=>x.layout);
 const named=Object.fromEntries(Object.entries(associated).map(([k,v])=>[k,v.map(x=>x.name+' ('+x.program+')')]));
 const unknown=new Set(q("SELECT id FROM programs EXCEPT SELECT id FROM program_names").map(x=>x.id));
 const notes=Object.groupBy(q('SELECT layout,program FROM layout_pairs ORDER BY layout,program').filter(x=>unknown.has(x.program)),x=>x.layout);
 const unnamed=Object.fromEntries(Object.entries(notes).map(([id,v])=>[id,v.map(x=>x.program)]));
 for(const [i,asset] of arr.entries()){
  const n=N[asset]||[],f=F[asset]||[],p=P[asset]||[];
  const sources=unique(n.map(r=>r[3])),labels=unique(n.map(r=>r[1])),ids=unique(p.map(r=>r[1])),rows=p.reduce((s,r)=>s+Number(r[5]),0);
  const tags=[f.length?'archive':'no-file',n.length?'named':'unresolved',p.length?'placed':'no-placement'];
  const programs=unique(ids.flatMap(id=>unnamed[id]||[]));if(programs.length)tags.push('unnamed-script');
  if(p.some(r=>n.some(x=>x[2]===r[4])))tags.push('model-key');
  if(sources.length>1)tags.push('multiple');
  if(n.some(r=>r[4]))tags.push('both-hashes');
  entries.push([String(i),asset,String(f.length),String(rows),String(ids.length),sources.join(' | ')]);
  if(p.length)catalog.push([asset,[asset,'position '+i,labels.join(' '),rows+' placements',ids.length+' layouts',...tags,...unique([...programs,...ids.flatMap(id=>named[id]||[])])].filter(Boolean).join(' ')]);
  items.push([asset,i,n.map(r=>r.slice(1)),f.map(r=>r.slice(1)),p.map(r=>r.slice(1,6)),tags,rows]);
 }
 assert.equal(entries.length,36510);
 assert.equal(catalog.length,2472);
 assert.equal(items.filter(x=>x[5].includes('model-key')).length,2319);
 assert.equal(items.filter(x=>x[5].includes('named')).length,16859);
 assert.equal(items.filter(x=>x[5].includes('archive')).length,31900);
 const missing=placed.filter(x=>!x[6]);assert.deepEqual(missing,[['01459c7a01b7f751','41671dd4','vehicles','20e92324','de0e74c5','3','']]);
 const data={asset_list_entries:entries,asset_list_names:names,asset_list_files:files,asset_list_placements:placed};
 return {catalog,items,data,js:'window.assetIndex='+JSON.stringify({items,layouts,unnamed,named,missing})+';\n'};
}

function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#a6e33afd43bec537'},window={};
 new Function('window','location','document',js+'\n'+read('Asset-list.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('prop_am_notes_markings_puzzle_01a')&&details().includes('b1501266')&&details().includes('63119be6')&&details().includes('20504'));
 assert(els.exception.textContent.includes('01459c7a01b7f751')&&els.exception.textContent.includes('trunkopenpython'));
 els.radio.onclick();assert(details().includes('prop_am_walkie_talkie_01a')&&details().includes('ambientobjectiveflowtasks (eb70469c)'));
 els.unfiled.onclick();assert(details().includes('No file')&&details().includes('35 placement rows'));
 els.zero.onclick();assert(details().includes('POSITION 0')&&details().includes('Name unresolved'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',36510],['archive',31900],['unresolved',19651],['placed',2472],['no-file',4610],['named',16859],['multiple',8159],['both-hashes',8230],['unnamed-script',3],['model-key',2319]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='b1501266 notes_markings';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
 els.q.value='tl_notebook_page_08';els.q.oninput();assert(details().includes('File-names.html#0aa200e56a51322e')&&details().includes('59896431'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 asset_list_entries:'7ad8118b89298ac2ac643f24d85996a8bff48666cdf17f8f31466094822faa83',
 asset_list_names:'9dbc77778a6e3c57ed68329b3db9f51ac1bd45303bf7dc1c04ed000740fcc3b0',
 asset_list_files:'f1b47b3d8d201bc3a040f1c63bf586b27004f846a42fe9b2f3fae592bcf08233',
 asset_list_placements:'f262211d9936d9a565018d21146ab7ba1d1aef7b0b83b11fcfc7f2e33be63bb5'};
function verify(db,resources){

 const out=derive(db,resources);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='assetlist' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Asset-list-data.js')===out.js);browser(out.js);
 console.log('Verified 36,510 asset identifiers, 16,859 matching names and 59,119 file links.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),resources=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const out=derive(db,resources),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='assetlist'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Asset identifiers. See Asset-list.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS asset_list_entries_key ON asset_list_entries(asset);CREATE UNIQUE INDEX IF NOT EXISTS asset_list_names_key ON asset_list_names(asset,name,source);CREATE UNIQUE INDEX IF NOT EXISTS asset_list_file_key ON asset_list_files(archive,ordinal);CREATE UNIQUE INDEX IF NOT EXISTS asset_list_place_key ON asset_list_placements(asset,layout,kind,entity,model)');
  const add=db.prepare("INSERT INTO catalog VALUES('assetlist',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Asset-list-data.js'),out.js);
  verify(db,resources);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();resources.close()}
}
module.exports={verify,name64};
