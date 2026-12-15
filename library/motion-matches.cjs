// Reproduce archive-name candidates from the existing animation inventory.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {joaat,name64}=require('./archive-names.cjs'),file=s=>path.join(__dirname,s);
const read=s=>fs.readFileSync(file(s),'utf8').replaceAll('\r',''),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const fields='archive ordinal kind file_hash stored_joaat name method source source_name'.split(' ');
const csv=rows=>[fields.join(','),...rows.map(x=>x.join(','))].join('\n')+'\n';
const pin='a382dd41d4d71a7fc167f30ff6cf336511a1be8ea9967e067f07eff7c66aef2e';
function derive(db,r){
 const q=s=>db.prepare(s).all();
 const found=new Set(q("select archive,ordinal from embedded_names where origin='recovered' union all select archive,ordinal from archive_name_matches union all select archive,ordinal from world_motion_files where original_name='' union all select 'pack/story000/story000.rpf',ordinal from story_motion_files where original_name='' and file_hash not in(select hash from file_name_evidence) union all select archive,ordinal from file_name_evidence union all select archive,ordinal from language_name_matches union all select archive,ordinal from waypoint_names join waypoint_routes using(route_id,file_hash)").map(x=>x.archive+'@'+x.ordinal));
 const unknown=new Map();for(const x of r.prepare("select kind,archive,ordinal,hash,joaat from files where name is null order by archive,ordinal").iterate()){
 if(found.delete(x.archive+'@'+x.ordinal))continue;
 if(!unknown.has(x.hash))unknown.set(x.hash,[]);
 unknown.get(x.hash).push(x)
}
assert.equal(found.size,0);assert.equal(unknown.size,349561);
const seen=new Set(),names=new Map(),rows=[],roots=new Map();
function test(n,method,t,source){
 if(n.length<3||seen.has(n))return;
 seen.add(n);
 const hash=name64(n);if(!unknown.has(hash))return;
 const j=joaat(n);assert(!names.has(hash));names.set(hash,n);
 for(const f of unknown.get(hash)){
  if(f.joaat)assert.equal(f.joaat,j);
  rows.push([f.archive,String(f.ordinal),f.kind,hash,f.joaat||'',n,method,t,source])
 }
}
const tables=['dictionaries','story_motion_files','world_motion_files','clip_inventory','story_motion_clips','world_motion_clips','motion_inventory','embedded_names'];
for(const method of ['exact','segment','prefix','tail','stem','short']){
 for(const t of tables){
  if(!roots.has(t))roots.set(t,q("select distinct lower(name) n from "+t+" where name is not null order by n").map(x=>x.n).filter(n=>/^[a-z0-9@_.+\/-]+$/.test(n)));
  for(const n of roots.get(t)){
   if(method==='exact'){test(n,method,t,n);continue}
   if(method==='stem'){if(/-\d+$/.test(n))test(n.replace(/-\d+$/,''),method,t,n);continue}
   const parts=n.split('@');
   if(method==='short'){
    for(const piece of parts){for(let i=piece.indexOf('_');i!==-1;i=piece.indexOf('_',i+1))if(i>=4)test(piece.slice(0,i),method,t,n)}
    continue
   }
   if(parts.length<2)continue;
   for(let i=0;i<parts.length;i++){
    if(method==='segment')test(parts[i],method,t,n);
    if(method==='prefix'&&i)test(parts.slice(0,i).join('@'),method,t,n);
    if(method==='tail'&&i)test(parts.slice(i).join('@'),method,t,n)
   }
  }
 }
}

 const assets=new Set(q("select asset from asset_list_entries").map(x=>x.asset)),cards=[],catalog=[];
 for(const [hash,items] of Object.entries(Object.groupBy(rows,x=>x[3])).sort(([a],[b])=>a<b?-1:1)){
  const [name,method,source,row]=items[0].slice(5),key=joaat(name);
  const list=items.map(x=>[x[0],x[1],x[2],x[4]]);
  const dual=list.filter(x=>x[3]).length,tags=[{exact:'Complete name',segment:'Name segment',short:'Shortened segment'}[method],method,dual?'dual':'single'];
  if(dual&&dual<list.length)tags.push('single');
  if(assets.has(hash))tags.push('asset');
  if(list.some(x=>x[2]==='zldbmt'))tags.push('language');
  cards.push([hash,name,key,tags,source,row,list]);
  catalog.push([hash,[name,...tags,key,...new Set(list.map(x=>x[2])),list.length+' files',dual+' dual matches'].join(' ')]);
 }

  assert.equal(cards.length,1778);assert.equal(rows.length,3177);
  assert.equal(rows.filter(x=>x[4]).length,1208);
  assert.equal(cards.filter(x=>x[3].includes('asset')).length,846);
  assert.equal(cards.filter(x=>x[3].includes('language')).length,39);
 return {rows,cards,catalog,js:'window.motionMatches='+JSON.stringify(cards)+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#a6507be62749aef7'},window={};
 new Function('window','location','document',js+'\n'+read('Motion-matches.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('am_cutscene_cruiseship_01')&&details().includes('Asset-list.html#a6507be62749aef7'));
 els.second.onclick();assert(details().includes('Both hashes')&&details().includes('64-bit only'));
 els.third.onclick();assert(details().includes('Language-tables.html#6fa7db3853936904'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',1778],['exact',1075],['segment',610],['short',93],['asset',846],['language',39],['dual',740],['single',1045]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='air_final_mcs6_plane_fight_start 75673';els.q.oninput();assert(details().includes('de26b3f0aace3e2a'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
function check(db,out){
 assert.equal(sha(csv(out.rows)),pin);
 assert(read('Motion-matches.csv')===csv(out.rows));
 assert(read('Motion-matches-data.js')===out.js);
 assert.deepEqual(db.prepare('select * from motion_name_evidence order by rowid').all().map(Object.values),out.rows);
 assert.deepEqual(db.prepare("select ref,title from catalog where kind='motionname' order by rowid").all().map(Object.values),out.catalog);
 browser(out.js);
 console.log('Verified 1,778 candidate names, 3,177 archive entries and 1,208 stored JOAAT matches.');
}
exports.verify=(db,r)=>check(db,derive(db,r));
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),r=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const out=derive(db,r);
 assert.equal(sha(csv(out.rows)),pin);browser(out.js);
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec('CREATE TABLE IF NOT EXISTS motion_name_evidence('+fields.map(n=>n+' TEXT NOT NULL').join(',')+',UNIQUE(archive,ordinal));DELETE FROM motion_name_evidence;CREATE INDEX IF NOT EXISTS motion_name_hash ON motion_name_evidence(file_hash)');
  const add=db.prepare('INSERT INTO motion_name_evidence VALUES('+fields.map(()=>'?').join(',')+')');
  for(const row of out.rows)add.run(...row);
  db.exec("DELETE FROM coverage WHERE dataset='motion_name_evidence';DELETE FROM catalog WHERE kind='motionname'");
  db.prepare("INSERT INTO coverage VALUES('motion_name_evidence',?,?)").run(out.rows.length,'Candidate names by archive and ordinal. See Motion-matches.md.');
  const cat=db.prepare("INSERT INTO catalog VALUES('motionname',?,?)");for(const row of out.catalog)cat.run(...row);
  fs.writeFileSync(file('Motion-matches.csv'),csv(out.rows).replaceAll('\n','\r\n'));
  fs.writeFileSync(file('Motion-matches-data.js'),out.js);
  check(db,out);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();r.close()}
}
