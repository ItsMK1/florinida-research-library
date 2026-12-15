// Derived vehicle locations and nearest route endpoints. The full source replay stays local.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 route_vehicles:['Route-vehicles.csv','layout ordinal stage entity model x y z'],
 route_switches:['Route-switches.csv','program case_number layout literal_site return_site route_key recorded'],
 route_neighbors:['Route-neighbors.csv','route_id endpoint scope layout ordinal distance'],
 route_distances:['Route-distances.csv','route_id endpoint program evidence closest_layout closest_ordinal distance closest_ties linked_layout linked_ordinal linked_distance linked_ties other_layout other_ordinal other_distance other_ties']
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
function replay(q,decode){
 const vehicles=[];
 for(const {hash,layout,raw_sha256} of q("SELECT * FROM layout_files ORDER BY layout")){
  const bytes=fs.readFileSync(file('../Lab/bench/metadata71/story000_script.rpf/0f31641f422ecb7c.rpf/'+hash+'.zmt'));
  assert.equal(sha(bytes),raw_sha256);
  const m=decode(bytes,0);assert.equal(m.name_hash,layout);
  for(const [i,r] of m.vehicles.entries())vehicles.push([layout,String(i),r.stage_hash,r.entity_hash,r.model_hash,...r.position.map(String)]);
 }
 const p='28497506',root=file('../Lab/bench/label-audit');
 const [,key,sum]=read('Native-program-checks.csv').trim().split('\n').map(l=>l.split(',')).find(t=>t[0]===p);
 const b=fs.readFileSync(path.join(root,fs.readdirSync(root,{recursive:true}).find(f=>f.endsWith(key+'.zscript'))));
 assert.equal(sha(b),sum);
 const listing=read('../Lab/bench/all-routines/script_code/'+p+'.txt');
 const instr=new Map([...listing.matchAll(/^ +([0-9a-f]+) +[0-9a-f]{3} ([^\r\n]*)/gm)].map(x=>[parseInt(x[1],16),x[2].slice(32).trim()]));
 const a=Number(b.readBigUInt64LE(240)-0x50000000n);
 const hex=(n,w=6)=>n.toString(16).padStart(w,'0');
 const cases=[0x5bf1,0xa265].map(addr=>{
  const t=instr.get(addr);assert(t.startsWith('switch count=12 '));
  const off=parseInt(t.match(/data\+0x([a-f0-9]+)/)[1],16);
  const visible=t.split('[')[1].match(/0x[a-f0-9]+/g);
  return Array.from({length:12},(_,i)=>{
   const pc=addr+2+b.readInt32LE(a+off+i*4);
   if(i<visible.length)assert.equal(pc,parseInt(visible[i],16));
   assert.equal(instr.get(pc+6),'initobj.stk slots=1 args=2');
   assert.equal(instr.get(pc+10),'stptr.u32 +0x0');
   return [hex(pc),hex(parseInt(instr.get(pc).match(/^const\.u32 0x([0-9a-f]+)$/)[1],16),8)];
  });
 });
 const layouts=new Map(q("select layout,suffix from layout_pairs where program='28497506'").map(x=>[x.suffix,x.layout]));
 const known=new Set(q('select route_id from waypoint_routes').map(x=>x.route_id));
 const switches=cases[0].map(([pc,k],i)=>{
  assert.equal(k,cases[1][i][1]);return [p,String(i),layouts.get('_location'+i),pc,cases[1][i][0],k,known.has(k)?'yes':'no'];
 });
 return [vehicles,switches];
}
function distances(q,vehicles,switches){
 const ordered=q('select route_id, start_x,start_y,start_z,end_x,end_y,end_z from waypoint_routes order by route_id');
 const links=new Map(q(pairSQL).map(x=>[x.route_id,x]));
 assert.equal(links.size,1890);
 const linked=Object.groupBy(q("select program,layout from layout_pairs order by program,layout"),x=>x.program);
 const all=Object.entries(Object.groupBy(vehicles,v=>v[0])).map(([layout,vs])=>({layout,points:vs.map(v=>[v[1],+v[5],+v[6],+v[7]])}));
 const result=[],neighbors=[];
 function add(best,d,id,idx){
  if(d<best.d){best.d=d;best.layout=id;best.idx=idx;best.n=1;best.rows=[[id,idx]]}
  else if(d===best.d){best.n++;best.rows.push([id,idx])}
 }
 function fields(o){return o.n?[o.layout,o.idx,Math.sqrt(o.d).toFixed(4),String(o.n)]:['','','','0']}
 for(const r of ordered){
  const id=r.route_id,hit=links.get(id),program=hit?.program||'',evidence=hit?.evidence||'';
  const selected=new Set((linked[program]||[]).map(x=>x.layout));
  const start=[r.start_x,r.start_y,r.start_z],end=[r.end_x,r.end_y,r.end_z];
  for(const [endpoint,[x,y,z]] of [['start',start],['end',end]]){
   const global={d:Infinity},match={d:Infinity},other={d:Infinity};
   for(const {layout,points} of all){
    const side=selected.has(layout)?match:other;
    for(let i=0;i<points.length;i++){
     const v=points[i],d=(x-v[1])**2+(y-v[2])**2+(z-v[3])**2;
     if(d<=global.d)add(global,d,layout,v[0]);
     if(hit&&d<=side.d)add(side,d,layout,v[0]);
    }
   }
   for(const [scope,v] of [['all',global],['linked',match],['other',other]]){
    if(v.n)for(const [layout,ord] of v.rows)neighbors.push([id,endpoint,scope,layout,ord,Math.sqrt(v.d).toFixed(4)]);
   }
   result.push([id,endpoint,program,evidence,...fields(global),...fields(match),...fields(other)]);
  }
 }
 return [result,neighbors];
}
function derive(db,privateScan=false,decoder){
 const q=s=>db.prepare(s).all(),load=t=>read(tables[t][0]).trim().split('\n').slice(1).map(l=>l.split(','));
 const [vehicles,switches]=privateScan?replay(q,decoder||require('./scan-story-layouts.cjs').decode):[load('route_vehicles'),load('route_switches')];
 const positions=new Map(vehicles.map(v=>[v[0]+'.'+v[1],v]));
 assert.equal(positions.size,28124);
 const original=q("SELECT layout,entity,model FROM placements WHERE kind='vehicles'").map(r=>[r.layout,r.entity,r.model].join('.')).sort();
 assert.deepEqual(vehicles.map(v=>[v[0],v[3],v[4]].join('.')).sort(),original);
 assert(vehicles.every(v=>v.slice(5).every(x=>x!==''&&Number.isFinite(+x))));
 const routes=new Map(q('SELECT r.route_id,coalesce(r.name,n.name) label,r.nodes FROM waypoint_routes r LEFT JOIN waypoint_names n USING(route_id)').map(x=>[x.route_id,x]));
 const programs=new Map(q('SELECT id,name FROM program_names').map(x=>[x.id,x.name]));
 const choices=new Map(q("select * from waypoint_choices where program='28497506'").map(x=>[x.route_id,x]));
 assert.equal(switches.length,12);
 const branch=new Map();
 for(const [i,[p,c,l,a,b,k,recorded]] of switches.entries()){
  assert.equal(p,'28497506');assert.equal(c,String(i));
  assert.equal(db.prepare('select suffix from layout_pairs where program=? and layout=?').get(p,l).suffix,'_location'+i);
  if(i===0){
   assert.deepEqual([a,b,k,recorded],['005c01','00a275','4d009530','no']);
   assert(!routes.has(k));continue;
  }
  const r=choices.get(k);
  assert(r&&r.literal_site===a&&r.return_literal_site===b&&recorded==='yes'&&routes.has(k));
  branch.set(k,[c,l,a,b]);choices.delete(k);
 }
 assert.equal(choices.size,0);
 const [results,neighbors]=distances(q,vehicles,switches);
 const data={route_vehicles:vehicles,route_switches:switches,route_distances:results,route_neighbors:neighbors};
 const members=Object.groupBy(neighbors,x=>x.slice(0,3).join('.'));
 const cards=[],catalog=[];
 for(let i=0;i<results.length;i+=2){
  const a=results[i],b=results[i+1],[id,,p,ev]=a,info=routes.get(id),br=branch.get(id);
  assert.equal(b[0],id);assert.equal(b[2],p);
  const tags=[];
  if(br){
   assert.equal(a[4],br[1]);assert.equal(a[8],br[1]);assert(+a[6]<+a[14]);
   for(const row of members[id+'.start.all']){
    const v=positions.get(row[3]+'.'+row[4]);
    assert.deepEqual([v[0],v[3],v[4]],[br[1],'3cc9ea0d','16e031c4']);
   }
   tags.push('numbered');
  }
  if(!p)tags.push('unlinked');
  else if(!a[8])tags.push('no_vehicle');
  else {
   tags.push('compared');
   for(const row of [a,b])tags.push(row[1]+(+row[10]<+row[14]?'_linked':+row[10]>+row[14]?'_other':'_equal'));
  }
  if(+a[7]>1||+b[7]>1)tags.push('ties');
  const ends=[a,b].map(r=>{
   const list=[];
   for(const part of p?['linked','other']:['all']){
    const m=members[id+'.'+r[1]+'.'+part]||[];
    if(!m.length)continue;
    const points=m.map(x=>positions.get(x[3]+'.'+x[4]).slice(0,5));
    list.push([part,m[0][5],points]);
   }
   return [r[1],r[6],r[7],list];
  });
  const title=info.label||id,label=programs.get(p)||p;
  const code=br?'_location'+br[0]:'';
  cards.push([id,title,p,label,tags,ev,br||[],ends,code]);
  catalog.push([id,[title===id?'Route':title,p,label===p?'':label,code,...tags,'start',a[4],a[6],'end',b[4],b[6]].filter(Boolean).join(' ')]);
 }
 cards.sort((a,b)=>Number(b[4].includes('numbered'))-Number(a[4].includes('numbered'))||Number(a[6][0]||0)-Number(b[6][0]||0));
 const js='window.routeDistances='+JSON.stringify(cards)+';\n';
 return {data,catalog,cards,js};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#69e06f3d'},window={};
 new Function('window','location','document',js+'\n'+read('Route-endpoints.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('005c14')&&details().includes('4.0359')&&details().includes('98f3f2f0'));
 els.second.onclick();assert(details().includes('8.5321')&&details().includes('4.2223'));
 els.third.onclick();assert(details().includes('1.1401')&&details().includes('a8d81ada'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',3855],['numbered',11],['start_linked',1369],['start_other',429],['start_equal',25],['end_linked',1196],['end_other',606],['end_equal',21],['ties',2675],['no_vehicle',67],['unlinked',1965]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='28497506 69e06f3d';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 route_vehicles:'7a1fd0374e542a3574665f3b5c64003da796d0a327087101b6ba1a0a4a0cbfb5',
 route_switches:'2b18e183414c9a4661a22a84fcb9076e1966f4ed3473c9986981ddef5fb65307',
 route_distances:'227e99d917a015f709ca20e0a5224542021cd70aceac55ecc6d62893b22e2e20',
 route_neighbors:'832ef5cee9465d4d74e0104f549671ce126095b48af2a6ebefe9790364146cbc'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='routeendpoint' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Route-distance-data.js')===out.js);browser(out.js);
 console.log('Verified 7,710 route endpoints, 28,124 vehicle placements, 43,461 nearest records and 12 switch cases.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='routeendpoint'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Route endpoints. See Route-endpoints.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({route_vehicles:'layout,ordinal',route_switches:'program,case_number',route_distances:'route_id,endpoint',route_neighbors:'route_id,endpoint,scope,layout,ordinal'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('routeendpoint',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Route-distance-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
