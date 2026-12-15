// Offline vehicle input evidence. Local replay needs the private SixNG listings and PSIN extracts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r',''),lab=n=>file('../Lab/bench/'+n);
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const addr=x=>parseInt(x,16),hex=n=>n.toString(16).padStart(8,'0');
const modes={'3826ae0':'flag','38268e0':'float','3826940':'integer','38269a0':'read integer','3826a10':'read value'};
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
const byte=n=>n.toString(16).padStart(2,'0');
function reg(x,load,n){
 const short=load?'00c':'017';
 assert(Number.isInteger(n)&&n>=0&&n<256);if(x.op===short)match(x,short,byte(n));else{assert(n<=6);match(x,(n+(load?13:24)).toString(16).padStart(3,'0'))}
}
function init(a,i){
 match(a[i],'170','0102');
 const n=+a[i+5].t.match(/^ldloc(?:\.s |\.)(\d+)$/)[1];reg(a[i+1],false,n+1);
 if(a[i+2].op==='020'){match(a[i+2],'020',byte(n));reg(a[i+3],true,n+1)}
 else{reg(a[i+2],false,n);match(a[i+3],'015',byte(n)+'02')}
 match(a[i+4],'073','00');reg(a[i+5],true,n);match(a[i+6],'021');match(a[i+7],'073','04');
}
const stores={'1e8470fe':{'290':'012cf5','298':'012d16','2a0':'012d37'},fc5335b8:{'54':'0424e9','40':'047a30'}};
function trace(a,i,fields,partial){
 const call=a[i],mode=modes[call.rva];
 let j=i-1,key='',second='',how='',field='',write='',source='',end=j;
 if(mode==='flag'){
  if(a[j].op==='0c9'){match(a[j],'0c9');match(a[j-1],'021');match(a[j-2],'003');end-=2}
  else assert(['021','022','010','012','004','005','003'].includes(a[j].op)&&!a[j].raw);
 }else if(mode.startsWith('read')){
  if(a[j].op==='041'){match(a[j],'041','fc');match(a[j-1],'002');end--}else assert.equal(a[j].op,'016');
 }else{match(a[j],'021');end-=1}
 const near=a.slice(Math.max(0,i-21),end),last=f=>near.findLast(f);
 const obj=last(x=>x.op==='170'&&x.raw.startsWith('01')),local=last(x=>x.op==='073'&&x.raw==='04');
 let start,tail;
 const offset=a[end-1].t.match(/^ldfld\.(?:this\.)?u64(?:\.w)? \+0x(\w+)$/)?.[1];
 if(offset){
  const f=fields[offset];assert(f);field=offset;write=f.site;key=f.key;source=f.source;how='field hint';start=end-1;tail=end;
  if(a[start].op==='198'){match(a[start],'198',byte(addr(offset)%256)+byte(addr(offset)>>8));match(a[--start],'03f','00')}
  else match(a[start],'03f',byte(addr(offset)));
  if(a[start-1].op==='08b'&&a[start-3]?.s===write){how='field reload';start=f.start}
 }else if(obj?.raw==='0103'){
  const k=a.indexOf(obj);start=k-2;tail=k+8;how='two literals';key=literal(a[start]);second=literal(a[k-1]);
  const n=addr(a[k+3].raw);reg(a[k+1],false,n+2);reg(a[k+2],false,n+1);match(a[k+3],'020',byte(n));reg(a[k+4],true,n+2);
  match(a[k+5],'073','00');match(a[k+6],'015',byte(n)+'02');match(a[k+7],'073','04');
 }else if(obj&&a[a.indexOf(obj)+1].op==='085'){
  start=a.indexOf(obj)-1;tail=start+3;how='helper';key=literal(a[start]);match(a[start+1],'170','0102');
  const h=a[start+2];assert.equal(h.t,'call 48391b87:0x2700b');assert.equal(h.raw.slice(2),'0b700200');
 }else if(local&&a[a.indexOf(local)-2].op==='016'){
  const k=a.indexOf(local)-5,n=addr(a[k].raw);start=k;key=literal(a[k+1]);how='local';source=a[k+1].s;
  match(a[k],'016',byte(n));match(a[k+2],'073','00');match(a[k+3],'016',byte(n));match(a[k+4],'021');
  if(a[end-1].op==='015')match(a[end-1],'015',byte(n-2)+'03');else reg(a[end-1],true,n);
  tail=end;
 }else{
  const k=a.indexOf(obj);init(a,k);start=k-1;tail=k+8;
  if(a[start].op==='02e'){key=literal(a[start]);how='inline'}else{reg(a[start],true,4);how='dynamic'}
 }
 if(!source&&key)source=a[start].s;
 assert(tail<=end&&start>=0,call.s);
 for(let t=start;t<i;t++){
  const x=a[t];assert.equal(addr(a[t+1].s),addr(x.s)+2+x.raw.length/2,x.s);
  if(x.op==='02e')literal(x);
 }
 const value=a.slice(tail,mode==='float'||mode==='integer'?i-1:i).map(x=>x.t).join(' / ');
 assert(value&&!value.includes(','));
 const span=a.slice(start,i+1),scope=span.slice(1).some(x=>x.join)?'join':partial?'partial':'listed';
 return [key,second,how,source,field,write,a[start].s,value,a[i-1].t,scope];
}
function scan(db){
 const data=[],all=calls(db),helper=ops(listing('48391b87').find(x=>x.startsWith('2700b\n')));
 assert.equal(helper.map(x=>x.op+x.raw).join(' '),'08320 0080002 07300 002 021 07304 090');
 for(const [p,sites] of Object.entries(Object.groupBy(all,x=>x.program))){
  const bodies=listing(p),fields={};
  for(const [offset,site] of Object.entries(stores[p]||{})){
   const body=bodies.find(s=>s.includes('  '+site+' ')),a=ops(body),i=a.findIndex(x=>x.s===site);
   assert(a[i].t.endsWith(' +0x'+offset)&&a[i].t.startsWith('stfld.u64'));match(a[i-10],'002');init(a,i-8);
   fields[offset]={site,key:literal(a[i-9]),source:a[i-9].s,start:i-9};
  }
  for(const body of bodies){
   if(!body.includes('native 0x3826'))continue;
   const fn=body.match(/^\w+/)[0],a=ops(body);
   for(let i=0;i<a.length;i++){
    const x=a[i];if(x.op!=='08b')continue;
    const b=Buffer.from(x.raw,'hex'),r=b.readUInt32LE().toString(16);if(!modes[r])continue;
    x.rva=r;assert.equal(b.length,6);assert.equal(x.t,'native 0x'+r+' args='+b[4]+' results='+b[5]);
    data.push([p,fn,x.s,r,b[4],b[5],...trace(a,i,fields,body.includes('...]'))]);
   }
  }
 }
 data.sort((a,b)=>(a[0]+a[2]).localeCompare(b[0]+b[2]));
 assert.deepEqual(data.map(r=>r.slice(0,6)),all.map(Object.values));
 return data.map(r=>r.map(String));
}
function joaat(s){
 let h=0;
 for(const ch of Buffer.from(s.toLowerCase())){h=Math.imul(h+ch,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;
 return (Math.imul(h,32769)>>>0).toString(16).padStart(8,'0');
}
const z=['goal69/data/data.rpf/92c7dd3b27057556.zmt','metadata71/packs.rpf/e4ea1c5530d4a60c.rpf/6f7a8765d03e8a0c.zmt','metadata71/packs.rpf/16735d0e07cd7db8.zmt'];
const words='pitch roll yaw brake throttle steering handbrake rearbrake bikejump booststate rearsteering desiredsteering headlightsstate windscreenwipersstate leanforwardback veh_brake_wheel'.split(' ');
const tables={
 vehicle_input_sites:['Vehicle-inputs.csv','program routine site rva argc results key_a key_b route literal_site field_hex store_site start_site operand last_op flow'],
 vehicle_input_names:['Vehicle-input-names.csv','input_key spelling evidence'],
 vehicle_input_matches:['Vehicle-input-matches.csv','input_key file_hash file_bytes file_sha256 block_index block_id byte_in_block file_offset']
};
function csv(t,rows){
 return [tables[t][1].replaceAll(' ',','),...rows.map(r=>{assert(r.length===tables[t][1].split(' ').length&&r.every(x=>typeof x==='string'&&!/[,\r\n"]/.test(x)));return r.join(',')})].join('\n')+'\n';
}
function collect(db){
 const rows=scan(db),keys=new Set(rows.flatMap(x=>x.slice(6,8)).filter(Boolean)),matches=[];
 const {tokens,pairs}=JSON.parse(fs.readFileSync(lab('script-tokens-local.json')));
 const names=words.map(w=>[joaat(w),w,tokens.includes(w)?'token':pairs.includes(w)?'word pair':'generated']);
 for(const f of z){
  const b=fs.readFileSync(lab(f)),digest=sha(b),{a,hx}=require('./scan-story-layouts.cjs').unpack(b);
  for(const [i,{id,at,n}] of a.slice(1).entries()){
   for(let j=0;j+4<=n;j+=4){
    const k=hx(at+j);
    if(keys.has(k))matches.push([k,f.slice(-20,-4),String(b.length),digest,String(i+1),id,String(j),String(at+j)]);
   }
  }
 }
 return {vehicle_input_sites:rows,vehicle_input_names:names,vehicle_input_matches:matches};
}
function derive(db,data){
 const {vehicle_input_sites:rows,vehicle_input_names:names,vehicle_input_matches:matches}=data;
 const q=s=>db.prepare(s).all(),programs=new Map(q('SELECT id,name FROM program_names').map(Object.values));
 const labels=Object.fromEntries(q('SELECT rva,hash,label,alternate,status,args,results,sites FROM native_label_review').filter(x=>modes[x.rva]).map(x=>[x.rva,x]));
 assert.deepEqual(rows.map(r=>r.slice(0,6)),calls(db).map(x=>Object.values(x).map(String)));
 assert.equal(rows.length,209);assert.equal(new Set(rows.map(x=>x[0])).size,67);
 assert.equal(labels['3826ae0'].status,'review');assert(labels['3826ae0'].alternate.endsWith('_DISABLED'));
 for(const [rva,role] of Object.entries(modes)){
  const l=labels[rva],c=rows.filter(x=>x[3]===rva);
  assert.equal(c.length,l.sites);assert(c.every(x=>+x[4]===l.args&&+x[5]===l.results));
  if(role==='flag')assert.deepEqual(['const.0','const.1'].map(t=>c.filter(x=>x[13]===t).length),[34,32]);
  if(['integer','float'].includes(role))assert(c.every(r=>r[14]==='const.0'));
 }
 const keys=new Set(rows.flatMap(x=>x.slice(6,8)).filter(Boolean));
 assert.equal(keys.size,23);assert.equal(new Set(names.map(x=>x[0])).size,15);
 for(const [k,w] of names){assert(keys.has(k));assert.equal(joaat(w),k)}
 const rr=new DatabaseSync(file('Resources.sqlite'),{readOnly:true}),sources={};
 for(const [id,list]of Object.entries(Object.groupBy(matches,x=>x[1]))){
  const m=rr.prepare('SELECT path,bytes FROM files WHERE hash=?').all(id);assert.equal(m.length,1);sources[id]=m[0].path;
  assert(list.every(([k,,n,d,,,j,at])=>keys.has(k)&&+n===m[0].bytes&&d===list[0][3]&&+at+4<=+n&&+j%4===0));
 }
 rr.close();
 const catalog=[],items=[];
 for(const [p,fn,s,r,,,a,b,how,source,field,write,start,value,last,flow] of rows){
  const ref=p+'.'+s,l=labels[r],role=modes[r],title=programs.get(p)||p;
  const candidate=[a,b].filter(Boolean).flatMap(k=>names.filter(y=>y[0]===k).map(x=>x[1]+' ('+x[2]+')')).join(' / ');
  const collision=names.filter(x=>x[0]===a).length>1;
  const text=[role,a||'dynamic',b,candidate,collision?'collision':'',how,value,title,p,fn,s,source,write,field,r,l.hash,l.label,l.alternate,flow].filter(Boolean).join(' ');
  catalog.push([ref,text]);items.push({ref,title,role,candidate,collision,text});
 }
 return {catalog,js:'window.vehicleEvidence='+JSON.stringify({rows,names,matches,labels,sources,items})+';\n'};
}

function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#14407421.026244'},window={};
 new Function('window','location','document',js+'\n'+read('Vehicle-inputs.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('veh_brake_wheel')&&details().includes('461d44a8')&&details().includes('026244'));
 els.bike.onclick();assert(els.total.textContent.endsWith(' of 14'));els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 els.dynamic.onclick();assert(details().includes('05d4e2'));els.clear.onclick();
 for(const [f,n] of [['',209],['zero',34],['one',32],['expr',15],['flag',81],['float',68],['integer',51],['read',9],['hint',8],['partial',13],['collision',3]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.lights.onclick();assert(els.total.textContent.endsWith(' of 49'));
}
const pins={
 vehicle_input_sites:'53698213cf12a5f2a01242ef6517baadd314c514cdcd5ea221e95784da21425e',
 vehicle_input_names:'6d28b624e37db66922884a04b2d8d9e27dae2312a1175fcc3589684aaa913b19',
 vehicle_input_matches:'6f1dac4b3aa6d483b96873118fb527c578f935fc76b8812f7fce6633f7e222e3'};
function verify(db,privateScan=false){
 const data=Object.fromEntries(Object.keys(tables).map(t=>[t,db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values)]));
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 if(privateScan)assert.deepEqual(collect(db),data);
 const out=derive(db,data);
 for(const [t,rows] of Object.entries(data))assert(read(tables[t][0])===csv(t,rows),t);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='vehicleinput' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Vehicle-input-data.js')===out.js);browser(out.js);
 console.log('Verified 209 vehicle inputs, 16 name candidates and 126 metadata hits.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const data=collect(db),out=derive(db,data);
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='vehicleinput'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Vehicle input research. See Vehicle-inputs.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS vehicle_input_key ON vehicle_input_sites(program,site)');
  const add=db.prepare("INSERT INTO catalog VALUES('vehicleinput',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Vehicle-input-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
