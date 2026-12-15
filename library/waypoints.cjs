// Metadata from local ViceRPF XML conversions. Original archives are read-only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),crypto=require('node:crypto');
const file=f=>path.join(__dirname,f),read=f=>fs.readFileSync(file(f),'utf8'),save=(f,s)=>{fs.writeFileSync(file(f+'.pending'),s);fs.renameSync(file(f+'.pending'),file(f))},sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const schema={WaypointRecordingRoute:'c90d1c34',RouteNodes:'f0609b59',WaypointRecordingNode:'fc3dbc38',vNodePos:'32302f9a',fNodeHeading:'3822a63d',fNodeSpeed:'1dcf3afe',fNodeVehicleSpeed:'e63580e5',fStopHeading:'3c983499',fNodeRadius:'fa1fd94e',iFlags:'58dc0971'};
function sensitive(s){
 let h=0;
 for(const ch of Buffer.from(s)){h=Math.imul(h+ch,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;
 return (Math.imul(h,32769)>>>0).toString(16).padStart(8,'0');
}

for(const [name,key] of Object.entries(schema))assert.equal(sensitive(name),key);
const roles={'4a8d750':'request','4a83bf0':'loaded','4a8d380':'remove','4a95de0':'vehicle_candidate'};
const csv=rows=>rows.map(row=>{for(const v of row)assert(!/[,\r\n]/.test(String(v)));return row.join(',')}).join('\r\n')+'\r\n';
const routeHead='route_id,file_hash,name,archive,ordinal,nodes,extra_count,distance_3d,start_x,start_y,start_z,end_x,end_y,end_z,flags_hex,xml_sha256';
const pointHead='route_id,group_key,index,x,y,z,heading,speed,vehicle_speed,raw_1560d7b9,raw_df12b8ca,stop_heading,radius,flags_hex,raw_74ae05d7,raw_78d3c03f,raw_71f75bb8';
const files=res=>res.prepare("SELECT archive,ordinal,hash,joaat,name FROM files WHERE kind='zmt' AND path LIKE '%/def54bf3d89232a1.rpf/%.zmt' ORDER BY joaat").all();
function scan(res){
 const base=file('../Lab/bench/route68/converted'),xml=fs.readdirSync(base,{recursive:true}).filter(n=>n.endsWith('.zmt.xml'));
 const index=new Map(xml.map(f=>[path.basename(f,'.zmt.xml'),f]));
 assert.equal(xml.length,3855);assert.equal(index.size,3855);
 const nodes=[pointHead.split(',')],summaries=[routeHead.split(',')];
 for(const r of files(res)){
  const name=index.get(r.hash);assert(name);index.delete(r.hash);
  assert.equal(name.split(path.sep)[0],path.basename(r.archive));
  const bytes=fs.readFileSync(path.join(base,name)),text=bytes.toString('utf8');
  assert(text.includes('<_0xC90D1C34 type="_0xC90D1C34" block="1">'));
  const primary=text.match(/<_0xF0609B59 n="(\d+)">/),second=text.match(/<_0x3F921999 n="(\d+)"/),flags=text.match(/<_0x58DC0971 hex="1">([0-9A-Fa-f]+)<\/_0x58DC0971>\s*<\/_0xC90D1C34>/)[1];
  let n=0,m=0,p0,p1,length=0;
  for(const item of text.matchAll(/<Item type="_0x(\w+)">([\s\S]*?)<\/Item>/g)){
   const other=item[1]==='580638B6';assert(other||item[1]==='FC3DBC38');
   assert(other?n===+primary[1]:!m);
   const fields=[...item[2].matchAll(/<_0x(\w+)(?: hex="1")?>([^<]+)<\/_0x\1>/g)];
   assert.equal(fields.map(x=>x[1]).join(' '),other?'32302F9A 3822A63D 1DCF3AFE FA1FD94E 58DC0971 71F75BB8':'32302F9A 3822A63D 1DCF3AFE E63580E5 1560D7B9 DF12B8CA 3C983499 FA1FD94E 58DC0971 74AE05D7 78D3C03F');
   const [coords,...v]=fields.map(f=>f[2]);
   const pos=coords.split(',').map(Number);assert.equal(pos.length,4);assert.equal(pos[0],pos[3]);pos.pop();
   assert(pos.every(Number.isFinite));
   if(!other){if(p1)length+=Math.hypot(...pos.map((x,i)=>x-p1[i]));p0??=pos;p1=pos}
   nodes.push([r.joaat,other?'3f921999':'f0609b59',other?m++:n++,...pos,...(other?[v[0],v[1],'','','','',v[2],v[3],'','',v[4]]:[...v,''])]);
  }
  assert.equal(n,+primary[1]);assert.equal(m,+second[1]);assert(n>0);
  summaries.push([r.joaat,r.hash,r.name||'',r.archive,r.ordinal,n,m,length.toFixed(3),...p0,...p1,flags,sha(bytes)]);
 }
 assert.equal(index.size,0);assert.equal(nodes.length,270438);
 return [csv(summaries),csv(nodes)];
}
const names=db=>new Map(db.prepare('SELECT id,name FROM program_names').all().map(x=>[x.id,x.name]));
const callHead='program,routine,site,rva,role,route_id,literal_site,construction,vehicle_lookup';
const readRows=(f,head)=>{const lines=read(f).trimEnd().split(/\r?\n/);assert.equal(lines.shift(),head);return lines.map(l=>l.split(','))};
const choiceHead='program,route_id,branch_routine,literal_site,join_site,store_site,request_site,candidate_call_site,return_routine,return_literal_site';
const options=()=>readRows('Waypoint-choices.csv',choiceHead);
const calls=()=>readRows('Waypoint-calls.csv',callHead);
const routeRows=()=>readRows('Waypoint-routes.csv',routeHead);
const nodeRows=()=>readRows('Waypoint-nodes.csv',pointHead);
const {name64}=require('./asset-list.cjs');
function verifiedNames(routes){
 const byId=new Map(routes.map(r=>[r[0],r]));
 const names=new Map();
 function check(id,hash,name){
  assert.equal(sensitive(name.toLowerCase()),id,name);
  assert.equal(name64(name.toLowerCase()),hash,name);
 }
 const known=routes.filter(r=>r[2]);
 assert.equal(known.length,214);
 for(const [id,h,n] of known)check(id,h,n);
 assert.equal(sha(read('Waypoint-names.csv').replaceAll('\r','')),'ef6b50de05fe19c1acbe8fb797c00f1ee47d0c681f376619a3db3ceb6fae22ce');
 for(const [id,h,n] of readRows('Waypoint-names.csv','route_id,file_hash,name')){
  const r=byId.get(id);
  assert(r&&!r[2]&&r[1]===h&&!names.has(id)&&/^[a-z0-9_]+$/.test(n));
  check(id,h,n);names.set(id,n);
 }
 assert.equal(names.size,233);
 return names;
}
function addNames(db,out){
 db.exec('CREATE TABLE IF NOT EXISTS waypoint_names(route_id TEXT PRIMARY KEY,file_hash TEXT UNIQUE NOT NULL,name TEXT UNIQUE NOT NULL) WITHOUT ROWID; DELETE FROM waypoint_names');
 const add=db.prepare('INSERT INTO waypoint_names VALUES(?,?,?)');
 for(const row of out.extra)add.run(...row);
 db.prepare('DELETE FROM coverage WHERE dataset=?').run('waypoint_names');
 db.prepare('INSERT INTO coverage VALUES(?,?,?)').run('waypoint_names',out.extra.length,'Recovered route names matching the 32-bit route ID and 64-bit file hash. See Waypoints.md.');
}
function refreshNames(db){
 const out=renderData(db,routeRows(),nodeRows(),calls());
 const update=db.prepare("UPDATE catalog SET title=? WHERE kind='waypoint' AND rowid=?");
 db.exec('BEGIN IMMEDIATE');
 try{
  addNames(db,out);
  const current=new Map(db.prepare("SELECT rowid,ref,title FROM catalog WHERE kind='waypoint'").all().map(x=>[x.ref,x]));
  for(const [id,title] of out.titles){
   const row=current.get(id);assert(row);
   if(row.title!==title)assert.equal(update.run(title,row.rowid).changes,1);
  }
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}
 save('Waypoint-data.js',out.js);
}
const title=(r,p)=>[r[2]||'Unnamed route',r[1],r[3],r[5]+' nodes',r[7]+' units',p].filter(Boolean).join(' / ');
function renderData(db,routes,points,links){
 const program=names(db),byId=Object.groupBy(links,r=>r[5]),geom=Object.groupBy(points.filter(x=>x[1]==='f0609b59'),x=>x[0]);
 const extra=[],recovered=verifiedNames(routes);
 const titles=[],data=[],choices=new Map(options().map(x=>[x[1],x]));
 for(const r of routes){
  const refs=[...(byId[r[0]]||[])],choice=choices.get(r[0]);
  if(choice)refs.push([choice[0],choice[2],choice[3],'','branch_candidate',r[0],choice[3],'choice','']);
  const ids=[...new Set(refs.map(x=>x[0]))].sort();
  const progs=ids.map(id=>id+(program.has(id)?' '+program.get(id):''));
  const display=r.slice(0,14),name=recovered.get(r[0]);
  if(name){display[2]=name;extra.push([r[0],r[1],name])}
  display.push(name?'recovered':r[2]?'archive':'unresolved');
  titles.push([r[0],title(display,progs.join(' '))+(name?' / recovered route name':'')]);
  const xyz=geom[r[0]].map(x=>x.slice(3,6).map(Number));
  data.push([display,progs,refs.map(x=>[x[0],x[1],x[2],x[4],x[7],x[8]]),xyz]);
 }
 return {titles,extra,js:'const routes='+JSON.stringify(data).replaceAll('<','\\u003c')+';\n'};
}
const tableNames=['waypoint_routes','waypoint_nodes','waypoint_calls','waypoint_choices'];
function insert(db){
 const list=[routeRows(),nodeRows(),calls(),options()],heads=[routeHead,pointHead,callHead,choiceHead],keys=['route_id','route_id,group_key,idx','program,site','program,route_id'];
 const out=renderData(db,list[0],list[1],list[2]);
 db.exec('BEGIN IMMEDIATE');
 try{
 for(const [i,t] of tableNames.entries()){
  const columns=heads[i].split(',').map(k=>k==='index'?'idx':k);
  const def=columns.map(s=>s+' '+(['idx','ordinal','nodes','extra_count'].includes(s)?'INTEGER':['x','y','z','heading','speed','vehicle_speed','radius','stop_heading','distance_3d','start_x','start_y','start_z','end_x','end_y','end_z'].includes(s)?'REAL':'TEXT'));
  db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+def.join(',')+',PRIMARY KEY('+keys[i]+')) WITHOUT ROWID; DELETE FROM '+t);
  const put=db.prepare('INSERT INTO '+t+' VALUES('+columns.map(()=>'?').join(',')+')');
  for(const r of list[i]){assert.equal(r.length,columns.length);put.run(...r.map(x=>x===''?null:x))}
  db.prepare("DELETE FROM coverage WHERE dataset=?").run(t);
  db.prepare("INSERT INTO coverage VALUES(?,?,?)").run(t,list[i].length,'Series X 1.0.2.1 / route metadata and call site observations / Waypoints.md');
 }
 addNames(db,out);
 db.exec("CREATE INDEX IF NOT EXISTS waypoint_call_route ON waypoint_calls(route_id); DELETE FROM catalog WHERE kind='waypoint'");
 const add=db.prepare("INSERT INTO catalog VALUES('waypoint',?,?)");for(const row of out.titles)add.run(...row);
 db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}
 save('Waypoint-data.js',out.js);
 console.log('Route, node and call records',list.map(x=>x.length));
}
function testBrowser(){
 const state={},element=()=>({children:[],dataset:{},value:'',append(...xs){this.children.push(...xs)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=String(v)}});
 const document={getElementById:id=>state[id]??=element(),createElement:element};
 const window={},location={hash:''};
 const run=new Function('document','window','location',read('Waypoint-data.js')+'\n'+read('Route-index.js')+'\n'+read('Waypoints.html').split('<script>')[1].split('</script>')[0]);run(document,window,location);
 assert.equal(state.count.textContent,'1–15 of 3,855');state.next.onclick();assert.equal(state.count.textContent,'16–30 of 3,855');state.prev.onclick();
 state.sample.onclick();assert.equal(state.title.textContent,'Route 51d8e65c');assert.equal(state.refs.children.length,5);assert.equal(state.track.points.split(' ').length,25);
 state.scrub.value='24';state.scrub.oninput();assert(state.marker.textContent.includes('1849.806'));
 state.clear.onclick();for(const [choice,n] of [['named','447'],['archive','214'],['recovered','233'],['unresolved','3,408'],['linked','1,652'],['choices','1,065'],['none','1,965'],['vehicle_candidate','254'],['branch_candidate','11']]){state.filter.value=choice;state.filter.onchange();assert(state.count.textContent.endsWith('of '+n),choice)}
 state.clear.onclick();state.query.value='0x69e06f3d';state.query.oninput();assert(state.refs.children.some(e=>e.textContent.includes('28497506')));
 state.query.value='mny_car_traffic_a_03';state.query.oninput();assert.equal(state.title.textContent,'mny_car_traffic_a_03');assert(state.meta.textContent.includes('5c318812')&&state.origin.textContent.includes('both hashes'));
 state.query.value='no_such_route_zzz';state.query.oninput();assert.equal(state.main.hidden,true);
 location.hash='#5c318812';window.onhashchange();assert.equal(state.track.points.split(' ').length,313);assert.equal(state.choicesLink.href,'Route-choices.html#5c318812');assert(!state.choicesLink.hidden);
 location.hash='#0bbe8f9e';window.onhashchange();assert.equal(state.track.points.split(' ').length,8);assert(!state.choicesLink.hidden);
 console.log('Route search, filters, call links, pages and node selector passed');
}
const digests={
 'Waypoint-calls.csv':'81174cb875a1836c4c4027137f8b11a067c555c895b4db0b27a67ba821450807',
 'Waypoint-choices.csv':'1f1a2a87266ef86274f33e18acf2e1dd322ff444b85a6598cc2bf7d62089f75e',
 'Waypoint-nodes.csv':'1ecbeb066e379a9dbecefd1855a23365ca0e8710634ab8b4fca03dfd6f55b1c4',
 'Waypoint-routes.csv':'7f4bd780b7bc1eb35a8136b22b8f8fcec3bc330c62ddfd3e266b23f3e1337f27'};
exports.verify=(db,res,local=false)=>{
 for(const [f,h] of Object.entries(digests))assert.equal(sha(read(f).replace(/\r?\n/g,'\r\n')),h,f);
 if(local){
  const [rs,ns]=scan(res);
  assert(rs===read('Waypoint-routes.csv'));assert(ns===read('Waypoint-nodes.csv'));
 }
 const r=routeRows(),n=nodeRows(),c=calls(),o=options();
 const rows=[r,n,c,o],sort=['route_id','route_id,group_key DESC,idx','program,site','literal_site'];
 for(const [i,t] of tableNames.entries()){
  let j=0;const expected=i===2?[...c].sort((a,b)=>(a[0]+a[2]).localeCompare(b[0]+b[2])):rows[i];
  for(const x of db.prepare('SELECT * FROM '+t+' ORDER BY '+sort[i]).iterate()){
   const a=expected[j++];assert(a,t+' missing CSV record');
   for(const [k,v] of Object.values(x).entries())assert.equal(v,a[k]===''?null:typeof v==='number'?Number(a[k]):a[k],t+' row '+j+' col '+k);
  }
  assert.equal(j,expected.length);
 }
 const archive=files(res);assert.equal(r.length,archive.length);
 const g=Object.groupBy(n,x=>x[0]);
 for(const [i,row] of r.entries()){
  const f=archive[i];assert.deepEqual(row.slice(0,5),[f.joaat,f.hash,f.name||'',f.archive,String(f.ordinal)]);
  const all=g[row[0]],p=all.filter(x=>x[1]==='f0609b59');
  assert.equal(p.length,+row[5]);assert.equal(all.length-p.length,+row[6]);
  let d=0;
  for(const [j,pt] of p.entries()){
   assert.equal(+pt[2],j);
   if(j)d+=Math.hypot(...[3,4,5].map(k=>+pt[k]-p[j-1][k]));
  }
  assert.equal(row[7],d.toFixed(3));assert.deepEqual(row.slice(8,14),p[0].slice(3,6).concat(p.at(-1).slice(3,6)));
 }
 const byId=new Set(r.map(x=>x[0]));
 const original=new Map(db.prepare("select * from routine_calls where rva in ('4a8d750','4a83bf0','4a8d380','4a95de0')").all().map(x=>[x.program+'@'+x.site,x]));
 const lookup=db.prepare('select rva from routine_calls where program=? and routine=? and site=?');
 for(const [program,routine,site,rv,role,id,literal,method,vehicle] of c){
  const key=program+'@'+site,call=original.get(key);assert(call);assert.equal(call.rva,rv);assert.equal(call.routine,routine);assert.equal(roles[rv],role);original.delete(key);
  if(!id){assert(!literal&&!method&&!vehicle);continue}
  assert(byId.has(id));assert(parseInt(literal,16)>=parseInt(routine,16)&&parseInt(literal,16)<parseInt(site,16));assert(['pair','direct','saved','helper','conversion'].includes(method));
  if(vehicle){assert.equal(rv,'4a95de0');assert.equal(lookup.get(program,routine,vehicle).rva,'4467b80');assert.equal(parseInt(vehicle,16)+8,parseInt(literal,16))}
 }
 assert.equal(original.size,0);
 for(const [program,id,routine,site,join,store,request,call,second,ret] of o){
  assert(byId.has(id));assert.equal(lookup.get(program,routine,request).rva,'4a8d750');assert.equal(lookup.get(program,routine,call).rva,'4a95de0');
  assert(parseInt(ret,16)>parseInt(second,16));assert(site<join&&join<store&&store<request&&request<call);
 }
 const known=new Set(c.filter(x=>x[5]&&x[4]!=='vehicle_candidate').map(x=>x[0]+x[5])),v=c.filter(x=>x[4]==='vehicle_candidate'&&x[5]);
 assert.deepEqual([r.length,n.length,c.length,c.filter(x=>x[5]).length,v.length,v.filter(x=>x[8]).length,v.filter(x=>known.has(x[0]+x[5])).length,o.length],[3855,270437,6878,6213,358,161,345,11]);
 const out=renderData(db,r,n,c);assert.equal(read('Waypoint-data.js').trim()===out.js.trim(),true);
 assert.deepEqual(db.prepare('select * from waypoint_names order by route_id').all().map(Object.values),out.extra);
 const added=new Set(out.extra.map(v=>v[0])),linked=c.filter(v=>added.has(v[5]));
 assert.deepEqual([linked.length,new Set(linked.map(v=>v[5])).size,linked.filter(v=>v[3]==='4a95de0').length],[655,185,23]);
 const cat=new Map(db.prepare("select ref,title from catalog where kind='waypoint'").all().map(x=>[x.ref,x.title]));
 assert.equal(cat.size,r.length);for(const [key,title] of out.titles)assert.equal(cat.get(key),title);
 testBrowser();
 console.log('Waypoint records, route geometry, script links and catalog checked',r.length,n.length,c.length);
};
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),res=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 if(process.argv.includes('--refresh-names')){refreshNames(db);exports.verify(db,res)}
 else {const [a,b]=scan(res);save('Waypoint-routes.csv',a);save('Waypoint-nodes.csv',b);insert(db)}
 res.close();db.close();
}
