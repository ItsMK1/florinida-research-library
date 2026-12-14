// Read-only comparison against private zscript bodies extracted with ViceRPF 0.3.3.
// Use OpenRage's compiled instruction reader, independently of its bundled summary.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{DatabaseSync}=require('node:sqlite'),{createHash}=require('node:crypto');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true}),resources=new DatabaseSync('Resources.sqlite',{readOnly:true});
const select=db.prepare('SELECT site,rva,argc,results FROM routine_calls WHERE program=?');
const root='../Lab/bench/label-audit',exe='../Lab/ragetools/openrage-0.2.0-windows-x64/openrage-cli.exe';
const archive=new Map(resources.prepare("SELECT joaat,hash,bytes FROM files WHERE kind='zscript'").all().map(r=>[r.joaat,r]));
const programs=new Map(db.prepare('SELECT id,metadata FROM programs').all().map(r=>[r.id,JSON.parse(r.metadata)]));
const bytePairs=Array.from({length:6},()=>[new Map(),new Map()]);let nativeWord;
const records=[],counts=new Map(db.prepare('SELECT rva FROM natives').all().map(r=>[r.rva,[0,0]]));
const paths=fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.zscript')).sort();
assert.equal(paths.length,746);
for(const file of paths){
 const src=path.join(root,file),buf=fs.readFileSync(src),id=buf.readUInt32LE(16).toString(16).padStart(8,'0');
 const info=programs.get(id),entry=archive.get(id);assert(info&&entry,id);programs.delete(id);
 assert.equal(entry.bytes,buf.length);assert.equal(path.basename(file,'.zscript'),entry.hash);
 const code=Number(buf.readBigUInt64LE(0xe8)-0x50000000n);
 assert.equal(buf.readUInt32LE(0xf8),info.code_bytes);assert(code>=0&&code+info.code_bytes<=buf.length);
 const output=execFileSync(exe,['script','compiled','--natives',src],{encoding:'utf8',maxBuffer:67108864,windowsHide:true});
 assert.equal(output.match(/program hash\s+0x(\w+)/)[1].toLowerCase(),id);
 const expected=new Map(select.all(id).map(r=>[parseInt(r.site,16),r]));
 const seen=new Set(),digest=createHash('sha256');let sites=0;
 for(const m of output.matchAll(/0x([a-f0-9]+)\s+native RVA 0x([a-f0-9]+)\s+args (\d+)\s+results (\d+)/gi)){
  const offset=parseInt(m[1],16),rva=parseInt(m[2],16).toString(16),r=expected.get(offset);
  assert(r&&r.rva===rva&&r.argc===+m[3]&&r.results===+m[4],id+' '+m[0]);
  assert(offset+8<=info.code_bytes);
  // SixNG scriptcode.rs stores encoded operands. Check the same transformation
  // holds at every offset, in addition to comparing the two decoded listings.
  const at=code+offset,word=buf.readUInt16LE(at),value=parseInt(rva,16);
  nativeWord??=word;assert.equal(word,nativeWord);
  for(let j=0;j<6;j++){
   const stored=buf[at+2+j],decoded=j<4?(value>>>(8*j))&255:j===4?r.argc:r.results;
   const [a,b]=bytePairs[j];
   if(!a.has(stored)){assert(!b.has(decoded));a.set(stored,decoded);b.set(decoded,stored)}
   assert.equal(a.get(stored),decoded);
  }
  expected.delete(offset);seen.add(rva);sites++;counts.get(rva)[0]++;
  digest.update([offset,rva,r.argc,r.results].join(',')+'\n');
 }
 for(const key of seen)counts.get(key)[1]++;
 assert.equal(expected.size,0,id);assert.equal(seen.size,info.native_table_count,id);
 records.push([id,entry.hash,createHash('sha256').update(buf).digest('hex'),sites,seen.size,digest.digest('hex')]);
 if(records.length%150===0)console.log(records.length,'bodies checked');
}
assert.equal(programs.size,0);
const save=(file,columns,rows)=>fs.writeFileSync(file,[columns,...rows.map(r=>r.join(','))].join('\r\n')+'\r\n');
save('Native-program-checks.csv','program,name64,body_sha256,sites,handlers,ordered_sites_sha256',records);
save('Native-reader-counts.csv','rva,sites,callers',[...counts].sort().map(([k,v])=>[k,...v]));
console.log(records.length,'programs',records.reduce((a,b)=>a+b[3],0),'matching sites');db.close();resources.close();
