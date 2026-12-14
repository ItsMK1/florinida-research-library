// Local evidence only. Never export the string pool or disassembled instructions.
const assert=require('node:assert/strict'),path=require('node:path');
process.chdir(__dirname);
const {DatabaseSync}=require('node:sqlite'),fs=require('fs'),db=new DatabaseSync('events.sqlite',{readOnly:true}),q=(s,...p)=>db.prepare(s).all(...p),log=console.log;
const base='../Lab/bench/',root=base+'text-identity/',res=new DatabaseSync('Resources.sqlite',{readOnly:true}),all=res.prepare("select joaat,hash,archive,bytes,name from files where kind='zldbmt' and path like '%/american_%'").all();
const table=new Set(),labels=new Set();
const loose=fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.zldbmt'));
for(let f of loose){
 const b=fs.readFileSync(root+f),tab=b.readUInt32LE(56)&0xfffffff,blocks=[];
 let entry=all.find(r=>r.hash===require('path').basename(f,'.zldbmt')&&r.archive.endsWith(f.split(path.sep)[0]));
 if(!entry||entry.bytes!==b.length)throw Error(f);
 for(let j=0;j<b.readUInt16LE(76);j++){let t=tab+j*16,at=b.readUInt32LE(t+8)&0xfffffff;blocks.push({kind:b.readUInt32LE(t),at,n:b.readUInt32LE(t+4)})}
 let refs=blocks.find(r=>r.kind===0xa8478889),index=blocks.find(r=>r.kind===257);
 if(!refs||!index)throw Error(f);
 table.add(entry.joaat);
 for(let t=index.at;t<index.at+index.n;t+=16){if(b.readUInt32LE(t+4)||!b.readUInt32LE(t)||(b.readUInt32LE(t+8)&0xffffff)!==1)continue;
 let i=Number(b.readBigUInt64LE(t+8)>>24n);if(i*16>=refs.n)continue;
 let key=b.readUInt32LE(t).toString(16).padStart(8,'0'),ptr=Number(b.readBigUInt64LE(refs.at+i*16+8)),block=blocks[(ptr&0xfffff)-1],start=block.at+Math.floor(ptr/1048576),end=b.indexOf(0,start);
 if(block.kind!==16||end<start||end>block.at+block.n)throw Error(f);
 labels.add(key);

 }
}
assert.equal(loose.length,2347);assert.equal(table.size,2347);assert.equal(labels.size,579458);
const dir=base;
// Freeze the remaining cases after the first review, independent of current status.
const wants=new Map(q(`SELECT r.* FROM native_label_review r JOIN native_review_decisions d USING(hash)
 WHERE (r.flags NOT IN ('site count differs','site count differs / caller count differs') OR r.hash='bf3072e0cffae89e')
 AND r.hash NOT IN ('27af2b2cb362ac7b','6fd083ffcf8d1155') ORDER BY r.hash`).map(r=>[r.rva,r]));
assert.equal(wants.size,241);
const contexts={};let n=0;
for(const {id} of q('select id from programs order by id')){
 let routine,previous,trail=[];
 const listing=fs.readFileSync(dir+'all-routines/script_code/'+id+'.txt','utf8');
 for(let m of listing.matchAll(/^function 0x(\w+)|^ +(\w+) +(02e|08b) +\w+ +(?:native|const\.u32) 0x(\w+)/gm)){
 if(m[1]){routine=m[1];trail=[];previous=null;continue}
 let [_,fn,site,op,v]=m;
 if(op==='02e'){const value=v.padStart(8,'0');trail.push([value,site]);if(trail.length>10)trail.shift();continue}
 n++;const target=wants.get(v);
 if(target){
 let d=contexts[v]??={};
 const prior=listing.slice(Math.max(0,m.index-850),m.index).trimEnd().split(/\r?\n/).slice(-9),post=listing.slice(m.index,m.index+550).split(/\r?\n/).slice(1,6);
 const pre=prior.at(-1)?.trim().slice(44).trim()||'',next=post[0]?.trim().slice(44).trim()||'';
 const imm=prior.at(-1)?.match(/const\.u32 0x(\w+)/)?.[1].padStart(8,'0')||'';
 const nearby=trail.filter(([key,s])=>parseInt(site,16)-parseInt(s,16)<=32&&table.has(key));
 const nearbyLabels=trail.filter(([key,s])=>parseInt(site,16)-parseInt(s,16)<=32&&labels.has(key));
 let mark=[id,routine,site,pre,next,imm,nearby.map(x=>x[0]),nearbyLabels.map(x=>x[0]),previous];(d.sites??=[]).push(mark);
 }
 previous=v;
 }
}


const paired=v=>contexts[v].sites.map(x=>x[5]).filter(Boolean).sort();
assert.equal(paired('4464840').length,13);
assert.deepEqual(paired('4464840'),paired('4464890'));
const modes=values=>{
 const counts=new Map();
 for(const v of values)if(v)counts.set(v,(counts.get(v)||0)+1);
 return [...counts].sort(([a,x],[b,y])=>y-x||(a<b?-1:1))[0]||['',0];
};
const rows=['hash,rva,sites,callers,example_program,previous_opcode,previous_count,next_opcode,next_count,preceding_native_rva,preceding_count,near_table_id,near_text_id,near_text_then_store'];
let total=0;
for(const [v,r] of wants){
 const s=contexts[v]?.sites||[],ids=new Set(s.map(x=>x[0]));
 assert.equal(s.length,r.sites);assert.equal(ids.size,r.callers);
 total+=s.length;
 const op=i=>modes(s.map(x=>x[i].split(' ')[0]).filter(k=>/^[a-z][a-z0-9_.]*$/.test(k)));
 rows.push([r.hash,v,s.length,ids.size,s[0]?.[0]||'',...op(3),...op(4),...modes(s.map(x=>x[8])),
 s.filter(x=>x[6].length).length,s.filter(x=>x[7].length).length,s.filter(x=>x[7].length&&x[3]==='stptr.u32 +0x0').length].join(','));
}
assert.equal(n,1310990);assert.equal(total,31725);assert.equal(Object.keys(contexts).length,227);
fs.writeFileSync('Native-conflict-checks.csv',rows.join('\r\n')+'\r\n');
log({programSites:n,conflictSites:total,cases:wants.size,tables:table.size,textKeys:labels.size});
