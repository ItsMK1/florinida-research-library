// Compare immediate typed audio keys in the local script listings.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 audio_key_sites:['Audio-key-sites.csv','program routine site rva key_id literal_site guarded_site'],
 audio_key_totals:['Audio-key-totals.csv','rva hash calls wrapped_keys unique_keys disputed_overlap other_overlap']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
const targets=['4bf5660','4bf68b0','4bfaa00','4bf7c00','4bf6970','4bfa870','4bf69d0','4bf4ab0','4bfab90','4bfabe0','4bfac30'];
const sql="select * from routine_calls where rva in ('"+targets.join("','")+"') order by program,site";
function scan(q){
 const groups=Object.groupBy(q(sql),x=>x.program),found=[];
 for(const [id,calls] of Object.entries(groups).sort(([a],[b])=>a<b?-1:1)){
  const raw=read('../Lab/bench/all-routines/script_code/'+id+'.txt');
  const lookup=new Map(calls.map(r=>[r.site,r]));
  for(const fn of raw.split(/^function 0x/m).slice(1)){
   if(!/native 0x4bf(?:5660|68b0|aa00|7c00|6970|a870|69d0|4ab0|ab90|abe0|ac30)/.test(fn))continue;
   const a=[...fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)].map(x=>({s:x[1],t:x[3].slice(32).trim()}));
   for(const [i,x] of a.entries()){
    const r=lookup.get(x.s);if(!r)continue;
    if(x.t!=='native 0x'+r.rva+' args='+r.argc+' results='+r.results||r.routine!==parseInt(fn,16).toString(16))throw Error(id+x.s);
    lookup.delete(x.s);
    // Only accept the complete one-slot wrapper with immediate scalar arguments.
    const start=i-r.argc-2,v=a[start]?.t.match(/^const\.u32 0x([a-f0-9]+)$/);
    const pass=v&&a[start+1].t==='initobj.stk slots=1 args=2'&&a[start+2].t==='stptr.u32 +0x0'&&a.slice(start+3,i).every(y=>/^const\.(?:[0-9]$|-1$|u8 |u32 )/.test(y.t));
    const key=pass?v[1].padStart(8,'0'):'';
    const paired=r.rva==='4bf5660'&&key&&a[i+1]?.t==='br.z32 0x'+parseInt(a[i+6]?.s,16).toString(16)&&a[i+5]?.t==='native 0x4bfaa00 args=1 results=0'&&a.slice(i+2,i+5).every((z,j)=>z.t===a[start+j].t);
    found.push([id,r.routine,x.s,r.rva,key,key?a[start].s:'',paired?a[i+5].s:'']);
   }
  }
  if(lookup.size)throw Error(id);
 }
 return found;
}
function derive(db,privateScan){
 const q=s=>db.prepare(s).all();
 const rows=privateScan?scan(q):read('Audio-key-sites.csv').trim().split('\n').slice(1).map(l=>l.split(','));
 assert.equal(rows.length,9834);
 const indexed=q(sql),sites=new Map(rows.map(r=>[r[0]+'.'+r[2],r]));
 assert.equal(indexed.length,sites.size);assert.equal(rows.length,sites.size);
 for(const {program:p,routine:u,site:s,rva:h} of indexed){
  const r=sites.get(p+'.'+s);assert.deepEqual(r.slice(0,4),[p,u,s,h]);
  if(!r[4]){assert(!r[5]&&!r[6]);continue}
  assert(/^[a-f0-9]{8}$/.test(r[4])&&parseInt(r[5],16)>=parseInt(u,16)&&parseInt(r[5],16)<parseInt(s,16));
  if(r[6]){
   assert.equal(h,'4bf5660');
   assert.deepEqual(sites.get(p+'.'+r[6]).slice(0,5),[p,u,r[6],'4bfaa00',r[4]]);
   assert.equal(parseInt(r[6],16)-parseInt(s,16),24);
  }
 }
 const handlers=new Map(q("SELECT n.hash,n.rva,coalesce(l.label,n.name) label,coalesce(l.status,'named') status FROM natives n LEFT JOIN native_label_review l USING(hash)").map(r=>[r.rva,r]));
 const byRva=Object.groupBy(rows,x=>x[3]);
 const keys=h=>new Set(byRva[h].map(x=>x[4]).filter(Boolean));
 const a=keys('4bf5660'),b=keys('4bf68b0');
 const totals=targets.map(h=>{
  const all=byRva[h],k=keys(h);
  return [h,handlers.get(h).hash,all.length,all.filter(x=>x[4]).length,k.size,[...k].filter(x=>a.has(x)).length,[...k].filter(x=>b.has(x)).length].map(String);
 });
 const catalog=[],cards=[];
 for(const [key,items] of Object.entries(Object.groupBy(rows.filter(x=>x[4]),x=>x[4]))){
  const tags=[],ids=[...new Set(items.map(x=>x[3]))];
  if(a.has(key))tags.push('disputed');
  if(b.has(key))tags.push('other');
  if(items.some(x=>x[6]))tags.push('guarded');
  if(ids.length>1)tags.push('shared');
  const labels=ids.map(h=>handlers.get(h).label);
  const title=(a.has(key)?'Guarded audio key':b.has(key)?'Conversation comparison':'Audio key')+' '+key;
  cards.push([key,title,ids.length,items.length,tags,items.map(([id,routine,site,h,_,literal,guard])=>[id,routine,site,h,literal,guard,handlers.get(h).label,handlers.get(h).status])]);
  catalog.push([key,[title,items.length+' calls',...tags,...ids,...labels].join(' ')]);
 }
 cards.sort((x,y)=>Number(a.has(y[0]))-Number(a.has(x[0]))||Number(b.has(y[0]))-Number(b.has(x[0]))||y[3]-x[3]);
 const js='window.audioKeys='+JSON.stringify(cards)+';\n';
 return {data:{audio_key_sites:rows,audio_key_totals:totals},catalog,js,cards};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#e9d9fff3'},window={};
 new Function('window','location','document',js+'\n'+read('Audio-keys.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('089623')&&details().includes('08963b'));
 els.second.onclick();assert(details().includes('050f32')&&details().includes('IS_SCRIPTED_CONVERSATION_PLAYING'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',589],['guarded',14],['other',3],['shared',52]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='9edaab12 089623';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 audio_key_sites:'c3daabe2a58e1cc7bd83051b91778372f3b4f58cb8225f21e25c37398dca8579',
 audio_key_totals:'5c01e0e4fd0551b86de5a69fbb1d4c989c61070528d335103b9fd8065b292ac0'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='audiokey' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Audio-key-data.js')===out.js);browser(out.js);
 console.log('Verified 9,834 audio sites, 589 keys and 14 guarded calls.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='audiokey'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Audio keys. See Audio-keys.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS audio_key_sites_key ON audio_key_sites(program,site);CREATE UNIQUE INDEX IF NOT EXISTS audio_key_totals_key ON audio_key_totals(hash)');
  const add=db.prepare("INSERT INTO catalog VALUES('audiokey',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Audio-key-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
