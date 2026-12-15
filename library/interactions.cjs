const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {scan,joaat,roles,control,sources,types}=require('./scan-interactions.cjs');
const file=f=>path.join(__dirname,f),read=f=>fs.readFileSync(file(f),'utf8');
const heads={
 keys:'kind input_id file_hash word evidence',
 edges:'from_kind from_id to_kind to_id preset_id',
 provenance:'file_hash xml_sha256',
 calls:'program routine site rva kind input_id query_site',
 guards:'program routine site rva unregister_site skip_target owner field_offset prior_guard',
 setups:'program routine group_site action_site group_offset action_offset input_id'
};
const csvName=k=>'Interaction-'+k+'.csv';
function csv(k,rows){
 const head=heads[k].split(' ');
 return [head,...rows].map(row=>{assert.equal(row.length,head.length);assert(row.every(s=>typeof s==='string'&&!/[,\r\n]/.test(s)));return row.join(',')}).join('\r\n')+'\r\n';
}
const note='Across ten scripts 64 adjacent pairs check separate inputs before proposed option and group removal. Of 47 direct transfers 17 use IDs linked to player action metadata. The exact predicate is unresolved';
function check(db,{keys,edges,calls,guards,setups,provenance}){
 const all=new Map(),names=new Map(db.prepare('SELECT id,name FROM program_names').all().map(x=>[x.id,x.name]));
 const by=new Map();
 assert.deepEqual(provenance.map(x=>x[0]),sources);
 for(const [src,digest] of provenance)assert(/^[a-f0-9]{64}$/.test(digest));
 for(const [kind,id,src,word,state] of keys){
  assert(types.includes(kind)&&/^[a-f0-9]{8}$/.test(id));
  assert.equal(src,sources[types.indexOf(kind)>4?3:types.indexOf(kind)]);
  if(word){assert.equal(kind,'verb');assert.equal(joaat(word),id);assert(['prompt_match','hash_candidate'].includes(state))}
  else assert(!state);
  assert(!all.has(id));
  all.set(id,{kind,word,state,links:[],uses:[],programs:new Set(),query:0});
 }
 const n=(rows,fn)=>rows.filter(fn).length;
 assert.deepEqual(types.map(t=>n(keys,x=>x[0]===t)),[29,709,173,41,20,50,31]);
 assert.deepEqual(['prompt_match','hash_candidate'].map(t=>n(keys,x=>x[4]===t)),[19,3]);
 for(const [f,a,t,b,preset] of edges){
  const item=all.get(a);assert.equal(item.kind,f);
  assert(/^[a-f0-9]{8}$/.test(b));
  if(['text_key','unmatched_text_field'].includes(t)){
   assert(['action','option'].includes(f));item.links.push((t==='text_key'?'text key ':'unmatched text field ')+b);continue;
  }
  const target=all.get(b);assert.equal(target.kind,t);
  if(preset){assert.equal(f,'verb');assert.equal(t,'option');assert.equal(all.get(preset).kind,'preset');assert(edges.some(r=>r[1]===preset&&r[3]===a))}
  const label=x=>x.word?' '+x.word+(x.state==='hash_candidate'?'?':''):'';
  item.links.push(t+' '+b+label(target)+(preset?' via '+preset:''));
  target.links.push(f+' '+a+label(item)+(preset?' via '+preset:''));
 }
 assert.deepEqual(['text_key','unmatched_text_field','verb','option','group_modifier','group','action','modifier'].map(t=>n(edges,x=>x[2]===t)),[320,67,62,62,16,25,17,79]);
 const scope=[...Object.keys(roles),...Object.keys(control),...Object.values(control),'4504dd0'];
 const ix=new Map(db.prepare('SELECT program,routine,site,rva,argc,results FROM routine_calls WHERE rva IN ('+scope.map(()=>'?').join(',')+')').all(...scope).map(x=>[x.program+'/'+x.site,x]));
 function at(p,r,s,v){const row=ix.get(p+'/'+s);assert(row&&row.routine===r&&row.rva===v,p+' '+r+' '+s+' '+v);return row}
 const seen=new Set(),refs=new Map();
 const original=read('Native-input-sites.csv').trim().split(/\r?\n/).slice(1).map(x=>x.split(','));
 for(const [p,r,s,v,from,src] of original)if(v==='4503000'&&from)refs.set(p+'/'+src,s);
 assert.equal(refs.size,47);
 for(const [p,r,s,v,kind,id,q] of calls){
  assert.equal(roles[v],kind);assert.equal(at(p,r,s,v).argc,2);
  assert(!seen.has(p+'/'+s));seen.add(p+'/'+s);
  if(q){assert.equal(at(p,r,q,'4503000').argc,1);assert.equal(refs.get(p+'/'+s),q);refs.delete(p+'/'+s)}
  if(!id)continue;
  const item=all.get(id);assert.equal(item.kind,kind);
  item.uses.push(v);item.programs.add(p);if(q)item.query++;
 }
 assert.equal(refs.size,0);
 assert.equal(calls.length,[...ix.values()].filter(x=>roles[x.rva]).length);
 assert.deepEqual([calls.length,n(calls,x=>x[5]),n(calls,x=>x[5]&&x[6]),new Set(calls.filter(x=>x[5]).map(x=>x[5])).size],[18366,17812,17,332]);
 for(const [p,r,g,a,x,y,id] of setups){
  at(p,r,g,'4504dd0');at(p,r,a,'44fbfc0');assert(x&&y&&x!==y);
  assert(calls.some(c=>c[0]===p&&c[2]===a&&c[5]===id));
 }
 const paired=[],matched=[],pairs=new Set();
 for(const guard of guards){
  const [p,r,s,v,u,j,owner,field,prev]=guard;
  assert.equal(at(p,r,s,v).results,1);assert.equal(at(p,r,u,control[v]).results,0);
  assert(parseInt(s,16)<parseInt(u,16)&&parseInt(u,16)<parseInt(j,16));
  assert(!by.has(p+'/'+s));by.set(p+'/'+s,guard);
  if(!prev)continue;
  const before=by.get(p+'/'+prev);assert(before&&before[1]===r&&before[3]!==v&&parseInt(before[5],16)<parseInt(s,16));
  const [a,g]=v==='4503000'?[guard,before]:[before,guard];
  paired.push(p);pairs.add(p);
  if(a[6]!=='first_argument'||g[6]!==a[6])continue;
  for(const t of setups.filter(t=>t[0]===p&&t[4]===g[7]&&t[5]===a[7])){
   matched.push([p,r,a[2],g[2],t[1],t[3],t[6]]);
   all.get(t[6]).links.push('offset lead '+p+' '+r+' site '+a[2]);
  }
 }
 assert.deepEqual([guards.length,n(guards,x=>x[3]==='4503000'),paired.length,pairs.size,n(paired,x=>x==='eb70469c'),setups.length,matched.length,n(matched,x=>x[0]==='eb70469c')],[647,295,64,10,17,12,7,7]);
 const titles=[];
 for(const [id,x] of all){
  const word=x.state==='hash_candidate'?' / unverified hash candidate '+x.word:x.word?' / prompt match '+x.word:'';
  const info=x.uses.length?' / '+x.uses.length+(x.uses.length===1?' call in ':' calls in ')+x.programs.size+(x.programs.size===1?' script / ':' scripts / ')+[...new Set(x.uses)].join(' '):' / no literal link in five native functions surveyed';
  const hint=x.query?' / '+x.query+(x.query===1?' transfer':' transfers')+' to bf3072e0cffae89e':'';
  titles.push([id,'Player '+x.kind.replaceAll('_',' ')+word+info+hint+(x.links.length?' / '+[...new Set(x.links)].join(' · '):'')+(x.programs.size?' / '+[...x.programs].map(p=>p+(names.has(p)?' '+names.get(p):'')).join(' '):'')]);
 }
 return titles.sort(([a],[b])=>a.localeCompare(b));
}
function verify(db,local=false){
 const data={},fresh=local?scan(db):null;
 for(const k of Object.keys(heads)){
  data[k]=db.prepare('SELECT * FROM interaction_'+k+' ORDER BY rowid').all().map(Object.values);
  assert.equal(csv(k,data[k]),read(csvName(k)));
  if(fresh)assert.deepEqual(data[k],fresh[k]);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='interaction' ORDER BY ref").all().map(Object.values),check(db,data));
 console.log('Checked 1053 player action records, 17812 literal links, 47 transfers and 64 paired checks.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),data=scan(db),titles=check(db,data);
 db.exec("BEGIN; DELETE FROM catalog WHERE kind='interaction'");
 for(const [k,fields] of Object.entries(heads)){
  const cols=fields.split(' '),tbl='interaction_'+k;
  db.exec('CREATE TABLE IF NOT EXISTS '+tbl+'('+cols.map(c=>c+' TEXT NOT NULL').join(',')+'); DELETE FROM '+tbl);
  const put=db.prepare('INSERT INTO '+tbl+' VALUES('+cols.map(()=>'?').join(',')+')');
  for(const row of data[k])put.run(...row);
  fs.writeFileSync(file(csvName(k)),csv(k,data[k]));
 }
 const put=db.prepare("INSERT INTO catalog VALUES('interaction',?,?)");
 for(const row of titles)put.run(...row);
 verify(db);db.exec('COMMIT');db.close();
}
module.exports={verify,note};
