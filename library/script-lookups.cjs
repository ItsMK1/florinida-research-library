// Derived script lookup evidence. The source listings and game archives remain private.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const local=f=>path.join(__dirname,f),hex=s=>parseInt(s,16);
const families={
 '4466560':['AREA','volumes',1,1],'4466a60':['ARRAY_LENGTH','group',1,1],
 '4466b20':['ARRAY','group',1,1],'4466b70':['ARRAY_ELEMENT','group',2,1],
 '4467430':['ENTITY','peds',1,2],'44674f0':['PERSCHAR','peds',1,2],
 '44676d0':['PROP','objects',1,2],'4467b80':['VEHICLE','vehicles',1,2],'4467c40':['INDEX','volumes',1,1]
};
const query='SELECT program,routine,site,rva,argc,results FROM routine_calls WHERE rva IN ('+Object.keys(families).map(k=>"'"+k+"'").join(',')+') ORDER BY program,site';
const csv=(head,rows)=>[head.split(' '),...rows].map(row=>{assert(row.every(x=>typeof x==='string'&&!/[,\r\n"]/.test(x)));return row.join(',')}).join('\n')+'\n';
function scan(db){
 const out=[],tx=new RegExp('native 0x('+Object.keys(families).join('|')+') ');
 for(const {id} of db.prepare('SELECT id FROM programs ORDER BY id').iterate()){
  const raw=fs.readFileSync(local('../Lab/bench/all-routines/script_code/'+id+'.txt'),'utf8');
  for(const fn of raw.split(/^function 0x/m).slice(1)){
   if(!tx.test(fn))continue;
   const routine=fn.match(/^\w+/)[0],jumps=new Set(),partial=fn.includes('...]');
   for(const m of fn.matchAll(/(?:br\.\S+|jmp(?:\.s)?) 0x([0-9a-f]+)|switch count=\d+ table=data\+0x\w+ \[([^\]]*)\]/g)){
    if(m[1])jumps.add(hex(m[1]));else for(const k of m[2].matchAll(/0x(\w+)/g))jumps.add(hex(k[1]));
   }
   let prev,prior;
   for(const m of fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)){
    const op=m[3].slice(32).trim(),rva=m[2]==='08b'&&op.match(tx)?.[1];
    if(rva){
     const [,,args,results]=families[rva],bytes=Buffer.from(m[3].slice(0,32).trim(),'hex');
     assert.equal(op,'native 0x'+rva+' args='+args+' results='+results);
     assert.deepEqual([bytes.length,bytes.readUInt32LE(),bytes[4],bytes[5]],[6,hex(rva),args,results]);
     let key='',site='',index='';
     const literal=args===1?prev:prior;
     if(args===2){
      const t=prev[3].slice(32).trim();
      if(/^ld(?:loc|arg)\.(?:s )?\d+$/.test(t))index='load';
      else if(/^const\.(?:\d+|u8 0x\w+|u32 0x\w+)$/.test(t))index='constant';
     }
     if(literal?.[2]==='02e'&&(args===1||index)){
      const raw=Buffer.from(literal[3].slice(0,32).trim(),'hex');
      site=literal[1];key=raw.readUInt32LE().toString(16).padStart(8,'0');
      assert.equal(literal[3].slice(32).trim(),'const.u32 0x'+hex(key).toString(16));
      assert.equal(hex(site)+6,hex(args===1?m[1]:prev[1]));
     }
     const join=jumps.has(hex(m[1]))||(args===2&&jumps.has(hex(prev[1])));
     out.push([id,routine,m[1],rva,site,key,index,join?'join':partial?'partial':'listed']);
    }
    prior=prev;prev=m;
   }
  }
 }
 return out.sort((a,b)=>a[0].localeCompare(b[0])||a[2].localeCompare(b[2]));
}

function collect(db){
 const byProgram=new Map(),all=new Map(),names=new Map();
 for(const row of db.prepare('SELECT program,layout,evidence,suffix,layout_name FROM layout_pairs ORDER BY program,layout').iterate()){
  names.set(row.layout,row.layout_name);if(!byProgram.has(row.program))byProgram.set(row.program,new Map());
  byProgram.get(row.program).set(row.layout,row);
 }
 const byPc=Object.groupBy(db.prepare("SELECT p.layout,p.stage,p.entity,p.character_id,c.ped_set,n.candidate FROM persistent_placements p JOIN persistent_characters c USING(character_id) LEFT JOIN persistent_candidates n ON n.hash=c.character_id ORDER BY p.rowid").all(),r=>r.layout);
 const named=new Map(db.prepare('SELECT DISTINCT kind,model,asset,name FROM named_placements').all().map(x=>[[x.kind,x.model,x.asset].join('.'),x.name]));
 const cars=new Map(db.prepare("SELECT p.id,p.model,v.make,v.label FROM presets p LEFT JOIN vehicle_names v USING(model)").all().map(x=>[x.id,x]));
 for(const {id,metadata} of db.prepare('SELECT id,metadata FROM layouts ORDER BY id').iterate()){
  const m=JSON.parse(metadata);assert.equal(m.name_hash,id);
  const add=(role,key,stage,model,asset,character='',pedSet='',candidate='')=>{
   if(!all.has(key))all.set(key,new Map());
   const lut=all.get(key),k=[id,role,model,asset,character].join('.');
   if(!lut.has(k)){
    const car=role==='vehicles'?cars.get(model):null;
    const label=car?.label?[car.make,car.label].filter(Boolean).join(' '):named.get([role,model,asset].join('.'))||'';
    lut.set(k,{id,role,character,pedSet,candidate,model:model||'',asset:asset||'',vehicle:car?.model||'',label,n:0,stages:new Set()});
   }
   const r=lut.get(k);r.n++;if(stage)r.stages.add(stage);
  };
  for(const x of byPc[id]||[])add('persistent',x.entity,x.stage,'','',x.character_id,x.ped_set,x.candidate||'');
  for(const key of m.stage_hashes)add('stage',key);
  for(const key of m.group_hashes)add('group',key);
  for(const role of ['peds','objects','vehicles','waypoints','volumes','spheres','secondary_entities']){
   for(const v of m[role]||[]){
    assert.equal(v.entity_hash,v.name_hash);add(v.slot||role,v.entity_hash,v.stage_hash,v.model_hash,v.asset_id);
   }
  }
 }
 return {all,byProgram,names};
}
function resolve(db,sites){
 const {all,byProgram,names}=collect(db),items=[];
 const old=new Set(db.prepare("SELECT DISTINCT program,key_id FROM layout_sites").all().map(x=>x.program+'.'+x.key_id));
 for(const [ref,a] of Object.entries(Object.groupBy(sites.filter(x=>x[5]),x=>x[0]+'.'+x[3]+'.'+x[5]))){
  const [program,rva,key]=ref.split('.'),[role,want]=families[rva],scope=byProgram.get(program);
  const global=[...(all.get(key)?.values()||[])],hits=global.filter(x=>scope?.has(x.id)),expected=hits.filter(x=>x.role===want||(x.role==='persistent'&&['PERSCHAR','ENTITY'].includes(role)));
  const chars=new Set(expected.map(x=>x.character).filter(Boolean));
  const layouts=new Set(hits.map(x=>x.id)),world=new Set(global.map(x=>x.id));
  const models=new Set(expected.filter(x=>x.model).map(x=>x.model)),assets=new Set(expected.filter(x=>x.asset).map(x=>x.asset));
  const status=!hits.length?(global.length?'outside':'unmatched'):!expected.length?'role_difference':expected.length!==hits.length?'mixed_roles':
   chars.size>1?'character_variants':chars.size?'persistent':models.size>1?'model_variants':assets.size>1?'asset_variants':layouts.size===1?'one_layout':models.size?'shared_model':'shared_key';
  items.push({program,rva,key,ref,n:a.length,joined:a.filter(x=>x[7]==='join').length,site:a[0][2],status,role,want,layouts:layouts.size,world:world.size,models:models.size,assets:assets.size,prior:old.has(program+'.'+key),hits:(hits.length?hits:global).map(x=>({...x,stages:[...x.stages].sort(),...scope?.get(x.id),evidence:scope?.get(x.id)?.evidence||'outside',layout_name:names.get(x.id)||''}))});
 }
 return items;
}

const tables={
 lookup_sites:['Lookup-sites.csv','program routine site rva literal_site key_id index_input flow'],
 lookup_keys:['Lookup-keys.csv','program rva key_id lookup calls branch_joins first_site status linked_layouts global_layouts model_keys asset_ids prior_unique'],
 lookup_matches:['Lookup-matches.csv','program rva key_id layout evidence role records stages model_key asset_id vehicle_model label layout_name suffix character_id ped_set character_candidate']
};
const short={persistent:'persistent character',character_variants:'character variants',one_layout:'one layout',shared_model:'shared model key',shared_key:'shared key',model_variants:'model variants',asset_variants:'asset variants',role_difference:'role difference',mixed_roles:'mixed roles',outside:'outside caller layouts',unmatched:'no key match'};
const unique=list=>[...new Set(list.filter(Boolean))].sort();
function build(db,sites){
 const items=resolve(db,sites),keys=[],matches=[],titles=[],programs=new Map(db.prepare('SELECT id,name FROM program_names').all().map(x=>[x.id,x.name]));
 const labels={},lookup={},summary={};
 for(const x of items){
  const {program:p,rva,key,role,n,joined,site,status,layouts,world,models,assets,prior,hits,ref}=x;
  keys.push([p,rva,key,role,n,joined,site,status,layouts,world,models,assets,prior?1:0].map(String));
  const lines=[];
  for(const h of hits){
   const values=[h.id,h.evidence,h.role,String(h.n),h.stages.join(' '),h.model,h.asset,h.vehicle,h.label,h.layout_name,h.suffix||'',h.character,h.pedSet,h.candidate];
   matches.push([p,rva,key,...values]);lines.push(values);
  }
  const group=summary[status]??=[0,0];group[0]++;group[1]+=n;
  const names=unique(hits.map(y=>y.label)),stored=unique(hits.map(y=>y.model)),base=unique(hits.map(y=>y.vehicle));
  const preview=status==='role_difference'||!layouts?'':names.length?names.slice(0,3).join(' / '):'';
  const sameBase=role==='VEHICLE'&&models>1&&base.length===1&&hits.every(y=>y.vehicle);
  const name=programs.get(p)||'Unnamed script';
  const title=[name,role.toLowerCase().replaceAll('_',' '),n+' site'+(n===1?'':'s'),short[status],layouts>1?layouts+' layouts':'',
   preview,...unique(hits.map(y=>y.character?y.character+(y.candidate?' candidate '+y.candidate:''):'')),sameBase?'same base vehicle':'',stored.length<=3&&layouts?stored.join(' '):'',joined?joined+' branch joins':''].filter(Boolean).join(' / ');
  titles.push([ref,title]);
  labels[p]=name;lookup[ref]=[n,joined,status,world,lines,[],prior];
 }
 for(const [p,r,s,v,,k,,flow] of sites)if(k)lookup[p+'.'+v+'.'+k][5].push([r,s,flow]);
 const js='const lookupData='+JSON.stringify({labels,roles:Object.fromEntries(Object.entries(families).map(([k,v])=>[k,v[0]])),short,lookup}).replace(/</g,'\\u003c')+';\n';
 return {data:{lookup_sites:sites,lookup_keys:keys,lookup_matches:matches},titles,js,summary};
}

const read=name=>fs.readFileSync(local(name),'utf8').replaceAll('\r','');
const digest=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
const sourceHash='673e5253754a222ed0793db587ab2c466d326f96b20462c9249c3dc2a8d5a88f';
function validate(db,sites){
 assert.equal(digest(csv(tables.lookup_sites[1],sites)),sourceHash);
 const refs=new Map(db.prepare("SELECT rva,name FROM natives WHERE name LIKE 'VI_GET_SCRIPT_%BY_NAME'").all().map(x=>[x.rva,x.name]));
 assert.equal(refs.size,9);
 for(const [rva,[role]] of Object.entries(families))assert.equal(refs.get(rva),'VI_GET_SCRIPT_'+role+'_BY_NAME');
 let i=0;
 for(const r of db.prepare(query).iterate()){
  const [p,fn,s,v,at,key,idx,flow]=sites[i++];
  assert(p===r.program&&fn===r.routine&&s===r.site&&v===r.rva);
  assert.equal(families[v][2],r.argc);assert.equal(families[v][3],r.results);
  assert.equal(!!at,!!key);assert(['join','partial','listed'].includes(flow));
  if(key){assert(/^[0-9a-f]{8}$/.test(key));assert(hex(at)<hex(s));if(r.argc===1)assert.equal(hex(at)+6,hex(s));else assert(idx)}
 }
 assert.equal(i,226552);assert.equal(i,sites.length);
 assert.equal(sites.filter(x=>x[5]).length,213795);
 assert.equal(sites.filter(x=>x[5]&&x[7]==='join').length,174);
 const out=build(db,sites);
 assert.deepEqual(out.summary,{one_layout:[22626,112052],shared_key:[1951,5567],shared_model:[658,47503],persistent:[993,40998],character_variants:[3,28],unmatched:[215,465],outside:[533,534],role_difference:[51,67],model_variants:[101,6581]});
 assert.equal(out.titles.length,27131);assert.equal(out.data.lookup_matches.length,44600);
 assert.equal(out.titles.filter(x=>x[1].includes('same base vehicle')).length,2);
 const control=db.prepare("SELECT count(*) n FROM placed_presets WHERE layout=? AND entity=? AND preset=? AND model=?");
 // Match the decoded models against independent placement records, including repeated stages.
 const cars=new Set(db.prepare("SELECT DISTINCT layout,entity,preset,model FROM placed_presets").all().map(x=>Object.values(x).join('.')));
 const identities=new Set(db.prepare('SELECT DISTINCT layout,entity,model,asset,name FROM named_placements').all().map(x=>Object.values(x).join('.')));
 for(const [p,v,k,l,proof,type,n,stages,model,asset,vehicle,label] of out.data.lookup_matches){
  if(vehicle)assert(cars.has([l,k,model,vehicle].join('.')));
  else if(label)assert(identities.has([l,k,model,asset,label].join('.')));
 }
 const pcLinks=db.prepare("SELECT program,rva,entity,layout,character_id,ped_set,placement_count FROM persistent_links ORDER BY program,rva,entity,layout").all().map(Object.values);
 const matches=out.data.lookup_matches.filter(x=>x[5]==='persistent'&&x[4]!=='outside').map(x=>[...x.slice(0,4),x[14],x[15],x[6]]);
 assert.deepEqual(matches.sort(),pcLinks.sort());
 const example=out.data.lookup_matches.filter(r=>r[0]==='28497506'&&r[1]==='4467b80');
 assert.equal(example.length,24);
 for(const [,,key,id,,,,,preset,,model] of example)assert.equal(control.get(id,key,preset,model).n,5);
 return out;
}
function browser(js){
 const elements={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>elements[k]??=element()},location={hash:'#28497506.4467b80.3cc9ea0d'},window={};
 new Function('window','location','document',js+'\n'+read('Lookup-comparisons.js')+'\n'+read('Script-lookups.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(elements.detail.children);
 assert(details().includes('Pegassi Tempesta')&&details().includes('12 linked layouts'));
 elements.example.onclick();assert.equal(elements.count.textContent,'4 groups · 483 call sites');
 elements.list.children[3].onclick();assert(details().includes('Yankee'));
 elements.variants.onclick();assert.equal(elements.count.textContent,'101 groups · 6,581 call sites');
 elements.next.onclick();assert.equal(elements.page.textContent,'2 / 9');elements.prev.onclick();assert.equal(elements.page.textContent,'1 / 9');
 elements.role.value='4467b80';elements.role.onchange();assert.equal(elements.count.textContent,'31 groups · 1,518 call sites');
 elements.unknown.onclick();assert.equal(elements.count.textContent,'88 groups · 1,107 call sites');
 elements.base.onclick();assert.equal(elements.count.textContent,'2 groups · 200 call sites');
 elements.comparisons.onclick();assert.equal(elements.count.textContent,'43 groups · 66 call sites');
 location.hash='#4688e4a2.44676d0.313462c7';window.onhashchange();assert(details().includes('Stage-records.html#0ee85592.544.313462c7'));
 location.hash='#0b496285.4467430.072b3ff4';window.onhashchange();assert(details().includes('Persistent-characters.html#072b3ff4')&&details().includes('cdedbb76'));
 elements.characters.onclick();assert.equal(elements.count.textContent,'3 groups · 28 call sites');assert(details().includes('Persistent-characters.html#'));
 location.hash='#eb70469c.44674f0.4bdc9720';window.onhashchange();assert(details().includes('player_jason')&&details().includes('Persistent-characters.html#072b3ff4'));
 elements.differences.onclick();assert.equal(elements.count.textContent,'51 groups · 67 call sites');
 elements.clear.onclick();assert.equal(elements.count.textContent,'27,131 groups · 213,795 call sites');
 elements.q.value='0xda8c78d3 hopoutambush';elements.q.oninput();assert(details().includes('Gallivanter Baller')&&details().includes('Vapid Sandking XL'));
 elements.q.value='nothing_matches_this_lookup';elements.q.oninput();assert(!elements.detail.children.length&&elements.count.textContent.startsWith('No matches'));
 location.hash='#eb70469c.4467b80.8d74347d';window.onhashchange();assert(details().includes('outside the layouts')&&details().includes('Shifter'));
}
function verify(db,privateScan=false){
 const sites=db.prepare('SELECT * FROM lookup_sites ORDER BY rowid').all().map(Object.values);
 if(privateScan)assert.equal(digest(csv(tables.lookup_sites[1],scan(db))),sourceHash);
 const out=validate(db,sites);
 for(const [t,[name,head]] of Object.entries(tables)){
  const expected=csv(head,out.data[t]);assert.equal(read(name)===expected,true,t);
  if(t!=='lookup_sites')assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),out.data[t]);
 }
 const titles=db.prepare("SELECT ref,title FROM catalog WHERE kind='lookup' ORDER BY rowid").all().map(Object.values);
 assert.deepEqual(titles,out.titles);
 assert.equal(read('Lookup-data.js')===out.js,true);
 browser(out.js);
 console.log('Verified 226552 lookup calls, 27131 grouped keys, 44600 layout rows, program links and lookup filters.');
}
if(require.main===module){
 const db=new DatabaseSync(local('events.sqlite')),out=validate(db,scan(db));
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='lookup'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const existing=new Set(db.prepare('PRAGMA table_info('+t+')').all().map(r=>r.name));
   for(const field of fields)if(!existing.has(field))db.exec("ALTER TABLE "+t+" ADD COLUMN "+field+" TEXT NOT NULL DEFAULT ''");
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of out.data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,out.data[t].length,'Script lookups and layout comparisons. See Script-lookups.md.');
   fs.writeFileSync(local(name),csv(head,out.data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE INDEX IF NOT EXISTS lookup_site_key ON lookup_sites(program,rva,key_id);CREATE INDEX IF NOT EXISTS lookup_match_key ON lookup_matches(program,rva,key_id)');
  const add=db.prepare("INSERT INTO catalog VALUES('lookup',?,?)");for(const row of out.titles)add.run(...row);
  fs.writeFileSync(local('Lookup-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
