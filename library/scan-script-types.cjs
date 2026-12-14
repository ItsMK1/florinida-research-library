// Read-only scan of private Series X 1.0.2.1 bodies. See Script-types.md for field evidence.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true});
const read=file=>fs.readFileSync(file,'utf8').trim().split(/\r?\n/).slice(1);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const programs=new Map(db.prepare('SELECT id,metadata FROM programs ORDER BY id').all().map(r=>[r.id,JSON.parse(r.metadata)]));
const bodies=new Map(read('Native-program-checks.csv').map(l=>{const [id,k,h]=l.split(',');return [id,[k,h]]}));
const dir='../Lab/bench/label-audit';
const paths=fs.readdirSync(dir,{recursive:true}).filter(s=>s.endsWith('.zscript'));
const source='../Lab/ragetools/openrage-0.2.0-windows-x64/gta6_script_names/names-types.tsv';
assert.equal(sha(fs.readFileSync(source)),'d046bc1278a2b0c9b22fe1587be030662902e7b11391022d4128c3e833373412');
const types=[],imports=[],seen=new Set(),lookup=new Map();
for(const line of read(source)){
 const [k,j,name]=line.split('\t');
 lookup.set(k.slice(2).toLowerCase(),[j.slice(2).toLowerCase(),name,'OpenRage']);
}
const additions=JSON.parse(fs.readFileSync('Script-type-matches.json','utf8'));
for(const [k,name] of additions){
 assert(!lookup.has(k));lookup.set(k,[null,name,'local']);
}
const used=new Set();
for(const f of paths){
 const b=fs.readFileSync(path.join(dir,f)),u=i=>b.readUInt32LE(i),hex=i=>u(i).toString(16).padStart(8,'0');
 const id=hex(16),p=programs.get(id);
 assert(p&&!seen.has(id));seen.add(id);
 assert.deepEqual([path.basename(f,'.zscript'),sha(b)],bodies.get(id));
 const area=(at,count,width)=>{
  if(count===0)return 0;
  const pos=Number(b.readBigUInt64LE(at)-0x50000000n);
  assert(pos>=0&&pos+count*width<=b.length);return pos;
 };
 assert.equal(p.name_hash,hex(0x114));assert.equal(p.types,u(0x28));
 const start=area(0x30,p.types,136);
 for(let i=0;i<p.types;i++){
  const off=start+i*136,k=b.readBigUInt64LE(off+16).toString(16).padStart(16,'0'),j=hex(off+24);
  assert.equal(u(off+28),i);
  const [other,name,origin]=lookup.get(k)||[null,'',''];
  if(other)assert.equal(other,j);
  if(origin==='local')used.add(k);
  types.push([id,i,k,j,name,origin]);
 }
 assert.equal(p.modules.length,u(0x140));assert.equal(p.modules[0],id);
 const base=area(0x148,p.modules.length,24);
 let next=p.types;
 for(let i=1;i<p.modules.length;i++){
  const off=base+i*24,target=hex(off+8),other=programs.get(target),lo=u(off+16),hi=u(off+20);
  assert.equal(p.modules[i],target);assert.equal(hex(off),other.name_hash);
  assert.equal(lo,next);assert.equal(hi-lo,other.types);next=hi;
  imports.push([id,i,target,hex(off),lo,hi]);
 }
}
assert.equal(seen.size,746);assert.equal(used.size,additions.length);
const order=([a,i],[b,j])=>a<b?-1:a>b?1:i-j;
types.sort(order);imports.sort(order);
db.close();
require('./script-types.cjs').save(types,imports);
