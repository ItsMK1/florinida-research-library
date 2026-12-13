// Format reference: SixNG v0.38.1, crates/sixng-core/src/movenet.rs (GPL-3.0-only).
// This separate reader retains only IDs, table counts and root state relationships.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(path.resolve(__dirname,'../Lab/bench'));
const db=new DatabaseSync(path.join(__dirname,'events.sqlite'),{readOnly:true});
function probe(b){
 const u=i=>b.readUInt32LE(i),h=i=>u(i).toString(16).padStart(8,'0');
 const out=[];
 for(let i=0;i<b.length;){
  assert.equal(b.toString('ascii',i,i+4),'MoVE');assert.equal(u(i+4),19);
  let cursor=i+32;
  function table(stride){
   const n=u(cursor);cursor+=4;assert(cursor+n*stride<=b.length);
   const a=[];for(let j=0;j<n;j++,cursor+=stride)a.push(stride===4?h(cursor):[h(cursor),b[cursor+4]]);
   return a;
  }
  const requests=table(4),flags=table(4);
  const tail=u(cursor);cursor+=4;
  const params=table(5);cursor+=10;
  const size=u(i+24)-12-4*(requests.length+flags.length);
  assert(size>=8&&cursor+size<=b.length);
  const type=b.readUInt16LE(cursor),root=h(cursor+4),states=[];
  if(type===1){
   const n=b[cursor+18];assert(88+8*n<=size);
   for(let j=0;j<n;j++){
    const p=cursor+88+8*j,dest=p+4+b.readInt32LE(p+4)-cursor;
    assert(dest>=0&&dest+8<=size);states.push([h(p),dest,h(cursor+dest+4)]);
   }
  }
  out.push({crc:h(i+20),type,root,tail,requests,flags,params,states});
  i=cursor+size;
 }
 return out;
}
const entries=db.prepare('select m.source,m.hash,m.name,m.decoded,a.path,a.size from motion_inventory m join archive_entries a on a.source=m.source and a.hash=m.hash order by m.decoded desc,m.source').all();
assert.equal(entries.length,443);
const get=db.prepare('select metadata from networks where source=?');
const numeric=s=>parseInt(s.split('@')[1],16);
entries.sort((a,b)=>a.source.split('@')[0].localeCompare(b.source.split('@')[0])||numeric(a.source)-numeric(b.source));
// SixNG's carver can group neighboring archive members in one decompressed range.
// Only assign members when their lengths sum to exactly the recorded byte count.
const children=new Map();
for(let i=0;i<entries.length;i++){
 const e=entries[i];if(!e.decoded)continue;
 const group=JSON.parse(get.get(e.source).metadata).file;
 const members=entries.slice(i,i+group.networks.length);
 assert.equal(members.reduce((n,q)=>n+q.size,0),group.byte_len);
 for(let j=0;j<members.length;j++){
  const key=members[j].source;
  assert(!children.has(key));assert.equal(key.split('@')[0],e.source.split('@')[0]);
  children.set(key,{container:e.source,index:j,network:group.networks[j]});
 }
}
assert.equal(children.size,443);
const file='motion-verified.jsonl';
const seen=new Set(fs.existsSync(file)?fs.readFileSync(file,'utf8').trim().split(/\r?\n/).filter(Boolean).map(x=>JSON.parse(x).source):[]);
for(const e of entries){
 if(seen.has(e.source))continue;
 const b=execFileSync(process.env.VICE,['cat',process.env.GAME+'/'+e.path,'--names',process.env.VOC],{windowsHide:true,maxBuffer:16000000,timeout:12000,stdio:['ignore','pipe','pipe']});
 assert.equal(b.length,e.size);
 const roots=probe(b);
 const {container,index,network}=children.get(e.source);
 {
  assert.equal(roots.length,1);
  for(const [index,r] of roots.entries()){
   const v=network;
   assert.deepEqual([r.root,r.type,r.crc,r.requests,r.flags],[v.root_hash,v.root_type_id,v.crc,v.requests||[],v.flags||[]]);
   if(r.type===1)assert.deepEqual(r.states.map(s=>s.slice(0,2)),(v.nodes[0].states||[]).map(s=>[s.hash,s.target_offset]));
  }
 }
 fs.appendFileSync(file,JSON.stringify({...e,container,index,roots})+'\n');
}
db.close();
console.log('Verified metadata from',entries.length,'files');
