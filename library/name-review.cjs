// Series X 1.0.2.1. Import the short list only after checking both archive identifiers.
// OpenRage 0.2.0 names and confidences (MIT). Original NativeDB rows stay unchanged.
const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8'),lines=f=>read(f).trim().split(/\r?\n/);
const sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const dir='../Lab/ragetools/openrage-0.2.0-windows-x64/gta6_script_names/';
const inputs={
 'natives-gta6-merged.json':'5256aaaabf2df2302c9f38c0a28f06b32b8a52639a723278e0c5349a4d3d8f50',
 'natives-gta6-labels.tsv':'8b2c32616b75d7238568440ec729a98252ad2498e8bf5b05be96fb172180365d',
 'handlers.tsv':'32db4c4e7f801fb5a896c4b8bc511646dc48bdb75b4b41f72715e3f9786d9f6c'
};
for(const [f,digest] of Object.entries(inputs))assert.equal(sha(dir+f),digest,f);
const db=new DatabaseSync('events.sqlite'),all=s=>db.prepare(s).all();
const resources=new DatabaseSync('Resources.sqlite',{readOnly:true});
const archives=resources.prepare("SELECT joaat,hash FROM files WHERE kind='zscript'").all();
resources.close();
const files=new Map(archives.map(r=>[r.joaat,r.hash]));
assert.equal(files.size,746);
const scripts=lines('Script-name-matches.csv').slice(1).map(l=>l.split(','));
const vice='../Lab/0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe';
const hex=x=>x.toLowerCase().replace(/^0x/,'');
for(const [kind,col] of [['joaat',0],['name64',2]]){
 const hashes=execFileSync(vice,['hash',kind,...scripts.map(r=>r[1])],{windowsHide:true,encoding:'utf8'}).trim().split(/\s+/).map(hex);
 assert.deepEqual(hashes,scripts.map(r=>r[col]));
}
for(const [id,name,key] of scripts){assert.match(name,/^[a-z0-9]+$/);assert.equal(files.get(id),key)}
const merged=JSON.parse(read(dir+'natives-gta6-merged.json')),source=new Map();
assert.match(merged.build,/Xbox 1\.0\.2\.1/);
for(const [ns,group] of Object.entries(merged))if(ns!=='build')
 for(const [hash,v] of Object.entries(group)){assert(!source.has(hex(hash)));source.set(hex(hash),{ns,...v})}
const tsv=(file,skip)=>new Map(lines(dir+file).slice(skip).map(l=>l.split('\t')).map(r=>[hex(r[0]),r]));
const handlers=tsv('handlers.tsv',1),guesses=tsv('natives-gta6-labels.tsv',2);
assert.equal(source.size,6829);assert.equal(handlers.size,6829);
const stats=new Map(all('SELECT rva,min(argc) a,max(argc) b,min(results) c,max(results) d,count(*) sites,count(distinct program) scripts FROM routine_calls GROUP BY rva').map(r=>[r.rva,r]));
const norm=s=>s.split('::').pop().toLowerCase().replace(/^_+/,'');
const base=all("SELECT * FROM natives WHERE confidence='unnamed' ORDER BY hash");
const taken=new Set(all("SELECT name FROM natives WHERE confidence<>'unnamed'").map(r=>norm(r.name))),counts=new Map();
for(const n of base){const k=norm(source.get(n.hash).name);counts.set(k,(counts.get(k)||0)+1)}
const records=[];
for(const {hash,rva,metadata} of base){
 const v=source.get(hash),h=handlers.get(hash),g=guesses.get(hash),s=stats.get(rva);
 assert.equal(parseInt(v.rva,16).toString(16),rva);assert.equal(+h[1],+v.rva);
 assert.equal(v.arg_cells,JSON.parse(metadata).args);
 assert.deepEqual(h.slice(5,7).map(Number),[v.arg_cells,v.return_cells]);assert.equal(+h[8],v.calls);
 if(s)assert.deepEqual([s.a,s.b,s.c,s.d],[v.arg_cells,v.arg_cells,v.return_cells,v.return_cells]);
 if(g)assert.equal(+g[1],+v.rva);
 const estimate=v.confidence==='unnamed',label=estimate?v.estimate:v.ns+'::'+v.name;
 assert.match(label,/^[a-zA-Z0-9_]+::[a-zA-Z0-9_]+$/);
 const flags=[];
 if(!s)flags.push('no local site');
 if((s?.sites||0)!==v.calls)flags.push('site count differs');
 if((s?.scripts||0)!==+h[7])flags.push('caller count differs');
 if(v.confidence.includes('signature-differs'))flags.push('source signature warning');
 if(!estimate&&(taken.has(norm(label))||counts.get(norm(label))>1))flags.push('name reused on another ID');
 const alt=estimate?g?.[2]:v.estimate;
 const different=alt&&alt!==label;
 if(different&&norm(alt)!==norm(label))flags.push('alternate label differs');
 const status=estimate?'estimate':flags.length?'review':'provisional';
 records.push({hash,rva,label,status,source_confidence:estimate?v.estimate_confidence:v.confidence,
   alternate:different?alt:'',alternate_confidence:different?(estimate?g[3]:v.estimate_confidence):'',
   flags:flags.join(' / '),args:v.arg_cells,results:v.return_cells,sites:s?.sites||0,source_sites:v.calls,
   callers:s?.scripts||0,source_callers:+h[7]});
}
assert.equal(records.length,4776);
const columns=Object.keys(records[0]);
const report={build:merged.build,inputs,scripts:scripts.length,baselineNames:462,baselineNativeLabels:2053,
 nativeRows:records.length,localSites:records.reduce((a,r)=>a+r.sites,0),
 siteDifferences:records.filter(r=>r.sites!==r.source_sites).length,withoutSites:records.filter(r=>!r.sites).length,
 statuses:Object.fromEntries(['provisional','review','estimate'].map(k=>[k,records.filter(r=>r.status===k).length]))};
db.exec('BEGIN IMMEDIATE');
try{
 db.exec('CREATE TABLE IF NOT EXISTS native_label_review(hash TEXT PRIMARY KEY,rva TEXT UNIQUE,label TEXT,status TEXT,source_confidence TEXT,alternate TEXT,alternate_confidence TEXT,flags TEXT,args INTEGER,results INTEGER,sites INTEGER,source_sites INTEGER,callers INTEGER,source_callers INTEGER); DELETE FROM native_label_review');
 const add=db.prepare('INSERT INTO native_label_review VALUES('+columns.map(()=>'?').join(',')+')');
 const rowids=new Map(all("SELECT ref,rowid FROM catalog WHERE kind='native'").map(r=>[r.ref,r.rowid]));
 const catalog=db.prepare("UPDATE catalog SET title=? WHERE rowid=?");
 for(const r of records){
  add.run(...Object.values(r));
  const summary='_0x'+r.hash.toUpperCase()+' unnamed '+r.rva+' / OpenRage '+r.status+' '+r.label+' ('+r.source_confidence+')'+(r.flags?' / '+r.flags:'');
  assert.equal(catalog.run(summary,rowids.get(r.hash)).changes,1);
 }
 const existing=new Map(all('SELECT * FROM program_names').map(r=>[r.id,r]));
 for(const [id,name,key] of scripts){
  if(existing.has(id)){assert.equal(existing.get(id).name,name);assert.equal(existing.get(id).name64,key);continue}
  db.prepare("INSERT INTO program_names VALUES(?,?,?,'Local vocabulary / ViceRPF dual hash')").run(id,name,key);
  db.prepare("INSERT INTO verified_names VALUES('script',?,?,?)").run(id,key,name);
  db.prepare("UPDATE catalog SET title=?||' / '||title WHERE ref=? AND kind IN ('script','event')").run(name,id);
  db.prepare("UPDATE catalog SET title=?||substr(title,8) WHERE (ref=? OR ref GLOB ?) AND kind IN ('routine','lead') AND title LIKE 'Unnamed / %'").run(name,id,id+'@*');
  db.prepare("UPDATE catalog SET title=?||substr(title,8) WHERE kind='placement' AND title LIKE ?").run(name,'Unnamed · '+id+' · %');
 }
 db.exec("UPDATE coverage SET records=(SELECT count(*) FROM program_names),source='OpenRage and local vocabulary / ViceRPF dual hash' WHERE dataset='program_names'; UPDATE coverage SET records=(SELECT count(*) FROM verified_names) WHERE dataset='verified_names'; DELETE FROM coverage WHERE dataset='native_label_review'");
 db.prepare('INSERT INTO coverage VALUES(?,?,?)').run('native_label_review',records.length,'OpenRage 0.2.0 compared to local script calls. Provisional labels, review cases and estimates.');
 assert.equal(all('SELECT * FROM program_names').length,542);
 db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
db.close();
const csv=v=>'"'+String(v).replaceAll('"','""')+'"';
fs.writeFileSync('Native-label-review.csv',[columns.join(','),...records.map(r=>Object.values(r).map(csv).join(','))].join('\r\n')+'\r\n');
fs.writeFileSync('Name-review.json',JSON.stringify(report,null,2)+'\n');
console.log(report);
