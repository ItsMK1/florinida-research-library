const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const file=s=>path.join(__dirname,s),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const {joaat}=require('./archive-names.cjs');
const tables={
 speech_streams:['Speech-streams.csv','archive ordinal bank_hash file_hash stream_index stream_id samples rate metadata_offset metadata_size'],
 speech_intervals:['Speech-intervals.csv','key_id variant line code stream_id begin_ms end_ms matches same_key match_type stream_row timing']
};
const csv=(name,rows)=>[tables[name][1].replaceAll(' ',','),...rows.map(x=>x.join(','))].join('\n')+'\n';
function localStreams(){
 const raw=fs.readFileSync(file('../Lab/bench/streams122/metadata.json'));
 assert.equal(sha(raw),'742b95e48384f12084c61b8fb052e1c9262ec16c6b428b116e1f04910984e8f4');
 const rows=[];
 for(const [a,o,g,h,fmt,streams] of JSON.parse(raw)){
  assert.equal(fmt,0xff020001);
  streams.forEach((s,i)=>rows.push([a,o,g,h,i,...s].map(String)));
 }
 return rows;
}
function localTimes(lines){
 let last,b;
 return lines.map(x=>{
  if(last!==x.file_hash){last=x.file_hash;b=fs.readFileSync(file('../Lab/bench/conv118/'+last+'.zmt'))}
  return [b.readUInt32LE(+x.record_offset+20),b.readUInt32LE(+x.record_offset+24)].map(String);
 });
}
function rebuild(db,res,streams,times){
 const q=s=>db.prepare(s).all();
 const lines=q('select l.key_id,l.variant,l.line,l.code,l.label,l.record_offset,k.file_hash,l.table_id from conversation_lines l join conversation_keys k using(key_id) order by l.rowid');
 if(!times)times=localTimes(lines);
 const named=new Map(q("select file_hash,source_id from audio_name_evidence where method='key'").map(x=>[x.file_hash,x.source_id]));
 const sid=s=>(parseInt(joaat(s+'_01'),16)&0x1fffffff).toString(16).padStart(8,'0');
 const banks=new Map(),files=new Map(),idx=new Map(),counts=new Map(),codes=new Map();
 for(const t of res.prepare("select archive,ordinal,path,kind,hash,bytes from files where path like '%/audio/sfx/%.speech.%'").iterate()){
  if(t.kind==='rpf')banks.set(t.path,t.hash);
  if(t.kind==='')files.set(t.archive+':'+t.ordinal,t);
 }
 assert.equal(banks.size,11);assert.equal(files.size,63491);
 for(const [i,s]of streams.entries()){
  const [a,o,g,h,j,id,n,hz,p,size]=s;
  const key=a+':'+o,t=files.get(key);assert(t);assert.equal(t.hash,h);
  assert.equal(banks.get(t.path.slice(0,t.path.lastIndexOf('/'))),g);
  assert.equal(counts.get(key)||0,+j);counts.set(key,+j+1);
  assert(/^[01][0-9a-f]{7}$/.test(id)&&+n>0&&+hz>0&&+p>0&&+size>=10&&+p+ +size<=t.bytes);
  if(!idx.has(id))idx.set(id,[]);idx.get(id).push(i);
 }
 for(const [key,t]of files)if(!counts.has(key))assert(t.path.includes('.speech.vofx.rpf/'));
 const distinct=new Set();
 for(const {code}of lines){
  assert(/^[A-Za-z0-9_]+$/.test(code));distinct.add(code);
  const id=sid(code);if(!codes.has(id))codes.set(id,new Set());codes.get(id).add(code);
 }
 const check=[...distinct].sort().map(x=>x+'_01,'+joaat(x+'_01')+'\n').join('');
 assert.equal(sha(check),'cf59c4efaf0abbf34418b39c0ae05e244c586c9c8031588673c75496dbba2da2');
 const records=[],stats={},inc=k=>stats[k]=(stats[k]||0)+1;
 lines.forEach((x,i)=>{
  const [start,end]=times[i],ms=+end- +start,id=sid(x.code);
  assert(+start>=0&&ms>=0&&(ms>0||+start===0));
  const hits=idx.get(id)||[],same=hits.filter(j=>named.get(streams[j][3])===x.key_id),best=same.length?same:hits;
  const kind=codes.get(id).size>1?'collision':best.length>1?'multiple':!best.length?'missing':same.length?'key':'stream';
  const unique=kind==='key'||kind==='stream',j=unique?best[0]:null;
  let timing='unresolved';
  if(unique){
   const s=streams[j],n=+s[6],rate=+s[7];
   timing=!ms?'zero':Math.abs(ms*rate-1000*n)<rate?'within':'different';
  }
  inc(kind);inc(timing);
  records.push([x.key_id,x.variant,x.line,x.code,id,start,end,hits.length,same.length,kind,unique?j+1:'',timing].map(String));
 });
 assert.deepEqual([streams.length,counts.size,idx.size,distinct.size,codes.size,records.length],[228313,63488,155383,132461,132446,180346]);
 assert.deepEqual(stats,{missing:20298,key:130350,stream:29003,collision:47,multiple:648,zero:52647,within:102997,different:3709,unresolved:20993});
 return {streams,records,lines,stats};
}

const pins={speech_streams:'f97b32095dcdbb2cf67a013d2e497679d6f1a9559d62d8fb9b2e19ddf7b16236',speech_intervals:'4c99abc42828b6ee8b1f24593f2ef6219353a2b2cb07611f2527cf5c3f6f7ca3'};
const read=s=>fs.readFileSync(file(s),'utf8').replaceAll('\r','');
function checkFile(name,rows){
 const s=csv(name,rows);assert.equal(sha(s),pins[name]);assert.equal(sha(read(tables[name][0])),pins[name]);
}
function browser(data){
 const els={},el=()=>({children:[],value:'',append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:el,getElementById:k=>els[k]??=el()},location={hash:'#key-4972406c'},window={speechData:data};
 new Function('window','location','document',read('Speech-streams.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 for(const s of ['IE_SECDDAU_AALR','Audio-names.html#237441230b070bef','Conversation-lines.html#key-4972406c','f826e688','0.333 ms'])assert(details().includes(s),s);
 els.second.onclick();assert(details().includes('372.479 ms'));
 els.third.onclick();assert(details().includes('53 matching streams'));
 els.fourth.onclick();assert(details().includes('1d3d0041')&&details().includes('Codes sharing this ID'));
 els.fifth.onclick();assert(details().includes('No matching stream'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n]of [['',180346],['key',130350],['stream',29003],['missing',20298],['multiple',648],['collision',47],['within',102997],['different',3709],['zero',52647],['unresolved',20993],['files',228313]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith('of '+n.toLocaleString('en-US')),f);
 }
 els.q.value='ie_secdd_v2_ig2_intro.awc 1272c451';els.q.oninput();assert(details().includes('Stream row 192958'));
 location.hash='#files-1726b54e';window.onhashchange();assert(els.total.textContent.endsWith('of 53'));
 location.hash='#stream-192958';window.onhashchange();assert(details().includes('189,440 samples'));
 els.clear.onclick();els.q.value='no-such-speech-key';els.q.oninput();assert.equal(els.info.children.length,0);
}
function build(db,res,local){
 const streams=local?localStreams():db.prepare('select * from speech_streams order by rowid').all().map(Object.values);
 checkFile('speech_streams',streams);
 const times=local?null:db.prepare('select begin_ms,end_ms from speech_intervals order by rowid').all().map(Object.values);
 const out=rebuild(db,res,streams,times);
 checkFile('speech_intervals',out.records);
 const direct={},catalog=[],summary=new Map(),files=[],compact=[],lines=[],collisions={},groups=new Map();
 const banks=new Map(res.prepare("select hash,name from files where kind='rpf' and path like '%/audio/sfx/%.speech.%'").all().map(x=>[x.hash,x.name+'.rpf']));
 const names=new Map(db.prepare("select file_hash,name from audio_name_evidence where bank like '%.speech.%'").all().map(x=>[x.file_hash,x.name]));
 for(const [a,o,g,h,i,id,n,rate,p,size]of streams){
  if(+i===0)files.push([a,+o,g,banks.get(g),h,names.get(h)||'']);
  const f=files.at(-1);assert(f[0]===a&&+o===f[1]&&f[3]&&f[4]===h);
  compact.push([files.length-1,+i,id,+n,+rate,+p,+size]);
 }
 for(const [i,r]of out.records.entries()){
  const [key,v,l,code,id,start,end,hits,same,kind,j,time]=r;
  lines.push([key,+v,+l,code,id,+start,+end,+hits,+same,kind,+j,time,out.lines[i].label]);
  if(kind==='collision'){const a=collisions[id]??=[];if(!a.includes(code))a.push(code)}
  if(!summary.has(key))summary.set(key,[0,0,0]);
  const s=summary.get(key);s[0]++;if(j)s[1]++;if(time==='different')s[2]++;
 }
 assert.equal(Object.keys(collisions).length,15);assert(Object.values(collisions).every(a=>a.length===2));
 for(const {key_id,program} of db.prepare("select distinct key_id,program from conversation_sites where key_id<>'' order by key_id,program").iterate()){
  if(summary.has(key_id)){if(!groups.has(key_id))groups.set(key_id,[]);groups.get(key_id).push(program)}
 }
 for(const [key,programs]of groups){
  direct[key]=programs.join(' ');
  const [total,matched,diff]=summary.get(key);
  catalog.push([key,direct[key]+' · '+total+' lines · '+matched+' candidates · '+diff+' timing differences']);
 }
 assert.equal(catalog.length,684);
 const data={lines,streams:compact,files,direct,collisions};browser(data);
 return {speech_streams:streams,speech_intervals:out.records,catalog,js:'window.speechData='+JSON.stringify(data)+';\n'};
}
function verify(db,out){
 for(const name of Object.keys(tables)){
  let i=0;
  for(const row of db.prepare('select * from '+name+' order by rowid').iterate())assert.deepEqual(Object.values(row),out[name][i++]);
  assert.equal(i,out[name].length);
 }
 assert.deepEqual(db.prepare("select ref,title from catalog where kind='speechstream' order by rowid").all().map(Object.values),out.catalog);
 assert.equal(sha(read('Speech-streams-data.js')),sha(out.js));
 console.log('Verified 228,313 speech streams, 180,346 line intervals, 15 shared IDs and 684 direct conversation keys.');
}
exports.verify=(db,res,local=false)=>verify(db,build(db,res,local));
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),res=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const out=build(db,res,true);
 db.exec('BEGIN IMMEDIATE');
 try{
  for(const [name,[,fields]]of Object.entries(tables)){
   const columns=fields.split(' '),keys=name==='speech_streams'?'archive,ordinal,stream_index':'key_id,variant,line';
   db.exec('CREATE TABLE IF NOT EXISTS '+name+'('+columns.map(c=>c+' TEXT NOT NULL').join(',')+',UNIQUE('+keys+'));DELETE FROM '+name);
   const add=db.prepare('INSERT INTO '+name+' VALUES('+columns.map(()=>'?').join(',')+')');
   for(const r of out[name])add.run(...r);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(name);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(name,out[name].length,'Speech stream metadata and interval checks. See Speech-streams.md.');
  }
  db.exec("DELETE FROM catalog WHERE kind='speechstream'");
  const cat=db.prepare("INSERT INTO catalog VALUES('speechstream',?,?)");for(const row of out.catalog)cat.run(...row);
  fs.writeFileSync(file('Speech-streams-data.js'),out.js);verify(db,out);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();res.close()}
}
