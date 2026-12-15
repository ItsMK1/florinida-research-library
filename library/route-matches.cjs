// Route IDs outside the five waypoint evidence tables. Source replay stays local.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 route_literals:['Route-literals.csv','route_id program routine site next_site next_instruction'],
 route_members:['Route-members.csv','route_id program local_index position matches members type_hash']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
const pairSQL=`SELECT program,route_id,group_concat(kind,' ') AS evidence FROM (
 SELECT DISTINCT program,route_id,'call' kind FROM waypoint_calls WHERE route_id IS NOT NULL
 UNION SELECT program,route_id,'choice' FROM waypoint_choices
 UNION SELECT program,route_id,'path' FROM waypoint_paths
 UNION SELECT program,route_id,'extension' FROM waypoint_extensions
 UNION SELECT program,route_id,'selector' FROM waypoint_selectors
 ORDER BY 1,2,3
) GROUP BY program,route_id ORDER BY program,route_id`;

function replay(q,unlinked){
 const root=file('../Lab/bench/label-audit'),paths=new Map(fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.zscript')).map(f=>[path.basename(f,'.zscript'),f]));
 const entries=read('Native-program-checks.csv').trim().split('\n').slice(1).map(l=>l.split(','));
 const ids=new Set(q('SELECT id FROM programs').map(x=>x.id)),pairs=Array.from({length:4},()=>[new Map(),new Map()]);
 const rows=[];let word,n=0;
 for(const [p,key,sum] of entries){
  assert(ids.delete(p));const b=fs.readFileSync(path.join(root,paths.get(key)));assert.equal(sha(b),sum);
  const start=Number(b.readBigUInt64LE(232)-0x50000000n),end=start+b.readUInt32LE(248);
  assert(start>=0&&end<=b.length);
  const raw=read('../Lab/bench/all-routines/script_code/'+p+'.txt');let routine;
  for(const m of raw.matchAll(/^function 0x([0-9a-f]+)|^ +([0-9a-f]+) +02e ([0-9a-f]{8}) +const\.u32 0x([0-9a-f]+)$/gm)){
   if(m[1]){routine=m[1];continue}
   const buf=Buffer.from(m[3],'hex'),id=m[4].padStart(8,'0'),at=start+parseInt(m[2],16);
   assert.equal(buf.readUInt32LE(),parseInt(id,16));assert(at+6<=end);
   word??=b.readUInt16LE(at);assert.equal(b.readUInt16LE(at),word);
   for(let i=0;i<4;i++){
    const [f,r]=pairs[i],a=b[at+i+2],v=buf[i];
    if(!f.has(a)){assert(!r.has(v));f.set(a,v);r.set(v,a)}
    assert.equal(f.get(a),v);
   }
   n++;
   if(!unlinked.has(id))continue;
   const line=raw.slice(m.index+m[0].length+1,m.index+m[0].length+160).split('\n')[0];
   const next=line.trim().split(' ')[0],op=line.slice(46).trim();
   assert.equal(parseInt(next,16),at-start+6);assert(op&&!op.includes(','));
   rows.push([id,p,routine,m[2],next,op]);
  }
 }
 assert.equal(n,1554728);assert.equal(ids.size,0);assert.equal(rows.length,415);
 console.log('Checked',n,'scalar constants in',entries.length,'programs.');
 return rows.sort((a,b)=>a.join(' ')<b.join(' ')?-1:1);
}
function derive(db,privateScan=false){
 const q=s=>db.prepare(s).all();
 const routes=new Map(q('SELECT r.route_id,coalesce(r.name,n.name) label,r.nodes FROM waypoint_routes r LEFT JOIN waypoint_names n USING(route_id)').map(x=>[x.route_id,x]));
 const programs=new Map(q('SELECT id,name FROM program_names').map(x=>[x.id,x.name]));
 const rest=new Set(routes.keys());for(const row of q(pairSQL))rest.delete(row.route_id);
 assert.equal(rest.size,1965);
 const rows=privateScan?replay(q,rest):read('Route-literals.csv').trim().split('\n').slice(1).map(l=>l.split(','));
 const enums=[];
 for(const {program:p,local_index:j,count:n,values_hex,joaat} of q('SELECT e.*,t.joaat FROM script_enum_lists e JOIN script_types t ON e.program=t.program AND e.local_index=t.local_index ORDER BY e.program,t.local_index')){
  const values=values_hex.split(' '),matching=values.filter(x=>routes.has(x)).length;
  if(matching)assert.equal(values.length,+n);
  values.forEach((x,i)=>{if(rest.has(x))enums.push([x,p,j,String(i),String(matching),n,joaat])});
 }
 const byId=Object.groupBy(rows,x=>x[0]),byEnum=Object.groupBy(enums,x=>x[0]);
 const ids=[...new Set([...Object.keys(byId),...Object.keys(byEnum)])].sort();
 assert.deepEqual([rows.length,Object.keys(byId).length,enums.length,Object.keys(byEnum).length,ids.length],[415,246,117,103,258]);
 const calls=new Map();
 for(const {program:p,routine:r,site:s,rva:v,hash:h} of q("SELECT c.program,c.routine,c.site,c.rva,n.hash FROM routine_calls c JOIN native_path_totals n USING(rva) WHERE n.status='review' ORDER BY c.program,c.site")){
  const key=p+'.'+r;(calls.get(key)??calls.set(key,[]).get(key)).push([p,r,s,v,h]);
 }
 const models=new Map(q('SELECT model,make,label,asset FROM vehicle_names JOIN waypoint_routes ON route_id=model AND file_hash=asset').map(t=>[t.model,t.make+' '+t.label+' / '+t.asset]));
 assert.equal(models.size,2);
 const cards=[],catalog=[];
 for(const id of ids){
  assert(rest.has(id));const code=byId[id]||[],list=byEnum[id]||[];
  const ps=[...new Set([...code,...list].map(x=>x[1]))].sort().map(p=>[p,programs.get(p)||p]);
  const tags=[code.length?(list.length?'both':'code'):'enum'];
  if(list.some(x=>x[4]===x[5]))tags.push('full');
  if(list.some(x=>+x[4]*2<+x[5]))tags.push('sparse');
  const same=new Set(list.map(x=>x[1]));
  if(code.some(x=>same.has(x[1])))tags.push('same');
  const review=[...new Set(code.map(x=>x[1]+'.'+x[2]))].flatMap(k=>calls.get(k)||[]);
  if(review.length)tags.push('review');
  for(const [,p,r,s,next,op] of code){
   assert.equal(parseInt(next,16),parseInt(s,16)+6);
   const type=op.split(' ')[0].split('.')[0];
   if(!tags.includes(type))tags.push(type);
  }
  const title=routes.get(id).label||id;
  if(models.has(id))tags.push('model');
  cards.push([id,title,ps,code,tags,list,review,models.get(id)||'']);
  catalog.push([id,[title===id?'Recording':title,...new Set(ps.flat()),...tags,...new Set(review.map(x=>x[3]))].join(' ')]);
 }
 const js='window.routeClues='+JSON.stringify(cards)+';\n';
 return {cards,js,catalog,data:{route_literals:rows,route_members:enums}};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#009ee2da'},window={};
 new Function('window','location','document',js+'\n'+read('Route-matches.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('32 / 32')&&details().includes('00336e'));
 els.second.onclick();assert(details().includes('48 / 48')&&details().includes('ENUM ONLY'));
 els.third.onclick();assert(details().includes('Bravado Bison')&&details().includes('Disputed calls'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',258],['code',155],['enum',12],['both',91],['same',90],['sparse',5],['full',87],['model',2],['br',26],['ret',19],['review',1]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='gangcarfollow 009ee2da';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 route_literals:'6515d1fa63105e9a74886e7de1f466a934f8548cd2ec7715f1ec87079572abf9',
 route_members:'7c380d752c9bedbbc0a5ea294393b2fbe198a5cd9df2d5df73e8a55fd090675d'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='routematch' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Route-match-data.js')===out.js);browser(out.js);
 console.log('Verified 415 constant sites and 117 enum positions across 258 route IDs.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='routematch'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Route ID matches. See Route-matches.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({route_literals:'program,site',route_members:'program,local_index,position'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('routematch',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Route-match-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
