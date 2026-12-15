// Compare indexed reads before 4503000 with stored interaction results in the local script listings.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 option_array_reads:['Option-array-reads.csv','program routine site field_offset element_index owner index_kind field_site read_site peek_site'],
 option_array_writes:['Option-array-writes.csv','program routine site field_offset element_index owner action via rva field_site index_site store_site source_offset'],
 option_array_links:['Option-array-links.csv','program site write_site action field_offset element_index']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
function scan(q){
const scanIds=q("select distinct program from routine_calls where rva='4503000' order by program").map(x=>x.program);
const out=[],writes=[];let checks=0,stores=0;
for(const id of scanIds){
 const raw=read('../Lab/bench/all-routines/script_code/'+id+'.txt');
 for(const fn of raw.split(/^function 0x/m).slice(1)){
  if(!/native 0x(?:4503000|4500eb0|4500f10|44fbfc0)/.test(fn))continue;
  const a=[...fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)].map(x=>({s:x[1],t:x[3].slice(32).trim()}));
  const u=parseInt(fn,16).toString(16);
  function field(i){
   let m=a[i]?.t.match(/^ldfld\.(this\.)?u64(?:\.w)? \+0x(\w+)$/);
   if(!m)return null;
   if(m[1])return [m[2],i,'this'];
   let p=a[i-1]?.t;if(!p)return null;
   if(p==='ldarg.0')return [m[2],i-1,'this'];
   if(p.startsWith('ldfld.this.u64 '))return [m[2],i-1,p.split(' ')[1]];
   if(/^ld(loc|arg)\./.test(p))return [m[2],i-1,'variable'];
   return null;
  }
  const imm=t=>{if(/^const\.bit 1<<\d+$/.test(t))return String(2**Number(t.split('<<')[1]));let m=t.match(/^const\.(?:([0-9])|u(?:8|32) 0x([a-f0-9]+))$/);return m?String(parseInt(m[1]||m[2],16)):''};
  for(const [i,x] of a.entries()){
   if(x.t.startsWith('native 0x4503000 ')){
    checks++;let j=i-(a[i-1].t.startsWith('stloc.peek')?2:1);if(a[j].t!=='ldelem.u32')continue;
    let d=field(j-2);
    out.push([id,u,x.s,d?.[0]||'',imm(a[j-1].t),d?.[2]||'',a[j-1].t.split(' ')[0],d?a[j-2].s:'',a[j].s,j===i-2?a[i-1].s:'']);
   }
   if(!/^native 0x(?:4500eb0|4500f10|44fbfc0) /.test(x.t)||a[i+1]?.t!=='stelem.u32')continue;
   stores++;const key=a[i-1]?.t.match(/^const\.u32 0x(\w+)$/)?.[1];
   const src=a[i-2]?.t==='ldelem.u32'?field(i-4):null;
   const idx=src?src[1]-1:-1,d=field(idx-1);
   if(!src||!d||!key)continue;
   let ix=imm(a[idx].t),via='direct';
   if(!ix&&a[idx].t.startsWith('ldloc.')&&a[d[1]-1]?.t===a[idx].t.replace(/^ldloc/,'stloc')){ix=imm(a[d[1]-2].t);via='local'}
   if(!ix)via='unknown';
   writes.push([id,u,x.s,d[0],ix,d[2],key.padStart(8,'0'),via,x.t.split(' ')[1].slice(2),a[idx-1].s,ix?(via==='local'?a[d[1]-2].s:a[idx].s):'',a[i+1].s,src[0]]);
  }
 }
}
assert.deepEqual([checks,stores],[1923,882]);
return [out,writes];
}
function derive(db,privateScan){
 const q=s=>db.prepare(s).all(),readTable=t=>read(tables[t][0]).trim().split('\n').slice(1).map(l=>l.split(','));
 const [reads,writes]=privateScan?scan(q):[readTable('option_array_reads'),readTable('option_array_writes')];
 const key=x=>x.program+'.'+x.site,ref=x=>x[0]+'.'+x[2],num=s=>parseInt(s,16);
 const callers=new Map(q("select * from interaction_tests").map(x=>[key(x),x]));
 const sources=new Map(q("select * from interaction_calls where kind='action'").map(x=>[key(x),x]));
 const actions=new Set(q("select input_id from interaction_keys where kind='action'").map(x=>x.input_id));
 const labels=new Map(q("select n.rva,coalesce(l.label,n.name) label from natives n left join native_label_review l using(hash)").map(x=>[x.rva,x.label]));
 const names=new Map(q('select id,name from program_names').map(x=>[x.id,x.name]));
 const follow=Object.groupBy(q("select program,site,side,next_site,next_rva,shared from interaction_paths where next_site<>'' order by side"),key);
 for(const w of writes){
  const [p,u,s,field,index,owner,action,via,rva,fs,is,ss,source]=w,c=sources.get(ref(w));
  assert(c&&c.routine===u&&c.input_id===action&&c.rva===rva&&actions.has(action));
  assert(num(fs)<num(s)&&num(ss)===num(s)+8&&field&&source);
  if(index)assert(/^\d+$/.test(index)&&num(is)<num(s)&&(via==='local'?num(is)<num(fs):via==='direct'&&num(is)>num(fs)));
  else assert(!is&&via==='unknown');
 }
 const field=x=>x[0]+'.'+x[3],slot=x=>field(x)+'.'+x[4],valid=writes.filter(w=>w[4]);
 const by=Object.groupBy(valid,slot),broad=Object.groupBy(valid,field);
 const links=[],cards=[],catalog=[];
 for(const x of reads){
  const [p,u,s,offset,index,owner,op,fs,rs,ps]=x,id=ref(x);
  const c=callers.get(id);assert(c&&c.routine===u);
  assert(num(rs)<num(s)&&(!ps||num(rs)<num(ps)&&num(ps)<num(s)));
  if(offset)assert(num(fs)<num(rs));
  const matches=by[slot(x)]||[],keys=new Set(matches.map(w=>w[6]));
  const count=new Set((broad[field(x)]||[]).map(w=>w[6])).size;
  const flags=[];
  if(matches.length)flags.push('matched');
  if(keys.size>1)flags.push('ambiguous');
  if(!index||!offset)flags.push('partial');
  if(index&&offset&&!matches.length)flags.push('unmatched');
  if(matches.length&&count>1&&keys.size===1)flags.push('narrowed');
  if(ps)flags.push('saved');
  for(const w of matches)links.push([p,s,w[2],w[6],offset,index]);
  const after=(follow[id]||[]).map(n=>[n.side,n.next_site,n.next_rva,labels.get(n.next_rva),n.shared]);
  const title=names.get(p)||p;
  cards.push([id,title,keys.size,count,flags,x,matches.map(w=>[...w,labels.get(w[8])]),after]);
  catalog.push([id,[title,u,'array read',offset?'field '+offset:'unknown field',index?'index '+index:'variable index',...flags,...keys].join(' ')]);
 }
 cards.sort((a,b)=>b[2]-a[2]||b[3]-a[3]);
 const js='window.optionArrays='+JSON.stringify(cards)+';\n';
 return {data:{option_array_reads:reads,option_array_writes:writes,option_array_links:links},catalog,js,cards};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#098c0329.0492c1'},window={};
 new Function('window','location','document',js+'\n'+read('Interaction-arrays.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('7c4e820a')&&details().includes('031577')&&details().includes('0492cf'));
 els.second.onclick();assert(details().includes('1aaa7c4e')&&details().includes('dcd2acdb'));
 els.third.onclick();assert(details().includes('INCOMPLETE POSITION'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',842],['matched',346],['partial',214],['unmatched',282],['ambiguous',4],['narrowed',339],['saved',452]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='098c0329 0492c1';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 option_array_reads:'ef22703e0771c4313abd716644cef63c1a5b8593e914fe5258c99bf901e37e9e',
 option_array_writes:'e982b27520b84e88012a117694fc4465bf14b5d9090fa0d0246c5268244c2bfe',
 option_array_links:'1e0567c87e92f74905bed4ec9ab56798dde1007d0506e518042e04e7ccbdb068'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='optionarray' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Interaction-array-data.js')===out.js);browser(out.js);
 console.log('Verified 842 array reads, 751 interaction writes and 356 candidate links.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='optionarray'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Interaction arrays. See Interaction-arrays.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const t of Object.keys(tables))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+(t==='option_array_links'?'(program,site,write_site)':'(program,site)'));
  const add=db.prepare("INSERT INTO catalog VALUES('optionarray',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Interaction-array-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
