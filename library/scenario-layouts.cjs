// Local source replay uses the archive reader in read-only mode. The release includes derived records only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 scenario_layout_files:['Scenario-layout-files.csv','source hash bytes sha256 buckets layouts points'],
 scenario_layouts:['Scenario-layouts.csv','source layout bucket slot secondary points'],
 scenario_layout_points:['Scenario-layout-points.csv','layout ordinal point_key scenario model_key x y z fourth reference_count'],
 scenario_layout_sites:['Scenario-layout-sites.csv','program routine site kind key_id'],
 scenario_layout_matches:['Scenario-layout-matches.csv','layout ordinal family ped_members world_pair_rows route_count clip_count repeated_key']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
function replay(q){
 const {unpack}=require('./scan-story-layouts.cjs');
 const vice=file('../Lab/0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe'),game=process.env.FLORINIDA_GAME_DIR||read('../../Florinida FR Pursuit Test/out/Series X/game-dir.txt').trim();
 const resources=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const rows=resources.prepare("select path,hash,bytes from files where kind='zmt' and path like 'data.rpf/data/scenario/layouts/%' order by path").all();
 resources.close();assert.equal(rows.length,25);
 const files=[],layouts=[],points=[],sites=[];
 for(const f of rows){
  const b=require('node:child_process').execFileSync(vice,['cat',game+'/data.rpf/'+f.hash+'.zmt'],{windowsHide:true,maxBuffer:16777216});
  assert.equal(b.length,f.bytes);
  const source=path.basename(f.path,'.zmt'),{a,root,s,u,hx,from}=unpack(b);
  assert.equal(a[root].id,'005bfcb6');assert.equal(a[root].n,24);
  const groups=u(s+8),count=u(s+12),base=groups?from(s+16,groups*1808):0;
  const target=a.findIndex(k=>k?.id==='12b53255');
  if(!count){assert(!groups&&target<0);files.push([source,f.hash,String(f.bytes),sha(b),'0','0','0']);continue}
  assert.equal(a[u(s+16)&0xfffff].id,'00000101');assert(target>0);
  const off=b.readUInt32BE(4);assert.equal(b.toString('ascii',off,off+4),'LSCH');
  let p=off+8;const schemas=[];
  while(u(p+16)===0xaaaaaaaa&&u(p+20)===0xaaaaaaaa){schemas.push([hx(p),u(p+24),b.readUInt16LE(p+30)]);p+=32}
  const required=new Map([['00000101',1808],['00000100',112],['fe29ea1d',104],['12b53255',80]]);
  for(const [id,width,n] of schemas){
   if(required.has(id)){assert.equal(width,required.get(id));required.delete(id)}
   if(id==='12b53255'){
    const fields=Array.from({length:n},(_,i)=>[hx(p+16*i),u(p+16*i+4)]);
    assert.deepEqual(fields,[['d8cbe729',0],['0b675857',8],['5a7d0063',12],['4b621302',16],['ef33aef9',48],['00000100',0],['183b01c0',64]]);
   }
   p+=16*n;
  }
  assert.equal(required.size,0);
  const used=new Set();let live=0;
  for(let i=0;i<groups;i++)for(let j=0;j<16;j++){
   const g=base+i*1808;if(b[g+j]>=128)continue;
   const l=g+16+112*j,key=hx(l),size=u(l+48);
   assert.equal(hx(l+8),key);assert.equal(u(l+52),size);assert(size>0);
   assert.equal(u(l+56)&0xfffff,target);
   const at=from(l+56,size*80);live++;
   layouts.push([source,key,String(i),String(j),hx(l+12),String(size)]);
   for(let y=0;y<size;y++){
    const r=at+y*80;assert.equal((r-a[target].at)%80,0);assert(!used.has(r));used.add(r);
    const guid=b.readBigUInt64LE(r).toString(16).padStart(16,'0');
    const vec=[48,52,56,60].map(o=>b.readFloatLE(r+o));assert(vec.every(Number.isFinite));
    points.push([key,String(y),guid,hx(r+8),hx(r+12),...vec.map(String),String(u(r+64))]);
   }
  }
  assert.equal(live,count);assert.equal(used.size*80,a[target].n);
  files.push([source,f.hash,String(f.bytes),sha(b),String(groups),String(count),String(used.size)]);
 }
 const keys=new Set(layouts.map(x=>x[1])),types=new Set(points.map(x=>x[3]));
 let total=0;
 for(const {id} of q("select id from programs order by id")){
  const raw=read('../Lab/bench/all-routines/script_code/'+id+'.txt');let routine;
  for(const x of raw.matchAll(/^function 0x([0-9a-f]+)|^ +([0-9a-f]+) +02e ([0-9a-f]{8}) +const\.u32 0x([0-9a-f]+)$/gm)){
   if(x[1]){routine=x[1];continue}
   total++;const k=x[4].padStart(8,'0');
   if(!keys.has(k)&&!types.has(k))continue;
   assert.equal(Buffer.from(x[3],'hex').readUInt32LE(),parseInt(k,16));
   if(keys.has(k))sites.push([id,routine,x[2],'layout',k]);
   if(types.has(k))sites.push([id,routine,x[2],'scenario',k]);
  }
 }
 assert.equal(total,1554728);
 return [files,layouts,points,sites];
}
function derive(db,privateScan=false){
 const q=s=>db.prepare(s).all(),load=t=>read(tables[t][0]).trim().split('\n').slice(1).map(l=>l.split(','));
 const [files,layouts,points,sites]=privateScan?replay(q):Object.keys(tables).slice(0,4).map(load);
 const defs=new Map(q("SELECT id,family,menu_label FROM scenario_definitions").map(x=>[x.id,x]));
 const sets=new Map(q("SELECT id,members FROM ambient_model_sets WHERE kind='ped'").map(x=>[x.id,String(x.members)]));
 const pairs=new Map(q("SELECT type,model_set,count(*) n FROM ambient_points WHERE model_set IS NOT NULL GROUP BY type,model_set").map(x=>[x.type+'.'+x.model_set,x.n]));
 const routes=Object.groupBy(q("SELECT scenario FROM scenario_dictionary_routes"),x=>x.scenario);
 const clips=Object.groupBy(q("SELECT scenario FROM scenario_clip_candidates"),x=>x.scenario);
 const programs=new Map(q('SELECT id,name FROM program_names').map(x=>[x.id,x.name]));
 const locs=Object.groupBy(sites,x=>x[3]+'.'+x[4]),ids=new Set(layouts.map(x=>x[1])),types=new Set(points.map(x=>x[3]));
 const scripts={};
 for(const [p,u,s,kind,k] of sites){
  assert(kind==='layout'?ids.has(k):kind==='scenario'&&types.has(k));
  (scripts[kind+'.'+k]??=[]).push([p,programs.get(p)||'',u,s]);
 }
 const groups=Object.groupBy(points,x=>x[0]),dups=Object.groupBy(points,x=>x[2]);
 assert.deepEqual([files.length,ids.size,types.size,points.length,sites.length],[25,3240,382,10837,2126]);
 for(const [source,hash,bytes,digest,buckets,total,n] of files){
  const subset=layouts.filter(x=>x[0]===source);
  assert.equal(+total,subset.length);assert.equal(+n,subset.reduce((s,x)=>s+Number(x[5]),0));
  assert(+bytes>0&&/^[a-f0-9]{16}$/.test(hash)&&/^[a-f0-9]{64}$/.test(digest));
  assert(subset.every(x=>+x[2]<+buckets&&+x[3]<16));
 }
 const matches=[],cards=[],catalog=[];
 for(const [src,id,bucket,slot,secondary,size] of layouts){
  const group=groups[id],tags=new Set(),families=new Set(),terms=new Set();
  assert.equal(group.length,+size);
  function literals(kind,k){
   const rows=locs[kind+'.'+k]||[];
   if(rows.length)tags.add(kind+'_site');
   for(const [p] of rows){terms.add(p);if(!programs.has(p))tags.add('unnamed')}
  }
  literals('layout',id);
  const pts=group.map(([layout,ord,key,scenario,model,x,y,z,w,refs],i)=>{
   assert.equal(i,+ord);assert([x,y,z,w].every(t=>t!==''&&Number.isFinite(+t)));
   const d=defs.get(scenario),family=d?.family||'',text=d?.menu_label||'',members=sets.get(model)||'';
   const world=model==='00000000'?0:pairs.get(scenario+'.'+model)||0;
   const route=routes[scenario]?.length||0,clip=clips[scenario]?.length||0,uses=dups[key].length;
   matches.push([layout,ord,family,members,String(world),String(route),String(clip),String(uses)]);
   if(!d)tags.add('undefined_id');else families.add(family);
   if(world)tags.add('world_pair');
   if(clip)tags.add('clip');
   if(members)tags.add('ped_set');
   if(uses>1)tags.add('reused');
   if(+refs)tags.add('references');
   literals('scenario',scenario);terms.add(scenario);
   return [scenario,family,text,model,key,+x,+y,+z,+w,+refs,members,world,route,clip,uses];
  });
  const flags=[...tags],label=src.replaceAll('_',' ')+' / '+id;
  cards.push([id,label,secondary,pts,flags]);
  catalog.push([id,[src,size,'points',...families,...terms,...flags].join(' ')]);
 }
 assert.equal(matches.length,points.length);
 const data={scenario_layout_files:files,scenario_layouts:layouts,scenario_layout_points:points,scenario_layout_sites:sites,scenario_layout_matches:matches};
 const js='window.scenarioGroups='+JSON.stringify(cards)+';\nwindow.layoutSites='+JSON.stringify(scripts)+';\n';
 return {data,cards,catalog,js};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#703e02f3'},window={};
 new Function('window','location','document',js+'\n'+read('Scenario-layouts.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('122 points')&&details().includes('Scenario-links.html#'));
 const selector=els.info.children.find(x=>x.onchange);selector.value='121';selector.onchange();assert(details().includes('Point 121 '));
 els.second.onclick();assert(details().includes('NO LOCAL SCENARIO DEFINITION')&&details().includes('b5a60b27'));
 els.third.onclick();assert(details().includes('utilitymarkingspuzzlestorageunit')&&details().includes('b1501266')&&details().includes('a98783f1'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',3240],['undefined_id',3],['clip',3122],['ped_set',1358],['layout_site',21],['scenario_site',2861],['world_pair',1239],['unnamed',0],['reused',2446],['references',3127]]){
  els.filter.value=f;els.filter.onchange();assert(n?els.total.textContent.endsWith(' of '+n):els.total.textContent==='No matching layouts',f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='b1501266 a98783f1';els.q.oninput();assert(details().includes('0011fc'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 scenario_layout_files:'023e7c9d7952f964f778f4ff6f6961a196b016257af6086495aab31c80973564',
 scenario_layouts:'7f21704da3bbf683117e3ff1df5e94b21854fae7814e918660c5aae2e0245376',
 scenario_layout_points:'5850a2d4d8e9efd877efa632eed0d1e1a7eb010d869ec180556d1db0c7f0a525',
 scenario_layout_sites:'f7cc4154ed630bcaabcd479929598f5961a3bfee25e4a5eb3aaeaba2d15da332',
 scenario_layout_matches:'167dce7ef4d411f4295d442d747e46725e8ba4c5d505f333a26a0ef78be19cf1'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='scenariolayout' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Scenario-layout-data.js')===out.js);browser(out.js);
 console.log('Verified 25 scenario files, 3,240 layouts, 10,837 points and 2,126 literal matches.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='scenariolayout'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Scenario layouts. See Scenario-layouts.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({scenario_layout_files:'source',scenario_layouts:'layout',scenario_layout_points:'layout,ordinal',scenario_layout_sites:'program,site,kind',scenario_layout_matches:'layout,ordinal'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('scenariolayout',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Scenario-layout-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
