// Local source replay uses the archive reader in read-only mode. The release includes derived records only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 scenario_layout_keys:['Scenario-layout-keys.csv','layout field ordinal key_id'],
 scenario_point_refs:['Scenario-point-refs.csv','layout point_ordinal ordinal type_id record_ordinal group_key'],
 scenario_point_groups:['Scenario-point-groups.csv','layout ordinal group_key member_count'],
 scenario_group_members:['Scenario-group-members.csv','layout group_ordinal ordinal point_key'],
 scenario_group_pairs:['Scenario-group-pairs.csv','layout group_key point_key forward_count reverse_count group_rows point_rows status'],
 scenario_vehicle_matches:['Scenario-vehicle-matches.csv','layout ordinal model asset roots configurations handling_rows']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
function replay(q){
 const {unpack}=require('./scan-story-layouts.cjs');
 const vice=file('../Lab/0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe'),game=process.env.FLORINIDA_GAME_DIR||read('../../Florinida FR Pursuit Test/out/Series X/game-dir.txt').trim();

 const keys=[],refs=[],groups=[],members=[];
 const expected=new Map(q("select layout,ordinal,point_key,reference_count from scenario_layout_points").map(x=>[x.layout+'.'+x.ordinal,x]));
 const layouts=new Map(q("select * from scenario_layouts").map(x=>[x.layout,x]));
 for(const fileEntry of q("select * from scenario_layout_files order by source")){
  const b=require('node:child_process').execFileSync(vice,['cat',game+'/data.rpf/'+fileEntry.hash+'.zmt'],{windowsHide:true,maxBuffer:16777216});
  assert.equal(sha(b),fileEntry.sha256);
  const {a,root,s,u,hx,from}=unpack(b),word=i=>b.readBigUInt64LE(i).toString(16).padStart(16,'0');
  let off=b.readUInt32BE(4),p=off+8,schemas=[];
while(u(p+16)===0xaaaaaaaa&&u(p+20)===0xaaaaaaaa){schemas.push([hx(p),u(p+24),b.readUInt16LE(p+30)]);p+=32}

  const types=new Map();
  for(const [id,size,n] of schemas){
   const fields=Array.from({length:n},(_,i)=>[hx(p+i*16),u(p+i*16+4),hx(p+i*16+8),hx(p+i*16+12)]);
   types.set(id,{size,fields});p+=16*n;
  }
  function array(at,type,size,fn){
   const n=u(at);assert.equal(u(at+4),n);if(!n)return;
   assert.equal(a[u(at+8)&0xfffff].id,type);
   const begin=from(at+8,n*size);
   for(let j=0;j<n;j++)fn(begin+j*size,String(j));
  }
  const buckets=u(s+8),base=buckets?from(s+16,buckets*1808):0;
  for(let i=0;i<buckets;i++)for(let j=0;j<16;j++){
   const g=base+i*1808;if(b[g+j]>=128)continue;
   const l=g+16+112*j,id=hx(l),layout=layouts.get(id);assert(layout&&layout.source===fileEntry.source&&+layout.bucket===i&&+layout.slot===j);
   assert(layouts.delete(id));
   for(const [o,field] of [[16,'4d48411d'],[32,'2735f65d']]){
    assert(types.get('fe29ea1d').fields.some(f=>f[0]===field&&f[1]===o-8));
    array(l+o,'0000004a',4,(t,z)=>keys.push([id,field,z,hx(t)]));
   }
   array(l+48,'12b53255',80,(r,ord)=>{
    const k=id+'.'+ord,pt=expected.get(k);assert(pt&&pt.point_key===word(r)&&+pt.reference_count===u(r+64));expected.delete(k);
    array(r+64,'00000007',8,(t,z)=>{
     const block=a[u(t)&0xfffff],{size,fields}=types.get(block.id),target=from(t,size);
     assert(size>0&&(target-block.at)%size===0);
     if(block.id==='a01d410f')assert.deepEqual(fields,[['75a61ad3',8,'00000008','00000000']]);
     refs.push([id,ord,z,block.id,String((target-block.at)/size),block.id==='a01d410f'?word(target+8):'']);
    });
   });
   array(l+64,'cddaba88',80,(r,ord)=>{
    const schema=types.get('cddaba88');assert.equal(schema.size,80);assert.equal(schema.fields[2][0],'86e65ce6');
    groups.push([id,ord,word(r),String(u(r+8))]);
    array(r+8,'00000008',8,(t,z)=>members.push([id,ord,z,word(t)]));
   });
  }
 }
 assert.equal(expected.size+layouts.size,0);return [keys,refs,groups,members];
}
function derive(db,privateScan=false){
 const q=s=>db.prepare(s).all(),load=t=>read(tables[t][0]).trim().split('\n').slice(1).map(l=>l.split(','));
 const [keys,refs,groups,members]=privateScan?replay(q):Object.keys(tables).slice(0,4).map(load);
 const points=q("SELECT layout,ordinal,scenario,point_key,reference_count FROM scenario_layout_points ORDER BY rowid");
 const names=new Map(q("SELECT model,asset,make,label FROM vehicle_names WHERE model IS NOT NULL").map(x=>[x.model,x]));
 const tally=(t,c)=>new Map(q("SELECT "+c+" code,count(*) n FROM "+t+" GROUP BY "+c).map(x=>[x.code,x.n]));
 const roots=tally('vehicle_roots','model'),configs=tally('vehicle_configs','model'),handling=tally('handling','id');
 const sources=new Map(q('SELECT layout,source FROM scenario_layouts ORDER BY rowid').map(x=>[x.layout,x.source]));
 const per=(a,i=0)=>Object.groupBy(a,x=>x[i]);
 const grouped=per(groups);
 const gids=Object.groupBy(groups,x=>x[0]+'.'+x[2]);
 const pids=Object.groupBy(points,x=>x.layout+'.'+x.point_key),refIndex=Object.groupBy(refs,x=>x[0]+'.'+x[1]);
 const memberIndex=Object.groupBy(members,x=>x[0]+'.'+x[1]);
 const edges=new Map(),pairs=[],vehicles=[],catalog=[],cards=[];
 function add(id,g,k,dir){
  const key=[id,g,k].join('.');
  if(!edges.has(key))edges.set(key,[id,g,k,0,0]);edges.get(key)[dir]++;
 }
 for(const p of points){
  const list=refIndex[p.layout+'.'+p.ordinal]||[];
  assert.equal(list.length,+p.reference_count);
  for(const [i,x] of list.entries()){
   assert.equal(i,+x[2]);assert.equal(x[3]==='a01d410f',!!x[5]);
   if(x[5])add(p.layout,x[5],p.point_key,3);
  }
 }
 for(const [id,i,key,n] of groups){
  const list=memberIndex[id+'.'+i]||[];assert.equal(list.length,+n);
  for(const [j,x] of list.entries()){assert.equal(j,+x[2]);add(id,key,x[3],4)}
 }
 for(const [id,g,k,f,r] of edges.values()){
  const ng=gids[id+'.'+g]?.length||0,np=pids[id+'.'+k]?.length||0;
  const status=!ng?'missing_group':!np?'missing_point':!f?'member_only':!r?'point_only':f!==r?'count_diff':'both';
  pairs.push([id,g,k,String(f),String(r),String(ng),String(np),status]);
 }
 const byLayout=per(pairs),byKey=per(keys),byPoint=Object.groupBy(points,p=>p.layout);
 for(const [id,src] of sources){
  const list=byLayout[id]||[],flags=new Set(list.map(x=>x[7])),terms=new Set();
  const items=(byKey[id]||[]).map(([,field,ord,k])=>{
   const first=field==='4d48411d',entry=first?names.get(k):null;
   const counts=first?[roots.get(k)||0,configs.get(k)||0,handling.get(k)||0]:[0,0,0];
   if(entry||counts.some(Boolean)){
    vehicles.push([id,ord,k,entry?.asset||'',...counts.map(String)]);flags.add('vehicle');
    if(entry)flags.add('named_model');
    terms.add(k);if(entry)terms.add([entry.make,entry.label].filter(Boolean).join(' '));
   }
   return [field,ord,k,entry?[entry.make,entry.label].filter(Boolean).join(' '):'',...counts];
  });
  if(list.some(x=>x[7]!=='both'))flags.add('discrepancy');
  if(list.some(x=>+x[6]>1))flags.add('ambiguous');
  const detail=byPoint[id].map(x=>[x.ordinal,x.point_key,x.scenario,(refIndex[id+'.'+x.ordinal]||[]).map(r=>[r[3],r[4],r[5]])]);
  if(detail.some(x=>x[3].length))flags.add('references');
  const gs=(grouped[id]||[]).map(x=>[x[1],x[2],x[3]]);
  if(!gs.length&&!list.length&&!items.length&&!flags.size)flags.add('empty');
  cards.push([id,src,gs,list.map(x=>x.slice(1)),[...flags],items,detail]);
  if(!flags.has('empty'))catalog.push([id,[src,gs.length,gs.length===1?'group':'groups',...flags,...terms].join(' ')]);
 }
 const data={scenario_layout_keys:keys,scenario_point_refs:refs,scenario_point_groups:groups,scenario_group_members:members,scenario_group_pairs:pairs,scenario_vehicle_matches:vehicles};
 return {cards,data,catalog,js:'window.groupLinks='+JSON.stringify(cards)+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#25e937f0'},window={};
 new Function('window','location','document',js+'\n'+read('Scenario-groups.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('Missing group')&&details().includes('7b518e8de572abeb')&&details().includes('Calder Marquis'));
 els.second.onclick();assert(details().includes('5c9e54426034877b')&&details().includes('2 / 2'));
 els.third.onclick();assert(details().includes('Bravado Bison')&&details().includes('fefd644f'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',3240],['empty',22],['missing_group',14],['missing_point',33],['point_only',3],['member_only',62],['named_model',2368],['ambiguous',2],['discrepancy',97],['references',3127]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='2455af4a 55c4ecb1131a2cfb';els.q.oninput();assert(details().includes('Point only'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 scenario_layout_keys:'cca63c90055ecc0d9a52129d79c91ea90230996eafdbd100a8a6e66bdd75c8bd',
 scenario_point_refs:'6f1d7ff767df1afab58dc6c472f139229e3ebf35c7673f043a24589c23d7c191',
 scenario_point_groups:'70509439418b8910cbe0f302019b02ca85c7a5bfb153a3e550da155d8f01af8c',
 scenario_group_members:'be0d10183bf7b8e1a32cb763ec0b2e51863f699c1c3e50f006e03c3a71f2b5a4',
 scenario_group_pairs:'a86c3b51b30fbba6fde9389a5c69346ee5bb7ca7060ffde968a932195e0cbca7',
 scenario_vehicle_matches:'96e890e8914ad7045ad95f5095c78ad244d9f1a574cd217314af2ddf34ad9624'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='scenariogroup' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Scenario-group-data.js')===out.js);browser(out.js);
 console.log('Verified 18,959 point references, 3,105 groups, 7,255 member entries and 6,141 vehicle key matches.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='scenariogroup'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Scenario groups. See Scenario-groups.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({scenario_layout_keys:'layout,field,ordinal',scenario_point_refs:'layout,point_ordinal,ordinal',scenario_point_groups:'layout,ordinal',scenario_group_members:'layout,group_ordinal,ordinal',scenario_group_pairs:'layout,group_key,point_key',scenario_vehicle_matches:'layout,ordinal'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('scenariogroup',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Scenario-group-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
