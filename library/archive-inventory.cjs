const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const files=JSON.parse(fs.readFileSync('../Lab/bench/archive-inventory.json','utf8').replace(/^\uFEFF/,''));
const sum=key=>files.reduce((a,f)=>a+(f[key]??f.types[key]??0),0);
assert.equal(files.length,22);
assert.equal(sum('entries'),1255039);
assert.equal(sum('named'),643935);
assert.equal(sum('mrf'),443);
assert.equal(sum('zscript'),746);
const scripts=new Map(db.prepare('select id,source from programs').all().map(x=>[x.id,x.source]));
const csv=['archive,entries,named,scripts,motion'];
db.exec("begin;drop table if exists archives;create table archives(archive text primary key,entries integer,named integer,scripts integer,motion integer,types text);delete from catalog where kind='archive'; delete from coverage where dataset='archives';");
const save=db.prepare('insert into archives values(?,?,?,?,?,?)'),add=db.prepare("insert into catalog values('archive',?,?)");
for(const f of files){
 assert.equal(f.rc,0);assert.match(f.file,/^[\w/.]+\.rpf$/);
 assert.equal(f.scripts.length,f.types.zscript||0);
 for(const [id] of f.scripts){
  assert(scripts.get(id)?.startsWith(f.file+'@'),id);
  scripts.delete(id);
 }
 const line=[f.file,f.entries,f.named,f.scripts.length,f.types.mrf||0];
 csv.push(line.join(','));
 save.run(...line,JSON.stringify(f.types));
 const labels=Object.entries(f.types).filter(([k,n])=>n&&k).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+n);
 add.run(f.file,f.file+' · '+f.entries+' records · '+f.named+' named · '+labels.join(' · '));
}
assert.equal(scripts.size,0);
db.exec("insert into coverage values('archives',22,'ViceRPF 0.3.3 recursive listings, local name list');commit");
db.close();
fs.writeFileSync('Archive-coverage.csv',csv.join('\r\n')+'\r\n');
console.log('Matched all script IDs by archive across '+files.length+' archives.');
