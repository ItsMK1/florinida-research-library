// Local source validation. Neither raw metadata nor XML is shipped.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const base=path.resolve(__dirname,'../Lab/bench'),archive='pack/story000/story000_script.rpf',parent='0f31641f422ecb7c';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const canonical=m=>JSON.stringify(m,(key,v)=>typeof v==='number'&&key!=='offset'?Math.fround(v):v);
function unpack(b){
 const u=i=>b.readUInt32LE(i),hx=i=>u(i).toString(16).padStart(8,'0'),a=[null];let off=8;
 while(off+16<=b.length&&u(off+8)===0xaaaaaaaa&&u(off+12)===0xaaaaaaaa){a.push({id:hx(off),n:u(off+4)});off+=16}
 assert.equal(b.toString('ascii',0,4),'PSIN');
 let p=b.readUInt32BE(4);while(p+8<=b.length&&b.toString('ascii',p,p+4)!=='LRSC'){const n=b.readUInt32BE(p+4);assert(n>=8);p+=n}
 assert(p+28<=b.length);
 let root=u(p+24);
 for(let block of a.slice(1)){off=Math.ceil(off/16)*16;block.at=off;off+=block.n}
 assert(off<=b.readUInt32BE(4));
 let from=(addr,size)=>{const ptr=Number(b.readBigUInt64LE(addr)),block=a[ptr&0xfffff],delta=Math.floor(ptr/1048576);if(!block||delta+size>block.n)throw Error('array bounds '+[addr,ptr,delta,size,block?.n]);return block.at+delta};
 return {a,b,u,hx,from,root,s:a[root].at};
}
const specs={peds:[256,80,'6FA94088'],vehicles:[280,64,'9EBCFFD7'],objects:[304,64,'A9217B9E'],slot_1e8:[496,64,'3090C057'],slot_230:[568,64,'E9DD4DB8'],waypoints:[328,64,'2679DC22'],volumes:[352,112,'296E1A04'],spheres:[472,64,'DD941A59']};
function decode(b,offset){
 const {a,root,s,u,hx,from}=unpack(b);
 if(a[root].id!=='f4fc446b'||a[root].n!==608||u(s+12)!==1)throw Error('root');
 const m={entry_id:'pack/story000/story000_script.rpf@'+offset.toString(16),offset,name_hash:hx(s+8),version:u(s+12)};
 for(const [k,i] of [['stage_hashes',64],['group_hashes',96]]){
  let n=u(s+i),at=n?from(s+i+8,n*4):0;
  m[k]=Array.from({length:n},(_,j)=>hx(at+j*4));
 }
 const num=i=>b.readFloatLE(i),vec=i=>[num(i),num(i+4),num(i+8)];
 for(const [k,[slot,stride]] of Object.entries(specs)){
  const ar=[],n=b.readUInt16LE(s+slot+8),start=n?from(s+slot,n*32):0;
  for(let i=0;i<n;i++){
   const p=start+i*32,stage_hash=hx(p),count=b.readUInt16LE(p+24),base=count?from(p+16,count*stride):0;
   for(let j=0;j<count;j++){
    const r=base+j*stride;
    const e={stage_hash,entity_hash:hx(r),name_hash:hx(r+(k==='volumes'?64:k==='spheres'?32:48)),position:vec(r+16)};
    if(k==='spheres'){e.heading=num(r+40);e.radius=num(r+44)}
    else e.rotation=vec(r+32);
    if(k==='volumes'){e.scale=vec(r+48);if(u(r+68))e.tag_hash=hx(r+68)}
    if(['peds','vehicles','objects'].includes(k)){
     e.model_hash=hx(r+52);const asset=b.readBigUInt64LE(r+56);
     if(asset)e.asset_id=asset.toString(16).padStart(16,'0');
     if(k==='peds'){
      if(u(r+64))e.outfit_hash=hx(r+64);
      if(u(r+68))e.extra_hash=hx(r+68);
     }
    }
    if(k.startsWith('slot_')){e.model_hash=hx(r+52);e.slot=k}
    ar.push(e);
   }
  }
  if(k.startsWith('slot_')){if(ar.length)(m.secondary_entities??=[]).push(...ar)}else m[k]=ar;
 }
 return m;
}
function derive(db,rows){
 const known=new Set(rows.map(x=>x.name_hash)),refs=new Map(),conflicts=new Set(),direct=[],sites=[],excluded=[];
 for(let m of rows){
  for(const [kind,ar] of Object.entries({stage:m.stage_hashes,group:m.group_hashes,...Object.fromEntries(['peds','vehicles','objects','waypoints','volumes','spheres'].map(k=>[k,m[k].map(x=>x.entity_hash)]))})){
   for(let key of ar){
    if(!key||key==='00000000')continue;
    const prior=refs.get(key);if(prior&&(prior[0]!==m.name_hash||prior[1]!==kind))conflicts.add(key);
    refs.set(key,[m.name_hash,kind]);
   }
  }
 }
 for(let key of conflicts)refs.delete(key);
 for(let {id} of db.prepare('SELECT id FROM programs ORDER BY id').iterate()){
  const body=fs.readFileSync(path.join(base,'all-routines/script_code',id+'.txt'),'utf8');let routine;
  for(const m of body.matchAll(/^function 0x([a-f0-9]+)|^[ \t]*([a-f0-9]+)[ \t]+(02e|02f|032|097) ([a-f0-9]+)/gm)){
   if(m[1]){routine=m[1];continue}
   const op=m[3],data=Buffer.from(m[4],'hex');
   for(let j=0;j<(op==='032'?4:1);j++){
    const k=data.readUInt32LE(j*4).toString(16).padStart(8,'0');
    if(known.has(k))(op==='02e'||op==='032'?direct:excluded).push([id,k,routine,parseInt(m[2],16).toString(16),op,String(j)]);
   }
   if(op!=='02e')continue;
   const k=data.readUInt32LE().toString(16).padStart(8,'0');
   if(refs.has(k))sites.push([id,routine,m[2],k,...refs.get(k)]);
  }
 }
 return {direct,sites,excluded};
}
const fromHex=x=>Buffer.from(x.slice(0,8),'hex').reverse().toString('hex');
function xmlCheck(xml,m){
 assert(xml.includes('<_0xF4FC446B type="_0xF4FC446B"'));
 assert.equal(fromHex(xml.match(/<_0xACEC22BE hex="1">(\w{8})</)[1]),m.name_hash);
 for(const [key,[,,field]] of Object.entries(specs)){
  const entities=key.startsWith('slot_')?(m.secondary_entities||[]).filter(x=>x.slot===key):m[key];
  const body=xml.match(new RegExp('^  <_0x'+field+' n="(\\d+)"(?: />|>([\\s\\S]*?)^  </_0x'+field+'>)','m'));
  assert(body,key);let n=0,stage='',i=0,j=0;
  for(const v of (body[2]||'').matchAll(/^([ ]+)<_0x6098A50E hex="1">([a-f0-9]+)<|^            <_0x0C928991>([^<]+)</gm)){
   if(v[3]){
    const p=v[3].split(',').slice(0,3).map(x=>Math.fround(Number(x)));
    assert.deepEqual(p,entities[j++].position);
   }else if(v[1].length===6){stage=fromHex(v[2]);n++}
   else if(v[1].length===10){const row=entities[i++];assert.equal(row.stage_hash,stage);assert.equal(row.entity_hash,fromHex(v[2]))}
  }
  assert.equal(n,+body[1]);assert.equal(i,entities.length);assert.equal(j,i);
 }
}
function scan(db){
 const raw=path.join(base,'metadata71/story000_script.rpf',parent+'.rpf'),converted=path.join(base,'layouts72/story000_script.rpf',parent+'.rpf');
 const list=JSON.parse(fs.readFileSync(path.join(base,'layout-list72.json'),'utf8')).filter(x=>x.path.startsWith('story000_script.rpf/'+parent+'.rpf/'));
 const entry=JSON.parse(fs.readFileSync(path.join(base,'rage-story000_script.rpf.json'),'utf8')).find(x=>x.hash==='0x'+parent);
 assert.equal(entry.start,51539968);assert.equal(entry.real,entry.stored);assert.equal(list.length,2309);
 const rows=[],info=[],ids=new Set();
 for(const x of list){
  const b=fs.readFileSync(path.join(raw,x.hash+'.zmt')),xml=fs.readFileSync(path.join(converted,x.hash+'.zmt.xml'));
  assert.equal(b.length,x.size);assert(x.offset+x.stored<=entry.real);
  const m=decode(b,entry.start+x.offset);assert(!ids.has(m.name_hash));ids.add(m.name_hash);
  xmlCheck(xml.toString('utf8').replaceAll('\r',''),m);
  const finalRaw=x.chunks>1&&x.chunk_stored.at(-1)[2]===0;
  info.push([m.name_hash,x.hash,String(x.offset),String(x.size),String(x.chunks),finalRaw?'raw_tail':'baseline',sha(b),sha(xml)]);
  rows.push(m);
 }
 return {rows,info,...derive(db,rows)};
}
module.exports={scan,canonical,archive,unpack,decode};
