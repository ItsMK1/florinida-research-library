// Trace conversation inputs and conditional branches in the local script listings.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 conversation_sites:['Conversation-sites.csv','program routine site rva key_id literal_site'],
 conversation_stops:['Conversation-stops.csv','program routine site key_id branch zero_target stop_site first_flag second_flag after_pop skipped_instructions continuation'],
 conversation_choices:['Conversation-choices.csv','program routine site character_site character_id branch equal_key other_literal other_site other_key']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
function scope(q){
const targets=q("select n.rva from natives n left join native_label_review r using(hash) where coalesce(r.label,n.name) like '%CONVERSATION%' order by n.rva").map(r=>r.rva);
const sql="select * from routine_calls where rva in ('"+targets.join("','")+"') order by program,site";
return sql;
}
function scan(q,sql){
 const stops=[],choices=[];

 const groups=Object.groupBy(q(sql),x=>x.program),found=[];
 for(const [id,calls] of Object.entries(groups).sort(([a],[b])=>a<b?-1:1)){
  const raw=read('../Lab/bench/all-routines/script_code/'+id+'.txt');
  const lookup=new Map(calls.map(r=>[r.site,r]));
  for(const fn of raw.split(/^function 0x/m).slice(1)){
   if(!fn.includes('native 0x'))continue;
   const a=[...fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)].map(x=>({s:x[1],t:x[3].slice(32).trim()}));
   for(const [i,x] of a.entries()){
    const r=lookup.get(x.s);if(!r)continue;
    if(x.t!=='native 0x'+r.rva+' args='+r.argc+' results='+r.results||r.routine!==parseInt(fn,16).toString(16))throw Error(id+x.s);
    lookup.delete(x.s);
    const start=i-r.argc-2,v=a[start]?.t.match(/^const\.u32 0x([a-f0-9]+)$/);
    const pass=v&&a[start+1].t==='initobj.stk slots=1 args=2'&&a[start+2].t==='stptr.u32 +0x0'&&a.slice(start+3,i).every(y=>/^const\.(?:[0-9]$|-1$|u8 |u32 )/.test(y.t));
    const key=pass?v[1].padStart(8,'0'):'';
    const paired=r.rva==='4bf69d0'&&key&&a[i+1]?.t.startsWith('br.z32 ')&&a[i+7]?.t==='native 0x4bf06d0 args=3 results=1'&&a.slice(i+2,i+5).every((z,j)=>z.t===a[start+j].t)&&/^const\.[01]$/.test(a[i+5].t)&&/^const\.[01]$/.test(a[i+6].t);
    found.push([id,r.routine,x.s,r.rva,key,key?a[start].s:'']);
    const dest=b=>a.findIndex(y=>parseInt(y.s,16)===parseInt(b.t.split(' ')[1],16));
    if(paired){
     const j=dest(a[i+1]),n=j-i-9;
     assert(n>=0&&a[i+8].t==='pop');
     const next=a[i+9].t.split(' ')[0];
     const type=n===0?'rejoin':n===1&&next==='ret'?'return':n===1&&next.startsWith('jmp')?'jump':'extended';
     stops.push([id,r.routine,x.s,key,a[i+1].s,a[j].s,a[i+7].s,a[i+5].t.slice(-1),a[i+6].t.slice(-1),a[i+9].s,String(n),type]);
    }
    if(key&&a[start-4]?.t==='native 0x4bcde10 args=2 results=1'&&a[start-3].t.startsWith('const.u32 ')&&a[start-2].t==='ceq.32'&&a[start-1].t.startsWith('br.z32 ')){
     const j=dest(a[start-1]);
     assert(j>i&&a[j].t.startsWith('const.u32 ')&&a[j+3].t===x.t);
     choices.push([id,r.routine,x.s,a[start-4].s,a[start-3].t.slice(12).padStart(8,'0'),a[start-1].s,key,a[j].s,a[j+3].s,a[j].t.slice(12).padStart(8,'0')]);
    }
   }
  }
  if(lookup.size)throw Error(id);
 }
 return {conversation_sites:found,conversation_stops:stops,conversation_choices:choices};
}
function derive(db,privateScan){
 const q=s=>db.prepare(s).all(),sql=scope(q);
 const data=privateScan?scan(q,sql):Object.fromEntries(Object.entries(tables).map(([t,[f]])=>[t,read(f).trim().split('\n').slice(1).map(l=>l.split(','))]));
 const {conversation_sites:rows,conversation_stops:stops,conversation_choices:choices}=data;
 const bySite=new Map(rows.map(r=>[r[0]+'.'+r[2],r])),num=s=>parseInt(s,16);
 const previous=new Map(q("select program,site,key_id,literal_site from audio_key_sites").map(r=>[r.program+'.'+r.site,[r.key_id,r.literal_site]]));
 const known=new Set([...previous.values()].map(r=>r[0]));
 const programs=new Map(q('select id,name from program_names').map(r=>[r.id,r.name]));
 const handlers=new Map(q("select n.rva,n.hash,coalesce(l.label,n.name) label,coalesce(l.status,'named') status,coalesce(l.alternate,'') alt from natives n left join native_label_review l using(hash)").map(r=>[r.rva,r]));
 const indexed=q(sql);
 assert.equal(indexed.length,rows.length);assert.equal(bySite.size,rows.length);
 for(const {program:p,routine:u,site:s,rva:h} of indexed){
  const ref=p+'.'+s,r=bySite.get(ref);
  assert.deepEqual(r.slice(0,4),[p,u,s,h]);
  if(previous.has(ref))assert.deepEqual(r.slice(4),previous.get(ref));
  if(r[4])assert(/^[0-9a-f]{8}$/.test(r[4])&&num(r[5])>=num(u)&&num(r[5])<num(s));
  else assert(!r[5]);
 }
 for(const [id,r,site,k,b,z,s,f,g,after,n,t] of stops){
  assert.deepEqual(bySite.get(id+'.'+site).slice(1,5),[r,site,'4bf69d0',k]);
  assert.deepEqual(bySite.get(id+'.'+s).slice(1,5),[r,s,'4bf06d0',k]);
  assert.equal(num(b)-num(site),8);assert.equal(num(after)-num(s),10);
  assert(/^[01][01]$/.test(f+g));
  assert(t==='rejoin'?z===after&&n==='0':num(z)>num(after)&&(+n>1?t==='extended':n==='1'&&['jump','return'].includes(t)));
 }
 const char=db.prepare('select rva from routine_calls where program=? and routine=? and site=?');
 const profile=db.prepare('select 1 from persistent_characters where character_id=?');
 for(const [id,r,site,c,k,b,key,o,s,other] of choices){
  assert.equal(char.get(id,r,c)?.rva,'4bcde10');assert(profile.get(k));
  const a=bySite.get(id+'.'+site),d=bySite.get(id+'.'+s);
  assert(a[1]===r&&d[1]===r&&a[3]===d[3]&&a[4]===key&&d[4]===other&&key!==other&&d[5]===o);
  assert(num(c)<num(b)&&num(b)<num(a[5])&&num(site)<num(o));
 }
 const catalog=[],cards=[];
 for(const [key,items] of Object.entries(Object.groupBy(rows.filter(x=>x[4]),x=>x[4]))){
  const pairs=stops.filter(x=>x[3]===key),alts=choices.filter(x=>x[6]===key||x[9]===key);
  const ids=[...new Set(items.map(x=>x[0]))],hs=[...new Set(items.map(x=>x[3]))];
  const tags=[];
  if(ids.some(x=>!programs.has(x)))tags.push('unnamed');
  if(pairs.length)tags.push('paired');
  if(pairs.some(x=>x[11]!=='rejoin'))tags.push('longer');
  if(alts.length)tags.push('character');
  if(!known.has(key))tags.push('new');
  if(known.has(key))tags.push('audio');
  const calls=items.map(([p,u,s,h,,literal])=>{
   const {hash,label,status,alt}=handlers.get(h);
   return [p,u,s,h,literal,programs.get(p)||'Unnamed',hash,label,status,alt];
  });
  cards.push([key,key,ids.length,items.length,tags,calls,pairs,alts]);
  // Only index keys with additional evidence. All keys remain available in the comparison.
  if(items.some(r=>!previous.has(r[0]+'.'+r[2]))||pairs.length||alts.length){
   catalog.push([key,[...tags,items.length+' calls',pairs.length+' stop pairs',...ids,...hs.map(h=>handlers.get(h).label)].join(' ')]);
  }
 }
 cards.sort((x,y)=>Number(y[4].includes('unnamed'))-Number(x[4].includes('unnamed'))||y[6].length-x[6].length||y[7].length-x[7].length||y[3]-x[3]);
 const js='window.conversations='+JSON.stringify(cards)+';\n';
 return {data,catalog,js,cards};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#4972406c'},window={};
 new Function('window','location','document',js+'\n'+read('Conversations.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('00e442')&&details().includes('014b78'));
 els.second.onclick();assert(details().includes('01140a')&&details().includes('ff374d53')&&details().includes('072b3ff4'));
 els.third.onclick();assert(details().includes('006ffa')&&details().includes('jump'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',687],['unnamed',1],['paired',114],['longer',21],['character',12],['audio',520],['new',167]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='f826e688 00e442';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 conversation_sites:'3f34f0599eb66b1f519d3bff095593b72b342ec01d37d35be23ea5c3a30760a3',
 conversation_stops:'2ad3fca4c5e050b40fd4127b7f38b18b7963bd143c3c87870303167a2e74ff22',
 conversation_choices:'2a5bcb124d0ae469feb234c3976caed0b5f38772c5097bf958d4cf5f85048b1a'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='conversation' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Conversation-data.js')===out.js);browser(out.js);
 console.log('Verified 25,475 conversation calls, 184 stops and 7 character choices.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='conversation'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Conversation paths. See Conversations.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const t of Object.keys(tables))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'(program,site)');
  const add=db.prepare("INSERT INTO catalog VALUES('conversation',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Conversation-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
