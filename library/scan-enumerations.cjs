// Private, read-only Series X 1.0.2.1 metadata scan. Only derived index records go into the library.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const word=v=>v.toString(16).padStart(8,'0');
function decode(b){
 assert.equal(b.toString('ascii',0,4),'PSIN');
 const chunks=[];
 let p=0;
 while(p<b.length){
  assert(p+8<=b.length);
  const size=b.readUInt32BE(p+4);assert(size>=8&&p+size<=b.length);
  chunks.push([b.toString('ascii',p,p+4),p+8,p+size]);p+=size;
 }
 assert.deepEqual(chunks.map(x=>x[0]),['PSIN','LSCH','LENM','LSNS','LGID','LRSC','CHKS']);
 const [,start,end]=chunks[2],u=i=>b.readUInt32LE(i);
 let i=start;const definitions=[];
 while(i+24<=end&&u(i+8)===0xeeeeeeee&&u(i+12)===0xeeeeeeee){
  assert(u(i+16)>0&&u(i+20)===0);
  definitions.push({id:word(u(i)),tag:word(u(i+4)),count:u(i+16),items:[]});i+=24;
 }
 assert.equal(i+definitions.reduce((sum,d)=>sum+d.count*16,0),end);
 for(const d of definitions){
  for(let j=0;j<d.count;j++,i+=16){
   const v=u(i),hi=u(i+4);assert(hi===0||(hi===0xffffffff&&v>=0x80000000));
   assert.equal(u(i+12),0);
   d.items.push([word(u(i+8)),word(hi)+word(v)]);
  }
 }
 assert.equal(i,end);
 return definitions;
}
function scan(res){
 const dir=path.resolve(__dirname,'../Lab/bench');
 const indexed=res.prepare("SELECT archive,ordinal,hash,path,bytes FROM files WHERE kind='zmt' ORDER BY archive,ordinal").all();
 const parents=new Map(res.prepare("SELECT archive,hash,path FROM files WHERE kind='rpf'").all().map(x=>[path.basename(x.archive)+'/'+x.hash,x.path]));
 const group=Object.groupBy(indexed,x=>path.basename(x.archive)+'/'+x.hash),seen=new Set(),byFile=new Map();
 for(const d of ['metadata71','levels71','goal69/data','goal69/single']){
  const base=path.join(dir,d);
  for(const f of fs.readdirSync(base,{recursive:true}).filter(f=>f.endsWith('.zmt'))){
   const parts=f.split(path.sep),archive=parts.length===1?'data.rpf':parts[0],hash=path.basename(f,'.zmt');
   let rows=group[archive+'/'+hash];
   assert(rows,archive+'/'+hash);
   if(rows.length>1){
    const parent=parents.get(archive+'/'+path.basename(parts.at(-2),'.rpf'));assert(parent);
    rows=rows.filter(x=>x.path.startsWith(parent+'/'));
   }
   assert.equal(rows.length,1);
   const row=rows[0],ref=row.archive+'/'+row.ordinal;
   assert(!seen.has(ref));seen.add(ref);
   const filename=path.join(base,f);assert.equal(fs.statSync(filename).size,row.bytes);
   byFile.set(ref,filename);
  }
 }
 assert.equal(seen.size,29266);
 const inventory=[],members=[],sources=[],unique=new Map(),totals={};
 for(const row of indexed){
  const f=byFile.get(row.archive+'/'+row.ordinal);
  if(!f){assert.equal(row.archive,'levels.rpf');continue}
  const b=fs.readFileSync(f);
  const header=b.toString('hex',0,4);totals[header]=(totals[header]||0)+1;
  if(header!=='5053494e'||b.toString('ascii',b.readUInt32BE(4),b.readUInt32BE(4)+4)==='PMAP')continue;
  const defs=decode(b);
  inventory.push([row.archive,String(row.ordinal),row.hash,String(defs.length),sha(b)]);
  for(const [index,d] of defs.entries()){
   const k=d.id+'.'+d.tag;
   sources.push([k,row.archive,String(row.ordinal),String(index)]);
   if(unique.has(k))assert.deepEqual(unique.get(k),d.items);
   else unique.set(k,d.items);
  }
 }
 assert.deepEqual(totals,{'5053494e':18791,'00000000':8982,'52424630':1493});
 for(const k of [...unique.keys()].sort()){
  unique.get(k).forEach(([member,value],i)=>members.push([k,String(i),member,value]));
 }
 return {inventory,sources,members};
}
function eligible(n){return n>0xffff&&n<0xffff0000&&(n&(n-1))!==0}
function keyMap(members){
 const by=new Map();
 for(const [ref,,member,value] of members){
  const key=value.slice(-8);if(!eligible(parseInt(key,16)))continue;
  if(!by.has(key))by.set(key,new Set());
  by.get(key).add(ref.slice(0,8));
 }
 return new Map([...by].filter(([,ids])=>ids.size===1).map(([k,ids])=>[k,[...ids][0]]));
}
function links(db,members){
 const candidates=keyMap(members),out=[];
 for(const {id} of db.prepare('SELECT id FROM programs ORDER BY id').iterate()){
  const text=fs.readFileSync(path.join(__dirname,'../Lab/bench/all-routines/script_code',id+'.txt'),'utf8');
  for(const f of text.split(/^function 0x/m).slice(1)){
   if(!f.includes('native 0x')||!f.includes('const.u32 0x'))continue;
   const routine=f.match(/^\w+/)[0],jumps=new Set(),hits=[];
   let last='';
   for(const m of f.matchAll(/^ +([a-f0-9]+) +([a-f0-9]{3}) ([^\r\n]*)/gm)){
    const op=m[3].slice(32).trim();
    const branch=op.match(/^(?:br\.|jmp)\S* 0x([0-9a-f]+)$/);
    if(branch)jumps.add(parseInt(branch[1],16));
    if(last){
     const rva=op.match(/^native 0x(\w+) args=[1-9]\d* results=\d+$/)?.[1];
     if(rva&&candidates.has(last))hits.push([id,routine,m[1],rva,candidates.get(last),last]);
    }
    last=op.match(/^const\.u32 0x(\w+)$/)?.[1]?.padStart(8,'0');
   }
   for(const row of hits)if(!jumps.has(parseInt(row[2],16)))out.push(row);
  }
 }
 return out;
}
module.exports={scan,decode,keyMap,links};
