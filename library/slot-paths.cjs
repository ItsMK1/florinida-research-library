// Paths from interface slots to native calls. Private instruction listings are needed only to replay the extraction.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r',''),lab=n=>file('../Lab/bench/'+n);
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const addr=x=>parseInt(x,16),hex=n=>n.toString(16).padStart(8,'0');
const unique=a=>[...new Set(a)].sort();

function collect(db){
const q=s=>db.prepare(s).all();
const windows=q("select * from type_windows where status in ('exact','gap') order by owner_ref,pair_index"),targetNames=new Map(q("select program||'.'||local_index id,name from script_types where name<>''").map(x=>[x.id,x.name])),methods=new Map();
for(const w of windows){for(let [i,s] of w.slot_values.split(' ').entries()){if(!s.includes('.'))continue;if(!methods.has(s))methods.set(s,[]);methods.get(s).push([w.owner_ref,w.target_ref,+w.slot_start+i,i,w.pair_index,w.status]);}}
const sites=q("select c.program||'.'||c.routine ref,c.site,r.hash,r.label,r.rva,r.alternate,r.flags,r.sites from routine_calls c join native_label_review r using(rva) where r.status='review' order by c.program,c.routine,c.site");
const direct=sites.filter(x=>methods.has(x.ref));
const target=new Set(sites.map(x=>x.ref)),callers=new Map();
for(const r of db.prepare("SELECT program||'.'||caller src, callee_program||'.'||callee dst, short,sites FROM direct_calls ORDER BY program,caller,callee_program,callee").iterate()){
 if(!methods.has(r.src)||!target.has(r.dst)||r.src===r.dst)continue;
 if(!callers.has(r.dst))callers.set(r.dst,[]);callers.get(r.dst).push(r)
}
const hop=sites.filter(x=>callers.has(x.ref)),combined=sites.filter(x=>methods.has(x.ref)||callers.has(x.ref));
assert.deepEqual([sites.length,direct.length,hop.length,combined.length],[3901,232,221,450]);
return {combined,callers,methods,targetNames};
}
function scan(db){
const {combined,callers}=collect(db);
const edges=[...callers.values()].flat(),checked=[];
const need=new Set(combined.map(r=>r.ref).concat(edges.map(c=>c.src)));
const got=[];
for(const id of [...new Set([...need].map(x=>x.slice(0,8)))].sort()){
 const raw=read('../Lab/bench/all-routines/script_code/'+id+'.txt');
 for(const fn of raw.split(/^function 0x/m).slice(1)){
  const ref=id+'.'+parseInt(fn,16).toString(16);if(!need.has(ref))continue;
  for(const m of fn.matchAll(/^ +([a-f0-9]+) +08[56] +[a-f0-9]+ +call(\.s)? (?:([a-f0-9]{8}):)?0x([0-9a-f]+)/gm)){
   const dst=(m[3]||id)+'.'+m[4];if(callers.get(dst)?.some(c=>c.src===ref))checked.push([ref,m[1],dst,m[2]?1:0]);
  }
  for(const m of fn.matchAll(/^ +([a-f0-9]+) +[0-9a-f]{3} +[a-f0-9]+ +native 0x([a-f0-9]+)/gm)){
   if(combined.some(r=>r.ref===ref&&r.site===m[1]&&r.rva===m[2]))got.push([ref,m[1],m[2]]);
  }
 }
}
const bad=edges.filter(c=>checked.filter(([src,s,dst,short])=>src===c.src&&dst===c.dst&&short===c.short).length!==c.sites);

assert.equal(bad.length,0);
assert.deepEqual(got.map(row=>row.join('.')).sort(),combined.map(x=>[x.ref,x.site,x.rva].join('.')).sort());
return checked.map(x=>x.map(String)).sort((a,b)=>a[0]+a[1]<b[0]+b[1]?-1:1);
}
const tables={
 slot_bridges:['Slot-bridges.csv','source_routine call_site target_routine short_form'],
 slot_paths:['Slot-paths.csv','program site native_hash routine slot_owner pair_index interface_ref owner_slot relative_slot range_fit slot_routine via_sites'],
 slot_sites:['Slot-sites.csv','program site native_hash routine direct_paths helper_paths named_direct named_helper']
};
function csv(t,rows){return tables[t][1].replaceAll(' ',',')+'\n'+rows.map(row=>row.join(',')).join('\n')+'\n'}
function derive(db,raw){
 const {combined,callers,methods,targetNames}=collect(db);
 const q=s=>db.prepare(s).all(),names=new Map(q('SELECT id,name FROM program_names').map(x=>[x.id,x.name]));
 const edges=[...callers.values()].flat(),paths=[],sites=[],catalog=[],items=[];
 assert.equal(edges.length,220);assert.equal(raw.length,296);
 const byEdge=new Map();
 for(const [src,site,dst,short] of raw){
  const edge=edges.find(r=>r.src===src&&r.dst===dst&&r.short===+short);assert(edge);
  if(!byEdge.has(edge))byEdge.set(edge,[]);byEdge.get(edge).push(site);
 }
 for(const e of edges)assert.equal(byEdge.get(e)?.length,e.sites);
 const interaction=new Set(q('SELECT program,site FROM interaction_tests').map(x=>x.program+'.'+x.site));
 const route=new Set(q('SELECT program,site FROM waypoint_calls JOIN waypoint_inputs USING(program,site)').map(x=>x.program+'.'+x.site));
 const routeCalls=new Map(q("SELECT program,site,route_id FROM waypoint_calls WHERE role='vehicle_candidate' AND route_id IS NOT NULL").map(x=>[x.program+'.'+x.site,x.route_id]));
 for(const r of combined){
  const [id,routine]=r.ref.split('.'),ref=id+'.'+r.site,group=[],base=[id,r.site,r.hash,routine];
  function add(src,via){
   for(const [owner,target,n,i,k,status] of methods.get(src)||[]){
    paths.push([...base,owner,k,target,n,i,status,src,via.join(' ')].map(String));
    group.push([owner,k,target,targetNames.get(target)||'',n,i,status,src,via,names.get(owner.slice(0,8))||'Unnamed']);
   }
  }
  add(r.ref,[]);for(const c of callers.get(r.ref)||[])add(c.src,byEdge.get(c));
  const direct=group.filter(x=>!x[8].length),helper=group.filter(x=>x[8].length);
  const nd=direct.filter(x=>x[3]).length,nh=helper.filter(x=>x[3]).length;
  sites.push([...base,direct.length,helper.length,nd,nh].map(String));
  const tags=[direct.length?'direct':'',helper.length?'helper':'',direct.length&&helper.length?'both':'',nd?'prior':'additional',group.some(x=>x[3])?'named':'anonymous',group.some(x=>x[7].slice(0,8)!==id)?'cross':'',group.some(x=>x[6]==='gap')?'gap':''].filter(Boolean);
  const related=interaction.has(ref)?'Interaction-checks':route.has(ref)?'Route-choices':'';
  const routeId=routeCalls.get(ref)||'';
  const program=names.get(id)||'Unnamed';
  const title=[r.label,r.hash,program,ref,r.ref,...tags,routeId,...unique(group.map(x=>x[3]).filter(Boolean)),...unique(group.flatMap(x=>x[8]))].filter(Boolean).join(' ');
  catalog.push([ref,title]);items.push([ref,r.ref,program,r.hash,r.label,r.alternate,r.flags,r.sites,tags,group,related,routeId]);
 }
 const data={slot_bridges:raw,slot_paths:paths,slot_sites:sites};
 return {catalog,items,data,js:'window.slotPaths='+JSON.stringify(items)+';\n'};
}

function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#074c5c69.0c8cc2'},window={};
 new Function('window','location','document',js+'\n'+read('Slot-paths.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);


 assert(details().includes('0d5d5c')&&details().includes('074c5c69.1371')&&details().includes('Route-choices.html#074c5c69.0c8cc2'));
 els.check.onclick();assert(details().includes('IOnConditionalUpdate')&&details().includes('Interaction-checks.html#08d17348.7999f5'));
 els.both.onclick();assert(details().includes('DIRECT')&&details().includes('THROUGH ONE HELPER')&&details().includes('2df5ba'));
 els.recording.onclick();assert(details().includes('Waypoints.html#d2f0b58b')&&details().includes('Type-windows.html#074c5c69.633.2'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',450],['direct',232],['helper',221],['both',3],['additional',407],['prior',43],['named',105],['anonymous',345],['cross',21],['gap',18]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='storyhubs 0d5d5c 0c8cc2';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
 els.q.value='invalid-entry-search';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 slot_bridges:'3b9ebcc472875c2de72b919f4fa3c3a14ace1b6d24b70e94d55c8275fffdf0b7',
 slot_paths:'aba3a7773d9814fe61ff68cd1cdc678fa3bf7427c30b1c3ce9beebcfe892fe90',
 slot_sites:'476d8d7b847c064376e72bec7661f0762c83d886ab72a046908f821e5b42f4ff'};
function verify(db,privateScan=false){
 const raw=db.prepare('SELECT * FROM slot_bridges ORDER BY rowid').all().map(Object.values);
 if(privateScan)assert.deepEqual(scan(db),raw);
 const out=derive(db,raw);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  if(t!=='slot_bridges')assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='slotpath' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Slot-path-data.js')===out.js);browser(out.js);
 console.log('Verified 1,068 slot paths to 450 disputed sites and 296 helper instructions.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,scan(db)),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='slotpath'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Disputed call paths. See Slot-paths.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS slot_bridges_key ON slot_bridges(source_routine,call_site);CREATE UNIQUE INDEX IF NOT EXISTS slot_paths_key ON slot_paths(program,site,slot_owner,pair_index,owner_slot,slot_routine);CREATE UNIQUE INDEX IF NOT EXISTS slot_sites_key ON slot_sites(program,site)');
  const add=db.prepare("INSERT INTO catalog VALUES('slotpath',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Slot-path-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
