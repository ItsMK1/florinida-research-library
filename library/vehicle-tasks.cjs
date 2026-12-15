// Offline vehicle task evidence. Local replay needs the private SixNG listings and PSIN extracts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r',''),lab=n=>file('../Lab/bench/'+n);
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const addr=x=>parseInt(x,16),hex=n=>n.toString(16).padStart(8,'0');
const modes={'44bd7d0':'guide','44bd830':'secondary','44bd890':'disputed'};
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
const veh='4467b80',using='4bf5050';
function classify(a,i){
 const x=a[i-1];let start=i-1,key='',lookup='',desc=x.t,form='';
 const fromLookup=k=>{
  lookup=a[k].s;
  if(a[k-1].op==='02e'){key=literal(a[k-1]);start=k-1}else start=k;
 };
 if(x.rva===veh){form='vehicle lookup';fromLookup(i-1)}
 else if(x.rva===using){match(a[i-2],'021');form='vehicle in use';start=i-2}
 else if(x.op==='036'){
  match(x,'036','02');form='stack copy';
  if(a[i-2].rva===veh){form='lookup copy';fromLookup(i-2)}
  else if(a[i-2].rva===using){form='in use copy';match(a[i-3],'021');start=i-3}
 }else if(x.rva){
  assert.equal(x.results,0);form='stack unresolved';
  if(modes[x.rva]&&a[i-2].op==='036'&&a[i-3].rva===veh){
   match(a[i-2],'036','02');fromLookup(i-3);form='shared copy';
  }else if(modes[x.rva]&&a[i-2].op==='015'&&a[i-3].rva===veh){
   assert(a[i-2].raw.endsWith('02'));literal(a[i-4]);match(a[i-5],'01f',a[i-2].raw);assert.equal(a[i-6].rva,veh);fromLookup(i-3);form='earlier lookup';
  }
 }else if(['015','008'].includes(x.op)){
  assert(x.raw.endsWith('02')&&x.t.endsWith(' count=2'));form=x.op==='015'?'local pair':'argument pair';
 }else if(['040','199','058','04f','060'].includes(x.op)){
  assert(x.raw.endsWith(x.op==='199'?'1000':'10'));form='block';
  if(['040','199','058'].includes(x.op)&&/^(ldarg\.\d+|ldloc\.(?:\d+|s \d+)|ldfld\.this\.u64 \+0x\w+)$/.test(a[i-2].t)){start=i-2;form='field'}
 }else if(['085','086'].includes(x.op))form='script call';
 else throw Error(x.t);
 return {start,key,lookup,form,desc};
}
function scan(db){
 const table=[],edges=[],all=calls(db);
 for(const p of new Set(all.map(x=>x.program)))for(const body of listing(p)){
  if(!/native 0x44bd(?:7d0|830|890) /.test(body))continue;
  const a=ops(body),fn=body.match(/^\w+/)[0],partial=body.includes('...]');
  const flow=(start,i)=>a.slice(start+1,i+1).some(o=>o.join)?'join':partial?'partial':'listed';
  for(const x of a)if(x.op==='08b'){
   const b=Buffer.from(x.raw,'hex');assert.equal(b.length,6);
   x.rva=b.readUInt32LE().toString(16);x.results=b[5];
   assert.equal(x.t,'native 0x'+x.rva+' args='+b[4]+' results='+x.results);
  }
  for(let i=0;i<a.length;i++){
   const x=a[i];if(!modes[x.rva])continue;
   assert(x.t.endsWith(' args=2 results=0'));
   const {start,key,lookup,form,desc}=classify(a,i);
   for(let t=start;t<i;t++)assert.equal(addr(a[t+1].s),addr(a[t].s)+2+a[t].raw.length/2);
   table.push([p,fn,x.s,x.rva,'2','0',form,a[start].s,desc,lookup,key,flow(start,i)]);
   let kind='',j;
   if(form==='shared copy'){kind='copied';j=i-1}
   else{
    j=form==='vehicle in use'?i-4:start-1;
    if(!modes[a[j]?.rva]||!['vehicle lookup','field','local pair','argument pair','vehicle in use'].includes(form))continue;
    let r=classify(a,j);
    if(r.form!==form)continue;
    const width=form==='vehicle in use'?3:i-start;
    if(form==='vehicle in use'&&(a[i-3].op!=='008'||a[j-3].op!=='008'||!a[i-3].raw.endsWith('02')))continue;
    if(form==='vehicle lookup'&&!key)continue;
    if(j>=width&&a.slice(i-width,i).every((y,k)=>a[j-width+k]?.op===y.op&&a[j-width+k].raw===y.raw))kind='reloaded';
   }
   if(kind){
    const from=kind==='copied'?start:j-(i-j-1);
    for(let t=from;t<i;t++)assert.equal(addr(a[t+1].s),addr(a[t].s)+2+a[t].raw.length/2);
    edges.push([p,fn,a[j].s,a[j].rva,x.s,x.rva,kind,a[from].s,flow(from,i)]);
   }
  }
 }
 const by=(a,b)=>(a[0]+a[2]).localeCompare(b[0]+b[2]);
 table.sort(by);edges.sort(by);
 assert.deepEqual(table.map(x=>x.slice(0,6)),all.map(x=>Object.values(x).map(String)));
 return {table,edges};
}
const tables={
 vehicle_task_calls:['Vehicle-task-calls.csv','program routine site rva argc results source start_site preceding_op lookup_site lookup_key flow'],
 vehicle_task_pairs:['Vehicle-task-pairs.csv','program routine first_site first_rva second_site second_rva transfer start_site flow']
};
function csv(t,rows){
 return [tables[t][1].replaceAll(' ',','),...rows.map(r=>{assert(r.length===tables[t][1].split(' ').length&&r.every(x=>typeof x==='string'&&!/[,\r\n"]/.test(x)));return r.join(',')})].join('\n')+'\n';
}
function collect(db){
 const {table,edges}=scan(db);
 return {vehicle_task_calls:table,vehicle_task_pairs:edges};
}
const unique=xs=>[...new Set(xs.filter(Boolean))].sort();
function derive(db,data){
 const {vehicle_task_calls:rows,vehicle_task_pairs:pairs}=data,q=s=>db.prepare(s).all();
 const program=new Map(q('SELECT id,name FROM program_names').map(Object.values));
 const natives=Object.fromEntries(q("SELECT rva,hash,name,confidence FROM natives WHERE rva IN ('44bd7d0','44bd830','44bd890')").map(x=>[x.rva,x]));
 const review=db.prepare("SELECT label,status,flags FROM native_label_review WHERE rva='44bd890'").get();
 assert.equal(review.status,'review');assert.equal(review.flags,'name reused on another ID');
 assert.equal(review.label.split('::')[1],natives['44bd7d0'].name.slice(1));
 const lookups=new Map(q("SELECT * FROM lookup_sites WHERE rva='4467b80'").map(x=>[x.program+'.'+x.site,x]));
 const links=new Set(q("SELECT ref FROM catalog WHERE kind='lookup'").map(x=>x.ref));
 const matches=Object.groupBy(q("SELECT * FROM lookup_matches WHERE rva='4467b80' ORDER BY rowid"),x=>x.program+'.'+x.key_id);
 assert.deepEqual(rows.map(r=>r.slice(0,6)),calls(db).map(x=>Object.values(x).map(String)));
 assert.equal(rows.length,791);assert.equal(new Set(rows.map(x=>x[0])).size,140);
 const byRef=new Map(rows.map(r=>[r[0]+'.'+r[2],r])),peers={};
 for(const [p,fn,s,r,t,y,kind,start,flow] of pairs){
  const a=p+'.'+s,b=p+'.'+t,first=byRef.get(a),last=byRef.get(b);
  assert.equal(first[1],fn);assert.equal(last[1],fn);assert.equal(first[3],r);assert.equal(last[3],y);
  assert(addr(start)<addr(s)&&addr(s)<addr(t));assert.equal(first[10],last[10]);
  if(kind==='copied'){assert(first[10]&&first[9]===last[9]);assert.equal(first[6],'lookup copy');assert.equal(last[6],'shared copy')}
  else{assert.equal(kind,'reloaded');assert.equal(first[6],last[6]);assert.equal(first[8],last[8])}
  for(const [id,target,dir]of [[a,b,'then'],[b,a,'after']]){
   (peers[id]??=[]).push({target,dir,kind,start,flow,role:modes[byRef.get(target)[3]]});
  }
 }
 const catalog=[],items=[],layout={};
 for(const [p,fn,s,r,,,form,start,op,site,key,flow] of rows){
  const ref=p+'.'+s,l=natives[r],role=modes[r],title=program.get(p)||p,other=peers[ref]||[];
  if(site){
   const src=lookups.get(p+'.'+site);assert.equal(src.routine,fn);assert.equal(src.key_id,key);assert(addr(site)<addr(s));
  }else assert(!key);
  const link=key?p+'.'+veh+'.'+key:'',hits=key?(matches[p+'.'+key]||[]):[];
  if(key){
   assert(links.has(link));assert(hits.every(x=>x.role==='vehicles'));
   layout[link]=hits.map(x=>[x.layout,x.layout_name,x.model_key,x.vehicle_model,x.label,x.evidence,x.stages,x.records]);
  }
  const models=unique(hits.map(x=>x.vehicle_model)),labels=unique(hits.map(x=>x.label));
  const status=!key?'':models.length>1?'multiple models':models.length?'one model':hits.length?'no model':'no layout';
  const text=[role,other.length?'paired':'',unique(other.map(x=>x.kind+' '+x.dir+' '+x.role)).join(' '),form,key,status,labels.join(' / '),models.join(' '),title,p,fn,s,r,l.hash,l.name,r==='44bd890'?review.label:'',site,flow].filter(Boolean).join(' ');
  catalog.push([ref,text]);items.push({ref,role,title,other,link,models,labels,status,text});
 }
 assert.equal(items.filter(x=>x.other.length).length,95);assert.equal(items.filter(x=>x.other.length&&x.role==='disputed').length,31);
 assert.equal(items.filter(x=>x.labels.length).length,183);assert.equal(items.filter(x=>x.link).length,272);
 assert.equal(items.filter(x=>x.models.length>1).length,12);
 return {catalog,js:'window.vehicleTaskEvidence='+JSON.stringify({items,rows,natives,review,layout})+';\n'};
}

function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#2daa3de8.013d54'},window={};
 new Function('window','location','document',js+'\n'+read('Vehicle-tasks.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('Airgator')&&details().includes('Script-lookups.html#2daa3de8.4467b80.dd945a8c')&&details().includes('013d3e'));
 els.dodo.onclick();assert(details().includes('Mammoth Dodo')&&details().includes('0028c6'));
 els.control.onclick();assert(details().includes('repeats the same task ID'));
 els.both.onclick();assert(els.total.textContent.endsWith(' of 31'));els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();els.clear.onclick();
 for(const [f,n] of [['',791],['guide',667],['secondary',52],['disputed',72],['paired',95],['copied',8],['key',272],['one',189],['many',12],['partial',170],['join',21],['stack',8]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
}
const pins={
 vehicle_task_calls:'c5620e7a1d439fdfb068ff69a08d19e7d6f35765a4d6f891e71bbfac803d4297',
 vehicle_task_pairs:'df985bc82cf86e8e9922cbc00a787e150889ac2cc5a379803db226d12791f69a'};
function verify(db,privateScan=false){
 const data=Object.fromEntries(Object.keys(tables).map(t=>[t,db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values)]));
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 if(privateScan)assert.deepEqual(collect(db),data);
 const out=derive(db,data);
 for(const [t,rows] of Object.entries(data))assert(read(tables[t][0])===csv(t,rows),t);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='vehicletask' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Vehicle-task-data.js')===out.js);browser(out.js);
 console.log('Verified 791 vehicle task calls, 48 paired inputs and 272 literal links.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const data=collect(db),out=derive(db,data);
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='vehicletask'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Vehicle task research. See Vehicle-tasks.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS vehicle_task_key ON vehicle_task_calls(program,site);CREATE UNIQUE INDEX IF NOT EXISTS vehicle_pair_key ON vehicle_task_pairs(program,first_site,second_site)');
  const add=db.prepare("INSERT INTO catalog VALUES('vehicletask',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Vehicle-task-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
