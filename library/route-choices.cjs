// Static waypoint comparisons and alternate route inputs. Only derived evidence is shipped.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {scan,lookup}=require('./waypoint-inputs.cjs');
const local=n=>path.join(__dirname,n),read=n=>fs.readFileSync(local(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const addr=s=>parseInt(s,16),hex=n=>n.toString(16).padStart(8,'0'),uniq=list=>[...new Set(list)].sort();
const key=r=>r[0]+'.'+r[1],group=Object.groupBy;
const tables={
 waypoint_initializers:['Waypoint-initializers.csv','program site local_routine load_site slot address_site clear_site'],
 waypoint_extensions:['Waypoint-extensions.csv','program site route_id literal_routine literal_site via'],
 waypoint_selectors:['Waypoint-selectors.csv','program routine comparison_site key_site key_id literal_site route_id use_kind flow'],
 waypoint_selector_layouts:['Waypoint-selector-layouts.csv','program comparison_site layout key_id role model name']
};
const csv=(t,v)=>[tables[t][1].split(' '),...v].map(r=>{
 assert.equal(r.length,tables[t][1].split(' ').length);assert(r.every(x=>typeof x==='string'&&!/[,"\r\n]/.test(x)));return r.join(',');
}).join('\n')+'\n';
function literal(x){
 if(x?.op!=='02e')return '';
 const b=Buffer.from(x.raw,'hex');assert.equal(b.length,4);
 const n=b.readUInt32LE();assert.equal(x.t,'const.u32 0x'+n.toString(16));return hex(n);
}
function verifyWalk(){
 const a=[['00','ldloca.s 0','016','00'],['03','initblk size=0x4','179','0400'],['07','stloc.0'],['0a','ldloc.0']];
 const f={a,pred:[[],[0],[],[1,2]]},clears=[];
 assert.deepEqual(lookup(f,3,0),[]);
 assert.deepEqual(lookup(f,3,0,(...r)=>clears.push(r)),[2]);assert.deepEqual(clears,[['00','03']]);
 for(const change of [t=>t[1][3]='0800',t=>t[0][3]='01',t=>t[1][0]='04',t=>t[1][1]='other']){
  const t=structuredClone(a);change(t);assert.deepEqual(lookup({...f,a:t},3,0,()=>{}),[]);
 }
 assert.deepEqual(lookup({...f,pred:[[],[0,2],[],[1,2]]},3,0,()=>{}),[]);
}
function rescan(db){
 const inits=[],{rows,links}=scan(db,inits);
 const prior=new Set(db.prepare('SELECT * FROM waypoint_paths').all().map(r=>Object.values(r).join('.')));
 const added=links.filter(r=>!prior.has(r.join('.')));
 assert.equal(rows.length,672);assert.equal(links.length,2473);assert.equal(links.length-added.length,996);
 for(const row of links)prior.delete(row.join('.'));assert.equal(prior.size,0);
 const routes=new Set(db.prepare('SELECT route_id FROM waypoint_routes').all().map(r=>r.route_id));
 const cases=[],byProgram=group(added,x=>x[0]),byInit=group(inits,x=>x[0]);
 for(const {id:p} of db.prepare('SELECT id FROM programs ORDER BY id').iterate()){
  const body=read('../Lab/bench/all-routines/script_code/'+p+'.txt'),needed=new Set(),proof=new Map();
  for(const [,s,,fn,l,via] of byProgram[p]||[]){
   needed.add(s);needed.add(l);for(const v of via.split('>'))needed.add(v.split('-')[1]);
  }
  for(const [,s,,at,,a,b] of byInit[p]||[])for(const k of [s,at,a,b])needed.add(k);
  for(const fn of body.split(/^function 0x/m).slice(1)){
   const compare=fn.includes('br.eq32 ')&&fn.includes('const.u32 ');
   if(!compare&&!needed.size)continue;
   const routine=fn.match(/^\w+/)[0],lines=[],ix=new Map();
   for(const m of fn.matchAll(/^ +(\w+) +([a-f0-9]{3}) ([^\n]*)/gm)){
    const s=m[1];if(!compare&&!needed.has(s))continue;
    const row={s,op:m[2],raw:m[3].slice(0,32).trim(),t:m[3].slice(32).trim(),routine};
    if(needed.has(s))proof.set(s,row);
    if(compare){ix.set(addr(s),lines.length);lines.push(row)}
   }
   if(!compare)continue;
   const targets=new Set(),partial=fn.includes('...]');
   for(const m of fn.matchAll(/(?:br\.\S+|jmp(?:\.s)?) 0x([0-9a-f]+)|switch count=\d+ table=data\+0x\w+ \[([^\]]*)\]/g)){
    if(m[1])targets.add(addr(m[1]));else for(const x of m[2].matchAll(/0x(\w+)/g))targets.add(addr(x[1]));
   }
   for(let i=1;i<lines.length;i++){
    const br=lines[i],match=br.t.match(/^br.eq32 0x(\w+)$/);if(!match)continue;
    const j=ix.get(addr(match[1])),target=lines[j],id=literal(target);
    if(!routes.has(id))continue;
    const input=lines[i-1],k=literal(input);if(!k)continue;
    const b=Buffer.from(br.raw,'hex');
    assert.equal(addr(input.s)+6,addr(br.s));assert.equal(br.op,'0a5');assert.equal(b.length,4);
    assert.equal(addr(br.s)+2+b.readInt32LE(),addr(target.s));
    const next=lines[j+1];assert.equal(addr(next.s),addr(target.s)+6);
    const kind=next.t==='initobj.stk slots=1 args=2'?'construct':next.t==='ret.1'?'return':/^stloc\.[01]$/.test(next.t)?'local':next.t.startsWith('jmp.s ')?'jump':next.t==='call 48391b87:0x2b042'?'conversion':'other';
    assert.notEqual(kind,'other');
    const flow=targets.has(addr(br.s))||targets.has(addr(next.s))?'join':partial?'partial':'listed';
    cases.push([p,routine,br.s,input.s,k,target.s,id,kind,flow]);
   }
  }
  for(const [,s,id,fn,l,via] of byProgram[p]||[]){
   assert.equal(proof.get(s).op,'08b');assert.equal(proof.get(l).routine,fn);assert.equal(literal(proof.get(l)),id);
   for(const v of via.split('>')){
    const [type,site]=v.split('-'),x=proof.get(site);assert(type==='return'?x.t==='ret.1':type==='store'&&x.t.startsWith('stloc.'));
   }
  }
  for(const [,s,fn,load,slot,a,b] of byInit[p]||[]){
   const x=proof.get(a),y=proof.get(b),z=proof.get(load);
   assert.equal(proof.get(s).op,'08b');assert.deepEqual([x.routine,y.routine,z.routine],[fn,fn,fn]);
   assert.deepEqual([x.op,parseInt(x.raw,16),y.op,y.raw,addr(b)-addr(a)],['016',+slot,'179','0400',3]);
  }
 }
 return {inits,added,cases};
}

function derive(db,{inits,added,cases}){
 const q=s=>db.prepare(s).all(),data={},catalog=[],layoutRows=[],routes={},byRoute={};
 const programs=Object.fromEntries(q('SELECT id,name FROM program_names').map(x=>[x.id,x.name]));
 const earlier=new Set(q('SELECT route_id FROM waypoint_calls WHERE route_id IS NOT NULL UNION SELECT route_id FROM waypoint_choices UNION SELECT route_id FROM waypoint_paths').map(x=>x.route_id));
 assert.equal(earlier.size,1842);
 const all=new Map(q('SELECT route_id,name,nodes,distance_3d FROM waypoint_routes').map(x=>[x.route_id,x]));
 const mapped=group(q('SELECT program,layout,layout_name FROM layout_pairs ORDER BY program,layout'),x=>x.program);
 const fields=new Map(),add=(l,k,role,m='',name='')=>{
  const id=l+'.'+k;if(!fields.has(id))fields.set(id,new Map());
  fields.get(id).set([role,m,name].join('.'),[role,m||'',name||'']);
 };
 const named=new Map(q('SELECT DISTINCT layout,entity,model,asset,name FROM named_placements').map(x=>[[x.layout,x.entity,x.model,x.asset].join('.'),x.name]));
 const cars=new Map(q('SELECT DISTINCT p.layout,p.entity,p.preset,v.make,v.label FROM placed_presets p JOIN vehicle_names v USING(model)').map(x=>[[x.layout,x.entity,x.preset].join('.'),[x.make,x.label].filter(Boolean).join(' ')]));
 for(const {id,metadata} of q('SELECT id,metadata FROM layouts ORDER BY id')){
  const m=JSON.parse(metadata);
  for(const k of m.stage_hashes)add(id,k,'stage');
  for(const k of m.group_hashes)add(id,k,'group');
  for(const kind of ['peds','vehicles','objects','waypoints','volumes','spheres','secondary_entities']){
   for(const x of m[kind]||[]){
    const k=x.entity_hash,model=x.model_hash||'',asset=x.asset_id||'';
    add(id,k,x.slot||kind,model,kind==='vehicles'?cars.get([id,k,model].join('.')):named.get([id,k,model,asset].join('.')));
   }
  }
 }
 for(const x of q('SELECT DISTINCT layout,entity,character_id FROM persistent_placements ORDER BY layout,entity,character_id'))add(x.layout,x.entity,'persistent',x.character_id);
 for(const x of q('SELECT DISTINCT layout,entity,slot FROM stage_records ORDER BY layout,entity,slot'))add(x.layout,x.entity,'field '+x.slot);
 const oldPaths=q('SELECT * FROM waypoint_paths ORDER BY rowid').map(Object.values),oldByCall=group(oldPaths,key),extra=group(added,key);
 const paths=group([...oldPaths,...added],r=>[r[0],r[3],r[4],r[2]].join('.'));
 const calls=Object.fromEntries(q('SELECT w.program,w.site,w.routine,w.rva,w.role,i.candidate_count,i.source_kind,i.flow,i.source_site,i.detail FROM waypoint_calls w JOIN waypoint_inputs i USING(program,site)').map(x=>[x.program+'.'+x.site,x]));
 const previous=new Set(oldPaths.map(x=>x.slice(0,3).join('.'))),known=new Set(),unseen=new Set(),matches={},active=new Set();
 function record(id,ref){
  const route=all.get(id);assert(route,id);
  routes[id]=[route.name||'',route.nodes,route.distance_3d];
  (byRoute[id]??=new Set()).add(ref);
 }
 for(const r of cases){
  const [p,fn,s,at,k,target,id,use,flow]=r,ref=p+'.'+s,label=programs[p]||'Unnamed script',layouts=[];
  assert(addr(s)===addr(at)+6);assert(!data[ref]);record(id,ref);
  for(const {layout:l,layout_name:name} of mapped[p]||[]){
   for(const [role,model,alias] of fields.get(l+'.'+k)?.values()||[]){
    layouts.push([l,name||'',role,model,alias]);layoutRows.push([p,s,l,k,role,model,alias]);
   }
  }
  const addrKey=[p,fn,target,id].join('.'),sites=uniq((paths[addrKey]||[]).map(key));
  for(const site of sites){
   assert(calls[site]);(matches[site]??=[]).push(ref);
  }
  if(!earlier.has(id))unseen.add(id);
  data[ref]=[label,r,layouts,sites,!earlier.has(id)];
  const title=[label,'routine '+fn,'key '+k,'route '+id,routes[id][0],earlier.has(id)?'':'additional recording',
   ...uniq(layouts.map(x=>x[2])),...uniq(layouts.map(x=>x[4]).filter(Boolean)).slice(0,2),sites.length?sites.length+' traced calls':'',flow==='listed'?'':flow];
  catalog.push([ref,title.filter(Boolean).join(' / ')]);
 }
 const clears=group(inits,key),fromCalls=new Set(),namedUses=new Set(q("SELECT DISTINCT program,route_id FROM waypoint_calls WHERE role<>'vehicle_candidate' AND route_id IS NOT NULL").map(x=>x.program+'.'+x.route_id));
 const choices=q('SELECT * FROM waypoint_choices ORDER BY route_id');
 const summary={};
 for(const ref of Object.keys(calls).sort()){
  const list=clears[ref]||[];
  const c=calls[ref];assert(c);const {program:p,routine:fn,role,site,rva,flow}=c,label=programs[p]||'Unnamed script';
  if(role==='vehicle_candidate')assert.equal(rva,'4a95de0');
  const old=uniq((oldByCall[ref]||[]).map(v=>v[2])),newPaths=extra[ref]||[],ids=uniq(newPaths.map(v=>v[2]));
  assert.equal(old.length,Number(c.candidate_count));assert(!data[ref]);
  for(const x of list)assert.equal(addr(x[6])-addr(x[5]),3);
  for(const id of [...old,...ids]){assert(earlier.has(id));record(id,ref)}
  for(const r of newPaths){
   const pair=r.slice(0,3).join('.');assert(!previous.has(pair));known.add(pair);
   assert(/^(?:return|store)-[0-9a-f]+(?:>(?:return|store)-[0-9a-f]+)*$/.test(r[5]));
  }
  const same=ids.filter(id=>namedUses.has(p+'.'+id));
  if(ids.length){
   active.add(ref);
   if(!old.length){const g=summary[role]??=[0,0,0];g[ids.length===1?0:1]++;if(same.length)g[2]++}
  }
  const joins=uniq(matches[ref]||[]);for(const j of joins)fromCalls.add(j);
  const separate=choices.filter(r=>r.program===p&&[r.request_site,r.candidate_call_site].includes(site)).map(r=>r.route_id);
  for(const id of separate)record(id,ref);
  data[ref]=[label,[p,fn,site,role,rva,flow,c.source_kind,c.source_site,c.detail],list.map(x=>x.slice(2)),newPaths.map(x=>x.slice(2)),(oldByCall[ref]||[]).map(x=>x.slice(2)),joins,same,separate];
  if(!list.length)continue;
  const title=[label,'routine '+fn,role==='vehicle_candidate'?'vehicle candidate 24e30812cedc0559':role,
   ids.length?ids.length+' additional route candidate'+(ids.length===1?'':'s'):'no additional route',old.length?old.length+' earlier candidates':'','initialization '+uniq(list.map(x=>x[5])).join(' '),ids.slice(0,4).join(' '),flow==='limited'?'limited listing':''];
  catalog.push([ref,title.filter(Boolean).join(' / ')]);
 }
 for(const k of Object.keys(extra))assert(clears[k]);
 assert.equal(inits.length,139);assert.equal(Object.keys(clears).length,64);assert.equal(added.length,1477);
 assert.equal(active.size,61);assert.equal(known.size,672);
 assert.equal(cases.length,2430);assert.equal(uniq(cases.map(r=>r[6])).length,886);assert.equal(unseen.size,48);
 assert.equal(catalog.length,2494);assert.equal(Object.keys(data).length,3102);
 assert.deepEqual(summary,{vehicle_candidate:[28,27,55],loaded:[0,1,1]});
 assert.equal(fromCalls.size,466);assert.equal(Object.keys(matches).length,97);
 assert.equal(layoutRows.length,2466);assert.equal(uniq(layoutRows.map(x=>x[0]+'.'+x[1])).length,2277);
 assert.equal(uniq(cases.map(x=>x[0]+'.'+x[1])).length,445);
 for(const [ref,v] of Object.entries(data))if(v.length===5)for(const s of v[3])assert(data[s][5].includes(ref));
 const normalized=Object.fromEntries(Object.entries(byRoute).map(([id,refs])=>[id,[...refs].sort()]));
 return {tables:{waypoint_initializers:inits,waypoint_extensions:added,waypoint_selectors:cases,waypoint_selector_layouts:layoutRows},catalog,summary,
  index:'const routeCounts='+JSON.stringify(Object.fromEntries(Object.entries(normalized).map(([k,v])=>[k,v.length])))+';\n',
  js:'const routeEvidence='+JSON.stringify({data,routes,byRoute:normalized}).replace(/</g,'\\u003c')+';\n'};
}

const pins={waypoint_initializers:'f08a043ecd5a35f264c10998e57688ad3ec8dcb39b3db680fc4424fd1ce7c2c8',
 waypoint_extensions:'07c58cf6b401a838f1ed12509a2511048c21fc455245b2a03df6230095851640',
 waypoint_selectors:'2c171730db34a54cbc32c28a6326a6ffce6246f60c2582895fdfc0ccc4000f3e',
 waypoint_selector_layouts:'9853d0cf4f5fe60d6247d55868c9f0a2dd3fe6a007893878d0ae438c07d32753'};
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#2e193303.0129ec'},window={};
 new Function('window','location','document',js+'\n'+read('Route-choices.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('moneycardealership')&&details().includes('82e4f764')&&details().includes('Waypoints.html#5c318812')&&details().includes('#2e193303.01fd40'));
 els.multi.onclick();assert(details().includes('112 paths')&&details().includes('46 routes')&&details().includes('012997'));
 els.field.onclick();assert(details().includes('Separate field choices')&&details().includes('03518028'));
 els.unresolved.onclick();assert(els.total.textContent.endsWith(' of 86'));
 els.fresh.onclick();assert(els.total.textContent.endsWith(' of 66'));els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 els.clear.onclick();assert(els.total.textContent.endsWith(' of 3,102'));
 for(const [f,n] of [['comparison','2,430'],['linked',466],['layout','2,277'],['unknown',153],['inputs',672],['first',56],['clears',64],['more',5],['missing',413]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.q.value='nothing_matches_this_record';els.q.oninput();assert.equal(els.info.children.length,0);
 location.hash='#5c318812';window.onhashchange();assert(els.total.textContent.endsWith(' of 15'));
 location.hash='#1e17f5a3.007437';window.onhashchange();assert(details().includes('Additional recording reference')&&details().includes('Waypoints.html#0bbe8f9e'));
}
function verify(db,privateScan=false){
 verifyWalk();
 const data=Object.fromEntries(Object.keys(tables).map(t=>[t,db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values)]));
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 const raw={inits:data.waypoint_initializers,added:data.waypoint_extensions,cases:data.waypoint_selectors};
 if(privateScan)assert.deepEqual(rescan(db),raw);
 const out=derive(db,raw);assert.deepEqual(data,out.tables);
 for(const [t,rows] of Object.entries(data))assert(read(tables[t][0])===csv(t,rows),t);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='routechoice' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Route-evidence.js')===out.js);assert(read('Route-index.js')===out.index);browser(out.js);
 console.log('Verified 2430 route comparisons, 2466 layout links, 139 initializations and 1477 additional literal paths.');
}
if(require.main===module){
 const db=new DatabaseSync(local('events.sqlite'));
 const out=derive(db,rescan(db));
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,out.tables[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='routechoice'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of out.tables[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,out.tables[t].length,'Waypoint input and branch research. See Route-choices.md.');
   fs.writeFileSync(local(name),csv(t,out.tables[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS waypoint_comparison_key ON waypoint_selectors(program,comparison_site);CREATE INDEX IF NOT EXISTS waypoint_extra_key ON waypoint_extensions(program,site);CREATE INDEX IF NOT EXISTS waypoint_layout_key ON waypoint_selector_layouts(program,comparison_site)');
  const add=db.prepare("INSERT INTO catalog VALUES('routechoice',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(local('Route-evidence.js'),out.js);fs.writeFileSync(local('Route-index.js'),out.index);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
