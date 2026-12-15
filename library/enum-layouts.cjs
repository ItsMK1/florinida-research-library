// Compare the ordered script value lists with their linked layout records.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');


const tables={
 enum_layout_hits:['Enum-layout-hits.csv','program local_index position key_id layout roles evidence lookup_rvas control_layouts'],
 enum_layout_controls:['Enum-layout-controls.csv','program linked_layout comparison_layout'],
 enum_layout_totals:['Enum-layout-totals.csv','program local_index positions linked_only both comparison_only neither']
};
function csv(t,rows){return tables[t][1].replaceAll(' ',',')+'\n'+rows.map(row=>row.join(',')).join('\n')+'\n'}
function derive(db){
const q=s=>db.prepare(s).all();
const names=new Map(q("select id,name from program_names").map(x=>[x.id,x.name]));
const lists=q("select program,local_index,field108,values_hex from script_enum_lists where width='4' and count<>'0' order by program,cast(local_index as integer)").map(x=>({id:x.program,i:x.local_index,ref:x.program+'.'+x.local_index,bits:x.field108.slice(-4),vals:x.values_hex.split(' ')}));
const keys=q('select * from lookup_keys order by program,rva,key_id');
const keyIndex=Object.groupBy(keys,x=>x.program+'.'+x.key_id);
const pairs=Object.groupBy(q("select * from layout_pairs order by program,layout"),x=>x.program);
const layouts=new Map(), all=new Set();
for(const {id,metadata} of db.prepare("select id,metadata from layouts").iterate()){
 const x=JSON.parse(metadata),m=new Map();
 for(const k of ['stage_hashes','group_hashes','peds','vehicles','objects','waypoints','volumes','spheres']){
  for(const r of x[k]||[]){const v=typeof r==='string'?r:r.entity_hash;if(!v)continue;
    if(!m.has(v))m.set(v,new Set());m.get(v).add(k);
    all.add(v);
  }
 }
 layouts.set(id,m);
}
const ordered=[...layouts.keys()].sort(),next=new Map(ordered.map((x,i)=>[x,ordered[(i+1)%ordered.length]]));
const alternatives=new Map(),controls=[];
for(const id of Object.keys(pairs).sort()){
 const g=pairs[id],seen=new Set(g.map(x=>x.layout));const result=[];
 assert(2*seen.size<=ordered.length&&seen.size===g.length);
 for(let {layout} of g){assert(next.has(layout));let c=next.get(layout);while(seen.has(c))c=next.get(c);seen.add(c);result.push(c);controls.push([id,layout,c])}
 alternatives.set(id,result);
}
const summary=[0,0,0,0],items=[],catalog=[],hits=[],totals=[];
for(const {id,i,ref,bits,vals} of lists){
 const linked=pairs[id],alt=alternatives.get(id);if(!alt)continue;
 const positions=[],counts=[0,0,0,0],flags=new Set(),titles=new Set();
 if(!names.has(id))flags.add('unnamed');
 for(const [j,key] of vals.entries()){
  const links=all.has(key)?linked.filter(p=>layouts.get(p.layout).has(key)):[];
  const cmp=all.has(key)?alt.filter(c=>layouts.get(c).has(key)):[];
  const cls=links.length?(cmp.length?1:0):(cmp.length?2:3);counts[cls]++;summary[cls]++;
  if(!links.length)continue;
  const lookups=(keyIndex[id+'.'+key]||[]).map(x=>[x.rva,x.lookup,x.calls]);
  flags.add(lookups.length?'lookup':'unseen');if(cmp.length)flags.add('control');if(links.length>1)flags.add('multiple');
  const joined=[];
  for(const p of links){
   const roles=[...layouts.get(p.layout).get(key)].sort();
   hits.push([id,i,j,key,p.layout,roles.join(' '),p.evidence,lookups.map(x=>x[0]).join(' '),cmp.join(' ')].map(String));
   joined.push([p.layout,p.layout_name,p.suffix,p.evidence,roles]);
   if(p.layout_name)titles.add(p.layout_name);
  }
  positions.push([j,key,joined,lookups,cmp]);
 }
 totals.push([id,i,vals.length,...counts].map(String));if(!positions.length)continue;
 if(vals.length===positions.length)flags.add('full');
 const name=names.get(id)||'Unnamed';
 items.push([ref,name,bits,vals.length,[...flags],positions]);
 catalog.push([ref,[name,ref,positions.length+'/'+vals.length+' linked',...flags,...[...titles].slice(0,2)].join(' ')]);
}
assert.deepEqual(summary,[39719,562,18,482203]);
const pilot=items.find(x=>x[0]==='eb70469c.55')[5];
assert.equal(pilot.length,39);
assert(pilot.every(p=>p[2].length===1&&p[2][0][0]==='ca1dae2d'&&p[2][0][4].join(' ')==='volumes'&&!p[4].length));
assert.equal(pilot.filter(p=>p[3].length).length,12);
assert.equal(pilot.flatMap(p=>p[3]).reduce((s,r)=>s+Number(r[2]),0),27);
const data={enum_layout_hits:hits,enum_layout_controls:controls,enum_layout_totals:totals};
return {items,catalog,data,summary,js:'window.enumLayouts='+JSON.stringify(items)+';\n'};
}
function replay(db){
 const q=s=>db.prepare(s).all();
 const keys91=new Set(q("select values_hex from script_enum_lists where program='eb70469c' and local_index='55'")[0].values_hex.split(' '));
const sites91=q("select * from lookup_sites where program='eb70469c'").filter(x=>keys91.has(x.key_id));
const lines91=new Map([...read('../Lab/bench/all-routines/script_code/eb70469c.txt').matchAll(/^ +([0-9a-f]+) +[0-9a-f]{3} +[0-9a-f]+ +([^\r\n]+)/gm)].map(x=>[x[1],x[2]]));

 assert.equal(sites91.length,27);assert.equal(new Set(sites91.map(r=>r.key_id)).size,12);
 for(const r of sites91){
  assert.equal(lines91.get(r.literal_site),'const.u32 0x'+parseInt(r.key_id,16).toString(16));
  assert(lines91.get(r.site).startsWith('native 0x'+r.rva+' '));
 }
}

function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#eb70469c.55'},window={};
 new Function('window','location','document',js+'\n'+read('Enum-layouts.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('39 of 39 positions matched')&&details().includes('bankheistsetuppolicedistraction')&&details().includes('Script-lookups.html#eb70469c.4466560.07fc59a4'));
 const pick=els.info.children.find(x=>x.className==='tabs').children[0];
 pick.value='none';pick.onchange();assert(details().includes('27 shown')&&!details().includes('Script-lookups.html#'));
 pick.value='calls';pick.onchange();assert(details().includes('12 shown'));
 els.locations.onclick();assert(details().includes('3f8f75da')&&details().includes('_location0')&&details().includes('_location11'));
 els.shared.onclick();assert(details().includes('Comparison match')&&details().includes('27eb33d7'));
 els.object.onclick();assert(details().includes('PROP · 7 calls'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',5825],['lookup',3559],['unseen',3823],['full',5597],['multiple',1061],['control',353],['unnamed',40]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='eb70469c.55 07fc59a4';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 enum_layout_hits:'778350d270df993c433f45673e9b2d679663e1bff408b3c8e9f64fc8dc1b3312',
 enum_layout_controls:'3204b02923dad32b7fa8f09b3a713d4a1d5e2117bbe2e0853da70c354d3ecfe5',
 enum_layout_totals:'f94a27ccb6567a1a964395432c0caa4dd4a6a043f64724b2f699915de02cf045'};
function verify(db,privateScan=false){
 if(privateScan)replay(db);
 const out=derive(db);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='enumlayout' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Enum-layout-data.js')===out.js);browser(out.js);
 console.log('Verified 40,281 matching enum positions, 69,233 layout links and 2,597 comparisons.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='enumlayout'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Enum layout matches. See Enum-layouts.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS enum_layout_hits_key ON enum_layout_hits(program,local_index,position,layout);CREATE UNIQUE INDEX IF NOT EXISTS enum_layout_controls_key ON enum_layout_controls(program,linked_layout);CREATE UNIQUE INDEX IF NOT EXISTS enum_layout_totals_key ON enum_layout_totals(program,local_index)');
  const add=db.prepare("INSERT INTO catalog VALUES('enumlayout',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Enum-layout-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
