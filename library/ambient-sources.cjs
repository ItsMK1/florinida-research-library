// Resolve ambient source offsets to nested archive files, retaining the original keys.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 ambient_sources:['Ambient-sources.csv','source parent_hash parent_offset file_hash file_offset lead kind ordinal path named decoded_bytes index_bytes points types missing_points'],
 ambient_source_types:['Ambient-source-types.csv','source type points example_guid definition call_sites'],
 ambient_missing_points:['Ambient-missing-points.csv','source guid type occurrence']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
function replay(q){
const vice=file('../Lab/0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe'),game=process.env.FLORINIDA_GAME_DIR||read('../../Florinida FR Pursuit Test/out/Series X/game-dir.txt').trim();

const v=require("node:child_process").execFileSync(vice,['ls',game+'/levels.rpf','--json','-l'],{windowsHide:true,maxBuffer:67108864,encoding:'utf8'}).trim().split(/\r?\n/).map(JSON.parse);const points=q("select source,count(*) n from ambient_points group by source").map(x=>[parseInt(x.source.split('@')[1],16),x.n]);
const valid=v.filter(x=>x.type==='rpf'&&points.some(([i])=>i>=x.offset&&i<x.offset+x.size));
const R=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});

const world=new Map(JSON.parse(read('../Lab/world/index/levels.json')).entries.map(x=>[x.off,x]));
const files=R.prepare("select * from files where archive='levels.rpf' and kind in ('ztyp','zmt','zmap','rpf')").all();
const byHash=Object.groupBy(files,x=>x.hash);
const matches=[];for(const archive of valid){
const entries=require('node:child_process').execFileSync(vice,['ls',game+'/levels.rpf/'+archive.hash+'.rpf','--json','-l'],{windowsHide:true,maxBuffer:67108864,encoding:'utf8'}).trim().split(/\r?\n/).map(s=>JSON.parse(s));
const off=Object.groupBy(entries,x=>archive.offset+x.offset+x.lead);for(const [pos,n] of points.filter(([i])=>i>=archive.offset&&i<archive.offset+archive.size)){
 assert.equal(off[pos].length,1);const rec=off[pos][0];
 assert(rec);

const parents=byHash[archive.hash]||[],candidates=(byHash[rec.hash]||[]).filter(x=>x.kind===rec.type&&parents.some(y=>x.path.startsWith(y.path+'/')));
matches.push({pos,n,archive,rec,w:world.get(pos),parents,candidates})
}}

R.close();assert.equal(matches.length,9466);assert.equal(new Set(matches.map(x=>x.pos)).size,9466);
for(const {pos,n,archive,rec,w,parents,candidates} of matches){
 assert.equal(parents.length,1);assert.equal(candidates.length,1);
 assert(archive.size===parents[0].bytes&&rec.size===candidates[0].bytes&&rec.joaat===candidates[0].joaat);
 assert.equal(w.id,'levels.rpf@'+pos.toString(16));assert.equal(w.sub,'7a');assert.equal(rec.lead,16);assert.equal(rec.size,rec.chunk_sizes.reduce((s,x)=>s+x,0));assert(w.csize+rec.lead<=rec.stored);
 assert(w.usize===rec.size||(rec.chunks===2&&w.usize===rec.chunk_sizes[0]&&w.streams.length===1));
}

const proof=read('../Lab/bench/ambient-proof104.json');
assert.equal(sha(proof),'9ecff177e4226977b351fb9fa0d0ffbb83ca5b4e180c06e906fbe8509f14f94a');
const results=new Map(JSON.parse(proof).map(([id,sum,a])=>[id,a]));
assert.equal(results.size,matches.length);
return matches.map(({archive,rec,w,candidates})=>{
 const rows=results.get(w.id),expected=q('select guid,type from ambient_points where source=? order by guid,type',w.id);
 assert.equal(rows.length,expected.length);
 const used=new Set();
 for(const [i,[guid,type,k]] of rows.entries()){
  assert(expected[i].guid===guid&&expected[i].type===type);
  assert(Number.isInteger(k)&&k>=0&&k+12<=rec.size&&!used.has(k));used.add(k);
 }
 return [w.id,archive.hash,archive.offset,rec.hash,rec.offset,rec.lead,rec.type,candidates[0].ordinal,candidates[0].path,candidates[0].name?'yes':'no',rec.size,w.usize].map(String);
}).sort(([a],[b])=>a<b?-1:a>b?1:0);
}
function derive(db,privateScan){
 const q=(s,...p)=>db.prepare(s).all(...p);
 const raw=privateScan?replay(q):read(tables.ambient_sources[0]).trim().split('\n').slice(1).map(l=>l.split(',').slice(0,12));
 const R=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const byId=new Map(R.prepare("select ordinal,path,kind,hash,bytes,name from files where archive='levels.rpf' and kind in ('ztyp','zmap','zmt','rpf')").all().map(x=>[x.ordinal,x]));
 R.close();
 const parent=new Map([...byId.values()].filter(x=>x.kind==='rpf').map(x=>[x.hash,x]));
 const index=Object.groupBy(q('select source,type,count(*) n,min(guid) example from ambient_points group by source,type order by source,type'),x=>x.source);
 const missing=q('select source,guid,type,row_number() over(partition by source,guid,type order by rowid) as occ from ambient_points p where not exists(select 1 from scenario_definitions d where d.id=p.type) order by source,guid,type,occ').map(r=>Object.values(r).map(String));
 const defs=new Map(q('select id,family,menu_label from scenario_definitions order by id').map(x=>[x.id,[x.family,x.menu_label]]));
 const calls=Object.groupBy(q("select scenario,program,site from scenario_call_sites where scenario<>'' order by program,site"),x=>x.scenario);
 const metadata={},types=[],sources=[],catalog=[],cards=[];
 const gaps=Object.groupBy(missing,r=>r[0]);
 assert.deepEqual(raw.map(x=>x[0]),Object.keys(index).sort());
 assert.equal(new Set(raw.map(x=>x[7])).size,9466);
 assert.equal(new Set(raw.map(x=>x[1])).size,216);
 for(const line of raw){
  const [id,p,po,h,off,lead,k,ord,path,named,len,scan]=line;
  const m=byId.get(+ord),par=parent.get(p);
  assert(m.path===path&&path.startsWith(par.path+'/')&&!/[,\r\n]/.test(path)&&m.hash===h&&m.kind===k);
  assert.equal(m.name?'yes':'no',named);assert.equal(+len,m.bytes);assert(+scan<=+len&&+scan>0);
  assert(+off>=0&&+off<par.bytes&&lead==='16');assert.equal('levels.rpf@'+(+po + +off + +lead).toString(16),id);
  const items=[],tags=[k,named==='yes'?'named':'unresolved'],rows=index[id],absent=gaps[id]||[];
  let total=0,unmatched=0;
  for(const {type,n,example} of rows){
   const d=defs.get(type),c=calls[type]||[];total+=n;if(!d)unmatched+=n;
   types.push([id,type,String(n),example,d?'yes':'no',String(c.length)]);
   items.push([type,n,example]);
   metadata[type]??=[d||null,c.map(x=>x.program+'.'+x.site)];
  }
  assert.equal(absent.length,unmatched);
  if(unmatched)tags.push('missing');
  if(scan!==len)tags.push('partial');
  const row=[...line,String(total),String(rows.length),String(unmatched)];
  sources.push(row);
  const ref=id.split('@')[1];
  cards.push([ref,row,tags,items,absent.map(x=>x.slice(1))]);
  catalog.push([ref,[path,h,p,id,total+' points',rows.length+' types',...tags,...rows.filter(x=>!defs.has(x.type)).map(x=>x.type)].join(' ')]);
 }
 assert.equal(sources.length,9466);assert.equal(types.length,90694);assert.equal(missing.length,1403);
 assert.equal(sources.reduce((n,r)=>n+(+r[12]),0),478746);
 const data={ambient_sources:sources,ambient_source_types:types,ambient_missing_points:missing};
 return {data,catalog,cards,js:'window.ambientFiles='+JSON.stringify({cards,metadata})+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#109ad71010'},window={};
 new Function('window','location','document',js+'\n'+read('Ambient-sources.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('spr_ap_11.zmt')&&details().includes('d737badf397ea6f4')&&details().includes('Scenario-calls.html#7937ee84.07a358'));
 els.second.onclick();assert(details().includes('e44a84e3')&&details().includes('HASH ONLY'));
 els.third.onclick();assert(details().includes('FIRST CHUNK INDEXED')&&details().includes('ss_21_generic.ztyp'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',9466],['named',7754],['unresolved',1712],['partial',150],['missing',115],['zmap',6804],['ztyp',1712],['zmt',950]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='spr_ap_11 0c3f505a';els.q.oninput();assert(details().includes('d737badf397ea6f4'));
 els.q.value='e44a84e3';els.q.oninput();assert(els.total.textContent.endsWith(' of 3'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 ambient_sources:'f45ef678b5fd085deef0bf0f04e4a0837066203446c27237e503eb7413a5c881',
 ambient_source_types:'ffd2629bcf5edccb5fd304cb3488d08d16f1ffca66ded47c99caf6e093dfdddd',
 ambient_missing_points:'6e082819c07666e4fc6e10d33b64d04a1fdd03eac0bf7cf6d40e206b2f14ac3c'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='ambientfile' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Ambient-source-data.js')===out.js);browser(out.js);
 console.log('Checked 9,466 ambient files, 90,694 file/type pairs and 1,403 points without definitions.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='ambientfile'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Ambient sources. See Ambient-sources.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({ambient_sources:'source',ambient_source_types:'source,type',ambient_missing_points:'source,guid,type,occurrence'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('ambientfile',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Ambient-source-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
