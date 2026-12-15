// Story animation metadata. Private replay reads the local SixNG cache only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {joaat,name64}=require('./archive-names.cjs'),file=s=>path.join(__dirname,s);
const read=s=>fs.readFileSync(file(s),'utf8').replaceAll('\r',''),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const archive='pack/story000/story000.rpf';
const tables={
 story_motion_files:['Story-motion-files.csv','dictionary file_hash ordinal source name original_name bytes raw_sha256 cache_sha256 clips animations checked flagged previously_indexed'],
 story_motion_clips:['Story-motion-clips.csv','dictionary ordinal clip_id variant name duration type sections bindings tracks bones missing_windows name_match valid_duration checked']
};
function csv(t,rows){
 const header=tables[t][1].replaceAll(' ',',');
 return [header,...rows.map(x=>{assert(!x.some(s=>/[,\r\n"]/.test(s)));return x.join(',')})].join('\n')+'\n';
}
const load=t=>read(tables[t][0]).trimEnd().split('\n').slice(1).map(x=>x.split(','));
function replay(inputs,old){
 const index=new Map(JSON.parse(read('../Lab/story-motion/index/pack__story000__story000.json')).entries.map(x=>[x.id,x]));
 const dicts=[],clips=[];
 for(const x of inputs){
  const prior=old.get(x.joaat);
  const f=prior?'scenario-chain/story-clips/'+x.joaat:'story-clip112/'+x.hash;
  const b=fs.readFileSync(file('../Lab/bench/'+f+'.json')),raw=JSON.parse(b),d=raw.result;
  assert.equal(index.get(x.payload).usize,x.size);assert.equal(raw.archive_path,x.path);
  assert.deepEqual([raw.id,raw.hash,raw.source,raw.bytes],[x.joaat,x.hash,x.payload,x.size]);
  assert.equal(d.ok,true);assert.equal(d.id,x.payload);assert.equal(d.clip_count,d.clips.length);
  const occ=new Map();let good=0;
  for(const [i,c] of d.clips.entries()){
   const id=c.hash.toLowerCase().replace(/^0x/,''),v=(occ.get(id)||0)+1;occ.set(id,v);
   const ok=!!c.name&&joaat(c.name)===id,time=Number.isFinite(c.duration)&&c.duration>=0,pass=ok&&time&&c.missing_windows===0;
   if(pass)good++;
   clips.push([x.joaat,i,id,v,c.name??'',c.duration??'',c.type,c.sections,c.bindings,c.tracks,c.bones,c.missing_windows,ok,time,pass].map(String));
  }
  dicts.push([x.joaat,x.hash,x.ordinal,x.payload,d.dictionary,x.name||'',x.size,raw.raw_sha256,sha(b),d.clip_count,d.animations,good,d.clip_count-good,!!prior].map(String));
 }
 return [dicts,clips];
}
function derive(db,r,local=false){
 const q=s=>db.prepare(s).all(),old=new Map(q('select * from scenario_story_dictionaries').map(x=>[x.id,x]));
 const resources=new Map(r.prepare("select hash,joaat,ordinal,name,bytes,path from files where archive=? and kind='zcd'").all(archive).map(x=>[x.hash,x]));
 const inputs=q("select * from archive_entries where kind='zcd' and path like 'pack/story000/story000.rpf/%' order by joaat");
 assert.equal(inputs.length,9189);assert.equal(resources.size,9189);assert.equal(old.size,255);
 for(const x of inputs){
  const f=resources.get(x.hash);
  assert.deepEqual([f.joaat,f.bytes,'pack/story000/'+path.posix.dirname(f.path)],[x.joaat,x.size,path.posix.dirname(x.path)]);
  if(x.name)assert.equal(f.name,x.name);
  assert.equal(path.posix.basename(x.path),(x.name||x.hash)+'.zcd');
  assert.equal(path.posix.basename(f.path),(f.name||x.hash)+'.zcd');
  x.name=f.name;x.ordinal=f.ordinal;
 }
 const [dicts,clips]=local?replay(inputs,old):[load('story_motion_files'),load('story_motion_clips')];
 assert.equal(dicts.length,9189);
 const prev=new Map(q("select hash,name from file_name_evidence where kind='zcd' and archive='pack/story000/story000.rpf'").map(x=>[x.hash,x.name]));
 const oldClips=new Map(q('select * from scenario_story_clips').map(x=>[x.source+'.'+x.ordinal,x]));
 const cards=[],catalog=[];let at=0;
 for(const [i,d] of dicts.entries()){
  const [id,hash,ordinal,source,name,original,bytes,raw,cache,count,anims,checked,flagged,earlier]=d,x=inputs[i];
  assert.deepEqual([id,hash,+ordinal,source,original,+bytes],[x.joaat,x.hash,x.ordinal,x.payload,x.name||'',x.size]);
  assert.equal(joaat(name),id);assert.equal(name64(name.toLowerCase()),hash);
  if(original)assert.equal(original.toLowerCase(),name.toLowerCase());
  if(prev.has(hash))assert.equal(prev.get(hash),name.toLowerCase());
  assert(/^[0-9a-f]{64}$/.test(raw)&&/^[0-9a-f]{64}$/.test(cache));
  const oldRow=old.get(id);assert.equal(String(!!oldRow),earlier);
  if(oldRow)assert.deepEqual([oldRow.name,oldRow.source,oldRow.raw_sha256,oldRow.cache_sha256,oldRow.clip_count,oldRow.animations],[name,source,raw,cache,+count,+anims]);
  const occ=new Map(),items=[];let good=0;
  for(let j=0;j<+count;j++){
   const row=clips[at++],[key,index,h,variant,label,time,type,sections,bindings,tracks,bones,missing,valid,duration,ok]=row;
   const seen=(occ.get(h)||0)+1;occ.set(h,seen);
   assert.deepEqual([key,+index,+variant],[id,j,seen]);
   assert(/^[a-f0-9]{8}$/.test(h));
   for(const value of [type,sections,bindings,tracks,bones,missing])assert(/^\d+$/.test(value),value);
   assert.equal(valid,String(!!label&&joaat(label)===h));assert.equal(duration,String(time!==''&&Number.isFinite(+time)&&+time>=0));
   assert.equal(ok,String(valid==='true'&&duration==='true'&&missing==='0'));
   if(ok==='true')good++;
   if(oldRow){
    const ref=source+'.'+j,c=oldClips.get(ref);assert.deepEqual([c.id,c.name,c.seconds,c.variant,c.verified],[h,label,+time,seen,Number(ok==='true')]);oldClips.delete(ref);
   }
   items.push(row.slice(1));
  }
  assert.equal(good,+checked);assert.equal(+count-good,+flagged);
  const tags=[oldRow?'scenario':'additional',original?'original':prev.has(hash)?'prior':'recovered'];
  if(+flagged)tags.push('flagged');if(+checked)tags.push('checked');
  if(+flagged&&+checked)tags.push('mixed');
  if(occ.size<+count)tags.push('repeated');
  if(!oldRow)catalog.push([id,[name,hash,...tags,count+' clips',flagged+' flagged'].join(' ')]);
  cards.push([id,hash,name,source,ordinal,anims,checked,flagged,tags,items]);
 }
 assert.equal(at,clips.length);assert.equal(oldClips.size,0);assert.equal(catalog.length,8934);
 const clue=cards.find(x=>x[0]==='e428b918'),stem=clue[9][0][3].split('^')[0];
 assert(clue[2].split('@').includes('discoscs3'));
 assert.equal(joaat('discoscs3'),'0450da8b');
 assert.equal(q("select * from text_call_inputs where program='e15a8196' and site='000342' and key='0450da8b'").length,1);
 assert.equal(joaat(stem),'6e28fb17');assert.equal(name64(stem),'10328931058ed165');
 assert(q("select * from placements p join layout_pairs l using(layout) where l.program='e15a8196' and l.layout='e15a8196' and p.asset='10328931058ed165' and p.model='6e28fb17'").length);
 assert.equal(clips.length,181472);assert.equal(clips.filter(x=>x[14]==='true').length,144843);
 assert(clips.every(x=>x[12]==='true'&&x[13]==='true'));
 return {cards,catalog,data:{story_motion_files:dicts,story_motion_clips:clips},js:'window.storyMotion='+JSON.stringify(cards)+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#e428b918'},window={};
 new Function('window','location','document',js+'\n'+read('Story-motion.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('ex_discoscmg_m_00^0')&&details().includes('Text-calls.html#e15a8196.000342')&&details().includes('Asset-list.html#10328931058ed165'));
 els.second.onclick();assert(details().includes('10 passed metadata checks')&&details().includes('10 flagged')&&details().includes('Flagged'));
 els.third.onclick();assert(details().includes('of 109'));
 const controls=els.info.children.find(x=>x.className==='tabs').children;
 controls[2].onclick();assert(details().includes('21–40 of 109'));controls[1].onclick();
 controls[0].value='false';controls[0].onchange();assert(details().includes('No matching clips'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',9189],['additional',8934],['recovered',7437],['checked',8772],['flagged',2564],['mixed',2147],['scenario',255]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='e428b918 220e6f07';els.q.oninput();assert(details().includes('ex_discoscmg_m_00^0'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={story_motion_files:'393741f1ffb7aabb3ad9b7a57de08cc24d7586e0b752d053febd40ee4b7dd58a',story_motion_clips:'f89d1853418f0e4945c36446f61590ccd899905b37071563424f261764a13913'};
function check(db,out){
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  let i=0;for(const row of db.prepare('select * from '+t+' order by rowid').iterate())assert.deepEqual(Object.values(row),rows[i++]);
  assert.equal(i,rows.length);
 }
 assert.deepEqual(db.prepare("select ref,title from catalog where kind='storymotion' order by rowid").all().map(Object.values),out.catalog);
 assert(read('Story-motion-data.js')===out.js);browser(out.js);
 console.log('Verified 9,189 story dictionaries and 181,472 clips. Retained 36,629 clips with missing windows separately.');
}
exports.verify=(db,r,local=false)=>check(db,derive(db,r,local));
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),r=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const out=derive(db,r,true);
 for(const [t,rows] of Object.entries(out.data))assert.equal(sha(csv(t,rows)),pins[t]);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='storymotion'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const cols=head.split(' '),key=t==='story_motion_files'?'dictionary':'dictionary,ordinal';
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+cols.map(c=>c+' TEXT NOT NULL').join(',')+',UNIQUE('+key+'));DELETE FROM '+t);
   const add=db.prepare('INSERT INTO '+t+' VALUES('+cols.map(()=>'?').join(',')+')');
   for(const row of out.data[t])add.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,out.data[t].length,'Story animation metadata. Includes previous scenario records. See Story-motion.md.');
   fs.writeFileSync(file(name),csv(t,out.data[t]).replaceAll('\n','\r\n'));
  }
  const cat=db.prepare("INSERT INTO catalog VALUES('storymotion',?,?)");for(const row of out.catalog)cat.run(...row);
  fs.writeFileSync(file('Story-motion-data.js'),out.js);
  check(db,out);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();r.close()}
}
