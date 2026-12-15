// Reproduce names from archive stems, related filenames and pinned OpenRage text inventories.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {joaat,name64}=require('./archive-names.cjs');
const file=s=>path.join(__dirname,s),read=s=>fs.readFileSync(file(s),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const inputs={
 'names-text.tsv':'02f4ab8e0b563d1974edaf6a70ce8b1823d8e0a983c6b9a76729d0bd5847936f',
 'names-text64.tsv':'091aaa5003887f130a208cf394b7f371e250db302a75dea2d2919ce216181b2c'
};
const fields='archive ordinal kind hash stored_joaat name method source source_row'.split(' ');
const csv=rows=>[fields.join(','),...rows.map(x=>x.join(','))].join('\n')+'\n';
const pin='455d85dbf34cd6ed0586b3be00844f1d65902e57ab8a1d59a3a42660bed95ede';
function derive(db,r,local){
 const q=s=>db.prepare(s).all(),files=new Map(),words=new Map(),prior=new Set();
 for(const x of q("select hash from archive_name_matches union select file_hash from waypoint_names union select file_hash from language_names"))prior.add(x.hash);
 for(const x of r.prepare('select archive,ordinal,kind,hash,joaat from files where name is null order by archive,ordinal').iterate()){
  if(prior.has(x.hash))continue;
  if(!files.has(x.hash))files.set(x.hash,[]);
  files.get(x.hash).push(x);
 }
 const propose=(name,method,source,row)=>{
  if(!name)return;
  const hash=name64(name);if(!files.has(hash))return;
  if(words.has(hash)){assert.equal(words.get(hash)[0],name);return}
  assert(/^[a-z0-9_@.\/+\-]+$/.test(name));
  words.set(hash,[name,method,source,String(row)]);
 };
 const hd=new Map(),addHD=(base,x)=>{if(!hd.has(base))hd.set(base,[x.archive,x.ordinal])};
 const kinds=new Set('zdd zdr zbdr zft zbft ztd zfid zlfc zfc zmap ztyp'.split(' '));
 for(const x of r.prepare("select archive,ordinal,name,kind from files where name is not null order by archive,ordinal").iterate()){
  const name=x.name.toLowerCase();
  if(/[.\/+]/.test(name))propose(name.split('/').pop().split(/[.+]/)[0],'stem',x.archive,x.ordinal);
  if(kinds.has(x.kind))addHD(name.split('+')[0].replace(/_(?:hi|lo|low|lod[0-9]?|mid|slod[0-9]?|hd|vlow)$/,''),x);
 }
 for(const x of q('select archive,ordinal,kind,name from archive_name_matches order by archive,ordinal'))if(kinds.has(x.kind))addHD(x.name.split('+')[0],x);
 for(const [base,[archive,ordinal]] of hd)propose(base+'_hd','hd',archive,ordinal);
 if(local){
  for(const [f,sum] of Object.entries(inputs)){
   const b=fs.readFileSync(file('../Lab/ragetools/openrage-0.2.0-windows-x64/gta6_script_names/'+f));
   assert.equal(sha(b),sum);
   const lines=b.toString('utf8').trimEnd().split(/\r?\n/);
   for(let i=1;i<lines.length;i++){
    const w=lines[i].split('\t')[1].toLowerCase();
    const hash=name64(w);
    if(files.has(hash)){
     assert.equal(lines[i].split('\t')[0].slice(2).toLowerCase(),f==='names-text.tsv'?joaat(w):hash);
     propose(w,'text',f,i+1);
    }
   }
  }
 }else{
  const text=read('File-name-evidence.csv');assert.equal(sha(text),pin);
  for(const line of text.trimEnd().split('\n').slice(1)){
   const [,,,,,name,method,f,i]=line.split(',');
   if(Object.hasOwn(inputs,f)){assert(+i>1);propose(name,method,f,i)}
  }
 }
 const assets=new Set(q("select asset from asset_list_entries").map(x=>x.asset)),rows=[],cards=[],catalog=[];
 for(const hash of [...words.keys()].sort()){
  const [name,method,source,row]=words.get(hash),list=[],key=joaat(name),origin=Object.hasOwn(inputs,source)?'OpenRage':'Archive';
  for(const {archive,ordinal,kind,joaat:j} of files.get(hash)){
   if(j!==null)assert.equal(j,key);
   const ref=[archive,String(ordinal),kind,hash,j||'',name,method,source,row];assert(!ref.some(s=>/[,\n\r]/.test(s)));
   rows.push(ref);list.push([archive,ordinal,kind,j||'']);
  }
  const dual=list.filter(x=>x[3]).length,tags=[origin,method,dual?'dual':'single'];
  if(dual&&dual<list.length)tags.push('single');
  if(assets.has(hash))tags.push('asset');
  if(list.some(x=>x[2]==='zldbmt'))tags.push('language');
  cards.push([hash,name,key,tags,source,row,list]);
  catalog.push([hash,[name,...tags,key,...new Set(list.map(x=>x[2])),list.length+' files',dual+' dual matches'].join(' ')]);
 }
 assert.equal(cards.length,5328);assert.equal(rows.length,5641);
 assert.equal(rows.filter(x=>x[4]).length,226);
 assert.equal(cards.filter(x=>x[3].includes('asset')).length,117);
 assert.equal(cards.filter(x=>x[3].includes('language')).length,8);
 assert.equal(cards.filter(x=>x[3][0]==='OpenRage').length,279);
 return {rows,cards,catalog,js:'window.fileNames='+JSON.stringify(cards)+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#0aa200e56a51322e'},window={};
 new Function('window','location','document',js+'\n'+read('File-names.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('tl_notebook_page_08')&&details().includes('Asset-list.html#0aa200e56a51322e'));
 els.second.onclick();assert(details().includes('Both hashes')&&details().includes('64-bit only'));
 els.third.onclick();assert(details().includes('Language-tables.html#27dd738f5d3893d2'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',5328],['Archive',5049],['OpenRage',279],['asset',117],['language',8],['dual',119],['single',5231]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='s14_e03_016_hd 411459';els.q.oninput();assert(details().includes('000509b17d674f78'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
function check(db,out){
 assert.equal(sha(csv(out.rows)),pin);
 assert(read('File-name-evidence.csv')===csv(out.rows));
 assert(read('File-name-data.js')===out.js);
 assert.deepEqual(db.prepare('select * from file_name_evidence order by rowid').all().map(Object.values),out.rows);
 assert.deepEqual(db.prepare("select ref,title from catalog where kind='filename' order by rowid").all().map(Object.values),out.catalog);
 browser(out.js);
 console.log('Verified 5,328 candidate names, 5,641 archive entries and 226 stored JOAAT matches.');
}
exports.verify=(db,r,local=false)=>check(db,derive(db,r,local));
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),r=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const out=derive(db,r,true);
 assert.equal(sha(csv(out.rows)),pin);browser(out.js);
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec('CREATE TABLE IF NOT EXISTS file_name_evidence('+fields.map(n=>n+' TEXT NOT NULL').join(',')+',UNIQUE(archive,ordinal));DELETE FROM file_name_evidence;CREATE INDEX IF NOT EXISTS filename_hash ON file_name_evidence(hash)');
  const add=db.prepare('INSERT INTO file_name_evidence VALUES('+fields.map(()=>'?').join(',')+')');
  for(const row of out.rows)add.run(...row);
  db.exec("DELETE FROM coverage WHERE dataset='file_name_evidence';DELETE FROM catalog WHERE kind='filename'");
  db.prepare("INSERT INTO coverage VALUES('file_name_evidence',?,?)").run(out.rows.length,'Candidate names by archive and ordinal. See File-names.md.');
  const cat=db.prepare("INSERT INTO catalog VALUES('filename',?,?)");for(const row of out.catalog)cat.run(...row);
  fs.writeFileSync(file('File-name-evidence.csv'),csv(out.rows).replaceAll('\n','\r\n'));
  fs.writeFileSync(file('File-name-data.js'),out.js);
  check(db,out);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();r.close()}
}
