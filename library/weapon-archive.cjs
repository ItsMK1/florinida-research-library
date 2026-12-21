// Standalone supplement for Florinida v2026.12.21. Use the two release databases.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {name64,joaat}=require('./archive-names.cjs');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true}),res=new DatabaseSync('Resources.sqlite',{readOnly:true});
const get=s=>db.prepare(s).all(),query=s=>res.prepare(s).all(),key=x=>x.archive+':'+x.ordinal;
const files=query("select * from files where archive='data.rpf' and path like 'data.rpf/models/weapons.rpf/%' order by ordinal");
assert.equal(files.length,2896);
const known=new Map();
for(const [table,sql] of [
 ['Earlier archives',"select archive,ordinal,name,source from archive_name_matches where archive='data.rpf'"],
 ['File names',"select archive,ordinal,name,method source from file_name_evidence where archive='data.rpf'"],
 ['Community',"select archive,ordinal,name,source from refresh_files join refresh_names on hash=file_hash where archive='data.rpf'"]
])for(const x of get(sql)){assert(!known.has(key(x)));known.set(key(x),[x.name,table,x.source])}
const models=get("select * from weapon_model_names");
const byAsset=new Map(models.map(x=>[x.asset,x]));
for(const x of models){assert.equal(name64(x.name),x.asset);assert.equal(joaat(x.name),x.model)}
const candidates=new Map(),newModels=new Map(),names=new Set();
for(const f of files){
 const match=f.name?[f.name,'Original','Resources.sqlite']:known.get(key(f));
 if(match){assert.equal(name64(match[0]),f.hash);names.add(match[0]);candidates.set(f.hash,match)}
}
const slots=Object.groupBy(get("select distinct model,model_name,weapon_name,slot from weapon_slot_options order by model,weapon_name,slot"),x=>x.model_name);
const derived=new Map();
for(const n of names)if(n.endsWith('_hi')&&names.has(n.slice(0,-3)+'_mid')){
 const stem=n.slice(0,-3),hash=name64(stem);
 assert(!derived.has(hash)||derived.get(hash)===stem);derived.set(hash,stem)
}
const rows=[];
function add(f,name,method,source){
 assert(name&&/^[a-z0-9._]+$/.test(name),String(name));assert.equal(name64(name),f.hash);
 const j=joaat(name);if(f.joaat)assert.equal(j,f.joaat);
 const base=name.replace(/_(hi|mid)$/,'');
 const group=[base,base+'_hi',base+'_mid'].filter(x=>names.has(x)&&x!==name);
 const refs=(slots[name]||[]).map(x=>{assert.equal(x.model,j);return x.weapon_name+' / 0x'+x.slot});
 rows.push({name,kind:f.kind,hash64:'0x'+f.hash,computed_joaat:'0x'+j,method,source,archive:f.archive,ordinal:f.ordinal,bytes:f.bytes,related_names:group.join(' | '),exact_weapon_slots:refs.join(' | '),stored_joaat:f.joaat?'0x'+f.joaat:''})
}
for(const f of files){
 if(candidates.has(f.hash))continue;
 const m=byAsset.get(f.hash),guess=derived.get(f.hash);
 if(m){
  assert.equal(m.archive_path,f.path);
  if(guess)assert.equal(m.name,guess);
  candidates.set(f.hash,[m.name,'Model link','weapon_model_names']);newModels.set(f.hash,m.name)
 }else{
  assert(guess,f.hash);assert.equal(f.joaat,null);
  newModels.set(f.hash,guess);
  candidates.set(f.hash,[guess,'Paired variants',guess+'_hi + '+guess+'_mid'])
 }
}
assert.equal(newModels.size,860);
for(const [name] of candidates.values())names.add(name);
for(const f of files)add(f,...candidates.get(f.hash));
assert.equal(rows.filter(x=>x.method==='Paired variants').length,7);
assert.equal(rows.filter(x=>x.method==='Model link').length,853);
assert.equal(new Set(rows.map(x=>x.hash64)).size,2896);
const side=[];
for(const f of res.prepare("select archive,ordinal,kind,hash,joaat,bytes from files where name is null and kind in ('zbft','zbdr','zsm') order by archive,ordinal").iterate()){
 if(!newModels.has(f.hash))continue;
 side.push(f);
}
const covered=new Set();
for(const table of ['archive_name_matches','file_name_evidence','refresh_files']){
 for(const x of db.prepare('select archive,ordinal from '+table+" where kind in ('zbft','zbdr','zsm')").iterate())covered.add(key(x));
}
for(const f of side)if(!covered.has(key(f)))add(f,newModels.get(f.hash),'Related file',candidates.get(f.hash)[2]);
assert.equal(rows.length,2968);assert.equal(new Set(rows.map(key)).size,rows.length);
const columns=Object.keys(rows[0]);
const csv=[columns.join(','),...rows.map(r=>columns.map(c=>{const s=String(r[c]);assert(!/[",\r\n]/.test(s));return s}).join(','))].join('\r\n')+'\r\n';
const template=fs.readFileSync('Weapon-archive.template.txt','utf8');
const html=template.replace('/*ROWS*/',()=>JSON.stringify(rows).replace(/</g,'\\u003c'));
new Function(html.split('<script>')[1].split('</script>')[0]);
for(const [file,text] of [['Weapon-archive.csv',csv],['Weapon-archive.html',html]]){
 if(process.argv.includes('--check')){
  // The release builder adds its shared attribution footer before the first script.
  const published=fs.readFileSync(file,'utf8');
  const body=file.endsWith('.html')?published.replace(/<footer style="margin:24px 4%;[^>]+>Source credit by searchable-entry count: [^\n]*?<\/footer>(?=<script>)/,''):published;
  assert(body===text,file)
 }
 else fs.writeFileSync(file,text)
}
console.log(rows.length,'files,',rows.filter(r=>r.exact_weapon_slots&&r.archive==='data.rpf').length,'with direct slot references');
console.log('Evidence',Object.entries(Object.groupBy(rows,r=>r.method)).map(([k,a])=>[k,a.length]));
db.close();res.close();
