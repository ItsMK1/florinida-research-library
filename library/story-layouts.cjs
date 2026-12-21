// Reconcile the original layouts against independent ZMT and XML scans.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {scan,canonical,archive}=require('./scan-story-layouts.cjs');
const file=f=>path.join(__dirname,f);
const q=(db,sql,...args)=>db.prepare(sql).all(...args);
const count=(db,sql)=>db.prepare('SELECT count(*) n FROM '+sql).get().n;
const rowset=rows=>new Set(rows.map(x=>x.join('/')));
const changes=(before,after)=>{const keys=rowset(after);return before.filter(x=>!keys.has(x.join('/')))};
const placements=m=>['peds','vehicles','objects'].flatMap(k=>m[k].map(e=>[m.name_hash,k,e.model_hash??null,e.asset_id??null,e.entity_hash??null]));
const sources=db=>new Map(q(db,"SELECT hash,name,source FROM archive_name_matches WHERE archive=? AND source IN ('Kerosene layout','Script catalog layout','Layout family') UNION ALL SELECT hash,name,source FROM refresh_names WHERE name GLOB 'scriptlayout/*'",archive).map(x=>[x.hash,{name:x.name.slice('scriptlayout/'.length),source:x.source}]));
const hdr={layout_files:'layout hash relative_offset bytes chunks origin raw_sha256 xml_sha256',layout_inputs:'program layout routine site opcode lane',layout_excluded:'program layout routine site opcode lane',layout_ambiguous:'program routine site key_id layout role'};
const csv=(headers,rows)=>[headers.split(' '),...rows].map(row=>{assert(row.every(c=>!/[,\r\n]/.test(c)));return row.join(',')}).join('\r\n')+'\r\n';
const exportFile=t=>file('Story-'+t.slice(7)+'.csv');
const title=(m,name,tail)=>[name?name.source+' '+name.name:'Story layout',tail?'Recovered layout':'',m.entry_id,m.peds.length+' peds',m.vehicles.length+' vehicles',m.objects.length+' objects',m.waypoints.length+' waypoints'].filter(Boolean).join(' / ');
function refresh(db,scanData){
 const {info,rows,direct,sites,excluded}=scanData;
 const old=new Map(q(db,'SELECT id,metadata FROM layouts').map(x=>[x.id,JSON.parse(x.metadata)]));
 const first=old.size===2275;assert(first||old.size===2309);
 const updates=new Set(info.filter(x=>x[5]==='raw_tail').map(x=>x[0]));
 assert.equal(updates.size,34);
 for(const m of rows){
  if(!old.has(m.name_hash)){assert(first&&updates.has(m.name_hash));continue}
  if(first)assert(!updates.has(m.name_hash));
  assert.equal(canonical(old.get(m.name_hash)),canonical(m));
 }
 const legacy=q(db,'SELECT * FROM layout_refs').map(Object.values),next=direct.map(r=>r.slice(0,4));
 const prior=q(db,'SELECT * FROM layout_sites').map(Object.values);
 const archived=first?changes(prior,sites):q(db,'SELECT * FROM layout_ambiguous').map(Object.values);
 if(first){
  const removals=changes(legacy,next);
  assert.equal(removals.length,26);
  assert.equal(changes(removals,excluded.map(x=>x.slice(0,4))).length,0);
  assert.equal(changes(next,legacy).length,200);
  assert.equal(changes(sites,prior).length,39108);
 }
 assert.equal(archived.length,2883);
 const put=(tbl,values)=>{const add=db.prepare('INSERT INTO '+tbl+' VALUES('+values[0].map(()=>'?').join(',')+')');for(const row of values)add.run(...row)};
 const names=sources(db),files=new Map(info.map(x=>[x[0],x[1]]));
 db.exec('BEGIN IMMEDIATE');
 try{
  for(const [k,v] of Object.entries({layout_files:info,layout_inputs:direct,layout_excluded:excluded,layout_ambiguous:archived})){
   db.exec('CREATE TABLE IF NOT EXISTS '+k+'('+hdr[k].split(' ').map(s=>s+' TEXT NOT NULL').join(',')+'); DELETE FROM '+k);
   put(k,v);
  }
  if(first){
   const added=rows.filter(m=>updates.has(m.name_hash));
   put('layouts',added.map(m=>[m.name_hash,m.entry_id,JSON.stringify(m)]));
   put('placements',added.flatMap(placements));
  }
  db.exec("DELETE FROM layout_refs; DELETE FROM layout_sites; DELETE FROM catalog WHERE kind IN ('layout','placement','link','prop')");
  put('layout_refs',next);put('layout_sites',sites);
  const cat=db.prepare('INSERT INTO catalog VALUES(?,?,?)');
  for(const m of rows)cat.run('layout',m.name_hash,title(m,names.get(files.get(m.name_hash)),updates.has(m.name_hash)));
  const all=(s,...a)=>q(db,s,...a);
  for(const r of all("select distinct l.program,l.layout,p.name from layout_refs l left join program_names p on p.id=l.program where l.program in ('e27526d0','ed912b03','354022b2','b4d0c0e0','ca6d261c','3dbf3026','9d877d9e','7a8ee38d','1bd90394')")){
   const models=all('select distinct preset,model,rgb from placed_presets where layout=?',r.layout);
   cat.run('link',r.layout,(r.name||r.program)+' / '+r.program+' / layout ID in script constants'+(models.length?' / '+models.length+' distinct vehicle presets':'')+(models.length>0&&models.length<=5?' / '+models.map(m=>m.preset+' '+m.model+' '+m.rgb).join(', '):''));
  }
  for(const e of all("select l.hash,x.model,l.path,count(distinct x.layout) as n from level_links l join placements x on l.hash=x.asset where x.kind='objects' group by l.hash,x.model,l.path")){
   cat.run('prop',e.hash,(e.model==='7e2afdb7'?'Banana prop / ':'')+e.model+' / '+e.n+' layouts / '+e.path);
  }
  const cross=['program,name,layout,role,sites,distinct_keys,direct_layout_constant'];
  for(const row of all("select e.program,n.name,e.layout,e.role,count(*),count(distinct e.key_id),exists(select 1 from layout_refs a where e.program=a.program and e.layout=a.layout) from layout_sites e left join program_names n on n.id=e.program group by e.program,e.layout,e.role")){
   const [p,name,l,type,qty,keys,matched]=Object.values(row);cross.push([p,name,l,type,qty,keys,matched].join(','));
   cat.run('placement',l,(name||'Unnamed')+' · '+p+' · '+type+' · '+qty+' sites · '+keys+' unique keys · '+(matched?'layout ID also referenced':'indirect only'));
  }
  for(const t of ['layouts','layout_refs','layout_sites','placed_presets','named_placements',...Object.keys(hdr)]){
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare("INSERT INTO coverage VALUES(?,?,?)").run(t,count(db,t),t==='named_placements'?'Placement identity join on both JOAAT and 64-bit asset ID. Script/layout links remain candidates.':'Story archive, decoded layouts and script evidence. See Story-layouts.md.');
  }
  const checks=['layouts','placements','placed_presets','named_placements','layout_refs','layout_sites'];
  const totals=checks.map(t=>count(db,t));console.log(checks,totals);
  assert.deepEqual(totals,[2309,92031,13941,41121,4533,255414]);
  assert.equal(count(db,'(SELECT DISTINCT layout FROM layout_refs)'),2303);
  db.exec('COMMIT');
  for(const t of Object.keys(hdr))fs.writeFileSync(exportFile(t),csv(hdr[t],all('SELECT * FROM '+t+' ORDER BY rowid').map(Object.values)));
  fs.writeFileSync(file('Scenario-cross-check.csv'),cross.join('\r\n')+'\r\n');
 }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
}
function verify(db,res,local=false){
 const read=f=>fs.readFileSync(f,'utf8'),data={};
 for(const [k,v] of Object.entries(hdr)){
  data[k]=q(db,'SELECT * FROM '+k+' ORDER BY rowid').map(Object.values);
  assert(csv(v,data[k])===read(exportFile(k)),k+' disagrees with export');
 }
 const {layout_files:info,layout_inputs:inputs,layout_excluded:ex,layout_ambiguous:amb}=data;
 const files=new Map(q(res,"SELECT hash,bytes FROM files WHERE archive=? AND path LIKE '%/scriptdata_story000_final.rpf/%.zmt'",archive).map(x=>[x.hash,x.bytes]));
 assert.deepEqual([files.size,info.length,inputs.length,ex.length,amb.length],[2309,2309,4533,26,2883]);
 const meta=new Map(q(db,'SELECT id,source,metadata FROM layouts').map(x=>{
  const m=JSON.parse(x.metadata);assert.equal(x.id,m.name_hash);assert.equal(x.source,m.entry_id);
  return [x.id,m];
 }));
 const names=sources(db),titles=new Map(q(db,"SELECT ref,title FROM catalog WHERE kind='layout'").map(x=>[x.ref,x.title]));
 assert.equal(titles.size,2309);assert.equal(meta.size,2309);
 const extra=[],base=[],seen=new Set(),refs=new Map(),ambiguous=new Set();
 const joaat=require('./scan-interactions.cjs').joaat;
 for(const [id,h,off,size,chunks,state,raw,xml] of info){
  assert.equal(files.get(h),+size);files.delete(h);
  assert(!seen.has(id));seen.add(id);
  const m=meta.get(id),tail=state==='raw_tail';
  if(tail)assert(+chunks>1);else assert.equal(state,'baseline');
  assert.equal(m.offset,51539968+Number(off));assert.equal(m.entry_id,archive+'@'+m.offset.toString(16));
  assert(/^[a-f0-9]{64}$/.test(raw)&&/^[a-f0-9]{64}$/.test(xml));
  if(names.has(h))assert.equal(joaat(names.get(h).name),id);
  assert.equal(titles.get(id),title(m,names.get(h),tail));
  (tail?extra:base).push(m);
  for(const [role,keys] of Object.entries({stage:m.stage_hashes,group:m.group_hashes,...Object.fromEntries(['peds','objects','vehicles','waypoints','volumes','spheres'].map(k=>[k,m[k].map(r=>r.entity_hash)]))})){
   for(const k of keys){
    if(!k||k==='00000000')continue;
    if(refs.has(k)&&refs.get(k)!==id+'/'+role)ambiguous.add(k);
    refs.set(k,id+'/'+role);
   }
  }
 }
 assert.equal(files.size,0);assert.equal(extra.length,34);assert.equal(base.length,2275);
 const counts=['peds','vehicles','objects','secondary_entities','waypoints','volumes','spheres'].map(k=>extra.reduce((n,x)=>n+(x[k]?.length||0),0));
 assert.deepEqual(counts,[6818,4874,1593,59,9645,8085,887]);
 const sorted=a=>a.map(row=>row.join('/')).sort();
 assert.deepEqual(sorted([...meta.values()].flatMap(placements)),sorted(q(db,'SELECT * FROM placements').map(Object.values)));
 assert.deepEqual(sorted(inputs.map(x=>x.slice(0,4))),sorted(q(db,'SELECT * FROM layout_refs').map(Object.values)));
 assert.deepEqual([inputs.filter(x=>x[4]==='02e').length,inputs.filter(x=>x[4]==='032').length,ex.filter(x=>x[4]==='097').length,ex.filter(x=>x[4]==='02f').length],[4518,15,22,4]);
 assert.equal(new Set(inputs.map(x=>x[1])).size,2303);
 assert.equal(inputs.filter(x=>extra.some(m=>m.name_hash===x[1])).length,200);
 for(const [p,id,r,site,op,lane] of [...inputs,...ex]){
  assert(meta.has(id)&&parseInt(site,16)>=parseInt(r,16));
  assert(op==='032'?+lane>=0&&+lane<4:lane==='0');
 }
 const active=q(db,'SELECT * FROM layout_sites ORDER BY rowid').map(Object.values);
 assert.equal(active.length,255414);
 const activeSites=new Set();
 for(const [p,r,s,key,id,role] of active){
  assert(!ambiguous.has(key)&&refs.get(key)===id+'/'+role);activeSites.add(p+'/'+s);
 }
 for(const [p,r,s,key,id,role] of amb){
  assert(ambiguous.has(key)&&!activeSites.has(p+'/'+s));
  const m=meta.get(id);
  assert(['stage','group'].includes(role)?m[role+'_hashes'].includes(key):m[role].some(e=>e.entity_hash===key));
 }
 assert.equal(new Set(amb.map(x=>x[3])).size,191);
 assert.equal(count(db,"layout_sites s LEFT JOIN procedures p USING(program,routine) WHERE p.program IS NULL"),0);
 assert.equal(count(db,"layout_refs s LEFT JOIN procedures p USING(program,routine) WHERE p.program IS NULL"),0);
 assert.equal(count(db,'layout_sites s WHERE EXISTS(SELECT 1 FROM layout_refs l WHERE s.layout=l.layout AND l.program=s.program)'),253694);
 assert.equal(count(db,"catalog WHERE kind='placement'"),3854);
 if(local){
  const fresh=scan(db);
  for(const m of fresh.rows)assert.equal(canonical(m),canonical(meta.get(m.name_hash)));
  for(const [k,a] of Object.entries({layout_files:fresh.info,layout_inputs:fresh.direct,layout_excluded:fresh.excluded}))assert(csv(hdr[k],a)===csv(hdr[k],data[k]));
  assert.equal(fresh.sites.length,active.length);
  assert(fresh.sites.every((r,i)=>r.join('/')===active[i].join('/')));
 }
 console.log('Verified 2309 story layouts, 92031 placements, 4533 direct candidates, 255414 unique-key sites and archived ambiguities.');
}
module.exports={verify};
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));refresh(db,scan(db));db.close();
}
