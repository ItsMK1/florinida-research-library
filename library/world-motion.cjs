// Animation metadata in five additional archives. Private replay reads the local SixNG cache only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {joaat,name64}=require('./archive-names.cjs'),file=s=>path.join(__dirname,s);
const read=s=>fs.readFileSync(file(s),'utf8').replaceAll('\r',''),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 world_motion_files:['World-motion-files.csv','dictionary file_hash archive ordinal source absolute name original_name bytes raw_sha256 cache_sha256 clips animations checked flagged'],
 world_motion_clips:['World-motion-clips.csv','dictionary ordinal clip_id variant name duration type sections bindings tracks bones missing_windows name_match valid_duration checked']
};
function csv(t,rows){
 const header=tables[t][1].replaceAll(' ',',');
 return [header,...rows.map(x=>{assert(!x.some(s=>/[,\r\n"]/.test(s)));return x.join(',')})].join('\n')+'\n';
}
const load=t=>read(tables[t][0]).trimEnd().split('\n').slice(1).map(x=>x.split(','));
const archives={
 'levels.rpf':['levels',170,1212,0,170],
 'pack/core_restofworld/core_restofworld.rpf':['core_restofworld',1,1,0,1],
 'pack/core_restofworld001/core_restofworld001.rpf':['core_restofworld001',22,34,0,20],
 'pack/shared_minigame000/shared_minigame000.rpf':['shared_minigame000',2,29,0,2],
 'pack/story000_restofworld/story000_restofworld.rpf':['story000_restofworld',77,1703,418,73]
};
function derive(db,r,local=false){
 const targets=r.prepare("select * from files where kind='zcd' and archive not in ('anim.rpf','pack/story000/story000.rpf') order by archive,ordinal").all();
 assert.equal(targets.length,272);
 const seen=new Set(db.prepare("select hash from archive_name_matches union select hash from file_name_evidence union select file_hash from story_motion_files union select file_hash from language_name_matches union select file_hash from waypoint_names").all().map(x=>x.hash));
 const stats={},files=local?[]:load('world_motion_files'),clips=local?[]:load('world_motion_clips'),cards=[],catalog=[],ids=new Set(),paths=new Set();
 let at=0;
 for(const [i,x] of targets.entries()){
  const [group]=archives[x.archive],id=x.joaat;
  assert(!ids.has(id));ids.add(id);
  if(local){
   const b=fs.readFileSync(file('../Lab/bench/other-clip113/'+group+'/'+x.hash+'.json')),v=JSON.parse(b),d=v.result;
   for(const [k,val] of Object.entries(x))assert.strictEqual(v[k],val);
   assert(d.ok&&d.id===v.payload&&d.clip_count===d.clips.length);
   let checked=0;
   for(const [j,c] of d.clips.entries()){
    const valid=joaat(c.name)===c.hash,time=Number.isFinite(c.duration)&&c.duration>=0,pass=valid&&time&&c.missing_windows===0;
    if(pass)checked++;
    clips.push([id,j,c.hash,1,c.name,c.duration,c.type,c.sections,c.bindings,c.tracks,c.bones,c.missing_windows,valid,time,pass].map(String));
   }
   files.push([id,x.hash,x.archive,x.ordinal,v.payload,v.absolute,d.dictionary,x.name||'',x.bytes,v.raw_sha256,sha(b),d.clip_count,d.animations,checked,d.clip_count-checked].map(String));
  }
  const [key,hash,archive,ordinal,source,absolute,name,original,bytes,raw,cache,n,anims,checked,flagged]=files[i];
  assert.deepEqual([key,hash,archive,+ordinal,original,+bytes],[id,x.hash,x.archive,x.ordinal,x.name||'',x.bytes]);
  assert(Number.isSafeInteger(+absolute)&&+absolute>=0);
  assert.equal(source,archive+'@'+(+absolute+16).toString(16));assert(!paths.has(source));paths.add(source);
  assert.equal(joaat(name),id);assert.equal(name64(name.toLowerCase()),hash);
  if(original)assert.equal(original,name);else assert(!seen.has(hash));
  assert(/^[0-9a-f]{64}$/.test(raw)&&/^[0-9a-f]{64}$/.test(cache));
  assert(+n>0&&Number.isInteger(+anims)&&+anims>=0);
  const items=[],keys=new Set();let good=0;
  for(let j=0;j<+n;j++){
   const row=clips[at++],[ref,index,h,variant,label,time,type,sections,bindings,tracks,bones,missing,valid,duration,pass]=row;
   assert.deepEqual([ref,+index,+variant],[id,j,1]);
   assert(!keys.has(h));keys.add(h);assert.equal(joaat(label),h);
   assert(time!==''&&Number.isFinite(+time)&&+time>=0);
   for(const v of [type,sections,bindings,tracks,bones,missing])assert(/^\d+$/.test(v));
   assert.deepEqual([valid,duration,pass],['true','true',String(missing==='0')]);
   if(pass==='true')good++;
   items.push(row.slice(1));
  }
  assert.deepEqual([good,+n-good],[+checked,+flagged]);
  const totals=stats[archive]??=[group,0,0,0,0];totals[1]++;totals[2]+=+n;totals[3]+=+flagged;totals[4]+=Number(!original);
  const tags=[group,original?'original':'recovered'];if(+checked)tags.push('checked');if(+flagged)tags.push('flagged');if(+flagged&&+checked)tags.push('mixed');
  catalog.push([id,[name,hash,...tags,n+' clips',flagged+' flagged'].join(' ')]);
  cards.push([id,hash,name,source,ordinal,anims,checked,flagged,tags,items]);
 }
 assert.deepEqual(stats,archives);assert.equal(files.length,272);assert.equal(at,2979);assert.equal(clips.length,at);
 assert.equal(clips.reduce((s,c)=>s+Number(c[11]),0),1130);assert.equal(new Set(clips.map(c=>c[2])).size,2406);
 return {catalog,data:{world_motion_files:files,world_motion_clips:clips},js:'window.worldMotion='+JSON.stringify(cards)+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#3b394066'},window={};
 new Function('window','location','document',js+'\n'+read('World-motion.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('va_dominatorclassic')&&details().includes('bc96a7e5')&&details().includes('4.333'));
 els.second.onclick();assert(details().includes('4 passed metadata checks')&&details().includes('6 flagged')&&details().includes('Flagged'));
 els.third.onclick();assert(details().includes('of 567'));
 const controls=els.info.children.find(x=>x.className==='tabs').children;
 controls[2].onclick();assert(details().includes('21–40 of 567'));controls[1].onclick();
 controls[0].value='false';controls[0].onchange();assert(details().includes('No matching clips'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',272],['recovered',266],['original',6],['checked',269],['flagged',34],['mixed',31],...Object.values(archives).map(([key,count])=>[key,count])]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='3b394066 bc96a7e5';els.q.oninput();assert(details().includes('roof'));
 location.hash='#8de0d7eb';window.onhashchange();assert(details().includes('12 flagged')&&details().includes('0 passed metadata checks')&&(JSON.stringify(els.info.children.at(-1)).match(/\"textContent\":\"Flagged\"/g)||[]).length===12);
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={world_motion_files:'583c89acc9da5704dc7eabbfd3f484db007a59487fdd010fb3f01a9faca47c3d',world_motion_clips:'a2e64b2d15cafed6d078c48d2c98bb188d3a0dd16350b4186fda80b790faf932'};
function check(db,out){
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  let i=0;for(const row of db.prepare('select * from '+t+' order by rowid').iterate())assert.deepEqual(Object.values(row),rows[i++]);
  assert.equal(i,rows.length);
 }
 assert.deepEqual(db.prepare("select ref,title from catalog where kind='worldmotion' order by rowid").all().map(Object.values),out.catalog);
 assert(read('World-motion-data.js')===out.js);browser(out.js);
 console.log('Verified 272 dictionaries and 2,979 clips across five archives. Withheld timing on 418 flagged rows.');
}
// Reconcile the primary scanner's six exclusions against actual archive types.
function reconcile(db,r){
 const q=s=>db.prepare(s).all();
 const files=r.prepare("select archive,ordinal,hash,joaat from files where kind='zcd'").all();
 assert.equal(files.length,62384);
 const byHash=new Map(files.map(x=>[x.hash,x]));
 assert.equal(byHash.size,62384);assert.equal(new Set(files.map(x=>x.joaat)).size,62384);
 function take(hash,id,archive,ordinal){
  const f=byHash.get(hash);assert(f,hash);assert.equal(f.joaat,id);assert.equal(f.archive,archive);
  if(ordinal!=null)assert.equal(+ordinal,f.ordinal);
  byHash.delete(hash);
 }
 const skipped=JSON.parse(read('Clip-review.json')),ids=new Map();
 for(const line of read('Unverified-clip-IDs.csv').trimEnd().split('\n').slice(1)){
  const [,source]=line.split('","');assert(Object.hasOwn(skipped,source));
  ids.set(source,(ids.get(source)||0)+1);
 }
 const details=new Map(q('select source,count(*) n from clip_inventory group by source').map(x=>[x.source,x.n]));
 const primary=q('select d.source,d.id,d.hash,a.kind,a.hash stored,a.joaat from dictionaries d join archive_entries a on d.source=a.payload');
 const excluded={zrd:0,zpmd:0,zcd:0},rows={zrd:0,zpmd:0,zcd:0};let verified=0;
 assert.equal(primary.length,52928);assert.equal(details.size,52922);assert.equal(ids.size,6);
 for(const x of primary){
  assert.equal(x.hash,x.stored);assert.equal(x.id,x.joaat);
  if(x.kind==='zcd')take(x.hash,x.id,'anim.rpf');
  if(details.has(x.source)){
   assert.equal(x.kind,'zcd');assert(!ids.has(x.source));verified+=details.get(x.source);details.delete(x.source);
  }else{
   assert(ids.has(x.source));excluded[x.kind]++;rows[x.kind]+=ids.get(x.source);ids.delete(x.source);
   if(x.kind==='zcd'){assert.equal(x.source,'anim.rpf@6cf11010');assert.equal(skipped[x.source],'missing windows')}
  }
 }
 assert.equal(ids.size+details.size,0);assert.equal(verified,294829);
 assert.deepEqual(excluded,{zrd:4,zpmd:1,zcd:1});assert.deepEqual(rows,{zrd:3897,zpmd:1,zcd:7});
 for(const [t,story] of [['story_motion_files',true],['world_motion_files',false]]){
  for(const x of q('select * from '+t))take(x.file_hash,x.dictionary,story?'pack/story000/story000.rpf':x.archive,x.ordinal);
 }
 assert.equal(byHash.size,0);
 const totals=q("select count(*) n,sum(checked='true') ok from (select checked from story_motion_clips union all select checked from world_motion_clips)")[0];
 assert.equal(totals.n+verified+rows.zcd,479287);assert.equal(totals.ok+verified,442233);
 console.log('Reconciled all 62,384 ZCD files and 479,287 clip occurrences. 37,054 timings withheld.');
}
exports.verify=(db,r,local=false)=>{check(db,derive(db,r,local));reconcile(db,r)};
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),r=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const out=derive(db,r,true);
 for(const [t,rows] of Object.entries(out.data))assert.equal(sha(csv(t,rows)),pins[t]);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='worldmotion'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const cols=head.split(' '),key=t==='world_motion_files'?'dictionary':'dictionary,ordinal';
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+cols.map(c=>c+' TEXT NOT NULL').join(',')+',UNIQUE('+key+'));DELETE FROM '+t);
   const add=db.prepare('INSERT INTO '+t+' VALUES('+cols.map(()=>'?').join(',')+')');
   for(const row of out.data[t])add.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,out.data[t].length,'Animation metadata from five additional archives. See World-motion.md.');
   fs.writeFileSync(file(name),csv(t,out.data[t]).replaceAll('\n','\r\n'));
  }
  const cat=db.prepare("INSERT INTO catalog VALUES('worldmotion',?,?)");for(const row of out.catalog)cat.run(...row);
  fs.writeFileSync(file('World-motion-data.js'),out.js);
  check(db,out);reconcile(db,r);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();r.close()}
}
