// Local input pass only. XML and text tables stay in the private workspace.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
function joaat(s){
 let h=0;
 for(const ch of Buffer.from(s.toLowerCase())){h=Math.imul(h+ch,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;
 return (Math.imul(h,32769)>>>0).toString(16).padStart(8,'0');
}

const sources=['16e6bb404032d9cc','23b871cc3de36de5','38c76ac2ad1f031d','44141bd8e5673b8d','5690834d63a5fbb3'];
const types=['group_modifier','action','modifier','preset','group','option','verb'];
const roles={'44fbfc0':'action','44fbf70':'modifier','44fbf20':'group_modifier','4500eb0':'action','4500f10':'verb'};
const control={'4503000':'450a950','4502ee0':'450a780'};
function textIndex(){
const base='../Lab/bench/',root=base+'text-identity/',res=new DatabaseSync('Resources.sqlite',{readOnly:true}),all=res.prepare("select joaat,hash,archive,bytes,name from files where kind='zldbmt' and path like '%/american_%'").all();
const table=new Set(),labels=new Set(),matches=new Set();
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
 labels.add(key);const word=b.toString('utf8',start,end).trim().toLowerCase();if(/^[a-z]{2,20}$/.test(word))matches.add(key+' '+word);

 }
}
assert.equal(loose.length,2347);assert.equal(table.size,2347);assert.equal(labels.size,579458);

res.close();return {labels,matches};
}
function metadata(){
 const {labels,matches}=textIndex(),provenance=[];
 const xml=sources.map(id=>{
  const b=fs.readFileSync('../Lab/bench/interaction70/data.rpf/'+id+'.zmt.xml');
  provenance.push([id,crypto.createHash('sha256').update(b).digest('hex')]);return b.toString('utf8').replaceAll('\r','');
 });
 function table(s,tag){
 const m=s.match(new RegExp('^  <_0x'+tag+' n="(\\d+)">([\\s\\S]*?)^  </_0x'+tag+'>','m'));
 const a=[...m[2].matchAll(/^    <Item type="\w+">\n      <_0x6098A50E>0x(\w+)<([\s\S]*?)^    <\/Item>/gm)].map(m=>[m[1].toLowerCase(),m[2]]);if(a.length!==+m[1])throw Error(tag+' '+a.length);assert.equal(new Map(a).size,a.length);return new Map(a)
}
const actions=table(xml[1],'8B339A09'),mods=table(xml[2],'7831D640'),gmods=table(xml[0],'7831D640'),presets=table(xml[3],'42E25BA3'),opts=table(xml[3],'3606F0DA'),groups=table(xml[4],'AB0ACB9D');
const field=(body,tag,level=8)=>body.match(new RegExp('^ {'+level+'}<_0x'+tag+'>0x(\\w+)<','m'))?.[1].toLowerCase()||'';
 const keys=[],edges=[],verbs=new Map(),lookup=new Map();
 const add=(a,b,c,d,p='')=>edges.push([a,b,c,d,p]);
 for(let [i,m] of [gmods,actions,mods,presets,groups,opts].entries()){
  for(const [id,body] of m){
   const type=types[i];keys.push([type,id,sources[i===5?3:i],'','']);
   if(m===opts||m===actions){
    const refs=[...body.matchAll(/<_0xABB1B7E6>0x(\w+)</g)].map(v=>v[1].toLowerCase()).filter(x=>x!=='00000000');
    for(const k of refs)add(type,id,labels.has(k)?'text_key':'unmatched_text_field',k);
    if(m===opts){
     const a=field(body,'12BAFFE2',10);assert(a);if(a!=='00000000'){assert(actions.has(a));add(type,id,'action',a)}
     assert(refs.length<=1);lookup.set(id,refs[0]);
    }
   }
   if(m===presets||m===opts){
    const n=body.match(/<_0xC14D4E0F n="(\d+)"( \/>|>([\s\S]*?)<\/_0xC14D4E0F>)/);
    const ids=[...(n[3]||'').matchAll(/<Item>0x(\w+)<\/Item>/g)].map(x=>x[1].toLowerCase());
    assert.equal(ids.length,+n[1]);
    for(let k of ids){assert((m===opts?mods:gmods).has(k));add(type,id,m===opts?'modifier':'group_modifier',k)}
   }
   if(m===presets){
    let g=field(body,'C577757D');assert(g);if(g!=='00000000'){assert(groups.has(g));add(type,id,'group',g)}
    const rows=[...body.matchAll(/<Item type="_0x00000101">\s*<_0x6098A50E>(\w+)<.*\n.*\n\s*<_0x35243F34>0x(\w+)/g)];
    assert.equal(rows.length,+body.match(/<_0x18526E8A n="(\d+)"/)[1]);
    for(const [,raw,value] of rows){
     const v=raw.startsWith('0x')?raw.slice(2).toLowerCase():joaat(raw),o=value.toLowerCase();assert(opts.has(o));
     if(!verbs.has(v))verbs.set(v,[]);verbs.get(v).push(o);
     add('preset',id,'verb',v);add('verb',v,'option',o,id);
    }
   }
  }
 }
 const words=JSON.parse(fs.readFileSync('../Lab/bench/script-tokens-local.json','utf8'));
 const candidates=new Map();
 for(const name of [...words.tokens,...words.pairs].map(x=>x.toLowerCase()).filter(x=>/^[a-z]{2,20}$/.test(x))){
  const h=joaat(name);if(verbs.has(h)){assert(!candidates.has(h)||candidates.get(h)===name);candidates.set(h,name)}
 }
 for(const [v,options] of verbs){
  const word=candidates.get(v)||'';
  keys.push(['verb',v,sources[3],word,word?(options.some(o=>matches.has(lookup.get(o)+' '+word))?'prompt_match':'hash_candidate'):'']);
 }
 return {keys,edges,provenance};
}

function scripts(db){
 const calls=[],guards=[],setups=[],ids=Object.keys({...roles,...control}),search=new RegExp('native 0x('+ids.join('|')+') ');
 for(const {id} of db.prepare('SELECT id FROM programs ORDER BY id').iterate()){
  const txt=fs.readFileSync('../Lab/bench/all-routines/script_code/'+id+'.txt','utf8');
  if(!search.test(txt))continue;
  for(const fn of txt.split(/^function 0x/m).slice(1)){
   if(!search.test(fn))continue;
   const routine=fn.match(/^\w+/)[0],ops=[];
   for(const m of fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)){
    const t=m[3].slice(32).trim();
    ops.push({s:m[1],t,r:t.match(/^native 0x(\w+) /)?.[1],raw:m[2]+m[3].slice(0,32).trim()});
   }
   const jumps=new Set(ops.flatMap(x=>{
    const m=x.t.match(/^(?:br\.|jmp)\S* 0x([a-f0-9]+)$/);return m?[parseInt(m[1],16)]:[];
   }));
   const entered=(start,end)=>ops.slice(start,end+1).some(x=>jumps.has(parseInt(x.s,16)));
   let prev;
   for(const [i,{s,r}] of ops.entries()){
    if(roles[r]){
     const key=ops[i-1]?.t.match(/^const\.u32 0x(\w+)$/)?.[1]?.padStart(8,'0')||'';
     const next=ops[i+1]?.t.startsWith('stloc.peek ')?i+2:i+1;
     const query=ops[next]?.r==='4503000'&&!entered(i+1,next)?ops[next].s:'';
     calls.push([id,routine,s,r,roles[r],key&&!entered(i,i)?key:'',query]);
     if(r==='44fbfc0'&&key&&ops[i-6]?.r==='4504dd0'&&!entered(i-5,i+1)){
      const slot=(n,k)=>ops[n]?.t.match(new RegExp('^'+k+'fld[.]u32(?:[.]w)? [+]0x([a-f0-9]+)$'))?.[1];
      const g=slot(i-5,'st'),a=slot(i+1,'st');
      if(g&&a&&g!==a&&ops[i-4].t==='ldarg.0'&&ops[i-3].t==='ldarg.0'&&slot(i-2,'ld')===g)
       setups.push([id,routine,ops[i-6].s,s,g,a,key]);
     }
    }
    if(!control[r])continue;
    const jump=ops[i+1]?.t.match(/^br\.z32 0x(\w+)$/)?.[1];
    if(!jump)continue;
    let j=i+2;while(j<ops.length&&j<i+10&&ops[j].t.startsWith('ld'))j++;
    if(ops[j]?.r!==control[r]||parseInt(jump,16)!==parseInt(ops[j+1]?.s,16))continue;
    const a=ops.slice(i+2,j);
    if(entered(i-a.length+1,j)||!a.length||!a.every((v,n)=>v.raw===ops[i-a.length+n]?.raw))continue;
    const offset=a.at(-1).t.match(/^ldfld(?:\.this)?\.u32(?:\.w)? \+0x(\w+)$/)?.[1]||'';
    const owner=a[0].t.startsWith('ldfld.this.u32 ')||(a.length===2&&a[0].t==='ldarg.0'&&offset)?'first_argument':'other';
    const prior=prev&&prev.end===i-a.length-1&&prev.r!==r?prev.s:'';
    guards.push([id,routine,s,r,ops[j].s,ops[j+1].s,owner,offset,prior]);
    prev={end:j,s,r};
   }
  }
 }
 return {calls,guards,setups};
}
function scan(db){
 const original=process.cwd();process.chdir(__dirname);
 try{return {...metadata(),...scripts(db)}}finally{process.chdir(original)}
}
module.exports={scan,joaat,roles,control,sources,types};
