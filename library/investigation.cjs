// Offline investigation evidence. Local replay needs the private SixNG listings and PSIN extracts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r',''),lab=n=>file('../Lab/bench/'+n);
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const addr=x=>parseInt(x,16),hex=n=>n.toString(16).padStart(8,'0');
const modes={'44c6e00':'investigation'};
const calls=db=>db.prepare("SELECT program,routine,site,rva,argc,results FROM routine_calls WHERE rva IN ('"+Object.keys(modes).join("','")+"') ORDER BY program,site").all();
function ops(body){
 const targets=new Set();
 for(const m of body.matchAll(/(?:br\.\S+|jmp(?:\.s)?) 0x([0-9a-f]+)|switch count=\d+ table=data\+0x\w+ \[([^\]]*)\]/g)){
  if(m[1])targets.add(addr(m[1]));else for(const x of m[2].matchAll(/0x(\w+)/g))targets.add(addr(x[1]));
 }
 return [...body.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\n]*)/gm)].map(m=>({s:m[1],op:m[2],raw:m[3].slice(0,32).trim(),t:m[3].slice(32).trim(),join:targets.has(addr(m[1]))}));
}
const listing=p=>fs.readFileSync(lab('all-routines/script_code/'+p+'.txt'),'utf8').replaceAll('\r','').split(/^function 0x/m).slice(1);
function literal(x){
 assert.equal(x.op,'02e');assert.equal(x.raw.length,8);
 const n=Buffer.from(x.raw,'hex').readUInt32LE();
 assert.equal(x.t,'const.u32 0x'+n.toString(16));return hex(n);
}
function match(x,op,raw=''){assert.equal(x.op,op,x.s);assert.equal(x.raw,raw,x.s)}
const files=['45ab7021daa4b887','afb5bc0d1c2e84f7'];
const native='1787362c8e3dd9d5',byte=n=>n.toString(16).padStart(2,'0');
const tables={
 investigation_presets:['Investigation-presets.csv','family preset source_hash source_bytes sha256 record_offset block_index block_id block_offset data_offset default_key'],
 investigation_calls:['Investigation-calls.csv','program routine site rva argc results input source_local target_local copy_site init_site start_site flow'],
 investigation_writes:['Investigation-writes.csv','program routine site value_site store_site origin field_hex value_hex flow']
};
function csv(t,rows){
 return [tables[t][1].replaceAll(' ',','),...rows.map(r=>{assert(r.length===tables[t][1].split(' ').length&&r.every(x=>typeof x==='string'&&!/[,\r\n"]/.test(x)));return r.join(',')})].join('\n')+'\n';
}

function presets(){
 const rows=[];
 for(const [index,id] of files.entries()){
  const b=fs.readFileSync(lab('goal69/data/data.rpf/'+id+'.zmt')),digest=sha(b);
  const {a,u,s,from,root,hx}=require('./scan-story-layouts.cjs').unpack(b);
  const record=(kind,at,block,ref,def)=>rows.push([kind,hx(at),id,b.length,digest,at,block,a[block].id,ref-a[block].at,ref,def].map(String));
  if(!index){
   assert.equal(a[root].id,'4c4c5039');assert.equal(a[root].n,32);
   const count=b.readUInt16LE(s+24),at=from(s+16,count*16);
   assert.equal(count,50);assert.equal(b.readUInt16LE(s+26),count);
   assert.equal(at,a[11].at);assert.equal(a[11].n,16*count);
   for(let j=0;j<count;j++){
    const entry=at+16*j,block=u(entry+8)&0xfffff,ref=from(entry+8,1);
    if(j)assert(u(entry)>u(entry-16));assert.equal(u(entry+4),0);
    record('context',entry,block,ref,u(s)===u(entry)?'yes':'');
   }
   assert.equal(new Set(rows.map(r=>r[9])).size,count);
  }else{
   assert.equal(a[root].id,'8878cb68');assert.equal(a[root].n,16);
   const groups=u(s),at=from(s+8,1040*groups);assert.equal(groups,16);
   assert.equal(a[2].at,at);assert.equal(a[2].n,groups*1040);
   for(let g=0;g<groups;g++)for(let j=0;j<16;j++){
    const base=at+g*1040,entry=base+16+64*j,control=b[base+j];
    if(control>=128){assert.equal(u(entry),0);continue}
    assert.equal(control,u(entry)&127);record('emotion',entry,2,entry,'');
   }
   assert.equal(rows.filter(r=>r[0]==='emotion').length,u(s+4));
  }
 }
 return rows;
}
function constant(x){
 if(x.op==='02e')return literal(x);
 if(['021','022','023'].includes(x.op)){match(x,x.op);return hex(addr(x.op)-33)}
 if(x.op==='02d'||x.op==='033'){
  assert.equal(x.raw.length,2);return hex(x.op==='033'?2**addr(x.raw):addr(x.raw));
 }
 throw Error(x.t);
}
function collect(db){
 const data=[],writes=[],sites=calls(db),helper=ops(listing('48391b87').find(x=>x.startsWith('a293\n')));
 assert.equal(helper.map(x=>x.op+x.raw).join(' '),'08350 002 05900 1791000 002 1ea01 1f410 002 005 07340 002 006 07348 002 05920 1791000 002 05930 1791000 002 021 07344 002 021 0734c 090');
 for(const p of new Set(sites.map(x=>x.program)))for(const body of listing(p)){
  if(!body.includes('native 0x44c6e00 '))continue;
  const fn=body.match(/^\w+/)[0],code=ops(body),partial=body.includes('...]');
  for(const [i,call] of code.entries()){
   if(!call.t.startsWith('native 0x44c6e00 '))continue;
   match(call,'08b','006e4c040300');assert.equal(call.t,'native 0x44c6e00 args=3 results=0');
   const a=code.slice(Math.max(0,i-115),i+1),last=a.at(-2),id=[p,fn,call.s],args=[...id,'44c6e00','3','0'];
   const flow=(k,end=a.length)=>a.slice(k,end).some(o=>/^(br\.|ret|jmp|switch)/.test(o.t))?'branch':a.slice(k+1,end).some(x=>x.join)?'join':a.slice(k,end-1).some((x,n)=>x.t.startsWith('native 0x44c6e00 ')&&a[k+n-1]?.t===last.t)?'reused':partial?'partial':'listed';
   if(last.op==='041'){
    match(last,'041','00');match(a.at(-3),'002');
    data.push([...args,'field','','','','',last.s,flow(a.length-2)]);continue;
   }
   const dst=addr(last.raw);match(last,'016',byte(dst));
   const cp=a.findLastIndex(x=>x.op==='01f'&&x.raw===byte(dst)+'0a');
   const end=cp<0?a.length-2:cp-1,src=cp<0?dst:addr(a[end].raw.slice(0,2));
   if(cp>=0){match(a[end],'014',byte(src)+'0a');assert.equal(a[cp].t,'stloc.n '+dst+' count=10');assert.equal(a[end].t,'ldloc.n '+src+' count=10')}
   const base=o=>o?.op==='016'&&o.raw===byte(src);
   const init=a.slice(0,end).findLastIndex((x,j)=>base(x)&&a[j+1].op==='179'&&a[j+1].raw==='5000');
   if(cp>=0)for(const [n,x] of a.slice(cp+1,-2).entries()){
    if(x.t===last.t&&a[cp+n+2].t.startsWith('native 0x44c6e00 '))continue;
    const m=x.t.match(/^(?:ldloca\.s|stloc\.s|stloc\.n) (\d+)(?: count=(\d+))?$/);
    if(m)assert(+m[1]+Number(m[2]||1)<=dst||+m[1]>=dst+10,x.s);
   }
   const values=[];
   let start=init>=0?init:end;
   function push(k,value,store,origin,field){
    start=Math.min(start,k);values.push({k,value,store,origin,field,key:constant(a[value])});
   }
   for(let j=Math.max(init,0);j<end;j++){
    if(a[j].op==='073'&&['40','44','48','4c'].includes(a[j].raw)&&base(a[j-2])){
     assert.equal(a[j].t,'stptr.u32 +0x'+a[j].raw);
     push(j-2,j-1,j,'local',a[j].raw);
    }
    if(a[j].t==='call.s 48391b87:0xa293'){
     const k=a.slice(0,j).findLastIndex(base);
     if(k<0||j-k>8)continue;
     assert(a[j].raw.endsWith('93a2'));assert.equal(a[j].op,'086');
     assert(a[j-3].t.startsWith('ldloc.v4 ')||a[j-3].t==='native 0x3c09d00 args=3 results=2');
     push(k,j-2,j,'helper','40');push(k,j-1,j,'helper','48');
    }
   }
   for(const [n,e] of values.entries()){
    const later=values.slice(n+1).find(y=>y.field===e.field);
    const status=later&&flow(e.k,later.store+1)==='listed'?'overwritten':flow(e.k);
    writes.push([...id,a[e.value].s,a[e.store].s,e.origin,e.field,e.key,status]);
   }
   for(let j=start;j<a.length-1;j++)assert.equal(addr(a[j+1].s),addr(a[j].s)+2+a[j].raw.length/2,a[j].s);
   data.push([...args,cp<0?'direct':'copy',String(src),String(dst),cp<0?'':a[cp].s,init<0?'':a[init].s,a[start].s,flow(start)]);
  }
 }
 const order=(a,b)=>(a[0]+a[2]).localeCompare(b[0]+b[2]);
 return {investigation_presets:presets(),investigation_calls:data.sort(order),investigation_writes:writes.sort(order)};
}
const note='Investigation context presets at +0x48 in 28 calls across 18 scripts. Distinct emotional presets at +0x4c in 11 calls. Label provisional from static evidence.';
const unique=xs=>[...new Set(xs)].sort();
function derive(db,data){
 const {investigation_calls:sites,investigation_presets:keys,investigation_writes:writes}=data;
 const programs=new Map(db.prepare('SELECT id,name FROM program_names').all().map(Object.values));
 const rr=new DatabaseSync(file('Resources.sqlite'),{readOnly:true}),sources={};
 for(const id of files){
  const r=rr.prepare('SELECT path,bytes FROM files WHERE hash=?').all(id);assert.equal(r.length,1);sources[id]=r[0];
  assert.equal(r[0].path,id===files[0]?'data.rpf/data/ai/investigationcontextpresets.zmt':'data.rpf/data/emotional_presets.zmt');
 }
 rr.close();
 assert.equal(db.prepare('SELECT hash FROM natives WHERE rva=?').get('44c6e00').hash,native);
 assert.deepEqual(sites.map(x=>x.slice(0,6)),calls(db).map(x=>Object.values(x).map(String)));
 assert.equal(sites.length,60);assert.equal(unique(sites.map(x=>x[0])).length,28);
 const keyMap=new Map(keys.map(x=>[x[1],x])),byRef=new Map(sites.map(x=>[x[0]+'.'+x[2],x]));
 assert.equal(keyMap.size,215);assert.equal(byRef.size,60);
 assert.deepEqual(keys.filter(x=>x[10]).map(x=>x[1]),['f89ffa6f']);
 for(const [kind,k,id,n,digest,at,block,type,off,target]of keys){
  assert.equal(id,files[kind==='context'?0:1]);assert.equal(sources[id].bytes,+n);
  assert(+at+16<=+n&&+target<+n&&+off>=0&&+block>0&&/^[a-f0-9]{64}$/.test(digest));
  if(kind==='emotion')assert.equal(+at,+target);
 }
 const links=writes.filter(x=>keyMap.has(x[7]));
 for(const [p,fn,s,v,t,via,f,k,flow]of writes){
  const site=byRef.get(p+'.'+s);assert.equal(site[1],fn);assert(addr(site[11])<=addr(v)&&addr(v)<addr(t)&&addr(t)<addr(s));
  if(site[9])assert(addr(t)<addr(site[9]));
  if(['48','4c'].includes(f)&&k!=='00000000')assert.equal(keyMap.get(k)[0],f==='48'?'context':'emotion');
  else assert(!keyMap.has(k));
 }
 for(const [f,n,total,shown,programCount]of [['48',12,39,28,18],['4c',7,18,11,8]]){
  const m=links.filter(x=>x[6]===f),strong=m.filter(x=>x[8]==='listed');
  assert.equal(unique(m.map(x=>x[7])).length,n);assert.equal(unique(m.map(x=>x[0]+x[2])).length,total);
  assert.equal(strong.length,shown);assert.equal(unique(strong.map(x=>x[0]+x[2])).length,shown);
  assert.equal(unique(strong.map(x=>x[0]+x[3])).length,shown);assert.equal(unique(strong.map(x=>x[0])).length,programCount);
 }
 const catalog=[],items=[];
 function add(ref,kind,title,caption,hits,fields,term){
  const text=[ref,kind,title,caption,...term].filter(Boolean).join(' ');
  items.push({ref,kind,title,caption,hits,fields,text});catalog.push([ref,text]);
 }
 for(const row of sites){
  const [p,fn,s,,,,input,src,dst,cp,init,start,flow]=row;
  const fields=writes.filter(x=>x[0]===p&&x[2]===s),hits=fields.filter(x=>keyMap.has(x[7]));
  add(p+'.'+s,'call',programs.get(p)||p,input+' '+flow,hits,row,[native,'44c6e00',fn,cp,start,'TASK_INVESTIGATION_ADVANCED','TASK_ITEM_INTERACTION_WITH_ENTITY',...unique(hits.flatMap(x=>[keyMap.get(x[7])[0],x[7],x[8]]))]);
 }
 for(const row of keys){
  const [kind,k,id,n,digest,at,block,type,off,target,def]=row;
  const hits=links.filter(x=>x[7]===k),count=unique(hits.map(x=>x[0]+x[2])).length;
  add(k,kind,k,(def?'root key / ':'')+count+' linked calls',hits,row,[id,type,count?'linked':'no match',sources[id].path]);
 }
 return {catalog,js:'window.investigationData='+JSON.stringify({items,writes,sources})+';\n'};
}

function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#08d17348.39df4c'},window={};
 new Function('window','location','document',js+'\n'+read('Investigation.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('Investigation.html#6605a5c2')&&details().includes('Investigation.html#c6b2d84f')&&details().includes('39df3f'));
 els.branch.onclick();assert(details().includes('9c042e61')&&details().includes('00c5a594'));
 els.old.onclick();assert(details().includes('overwritten')&&details().includes('a7a93e98'));
 els.root.onclick();assert(details().includes('investigationcontextpresets.zmt')&&details().includes('33cd097c.0060ea'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',275],['call',60],['strong',28],['mood',11],['copy',39],['overwritten',2],['reused',5],['none',17],['context',50],['emotion',165],['linked',19],['unlinked',196]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
}
const pins={
 investigation_presets:'c6e2eae553056087dc380ebc503c1326922bca555b630a7e84569bad7bfae35d',
 investigation_calls:'94042415a18da17343793719312d2bf6a6dfdc49ac374942cebe640ad1390694',
 investigation_writes:'7f431eff50ebc2ceaaaa237f962a2556014c8d1623747a16293a76db59c102cf'};
function verify(db,privateScan=false){
 const data=Object.fromEntries(Object.keys(tables).map(t=>[t,db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values)]));
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 if(privateScan)assert.deepEqual(collect(db),data);
 const out=derive(db,data);
 for(const [t,rows] of Object.entries(data))assert(read(tables[t][0])===csv(t,rows),t);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='investigation' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Investigation-data.js')===out.js);browser(out.js);
 console.log('Verified 215 presets, 60 investigation calls and 142 assignment links.');
 return new Map([[native,note]]);
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const data=collect(db),out=derive(db,data);
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='investigation'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Investigation evidence. See Investigation.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS investigation_call_key ON investigation_calls(program,site);CREATE UNIQUE INDEX IF NOT EXISTS investigation_preset_key ON investigation_presets(preset)');
  const add=db.prepare("INSERT INTO catalog VALUES('investigation',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Investigation-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
