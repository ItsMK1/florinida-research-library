// Match AWC names to both archive identifiers and retain every physical occurrence.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {joaat,name64}=require('./archive-names.cjs'),file=s=>path.join(__dirname,s);
const read=s=>fs.readFileSync(file(s),'utf8').replaceAll('\r',''),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const pin='e3dd4933b948266f5f4d6a4f2859988137f24c7d20059bdc215d8dbe126be92b';
const head='archive ordinal bank file_hash joaat name origin method source_id source_name bytes';
function derive(db,r){
 const q=s=>db.prepare(s).all(),files=new Map();
 const z=r.prepare("select archive,ordinal,hash,joaat,path,name,bytes from files where kind='' order by rowid").all();
 for(const x of z){if(!files.has(x.hash))files.set(x.hash,[]);files.get(x.hash).push(x)}
 const matched=new Map(),seen=new Set();
 function test(n,rule,key,source){
  const name=n+'.awc';if(seen.has(name))return;seen.add(name);
  const h=name64(name);if(!files.has(h))return;
  assert(!matched.has(h));const hits=files.get(h);
  for(const x of hits){assert.equal(joaat(name),x.joaat);if(x.name)assert.equal(name,x.name.toLowerCase())}
  matched.set(h,{name,rule,key,source,hits});
 }
 for(const x of q("select key_id,candidate from conversation_keys where candidate<>'' order by key_id"))test(x.candidate,'key',x.key_id,x.candidate);
 const inputs=q("select distinct lower(label) label,key_id from conversation_lines order by label,key_id");
 for(const x of inputs)test(x.label,'line',x.key_id,x.label);
 for(const x of inputs){
  let w=x.label;
  while(w.includes('_')){w=w.slice(0,w.lastIndexOf('_'));test(w,'prefix',x.key_id,x.label)}
 }
 for(const x of q("select dictionary,name from story_motion_files union all select dictionary,name from world_motion_files order by dictionary,name")){
  let w=x.name.toLowerCase().split('@').at(-1);
  if(!/^[a-z0-9_+.-]+$/.test(w))continue;
  while(w.length>=3){test(w,'dictionary',x.dictionary,x.name);if(!w.includes('_'))break;w=w.slice(0,w.lastIndexOf('_'))}
 }
 const rows=[],catalog=[],other=new Set(),ids=new Set(),direct=new Set(q("select distinct key_id from conversation_sites where key_id!=''").map(x=>x.key_id));
 const world=new Set(q('select dictionary from world_motion_files').map(x=>x.dictionary));
 for(const [h,{name,rule,key,source,hits}]of matched){
  if(rule==='key')assert.equal(joaat(name.slice(0,-4)),key);
  let newMatch=false;
  for(const x of hits){
   const origin=x.name?'original':'recovered';
   if(!x.name){ids.add(h);newMatch=true}
   const bank=x.path.split('/').at(-2),a=[x.archive,String(x.ordinal),bank,h,x.joaat,name,origin,rule,key,source,String(x.bytes)];
   assert(!a.some(s=>/[,\n\r"]/.test(s)));rows.push(a);
  }
  if(rule==='key'&&direct.has(key))catalog.push([h,[name,key,hits[0].joaat,'script',newMatch?'recovered':'original'].join(' ')]);
  else if(rule!=='key'&&newMatch){catalog.push([h,[name,key,hits[0].joaat,rule,'recovered'].join(' ')]);other.add(h)}
 }
 const csv=[head.replaceAll(' ',','),...rows.map(x=>x.join(','))].join('\n')+'\n';
 assert.equal(sha(csv),pin);assert.equal(read('Audio-names.csv'),csv);
 assert.deepEqual([rows.length,matched.size,ids.size,catalog.length,other.size],[60739,60731,44054,615,51]);
 assert.equal(rows.filter(x=>x[6]==='recovered').length,44059);
 const speech=z.filter(x=>x.path.includes('.speech.scripted.'));
 assert.equal(speech.length,60213);assert(speech.every(x=>matched.has(x.hash)));
 assert.equal(speech.filter(x=>!x.name).length,44000);
 const players=z.filter(x=>x.path.includes('story000.speech.player.rpf/'));
 assert.equal(players.length,3270);assert(players.every(x=>!x.name&&!matched.has(x.hash)));
 const js='window.audioNames='+JSON.stringify({rows,direct:[...direct],world:[...world]})+';\n';
 return {js,catalog,rows};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#237441230b070bef'},window={};
 new Function('window','location','document',js+'\n'+read('Audio-names.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('ie_secdd_v2_ig2_intro.awc')&&details().includes('Conversation-keys.html#4972406c')&&details().includes('Conversations.html#4972406c'));
 els.second.onclick();assert(details().includes('Archive entries · 2')&&els.total.textContent.endsWith(' of 2'));
 els.third.onclick();assert(details().includes('ban_safe_ig15_i5_row_1')&&details().includes('Line prefix'));
 els.fourth.onclick();assert(details().includes('Story-motion.html#00d115a2'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',60739],['direct',564],['recovered',44059],['original',16680],['key',60395],['prefix',56],['dictionary',288],['duplicate',16]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='000d4e06 48439';els.q.oninput();assert(details().includes('csc_drt_cnvy_threaten_l.awc'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
function check(db,out){
 let i=0;
 for(const r of db.prepare('select * from audio_name_evidence order by rowid').iterate())assert.deepEqual(Object.values(r),out.rows[i++]);
 assert.equal(i,out.rows.length);
 assert.deepEqual(db.prepare("select ref,title from catalog where kind='audioname' order by rowid").all().map(Object.values),out.catalog);
 assert.equal(read('Audio-names-data.js'),out.js);browser(out.js);
 console.log('Verified 60,731 AWC names, 44,059 newly named entries and all 60,213 scripted speech files.');
}
exports.verify=(db,r)=>check(db,derive(db,r));
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),res=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const out=derive(db,res),cols=head.split(' ');
 browser(out.js);db.exec('BEGIN IMMEDIATE');
 try{
  db.exec('CREATE TABLE IF NOT EXISTS audio_name_evidence('+cols.map(c=>c+' TEXT NOT NULL').join(',')+',UNIQUE(archive,ordinal));DELETE FROM audio_name_evidence');
  const add=db.prepare('INSERT INTO audio_name_evidence VALUES('+cols.map(()=>'?').join(',')+')');
  for(const row of out.rows)add.run(...row);
  db.exec("DELETE FROM coverage WHERE dataset='audio_name_evidence';DELETE FROM catalog WHERE kind='audioname'");
  db.prepare("INSERT INTO coverage VALUES('audio_name_evidence',?,?)").run(out.rows.length,'Candidate AWC names. See Audio-names.md.');
  const cat=db.prepare("INSERT INTO catalog VALUES('audioname',?,?)");for(const row of out.catalog)cat.run(...row);
  fs.writeFileSync(file('Audio-names-data.js'),out.js);
  check(db,out);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();res.close()}
}
