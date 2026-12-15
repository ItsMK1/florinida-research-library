// Offline vehicle speed evidence. Local replay needs the private SixNG listings and OpenRage data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r',''),lab=n=>file('../Lab/bench/'+n);
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const addr=x=>parseInt(x,16),hex=n=>n.toString(16).padStart(8,'0');
const modes={'4a8ce90':'removal','4a7e2b0':'counterpart','4a933c0':'forward','4a96f40':'playback override','4a970c0':'playback default','4a8c3b0':'possible maximum','3c147f0':'maximum'};
const pair=['4a8ce90','4a7e2b0'],getter='3c0a900',veh='4467b80',using='4bf5050',byte=n=>n.toString(16).padStart(2,'0');
const calls=db=>db.prepare("SELECT program,routine,site,rva,argc,results FROM routine_calls WHERE rva IN ('"+Object.keys(modes).join("','")+"') ORDER BY program,site").all();
function ops(body){
 const targets=new Set();
 for(const m of body.matchAll(/(?:br\.\S+|jmp(?:\.s)?) 0x([0-9a-f]+)|switch count=\d+ table=data\+0x\w+ \[([^\]]*)\]/g)){
  if(m[1])targets.add(addr(m[1]));else for(const x of m[2].matchAll(/0x(\w+)/g))targets.add(addr(x[1]));
 }
 return [...body.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\n]*)/gm)].map(m=>({s:m[1],op:m[2],raw:m[3].slice(0,32).trim(),t:m[3].slice(32).trim(),join:targets.has(addr(m[1]))}));
}
const listing=p=>fs.readFileSync(lab('all-routines/script_code/'+p+'.txt'),'utf8').replaceAll('\r','').split(/^function 0x/m).slice(1);
function literal(x){
 assert.equal(x.op,'02e');assert.equal(x.raw.length,8);
 const n=Buffer.from(x.raw,'hex').readUInt32LE();
 assert.equal(x.t,'const.u32 0x'+n.toString(16));return hex(n);
}
function match(x,op,raw=''){assert.equal(x.op,op,x.s);assert.equal(x.raw,raw,x.s)}
// A sole two-slot assignment must dominate the read. Reject address escapes and overlapping stores.
function reaching(a,i,n,partial){
 const writes=[];
 for(const [j,o]of a.entries()){
  if(!/^(stloc|ldloca)/.test(o.t))continue;
  const m=o.t.match(/^(?:ldloca\.s|stloc(?:\.peek)?(?:\.(?:n|s|v4))?)(?: |\.)?(\d+)(?: count=(\d+))?$/);
  if(!m)return ['unsupported'];
  const lo=+m[1],width=m[2]?+m[2]:o.t.includes('.v4')?2:1;
  if(lo+width<=n||lo>=n+2)continue;
  if(o.t==='stloc.n '+n+' count=2')writes.push(j);else return ['other writes or address'];
 }
 if(writes.length!==1)return ['store count '+writes.length];
 const w=writes[0],op=a[w-1];
 if(partial||!op||a[w].join||![veh,using].includes(op.rva))return ['incomplete source'];
 const indices=new Map(a.map((x,j)=>[addr(x.s),j]));
 function path(skip){
  const seen=new Set(),todo=[0];
  while(todo.length){
   const j=todo.pop();
   if(seen.has(j)||j===skip||j===a.length)continue;
   assert(Number.isInteger(j));if(j===i)return true;
   seen.add(j);const o=a[j];
   if(o.t.startsWith('ret'))continue;
   if(/^(br\.|jmp)/.test(o.t)){
    const dest=addr(o.t.split('0x')[1]),b=Buffer.from(o.raw,'hex');
    assert.equal(addr(o.s)+2+b.readIntLE(0,b.length),dest);todo.push(indices.get(dest));
    if(o.t.startsWith('jmp'))continue;
   }
   if(o.op==='09e'){
    const to=[...o.t.split('[')[1].matchAll(/0x(\w+)/g)];
    assert.equal(to.length,Buffer.from(o.raw,'hex').readUInt32LE());
    for(const x of to)todo.push(indices.get(addr(x[1])));
   }
   todo.push(j+1);
  }
  return false;
 }
 if(!path(-1)||path(w))return ['store not required'];
 return ['unique store',w];
}
function endpoint(a,j,partial){
 const x=a[j];
 let result='',store='',origin=j,slot='';
 if(x.op==='015'){
  assert.equal(x.raw.slice(2),'02');slot=addr(x.raw.slice(0,2));
  const [status,w]=reaching(a,j,slot,partial);
  if(w===undefined)return [x.s,x.t,status,'','','',''];
  store=a[w].s;match(a[w],'01f',byte(slot)+'02');origin=w-1;
 }
 const src=a[origin];
 let key='',lookup='';
 if(src.rva===veh){
  result='vehicle lookup';lookup=src.s;
  if(!src.join&&a[origin-1].op==='02e'){key=literal(a[origin-1]);}
 }else if(src.rva===using)result='vehicle in use';
 else if(src.rva==='4504480')result='player character';
 else result=src.t;
 return [x.s,x.t,result,store,src.s,lookup,key];
}
function branchExample(a){
 const region=a.filter(x=>addr(x.s)>=0x5208c&&addr(x.s)<0x52162);
 assert.equal(region.map(x=>x.op+x.raw).join(' '),'03d64 021 0bd9d000000 03d68 02e000080bf 0ab0c000000 002 03d64 06568 03d68 03d64 0b72c000000 002 03d68 02c 00c15 112 08b4057e8030001 112 03d64 03d68 100 14a 0fc 06568 09d2a 002 03d68 02e000080bf 00c15 112 08b4057e8030001 112 03d64 03d68 100 145 0fc 06568 0150402 01f5e02 0165e 0580010 1700203 0760010 03d68 08bb0e2a7040300 09d33 002 0150402 08b00a9c0030201 06568 0150402 01f6002 01660 0580010 1700203 0760010 021 08b90cea8040300');
 assert.equal(region.find(x=>x.s==='052091').t,'br.lt.f32 0x52130');
 assert.equal(region.find(x=>x.s==='05212d').t,'jmp.s 0x52162');
}
function scan(db){
 const links=[],rows=[],all=calls(db),helper=ops(listing('48391b87').find(x=>x.startsWith('228b7\n')));
 assert.equal(helper.map(x=>x.op+x.raw).join(' '),'08320 00b00 0580010 1700203 0760010 09202');
 for(const p of new Set(all.map(x=>x.program)))for(const body of listing(p)){
  if(!/native 0x(?:4a7e2b0|4a8ce90|4a933c0|4a96f40|4a970c0|4a8c3b0|3c147f0) /.test(body))continue;
  const fn=body.match(/^\w+/)[0],a=ops(body),partial=body.includes('...]');
  for(const x of a)if(x.op==='08b'){
   const b=Buffer.from(x.raw,'hex');assert.equal(b.length,6);
   x.rva=b.readUInt32LE().toString(16);x.argc=b[4];x.results=b[5];
   assert.equal(x.t,'native 0x'+x.rva+' args='+x.argc+' results='+x.results);
  }
  if(p==='cf4876ea'&&fn==='519df')branchExample(a);
  const flow=(start,i)=>a.slice(start+1,i+1).some(o=>o.join)?'join':partial?'partial':'listed';
  for(let i=0;i<a.length;i++){
   const x=a[i],r=x.rva;if(!modes[r])continue;
   let k=i-1,flag='',raw='',value='',arg='',operand='',source='',key='',lookup='',wrapped='',read='',vector='',last='',next='';
   if(r==='4a933c0'){assert(['021','022'].includes(a[k].op));flag=a[k--].t.slice(6)}
   let j=k;
   if(r!=='4a970c0'){
    const y=a[k];arg=y.s;operand=y.t;
    if(y.op==='02e'){raw=literal(y);value=String(Number(Buffer.from(y.raw,'hex').readFloatLE().toPrecision(8)))}
    else if(['021','02c'].includes(y.op)){raw=y.op==='021'?'00000000':'3f800000';value=y.op==='021'?'0':'1'}
    else if(y.op==='033'){match(y,'033','1e');raw='40000000';value='2'}
    if(y.rva===getter){read=y.s;if(a[k-1].op==='015'){j--;vector=a[j].t}}
    if(pair.includes(r)&&y.op==='197'){assert(['002','03f'].includes(a[k-1].op));j--}
   }else operand='default';
   let start=j;
   if(pair.includes(r)){
    if(a[j-1].op==='085'){
     assert.equal(a[j-1].t,'call 48391b87:0x228b7');assert.equal(a[j-1].raw.slice(2),'b7280200');
     wrapped='helper';j-=2;
    }else{
     match(a[j-1],'076','0010');match(a[j-2],'170','0203');match(a[j-3],'058','0010');
     match(a[j-4],'016',a[j-5].raw.slice(0,2));match(a[j-5],'01f',a[j-4].raw+'02');
     wrapped='inline';j-=6;
    }
    if(a[j].rva==='44bd7d0'){
     match(a[j],'08b','d0d74b040200');match(a[j-1],'015','0202');match(a[j-2],'08b','d0d74b040200');match(a[j-3],'015','0002');
     assert.equal(a[j-4].rva,veh);j-=4;source='stack ';
    }
    const t=a[j];start=j;
    links.push([p,fn,x.s,'target',...endpoint(a,j,partial)]);
    if(t.rva===veh){
     source+='vehicle lookup';lookup=t.s;
     if(a[j-1].op==='02e')key=literal(a[--start]);
    }else if(t.rva===using){source='vehicle in use'}
    else if(t.op==='015'){assert(t.raw.endsWith('02'));source=t.t}
    else{assert(['040','199'].includes(t.op));source=t.t}
    if(read)assert(vector);
    if(a[i+1]?.op==='015'&&t.op==='015'&&a[i+1].raw===t.raw){
     let z=i+2;
     if(a[z].op==='021')z++;
     if(['4a970c0','4a96f40'].includes(a[z].rva)){
      assert.equal(flow(i,z),'listed');assert.equal(z-i,a[z].rva==='4a970c0'?2:3);
      last=a[z].s;next=a[z].rva
     }
    }
   }
   if(!pair.includes(r)&&(raw||r==='4a970c0')){
    const z=r==='4a970c0'?k:k-1,t=a[z];
    if([using,veh].includes(t.rva)||(['008','015'].includes(t.op)&&t.raw.endsWith('02'))||['040','199','0f3','04f'].includes(t.op)&&t.t.endsWith('size=0x10')){
     start=t.rva===veh&&a[z-1].op==='02e'?z-1:z;
     links.push([p,fn,x.s,'target',...endpoint(a,z,partial)]);
    }
   }
   if(read){
    const speed=a[k-1];
    links.push([p,fn,x.s,'speed',...endpoint(a,k-1,partial)]);
    if(!pair.includes(r)){
     let target=k-2;
     if(speed.rva===veh){literal(a[k-2]);target--}
     else if(speed.rva===using){
      assert.equal(a[k-3].rva,'4504480');match(a[k-2],'021');target=k-4;
      if(a[target].op==='017'&&a[target-1].op==='03f')target-=2;
     }else assert.equal(speed.rva,'4504480');
     if(a[target].rva===veh){literal(a[target-1]);start=target-1}
     else start=target;
     links.push([p,fn,x.s,'target',...endpoint(a,target,partial)]);
    }
   }
   for(let o=start;o<i;o++)assert.equal(addr(a[o+1].s),addr(a[o].s)+2+a[o].raw.length/2);
   rows.push([p,fn,x.s,r,String(x.argc),String(x.results),arg,operand,raw,value,flag,wrapped,source,lookup,key,read,vector,last,next,a[start].s,flow(start,i)]);
  }
 }
 rows.sort((a,b)=>(a[0]+a[2]).localeCompare(b[0]+b[2]));
 assert.deepEqual(rows.map(x=>x.slice(0,6)),all.map(x=>Object.values(x).map(String)));
 links.sort((a,b)=>(a[0]+a[2]+a[3]).localeCompare(b[0]+b[2]+b[3]));return {rows,links};
}
const tables={
 speed_calls:['Speed-calls.csv','program routine site rva argc results operand_site preceding_instruction value_bits float_value flag wrapper target_expression direct_lookup_site direct_vehicle_key speed_read speed_expression follow_site follow_rva span_start flow'],
 speed_sources:['Speed-sources.csv','program routine site role load_site expression origin store_site origin_site lookup_site vehicle_key']
};
function csv(t,rows){
 return [tables[t][1].replaceAll(' ',','),...rows.map(r=>{assert(r.length===tables[t][1].split(' ').length&&r.every(x=>typeof x==='string'&&!/[,\r\n"]/.test(x)));return r.join(',')})].join('\n')+'\n';
}

function collect(db){
 const raw=fs.readFileSync(file('../Lab/ragetools/openrage-0.2.0-windows-x64/gta6_script_names/natives-gta6-merged.json'));
 assert.equal(sha(raw),'5256aaaabf2df2302c9f38c0a28f06b32b8a52639a723278e0c5349a4d3d8f50');
 const data=JSON.parse(raw),left=data.VEHICLE['0x5A75DDC1186C4668'],right=data.UNKNOWN['0x097595D7B800F25D'];
 assert.equal(left.estimate,'ENTITY::_REMOVE_ENTITY_SPEED_OVERRIDE');assert.equal(right.estimate,'VEHICLE::_ADD_ENTITY_CLEARANCE_RADIUS');
 assert(left.evidence.includes('14a4b9bf8')&&right.estimate_evidence.includes('14a4b9bf8'));
 const {rows,links}=scan(db);
 return {speed_calls:rows,speed_sources:links};
}
const unique=xs=>[...new Set(xs.filter(Boolean))].sort();
function derive(db,data){
 const {speed_calls:rows,speed_sources:links}=data,q=s=>db.prepare(s).all();
 const programs=new Map(q('SELECT id,name FROM program_names').map(Object.values));
 const labels=Object.fromEntries(q('SELECT n.rva,n.hash,n.name,n.confidence,l.status,l.label,l.alternate FROM natives n LEFT JOIN native_label_review l USING(rva)').filter(x=>modes[x.rva]||x.rva===getter).map(x=>[x.rva,x]));
 assert.equal(labels[getter].name,'GET_ENTITY_SPEED');assert.equal(labels[pair[0]].status,'review');
 assert.equal(labels[pair[0]].alternate,'ENTITY::_REMOVE_ENTITY_SPEED_OVERRIDE');
 assert.equal(labels[pair[1]].name,'SET_SPECIAL_FLIGHT_MODE_RATIO');
 const lookups=new Map(q("SELECT * FROM lookup_sites WHERE rva='4467b80'").map(x=>[x.program+'.'+x.site,x]));
 const refs=new Set(q("SELECT ref FROM catalog WHERE kind='lookup'").map(x=>x.ref));
 const matches=Object.groupBy(q("SELECT * FROM lookup_matches WHERE rva='4467b80' ORDER BY rowid"),x=>x.program+'.'+x.key_id);
 assert.deepEqual(rows.map(r=>r.slice(0,6)),calls(db).map(x=>Object.values(x).map(String)));
 assert.equal(rows.length,846);assert.equal(unique(rows.map(x=>x[0])).length,132);
 const core=rows.filter(x=>pair.includes(x[3])),byRef=new Map(rows.map(r=>[r[0]+'.'+r[2],r]));
 assert.equal(core.length,86);assert.equal(unique(core.map(x=>x[0])).length,20);
 const origins={},models={},items=[],catalog=[],get=db.prepare('SELECT rva,routine,argc,results FROM routine_calls WHERE program=? AND site=?');
 for(const [p,fn,s,role,load,expr,origin,store,site,lookup,key]of links){
  const ref=p+'.'+s,r=byRef.get(ref);assert.equal(r[1],fn);
  const map=origins[ref]??={};assert(!map[role]);assert(addr(load)<addr(s));
  if(store)assert(addr(site)<addr(store)&&addr(store)<addr(load));
  if(role==='speed')assert(r[15]&&addr(load)<addr(r[15]));
  if(lookup){
   const l=lookups.get(p+'.'+lookup);assert(l);assert.equal(l.routine,fn);assert.equal(site,lookup);
   if(key)assert.equal(l.key_id,key);
  }
  const link=key?p+'.'+veh+'.'+key:'';
  if(key){
   assert(lookup&&refs.has(link));const m=matches[p+'.'+key]||[];
   models[link]={names:unique(m.map(y=>y.label)),ids:unique(m.map(y=>y.vehicle_model)),layouts:unique(m.map(y=>y.layout))};
  }
  map[role]={load,expr,origin,store,site,lookup,key,link};
 }
 for(const row of rows){
  const [p,fn,s,r,argc,result,arg,operand,bits,v,flag,wrap,expr,lookup,key,read,vector,last,next,start,flow]=row;
  const ref=p+'.'+s,l=labels[r],role=modes[r],title=programs.get(p)||p,focus=pair.includes(r),o=origins[ref]||{};
  if(bits){const b=Buffer.alloc(4);b.writeUInt32LE(addr(bits));assert.equal(String(Number(b.readFloatLE().toPrecision(8))),v)}
  if(focus){assert(o.target);if(!o.target.store){assert.equal(o.target.key,key);assert.equal(o.target.lookup,lookup)}else assert(!key&&!lookup);assert(['inline','helper'].includes(wrap))}
  if(read){
   assert(o.speed&&o.target);assert.equal(read,arg);
   assert.deepEqual(Object.values(get.get(p,read)),[getter,fn,2,1]);
  }
  if(last){
   assert(read&&flow==='listed');const then=byRef.get(p+'.'+last);
   assert.equal(then[1],fn);assert.equal(then[3],next);assert.equal(origins[p+'.'+last].target.expr,expr);
  }
  const originText=Object.values(o).flatMap(y=>[y.origin,y.key,...(models[y.link]?.names||[]),...(models[y.link]?.ids||[])]);
  const text=[role,focus?'under comparison':'',title,p,fn,s,r,l.hash,l.name,l.label,l.alternate,v,bits,wrap,flow,read?'GET_ENTITY_SPEED measured':'',last,read,next,...unique(originText)].filter(Boolean).join(' ');
  catalog.push([ref,text]);items.push({ref,title,role,focus,text});
 }
 assert.equal(links.filter(x=>x[10]).length,398);assert.equal(links.filter(x=>x[7]).length,153);
 assert.equal(core.filter(x=>x[15]).length,5);assert.equal(core.filter(x=>x[17]).length,4);
 assert.equal(rows.filter(x=>x[15]).length,18);assert.equal(rows.filter(x=>x[8]).length,594);
 assert.equal(origins['cf4876ea.052125'].target.key,'0082c606');assert.equal(origins['cf4876ea.05215a'].target.key,'0082c606');
 return {catalog,js:'window.speedEvidence='+JSON.stringify({rows,items,labels,origins,models})+';\n'};
}

function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#cf4876ea.01613c'},window={};
 new Function('window','location','document',js+'\n'+read('Vehicle-speed.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 for(const term of ['Script-lookups.html#cf4876ea.4467b80.40a1d9b4','Script-lookups.html#cf4876ea.4467b80.b49268b1','01614a','Baller ST-D'])assert(details().includes(term),term);
 els.bike.onclick();assert(details().includes('Sanchez')&&details().includes('vehicle in use'));
 els.branch.onclick();assert(details().includes('052125')&&details().includes('05213e'));
 els.ratio.onclick();assert(els.total.textContent.endsWith(' of 3')&&details().includes('49.5 mph'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',846],['focus',86],['read',18],['next',4],['removal',44],['counterpart',42],['float',594],['linked',391],['forward',560],['playback override',114],['playback default',33],['partial',123],['join',2]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
}
const pins={
 speed_calls:'370a2fb5a82c74773daef5a982af6fceb957249572c49cae26a2efc382512548',
 speed_sources:'0840ea0f1f4f76edc158a2c2dd0fbbff8c6ba6bfe97108aee0e95dc9fe5fc33e'};
function verify(db,privateScan=false){
 const data=Object.fromEntries(Object.keys(tables).map(t=>[t,db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values)]));
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 if(privateScan)assert.deepEqual(collect(db),data);
 const out=derive(db,data);
 for(const [t,rows] of Object.entries(data))assert(read(tables[t][0])===csv(t,rows),t);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='vehiclespeed' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Speed-data.js')===out.js);browser(out.js);
 console.log('Verified 846 speed calls, 658 source records and 398 literal links.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const data=collect(db),out=derive(db,data);
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='vehiclespeed'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Vehicle speed research. See Vehicle-speed.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS speed_call_key ON speed_calls(program,site);CREATE UNIQUE INDEX IF NOT EXISTS speed_source_key ON speed_sources(program,site,role)');
  const add=db.prepare("INSERT INTO catalog VALUES('vehiclespeed',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Speed-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
