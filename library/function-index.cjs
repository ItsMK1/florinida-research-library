process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:true}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;
const assert=require('node:assert/strict');

const natives=db.prepare("select * from natives order by name").all(),programs=new Map(db.prepare("select id,name from program_names").all().map(p=>[p.id,p.name]));
const labels=new Map(db.prepare('select * from native_label_review').all().map(r=>[r.hash,r]));
const decisions=new Map(db.prepare('SELECT hash,decision FROM native_review_decisions').all().map(r=>[r.hash,r.decision]));
const byRva=new Map(natives.map(n=>[n.rva,{...n,meta:JSON.parse(n.metadata),refs:new Map(),near:new Map(),examples:[],calls:0,returns:new Set()}]));
let prev=null,total=0;
function adjacent(a,b){if(a!==b&&b.confidence!=='unnamed')a.near.set(b.name,1+(a.near.get(b.name)||0))}
for(const row of db.prepare('select * from routine_calls order by program,routine,length(site),site').iterate()){
 const f=byRva.get(row.rva);assert(f);assert.equal(f.meta.args,row.argc);
 if(prev&&prev.program===row.program&&prev.routine===row.routine){
  let g=byRva.get(prev.rva);adjacent(f,g);adjacent(g,f);
 }
 prev=row;total++;f.calls++;f.returns.add(row.results);
 if(!f.refs.has(row.program))f.refs.set(row.program,[0,row.routine,row.site]);
 f.refs.get(row.program)[0]++;
}
assert.equal(total,1310990);
const data=[],csv=['name,namespace,hash,rva,confidence,argument_slots,parameter_types,result_slots_observed,sites,scripts,adjacent_named_calls'];
for(let f of byRva.values()){
 const near=[...f.near.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8);
 const refs=[...f.refs.entries()].map(([p,[count,r,s]])=>[p,programs.get(p)||'',count,r,s]).sort((a,b)=>b[2]-a[2]);
 const fields=[f.name,f.meta.namespace||'',f.hash,f.rva,f.confidence,f.meta.args,(f.meta.params||[]).join(' '),[...f.returns].sort().join('/'),f.calls,refs.length];
 csv.push([...fields,near.map(([name,count])=>name+' ('+count+')').join(' / ')].map(s=>'"'+String(s).replaceAll('"','""')+'"').join(','));
 data.push([...fields,near,refs,labels.get(f.hash)||null,decisions.get(f.hash)||'']);
}
assert.equal(data.length,6829);assert.equal(data.filter(r=>r[8]>0).length,6800);assert.equal(data.reduce((n,r)=>n+r[9],0),146093);
fs.writeFileSync(__dirname+'/Native-reference.csv',csv.join('\r\n')+'\r\n');
fs.writeFileSync(__dirname+'/Function-data.js','const functionsByName='+JSON.stringify(data).replace(/</g,'\\u003c')+';\n');
out(data.length,total,fs.statSync(__dirname+'/Function-data.js').size);
db.close();
