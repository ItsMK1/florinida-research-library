const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const file=f=>path.join(__dirname,f);
function joaat(s){
 let h=0;
 for(const ch of Buffer.from(s.toLowerCase())){h=Math.imul(h+ch,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;
 return (Math.imul(h,32769)>>>0).toString(16).padStart(8,'0');
}
// Script type names retain case for MurmurHash3 x64_128.
function name64(name){
 const u=x=>BigInt.asUintN(64,x),rot=(x,n)=>u((x<<n)|(x>>(64n-n)));
 const mix=x=>{
  x=u((x^(x>>33n))*0xff51afd7ed558ccdn);
  x=u((x^(x>>33n))*0xc4ceb9fe1a85ec53n);
  return x^(x>>33n);
 };
 const data=Buffer.from(name),c=0x87c37b91114253d5n,d=0x4cf5ad432745937fn;
 let a=0n,b=0n;
 for(let i=0;i<data.length;i+=16){
  const chunk=Buffer.alloc(16);
  data.copy(chunk,0,i,i+16);
  a^=u(rot(u(chunk.readBigUInt64LE(0)*c),31n)*d);
  if(i+16<=data.length)a=u((rot(a,27n)+b)*5n+0x52dce729n);
  b^=u(rot(u(chunk.readBigUInt64LE(8)*d),33n)*c);
  if(i+16<=data.length)b=u((rot(b,31n)+a)*5n+0x38495ab5n);
 }
 a^=BigInt(data.length);b^=BigInt(data.length);
 a=u(a+b);b=u(a+b);
 return u(mix(a)+mix(b)).toString(16).padStart(16,'0');
}
const names=['script_types','script_imports'];
const files=['Script-types.csv','Script-imports.csv'];
const cols=['program,local_index,name64,joaat,name,origin','program,module_index,target,header_hash,first_type,end_type'];
function audit(db,types,imports){
 const programs=new Map(db.prepare('SELECT p.id,p.metadata,n.name FROM programs p LEFT JOIN program_names n USING(id) ORDER BY p.id').all().map(r=>[r.id,{...JSON.parse(r.metadata),name:r.name||'',local:[],imports:[]}]));
 assert.equal(programs.size,746);assert.equal(types.length,167026);assert.equal(imports.length,5617);
 const unique=new Map(),counts={OpenRage:0,local:0};
 const extra=new Map(JSON.parse(fs.readFileSync(file('Script-type-matches.json'),'utf8')));
 for(const [id,i,k,j,name,origin] of types){
  const p=programs.get(id);assert.equal(p.local.length,i);
  assert.match(k,/^[0-9a-f]{16}$/);assert.match(j,/^[0-9a-f]{8}$/);
  if(name){
   assert.equal(joaat(name),j);assert.equal(name64(name),k);
   assert.equal(origin,extra.has(k)?'local':'OpenRage');
   if(origin==='local')assert.equal(extra.get(k),name);
   counts[origin]++;unique.set(k,name);
  }else assert.equal(origin,'');
  p.local.push([k,j,name,origin]);
 }
 assert.deepEqual(counts,{OpenRage:1712,local:87});assert.equal(unique.size,1473);
 assert.equal(new Set(types.map(x=>x[2])).size,165681);
 for(const [id,i,target,hash,lo,hi] of imports){
  const p=programs.get(id),dep=programs.get(target);
  assert.equal(p.imports.length+1,i);assert.equal(p.modules[i],target);
  assert.equal(dep.name_hash,hash);assert.equal(dep.types,hi-lo);
  assert.equal(p.imports.at(-1)?.[2]??p.types,lo);p.imports.push([target,lo,hi]);
 }
 for(const p of programs.values()){
  assert.equal(p.local.length,p.types);assert.equal(p.imports.length+1,p.modules.length);
 }
 const pairs=db.prepare('SELECT program,callee_program,sum(sites) n FROM direct_calls WHERE program<>callee_program GROUP BY program,callee_program').all();
 let calls=0;
 for(const r of pairs){assert(programs.get(r.program).imports.some(([id])=>id===r.callee_program));calls+=r.n}
 assert.equal(pairs.length,4576);assert.equal(calls,338047);
 const hash=crypto.createHash('sha256').update(JSON.stringify([types,imports])).digest('hex');
 assert.equal(hash,'d1f2322c86dd8d3776f1084a469644b26fcf12309f91c02f5ff5b43bcae9a0b1');
 console.log('Types and imports',hash,counts);
 return [...programs].map(([id,p])=>[id,p.name,p.local,p.imports]);
}
const csv=(i,data)=>[cols[i],...data.map(row=>row.map(s=>/[",\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s).join(','))].join('\r\n')+'\r\n';
const js=groups=>'const scriptModules='+JSON.stringify(groups)+';\n';
exports.save=(types,imports)=>{
 const db=new DatabaseSync(file('events.sqlite'));
 const groups=audit(db,types,imports);
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec('CREATE TABLE IF NOT EXISTS script_types(program TEXT,local_index INTEGER,name64 TEXT,joaat TEXT,name TEXT,origin TEXT,PRIMARY KEY(program,local_index)) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS script_imports(program TEXT,module_index INTEGER,target TEXT,header_hash TEXT,first_type INTEGER,end_type INTEGER,PRIMARY KEY(program,module_index)) WITHOUT ROWID; CREATE INDEX IF NOT EXISTS script_type_keys ON script_types(joaat,name64)');
  for(const [i,rows] of [types,imports].entries()){
   db.exec('DELETE FROM '+names[i]);
   const stmt=db.prepare('INSERT INTO '+names[i]+' VALUES(?,?,?,?,?,?)');
   for(const row of rows)stmt.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(names[i]);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(names[i],rows.length,i?'Program headers and module type ranges':'Compiled type identities with dual hash checks');
  }
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
 for(const [i,rows] of [types,imports].entries())fs.writeFileSync(file(files[i]),csv(i,rows));
 fs.writeFileSync(file('Script-type-data.js'),js(groups));
};
function checkBrowser(groups,slots){
 const html=fs.readFileSync(file('Script-types.html'),'utf8'),ui={};
 assert(html.includes('<script src="Script-type-data.js">'));
 function element(){return {value:'',children:[],replaceChildren(){this.children=[]},append(...items){this.children.push(...items)}}}
 new Function('scriptModules','scriptSlots','document',html.split('<script>')[1].split('</script>')[0])(groups,slots,{createElement:element,getElementById:id=>ui[id]??=element()});
 const status=()=>ui.status.textContent,results=()=>JSON.stringify(ui.results.children);
 assert.equal(ui.programs.children.length,746);assert(status().endsWith('1,799 records'));
 ui.fresh.onclick();assert(status().endsWith('87 records'));ui.next.onclick();assert(status().startsWith('41'));ui.prev.onclick();assert(status().startsWith('1–'));
 ui.example.onclick();assert(status().endsWith('1 record'));assert(results().includes('2644334787948aa2')&&results().includes('local index 624')&&results().includes('Imported 0x7882'));
 ui.number.value='30226';ui.number.oninput();assert(results().includes('ISerializedObject'));
 ui.number.value='0';ui.number.oninput();assert(results().includes('00927a031a3a05a1'));
 ui.number.value='0xfffffff';ui.number.oninput();assert.equal(ui.results.children.length,0);
 ui.callback.onclick();assert(results().includes('Slot 6 · gamemodes.story000 · 0e8e47d1 / routine 0x3d614e'));
 ui.caller.value='e15a8196';ui.number.value='11';ui.number.oninput();
 assert(results().includes('Slot 6 · americas.worldevents.openworld · 0206057f / routine 0x2d062'));
 ui.number.value='12';ui.number.oninput();assert(results().includes('0x96b · flag 0x100'));
 ui.number.value='13';ui.number.oninput();assert(results().includes('Slot 21 · Empty')&&results().includes('Slot 0 · Special code 0x1'));
 ui.collision.onclick();assert(results().includes('362681ac2f722e71')&&results().includes('54eb15f32481f72c'));
 ui.reset.onclick();
 for(const [q,key] of [['RobberyCabinetInfo','86336a77439ca07e'],['0x4da0b18b','RobberyTillInfo'],['5c0f9f1a','2644334787948aa2'],['ISerializedObject','f87dc0f5']]){
  ui.query.value=q;ui.query.oninput();assert(results().includes(key),q);
 }
 ui.reset.onclick();ui.source.value='unknown';ui.source.oninput();assert(status().endsWith('165,227 records'));
 ui.caller.value='57612abc';ui.caller.oninput();assert(results().includes('0b164298df287da3'));
 ui.caller.value='no matching program';ui.caller.oninput();assert.equal(ui.results.children.length,0);
}
exports.verify=db=>{
 const data=names.map((name,i)=>{
  const rows=db.prepare('SELECT '+cols[i]+' FROM '+name+' ORDER BY 1,2').all().map(Object.values);
  assert(fs.readFileSync(file(files[i]),'utf8').replaceAll('\r','')===csv(i,rows).replaceAll('\r',''),files[i]);return rows;
 });
 const groups=audit(db,...data);
 assert(fs.readFileSync(file('Script-type-data.js'),'utf8').trim()===js(groups).trim());
 checkBrowser(groups,require('./script-slots.cjs').verify(db));return groups;
};
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'),{readOnly:true});
 exports.verify(db);db.close();
}
