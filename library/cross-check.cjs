process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:false}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;
const assert=require('node:assert/strict');
let q=s=>db.prepare(s).all().map(e=>Object.values(e));let key="('TASK_HANDS_UP','TASK_ARREST_PED','CUFF_PED','UNCUFF_PED','SET_ENABLE_HANDCUFFS','IS_PED_CUFFED')";
const layouts=q("select id,metadata from layouts").map(([id,row])=>[id,JSON.parse(row)]);
const refs=new Map(),ambiguous=new Set(),classes=['peds','vehicles','objects','waypoints','volumes','spheres'];
for(let [id,m] of layouts){
 for(let [type,keys] of Object.entries({stage:m.stage_hashes,group:m.group_hashes,...Object.fromEntries(classes.map(a=>[a,m[a].map(e=>e.entity_hash)]))}))for(let k of keys){
  if(!/^[a-f0-9]{8}$/.test(k)||k==='00000000')continue;
  const hit=refs.get(k);
  if(hit&&(hit[0]!==id||hit[1]!==type))ambiguous.add(k);
  refs.set(k,[id,type]);
 }
}
for(let k of ambiguous)refs.delete(k);
const links=[],statements=[];
for(let [p] of q("select id from programs")){
 let t=loadFile('all-routines/script_code/'+p+'.txt'),r='';
 const headings=[...t.matchAll(/^function 0x([a-f0-9]+)\r?\n[ \t]+([a-f0-9]+)(?:[^\r\n]*?enter[.a-z]* args=(\d+) locals=(\d+))?/gm)];
 const keys=new Set(q("select routine from procedures where program='"+p+"'").flat());
 for(let [,routine,site,args,locals] of headings){
  assert.equal(parseInt(routine,16),parseInt(site,16));
  assert(keys.delete(routine));
  statements.push([p,routine,args==null?null:+args,locals==null?null:+locals]);
 }
 if(keys.size)throw Error(p+' '+keys.size+' missing '+[...keys].slice(0,3));
 for(let m of t.matchAll(/^function 0x([a-f0-9]+)|^[ \t]*([a-f0-9]+)[ \t]+02e [a-f0-9]+[ \t]+const\.u32 0x([a-f0-9]+)/gm)){
  if(m[1]){r=m[1];continue}
  let k=m[3].padStart(8,'0');
  if(refs.has(k))links.push([p,r,m[2],k,...refs.get(k)]);
 }
}
out(refs.size,links.length,new Set(links.map(a=>a[4])).size);

assert.equal(statements.length,572590);assert.equal(links.length,layouts.length===2309?255414:219189);
const count=t=>db.prepare('select count(*) n from '+t).get().n;
assert.equal(count("routine_calls r left join procedures p using(program,routine) where p.routine is null"),0);
assert.equal(count("direct_calls c left join procedures p on p.program=c.callee_program and p.routine=c.callee where p.routine is null"),0);
assert.equal(count("routine_calls r join natives n using(rva) where r.argc<>json_extract(n.metadata,'$.args')"),0);
db.exec("begin immediate");
try{
 db.exec("drop table if exists procedure_frames;create table procedure_frames(program text,routine text,inputs integer,locals integer,primary key(program,routine));drop table if exists layout_sites;create table layout_sites(program text,routine text,site text,key_id text,layout text,role text,primary key(program,site));delete from catalog where kind='placement';");
 const frame=db.prepare('insert into procedure_frames values(?,?,?,?)'),put=db.prepare('insert into layout_sites values(?,?,?,?,?,?)');
 for(let e of statements)frame.run(...e);
 for(let e of links)put.run(...e);
 db.exec('create index layout_site_link on layout_sites(layout,program); create index layout_site_id on layout_sites(key_id);create index if not exists layout_program_id on layout_refs(layout,program)');
 const add=db.prepare("insert into catalog values('placement',?,?)");
 const csv=['program,name,layout,role,sites,distinct_keys,direct_layout_constant'];
 for(let [p,name,l,type,qty,keys,matched] of q("select e.program,n.name,e.layout,e.role,count(*),count(distinct e.key_id),exists(select 1 from layout_refs a where e.program=a.program and e.layout=a.layout) from layout_sites e left join program_names n on n.id=e.program group by e.program,e.layout,e.role")){
  csv.push([p,name,l,type,qty,keys,matched].join(','));
  add.run(l,(name||'Unnamed')+' · '+p+' · '+type+' · '+qty+' sites · '+keys+' unique keys · '+(matched?'layout ID also referenced':'indirect only'));
 }
 assert.equal(count("layout_sites e where exists(select 1 from layout_refs a where e.program=a.program and e.layout=a.layout)"),layouts.length===2309?253694:216832);
 for(let t of ['procedure_frames','layout_sites']){
  db.prepare('delete from coverage where dataset=?').run(t);
  db.prepare("insert into coverage values(?,?,'All program entry headers and unambiguous layout constants')").run(t,count(t));
 }
 fs.writeFileSync(__dirname+'/Scenario-cross-check.csv',csv.join('\r\n')+'\r\n');out(csv.length-1);
 db.exec("commit");
}catch(e){db.exec("rollback");throw e}finally{db.close()}
