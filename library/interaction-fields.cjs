// Direct first-argument field matches at disputed checks. Source replay stays local.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 option_field_reads:['Option-field-reads.csv','program routine site field_offset load_site form'],
 option_field_writes:['Option-field-writes.csv','program routine site field_offset store_site action rva source_offset source_site'],
 option_field_calls:['Option-field-calls.csv','program caller site callee load_site'],
 option_field_links:['Option-field-links.csv','program site write_site action field_offset relation call_sites common_types']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
function replay(q){
 const calls=[],targets=new Set(),edges=[];
const ids=q("select distinct program from interaction_tests order by program").map(x=>x.program);
const reads=[],stores=[];let total=0;
for(const id of ids){
const raw=read('../Lab/bench/all-routines/script_code/'+id+'.txt');
for(const fn of raw.split(/^function 0x/m).slice(1)){
 const caller=parseInt(fn,16).toString(16);
 if(/enter(?:\.w)? args=1 /.test(fn))targets.add(id+'.'+caller);
 for(const m of fn.matchAll(/^ +([0-9a-f]+) +002 +ldarg\.0\r?\n +([0-9a-f]+) +085 [a-f0-9]+ +call 0x([a-f0-9]+)\r?$/gm))edges.push([id,caller,m[2],m[3],m[1]]);
 if(!/native 0x(?:4503000|4500eb0|4500f10|44fbfc0)/.test(fn))continue;
 const a=[...fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)].map(x=>({s:x[1],t:x[3].slice(32).trim()}));
 const u=parseInt(fn,16).toString(16);
 for(const [i,x] of a.entries()){
  if(x.t.startsWith('native 0x4503000 ')){
   let j=i-(a[i-1].t.startsWith('stloc.peek')?2:1);
   const m=a[j].t.match(/^ldfld\.(this\.)?u32(?:\.w)? \+0x(\w+)$/);
   if(m&&(m[1]||a[j-1]?.t==='ldarg.0'))reads.push([id,u,x.s,m[2],a[j].s,m[1]?'this':'arg0']);
  }
  if(!/^native 0x(?:4500eb0|4500f10|44fbfc0) /.test(x.t))continue;
  if(/^stfld\.u32/.test(a[i+1]?.t))total++;
  const m=a[i+1]?.t.match(/^stfld\.(this\.)?u32(?:\.w)? \+0x(\w+)$/);
  if(!m)continue;
  const key=a[i-1]?.t.match(/^const\.u32 0x(\w+)$/)?.[1];
  const src=a[i-2]?.t.match(/^ldfld\.(this\.)?u32(\.w)? \+0x(\w+)$/);
  if(!key||!src||a[i-3]?.t!=='ldarg.0'||(!src[1]&&(a[i-4]?.t!=='ldarg.0')))continue;
  stores.push([id,u,x.s,m[2],a[i+1].s,key.padStart(8,'0'),x.t.split(' ')[1].slice(2),src[3],a[i-2].s]);
 }
}}
 assert.equal(total,364);
 const pairs=new Set();
 const idx=Object.groupBy(stores,x=>x[0]+'.'+x[3]);
 for(const [p,r,s,f] of reads)for(const w of idx[p+'.'+f]||[]){
  if(r===w[1])continue;
  pairs.add(p+'.'+r+'.'+w[1]);pairs.add(p+'.'+w[1]+'.'+r);
 }
 for(const e of edges)if(targets.has(e[0]+'.'+e[3])&&pairs.has(e[0]+'.'+e[1]+'.'+e[3]))calls.push(e);
 return [reads,stores,calls];
}
function derive(db,privateScan=false){
 const q=s=>db.prepare(s).all();
 const load=t=>read(tables[t][0]).trim().split('\n').slice(1).map(l=>l.split(','));
 const [reads,writes,calls]=privateScan?replay(q):Object.keys(tables).slice(0,3).map(load);
 const key=x=>x.program+'.'+x.site,ref=x=>x[0]+'.'+x[2],field=x=>x[0]+'.'+x[3],num=s=>parseInt(s,16);
 const tests=new Map(q('SELECT * FROM interaction_tests').map(x=>[key(x),x]));
 const arrays=new Set(q('SELECT program,site FROM option_array_reads').map(key));
 const follow=Object.groupBy(q("SELECT program,site,side,next_site,next_rva,shared FROM interaction_paths WHERE next_site<>'' ORDER BY side"),key);
 const actions=new Map(q("SELECT * FROM interaction_calls WHERE kind='action'").map(x=>[key(x),x]));
 const names=new Map(q("SELECT id,name FROM program_names").map(x=>[x.id,x.name]));
 const edges=new Set(q("SELECT program,caller,callee FROM routine_edges").map(x=>[x.program,x.caller,x.callee].join('.')));
 const evidence=new Map();
 for(const [p,u,s,t,start] of calls){
  const k=[p,u,t].join('.');
  assert(edges.has(k));assert.equal(num(s)-num(start),2);
  (evidence.get(k)??evidence.set(k,[]).get(k)).push(s);
 }
 const relevant=new Set([...reads,...writes].map(x=>x[0]+'.'+x[1]));
 const types=new Map();
 for(const {program,local_index,slots} of q('SELECT * FROM script_slots ORDER BY program,local_index')){
  for(const token of slots.split(' ')){
   const k=program+'.'+token;
   if(relevant.has(k))(types.get(k)??types.set(k,new Set()).get(k)).add(String(local_index));
  }
 }
 for(const w of writes){
  const [p,u,s,f,store,id,v,src,load]=w,x=actions.get(ref(w));
  assert(x&&x.input_id===id&&x.rva===v&&x.routine===u&&f&&src);
  assert.equal(num(store),num(s)+8);assert(num(load)<num(s));
 }
 const idx=Object.groupBy(writes,field);
 const links=[],cards=[],catalog=[];
 for(const r of reads){
  const [p,u,s,f,at,mode]=r,test=tests.get(ref(r)),tags=[];
  assert(test&&test.routine===u&&!arrays.has(ref(r))&&num(at)<num(s));
  const matches=idx[field(r)]||[],ids=[...new Set(matches.map(x=>x[5]))],targets=[];
  tags.push(ids.length>1?'multiple':ids.length?'single':'unmatched');
  if(!names.has(p))tags.push('unnamed');
  for(const w of matches){
   const [,v,y,,store,id,source,src]=w;
   const a=[p,u,v].join('.'),b=[p,v,u].join('.');
   const rel=u===v?(num(y)<num(s)?'prior':'later'):evidence.has(a)?'read_calls_write':evidence.has(b)?'write_calls_read':'offset';
   const sites=[...evidence.get(a)||[],...evidence.get(b)||[]];
   const common=u===v?[]:[...types.get(p+'.'+u)||[]].filter(x=>types.get(p+'.'+v)?.has(x));
   if(common.length)tags.push('shared_type');
   if(sites.length)tags.push('direct');
   if(u===v)tags.push('same_routine');
   if(rel!=='offset')tags.push(rel);
   links.push([p,s,y,id,f,rel,sites.join(' '),common.join(' ')]);
   targets.push([id,v,y,store,source,src,rel,sites,common]);
  }
  const name=names.get(p)||p,flags=[...new Set(tags)];
  const next=(follow[ref(r)]||[]).map(x=>[x.side,x.next_site,x.next_rva,x.shared]);
  cards.push([ref(r),name,r,targets,flags,next,test.branch]);
  catalog.push([ref(r),[name,'field','+'+'0x'+f,u,...flags,...ids].join(' ')]);
 }
 const data={option_field_reads:reads,option_field_writes:writes,option_field_calls:calls,option_field_links:links};
 const js='window.optionFields='+JSON.stringify(cards)+';\n';
 return {cards,js,catalog,data};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#eb70469c.0388a5'},window={};
 new Function('window','location','document',js+'\n'+read('Interaction-fields.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('0389ba')&&details().includes('86466347')&&details().includes('0388b3'));
 els.second.onclick();assert(details().includes('12f018')&&details().includes('Earlier in the same routine'));
 els.third.onclick();assert(details().includes('9ce3cbae')&&details().includes('ca2a4b00'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 els.filter.value='unnamed';els.filter.onchange();assert.equal(els.total.textContent,'No matching checks');assert.equal(els.info.children.length,0);
 for(const [f,n] of [['',721],['unmatched',454],['single',246],['multiple',21],['direct',20],['shared_type',4],['prior',9],['later',25]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='eb70469c 0388a5';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 option_field_reads:'d199b2c5b0d57508da7a8a9c2fe699fb068a2004e38351fa00b5854babdd3163',
 option_field_writes:'cce964bbf7dc4e4401b629ce3fc8929a8e82901e1213a67fcfc91d7219031878',
 option_field_calls:'64db6072d03b971985faeb2e6459acae5430901ae7666d025cfb76965e9a9ff5',
 option_field_links:'0984791b3803b3138f6fa507d7666e04759d8423573ec8328aef996a73e7ae79'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='optionfield' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Option-field-data.js')===out.js);browser(out.js);
 console.log('Verified 721 interaction field reads, 301 writes, 8 direct calls and 430 candidate pairs.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='optionfield'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Interaction fields. See Interaction-fields.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({option_field_reads:'program,site',option_field_writes:'program,site',option_field_calls:'program,site',option_field_links:'program,site,write_site'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('optionfield',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Option-field-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
