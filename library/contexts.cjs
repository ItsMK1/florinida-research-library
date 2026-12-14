// Run locally with Node 24. Reconstruct site records from read-only listings.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const {scan,columns,roles,test}=require('./scan-contexts.cjs');
const file=f=>path.join(__dirname,f),read=f=>fs.readFileSync(file(f),'utf8');
const names={ '10fc63d1':'AutoSave','6a0bf12f':'gasstation','5c8bc9a8':'ModShop','b1f0adaa':'outgoingcalls','33547457':'hotelsecurity',
 '9b810c71':'PlayerWanted','3e518527':'PlayerBrawling','31da9070':'AmmoHud','d96f2b85':'PhoneUnavailable','bc0d4fcd':'MediaModule',
 'a0e60489':'FlowSkipping','ad641bb6':'ManualSave','176e9f49':'WriteFlag','621c3bd5':'SwitchingAllowed','9ead7b73':'StealableTextMessageSaveData','91f700b7':'DroneActive'};
const observed=new Set(['AutoSave','gasstation','ModShop','outgoingcalls','hotelsecurity']);
function joaat(s){
 let h=0;
 for(const b of Buffer.from(s.toLowerCase())){h=Math.imul(h+b,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;
 return (Math.imul(h,32769)>>>0).toString(16).padStart(8,'0');
}
const kinds=Object.values(roles),header=['input_id','candidate','candidate_source','programs','sites',...kinds];
const csv=(h,rows)=>[h,...rows].map(r=>{assert.equal(r.length,h.length);assert(r.every(x=>!/[,\r\n]/.test(x)));return r.join(',')}).join('\r\n')+'\r\n';
function summarize(db,rows){
 test();
 const all=new Map(),scripts=Object.fromEntries(db.prepare('SELECT id,name FROM program_names').all().map(r=>[r.id,r.name]));
 const native=db.prepare("SELECT rva,hash,label,args,results,sites FROM native_label_review WHERE label LIKE '%GOAL_CONTEXT%' ORDER BY rva").all();
 assert.equal(native.length,7);
 const index=new Map(native.map(r=>[r.rva,r])),fn=db.prepare('SELECT 1 FROM procedures WHERE program=? AND routine=?');
 const calls=db.prepare('SELECT program,routine,site,rva,argc,results FROM routine_calls WHERE rva IN (?,?,?,?,?,?,?) ORDER BY program,site').all(...Object.keys(roles));
 assert.equal(rows.length,10109);assert.equal(calls.length,rows.length);
 for(const n of native)assert.equal(calls.filter(x=>x.rva===n.rva).length,n.sites);
 for(const [i,row] of rows.entries()){
  const [p,r,s,v,role,a,f,b,g,m,c,d]=row,n=index.get(v);
  assert.deepEqual([p,r,s,v,n.args,n.results],Object.values(calls[i]));
  assert.equal(roles[v],role);
  assert(!b||['add','remove'].includes(role));
  assert(!m||(role==='add'&&/^[012]$/.test(m)));
  assert(!a||!['add','remove'].includes(role)||b);
  assert(!c||role==='register');assert.equal(!!c,!!d);
  for(const cb of [c,d].filter(Boolean)){
   if(/^virtual:[a-f0-9]+:\d+$/.test(cb))continue;
   assert(/^[a-f0-9]{8}:[a-f0-9]+$/.test(cb)&&fn.get(...cb.split(':')));
  }
  for(const [key,form] of [[a,f],[b,g]]){
   if(!key){assert(!form);continue}
   assert(/^[a-f0-9]{8}$/.test(key)&&['direct','wrapped'].includes(form));
   if(!all.has(key))all.set(key,new Set());
   all.get(key).add(row);
  }
 }
 assert.equal(all.size,314);
 for(const [id,name] of Object.entries(names)){assert(all.has(id));assert.equal(joaat(name),id)}
 const on=rows.filter(r=>r[4]==='activate'&&r[5]),cb=rows.filter(r=>r[10]);
 const current=new Set(rows.filter(r=>r[4]==='current').map(r=>r[5]));
 const off=new Set(rows.filter(r=>r[4]==='deactivate'&&r[5]).map(r=>r[5]));
 assert.deepEqual([new Set(rows.map(r=>r[0])).size,rows.filter(r=>r[5]||r[7]).length,rows.filter(r=>r[5]&&r[7]).length,cb.length,cb.filter(r=>r.join().includes('virtual:')).length],[507,8285,87,234,3]);
 assert.deepEqual([current.size,on.length,on.filter(r=>current.has(r[5])).length,on.filter(r=>off.has(r[5])).length],[8,3627,3129,3535]);
 assert.equal(on.filter(r=>r[0]==='eb70469c'&&r[5]==='5c082c27').length,3);
 assert.equal(cb.filter(r=>r[0]==='eb70469c').length,4);
 const titles=[],summary=[];
 for(const key of [...all.keys()].sort()){
  const sites=[...all.get(key)],ids=[...new Set(sites.map(x=>x[0]))].sort(),count=kinds.map(k=>sites.filter(x=>x[4]===k).length);
  const name=names[key]||'',source=name?(observed.has(name)?'local vocabulary':'generated combination'):'';
  summary.push([key,name,source,ids.length,sites.length,...count]);
  titles.push([key,(name?'Unverified hash candidate '+name+' ('+source+')':'Unnamed input')+' / '+sites.length+' sites / '+kinds.flatMap((k,i)=>count[i]?[k+' '+count[i]]:[]).join(' · ')+' / '+ids.length+' scripts / '+ids.map(id=>id+(scripts[id]?' '+scripts[id]:'')).join(' ')]);
 }
 const programs=Object.fromEntries([...new Set(rows.map(x=>x[0]))].sort().map(x=>[x,scripts[x]||'unnamed']));
 const data=JSON.stringify({rows,names,programs,native}).replaceAll('<','\\u003c');
 return {titles,assets:{'Context-inputs.csv':csv(header,summary),'Context-sites.csv':csv(columns,rows),'Contexts.html':require('./context-page.cjs').replace('/*CONTEXT_DATA*/null',()=>data)}};
}
function verify(db,local=false){
 const rows=db.prepare('SELECT * FROM context_sites ORDER BY program,site').all().map(x=>columns.map(k=>x[k]));
 if(local){
  assert.deepEqual(rows,scan(db));
  const raw=JSON.parse(read('../Lab/bench/script-tokens-local.json')),words=new Set([...raw.tokens,...raw.pairs].map(s=>s.toLowerCase()));
  for(const x of Object.values(names))assert.equal(words.has(x.toLowerCase()),observed.has(x));
 }
 const {titles,assets}=summarize(db,rows);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='contextkey' ORDER BY ref").all().map(Object.values),titles);
 if(!local){
  const footer=read('Library.html').match(/<footer [^>]+>Source credit by searchable-entry count:[^\r\n]*?<\/footer>(?=<script)/)?.[0];
  assert(footer&&footer.includes('Kerosene')&&footer.includes('ViceHook')&&footer.includes('../ATTRIBUTION.md'));
  assets['Contexts.html']=assets['Contexts.html'].replace('<script>',()=>footer+'<script>');
 }
 for(const [f,s] of Object.entries(assets))assert(read(f)===s,f+' disagrees with database');
 console.log('Checked 314 context inputs, 10109 calls, 234 callback pairs and 16 hash candidates.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),rows=scan(db),{titles,assets}=summarize(db,rows);
 db.exec('BEGIN; CREATE TABLE IF NOT EXISTS context_sites('+columns.map(k=>k+' TEXT NOT NULL').join(',')+", PRIMARY KEY(program,site)); DELETE FROM context_sites; DELETE FROM catalog WHERE kind='contextkey'");
 const add=db.prepare('INSERT INTO context_sites VALUES('+columns.map(()=>'?').join(',')+')'),put=db.prepare("INSERT INTO catalog VALUES('contextkey',?,?)");
 for(const row of rows)add.run(...row);
 for(const row of titles)put.run(...row);
 for(const [f,s] of Object.entries(assets))fs.writeFileSync(file(f),s);
 verify(db,true);db.exec('COMMIT');db.close();
}
module.exports={verify};
