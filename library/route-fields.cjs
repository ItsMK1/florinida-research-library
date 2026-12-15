// Compare the field inputs left open by the earlier waypoint traces.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const local=f=>path.join(__dirname,f);
const get=(db,s)=>db.prepare(s).all();
const h=s=>Number.parseInt(s,16);
function parse(fn){
 const a=[...fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)].map(m=>[m[1],m[3].slice(32).trim(),m[2],m[3].slice(0,32).trim()]);
 const ix=new Map(a.map(([s],i)=>[h(s),i])),pred=a.map(()=>[]);
 let partial=false;
 a.forEach(([,t],i)=>{
  if(i+1<a.length&&!/^(jmp|ret)/.test(t))pred[i+1].push(i);
  const jump=t.match(/^(?:br\.|jmp)\S* 0x(\w+)$/);
  if(t.includes('...'))partial=true;
  for(const s of jump?[jump[1]]:t.startsWith('switch ')?[...t.split('[').at(-1).matchAll(/0x(\w+)/g)].map(m=>m[1]):[]){
   if(!ix.has(h(s)))partial=true;else pred[ix.get(h(s))].push(i);
  }
 });
 return {a,ix,pred,partial};
}
function unwrap(f,i){
 const {a,pred}=f,t=k=>a[k]?.[1]||'';
 let j=i;
 if(t(i)==='call 48391b87:0x2b042')j--;
 else if(['stptr.u32 +0x0','call 48391b87:0x2b015'].includes(t(i))){
  if(t(i-1)==='initobj.stk slots=1 args=2')j-=2;
  else if(t(i-4)==='initobj.stk slots=1 args=2'){
   const n=Number(t(i-3).match(/^stloc\.(?:s )?(\d+)$/)?.[1]);
   if(!(Number.isInteger(n)&&((Number(t(i-2).match(/^stloc\.(?:s )?(\d+)$/)?.[1])===n-1&&t(i-1)==='ldloc.vec '+(n-1)+' count=2')||
    (t(i-2)==='stloc.peek '+(n-1)&&Number(t(i-1).match(/^ldloc\.(?:s )?(\d+)$/)?.[1])===n))))return i;
   j-=5;
  }
 }
 if(t(j).startsWith('stloc.peek '))j--;
 for(let k=i;k>j;k--)if(pred[k].length!==1||pred[k][0]!==k-1)return i;
 return j;
}
const file=local,read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 route_field_reads:['Route-field-reads.csv','program routine site role input_site field_offset owner listing entry_path'],
 route_field_writes:['Route-field-writes.csv','program routine store_site field_offset route_id literal_site owner form listing'],
 route_field_pairs:['Route-field-pairs.csv','program site store_site route_id relation']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
const sql="select a.* from waypoint_inputs a where a.candidate_count='0' and a.previous_literal='' and not exists(select 1 from waypoint_extensions b where a.program=b.program and a.site=b.site) and a.source_kind='field' order by a.program,a.site";
function replay(rows,ids){
const reads=[],writes=[],skipped=[],reach=new Map();
for(const [p,items] of Object.entries(Object.groupBy(rows,x=>x.program))){
 const raw=fs.readFileSync(local('../Lab/bench/all-routines/script_code/'+p+'.txt'),'utf8');
 const wanted=Object.groupBy(items,x=>x.source_site);
 const offsets=new Set(items.map(x=>x.detail));
 for(const fn of raw.split(/^function 0x/m).slice(1)){
  const routine=fn.match(/^\w+/)[0];
  if(!fn.includes('stfld.u32')&&!items.some(x=>x.routine===routine))continue;
  const f=parse(fn),{a,pred}=f;
  for(const [i,[s,t]] of a.entries()){
   const read=t.match(/^ldfld\.(?:this\.)?u32(?:\.w)? \+0x(\w+)$/);
   if(wanted[s])for(const c of wanted[s]){
    assert.equal(c.detail,read[1]);assert.equal(c.routine,routine);
    const owner=t.startsWith('ldfld.this.')?'this':a[i-1]?.[1];
    const work=[i],seen=new Set(),matches=new Set();let entry=false;
    while(work.length){
     const pos=work.pop();if(seen.has(pos))continue;
     seen.add(pos);if(!pos)entry=true;
     if(a[pos][1].match(/^stfld\.u32(?:\.w)? \+0x(\w+)$/)?.[1]===c.detail)matches.add(a[pos][0]);
     work.push(...pred[pos]);
    }
    reach.set(p+'.'+c.site,matches);
    reads.push([p,routine,c.site,c.role,s,c.detail,owner,f.partial?'limited':'listed',entry?'yes':'no']);
   }
   const field=t.match(/^stfld\.u32(?:\.w)? \+0x(\w+)$/)?.[1];
   if(!offsets.has(field))continue;
   let j=i-1;
   if(a[j][1].startsWith('stloc.peek '))j--;
   const k=unwrap(f,j),v=a[k]?.[1].match(/^const\.u32 0x(\w+)$/)?.[1].padStart(8,'0');
   if(!ids.has(v))continue;
   let clean=true;
   for(let n=k+1;n<=i;n++)if(pred[n].length!==1||pred[n][0]!==n-1)clean=false;
   const row=[p,routine,s,field,v,a[k][0],a[k-1]?.[1],j===k?'literal':'constructed',f.partial?'limited':'listed'];
   (clean?writes:skipped).push(row);
  }
 }
}

 assert.equal(skipped.length,0);
 return [reads,writes,reach];
}
function derive(db,privateScan=false){
 const q=s=>get(db,s),load=t=>read(tables[t][0]).trim().split('\n').slice(1).map(l=>l.split(','));
 const rows=q(sql),routes=new Map(q("select route_id,name,nodes from waypoint_routes").map(x=>[x.route_id,x]));
 const [reads,writes,reach]=privateScan?replay(rows,new Set(routes.keys())):[load('route_field_reads'),load('route_field_writes'),null];
 const pinned=privateScan?null:new Map(load('route_field_pairs').map(x=>[x.slice(0,3).join('.'),x[4]]));
 assert.deepEqual([rows.length,reads.length,writes.length],[186,186,98]);
 const existing=new Set(q("select route_id from waypoint_calls where route_id is not null union select route_id from waypoint_paths union select route_id from waypoint_extensions union select route_id from waypoint_choices union select route_id from waypoint_selectors").map(x=>x.route_id));
 const leads=new Set(q("select route_id from route_literals union select route_id from route_members").map(x=>x.route_id));
 const names=new Map(q("select id,name from program_names").map(x=>[x.id,x.name]));
 const old=new Map(rows.map(x=>[x.program+'.'+x.site,x]));
 const prior=q("select * from waypoint_choices");
 const pairs=[],catalog=[],cards=[];
 assert.equal(new Set(reads.map(x=>x[0]+'.'+x[2])).size,186);

 for(const row of reads){
  const [p,r,s,role,input,off,owner,flow,entry]=row,ref=p+'.'+s,c=old.get(ref),name=names.get(p)||'';
  assert(c&&c.routine===r&&c.source_site===input&&c.detail===off&&c.role===role&&c.flow===flow);
  const matches=[],tags=[role,flow],earlier=prior.filter(x=>x.program===p&&[x.request_site,x.candidate_call_site].includes(s)).map(x=>x.route_id);
  if(!name)tags.push('unnamed');if(earlier.length)tags.push('choices');
  for(const w of writes){
   if(w[0]!==p||w[3]!==off)continue;
   const [,fn,store,,id,lit]=w;
   const rel=fn!==r?'different':privateScan?(reach.get(ref).has(store)?'path':'separate'):pinned.get(ref+'.'+store);
   assert(['different','path','separate'].includes(rel)&&routes.has(id)&&lit<store);
   assert(existing.has(id)!==leads.has(id));
   pairs.push([p,s,store,id,rel]);
   if(!tags.includes(rel))tags.push(rel);
   if(leads.has(id)&&!tags.includes('lead'))tags.push('lead');
   matches.push([w,rel,routes.get(id).name||'',routes.get(id).nodes,leads.has(id)?'lead':'prior']);
  }
  tags.push(matches.length?'matched':'absent');
  const codes=[...new Set(matches.map(x=>x[0][4]))];
  if(codes.length>1)tags.push('multiple');
  cards.push([ref,name||p,row,matches,tags,earlier]);
  catalog.push([ref,[name,r,input,'+'+off,...tags,...codes,...earlier].filter(Boolean).join(' ')]);
 }
 assert.equal(pairs.length,1308);
 assert.equal(new Set(pairs.filter(x=>x[4]==='path'&&leads.has(x[3])).map(x=>x[3])).size,46);
 const data={route_field_reads:reads,route_field_writes:writes,route_field_pairs:pairs};
 return {data,cards,catalog,js:'window.routeFields='+JSON.stringify(cards)+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#a4f96955.032772'},window={};
 new Function('window','location','document',js+'\n'+read('Route-fields.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('Path in this routine')&&details().includes('Waypoints.html#c36f21ca')&&details().includes('032698'));
 els.second.onclick();assert(details().includes('no path found')&&!details().includes('Path in this routine'));
 els.third.onclick();assert(details().includes('11 alternatives')&&details().includes('Waypoints.html#03518028'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',186],['request',57],['loaded',79],['remove',12],['vehicle_candidate',38],['path',31],['different',114],['separate',5],['multiple',43],['lead',112],['absent',63],['choices',2],['limited',25]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='a4f96955 032772';els.q.oninput();assert(details().includes('c36f21ca'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 route_field_reads:'9e6c0def3d73964b66a9df7ab7dc6036d5dc96cc3f64088be92ef90f94a07296',
 route_field_writes:'2a37e7506a1acec6b7a0bdde0a0ed0a17ccbe0ba92d22fae67c0e0fe527a9ce5',
 route_field_pairs:'e16793a3dc61d3369a095f9a76569e8c5cb94afcb559a963ea0e02e133a2fd8b'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='routefield' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Route-field-data.js')===out.js);browser(out.js);
 console.log('Verified 186 route field reads, 98 writes and 1,308 pairs.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='routefield'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Route fields. See Route-fields.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({route_field_reads:'program,site',route_field_writes:'program,store_site',route_field_pairs:'program,site,store_site'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('routefield',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Route-field-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
