const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const q=s=>db.prepare(s).all().map(e=>Object.values(e));
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const vs=json('../../TKFR-work/out/vehicle-research/data/vehicles/vehicles.json').vehicles;
const tow=json('../Lab/bench/md-probe/pso/data/1ace1000.json').root;
const roots=vs.flatMap(v=>(v.mods||[]).filter(e=>e.slot==='d418625e').flatMap(e=>e.elements.filter(a=>a.bone==='00000000').map(a=>[a.asset,v.model_hash,e.name])));
const names=new Map(q("select asset,make||' '||label as label from vehicle_names"));
const models=key=>[...new Set(roots.filter(r=>r[0]===key).map(e=>e[1]))];
for(const [a,m] of q("select asset,model from vehicle_names where model is not null"))assert(models(a).includes(m));
const label=a=>[names.get(a)||'Unlabelled',models(a).join('/'),a].filter(Boolean).join(' ');
const links=[],points=[];
for(const family of ['1100a0ae','46aa3ab2']){
 for(const host of tow[family]){
  for(const [field,list] of Object.entries(host.value)){
   if(field==='_struct')continue;
   const groups=['03bd7a73','efa57248'].includes(field)?list:[{key:null,value:list}];
   for(const g of groups)for(const child of g.value){
    const row=[family,field,host.key,g.key===null?'':(g.key>>>0).toString(16).padStart(8,'0'),child.key];
    links.push(row);
    const offsets=family==='1100a0ae'?child.value:[{key:null,value:child.value}];
    for(const point of offsets){
     assert.equal(point.value.length,3);assert(point.value.every(Number.isFinite));
     points.push([...row,point.key,...point.value]);
    }
   }
  }
 }
}
const wheel='3f0d910b190db6fc',flat='37bbc46694970469';
const ids=new Set(links.flatMap(r=>[r[2],r[4]]));
const named=[...new Set([...ids,...names.keys(),...roots.map(e=>e[0])])].sort();
const csv=s=>'"'+String(s??'').replaceAll('"','""')+'"';
const sheet=[['asset','label','model_ids','host_records','target_records','as_towtruck_target','as_wastelander_target']];
assert.equal(ids.size,234);assert.equal(links.length,3759);
db.exec("begin;drop table if exists vehicle_roots;drop table if exists recovery_links;drop table if exists recovery_vectors;create table vehicle_roots(asset text,model text,part text);create table recovery_links(family text,field text,host text,subgroup text,other text);create table recovery_vectors(family text,field text,host text,subgroup text,other text,variant integer,x real,y real,z real);delete from catalog where kind in ('recovery','connection');delete from coverage where dataset in ('vehicle_roots','recovery_links','recovery_vectors')");
try{
 for(const [name,rows,desc] of [['vehicle_roots',roots,'Vehicle root slot d418625e, bone 00000000'],['recovery_links',links,'All four subtrees of vehicletowinginfo'],['recovery_vectors',points,'Uninterpreted position triples by variant']]){
   const insert=db.prepare('insert into '+name+' values('+rows[0].map(()=>'?').join(',')+')');
   for(const row of rows)insert.run(...row);
   db.prepare('insert into coverage values(?,?,?)').run(name,rows.length,desc);
 }
 const idx=db.prepare('insert into catalog values(?,?,?)');
 for(const a of named){
   const asHost=links.filter(r=>r[2]===a).length,asOther=links.filter(r=>r[4]===a);
   const has=k=>asOther.some(r=>r[2]===k)?'listed':'no entry';
   sheet.push([a,names.get(a),models(a).join('/'),asHost,asOther.length,has(wheel),has(flat)]);
   idx.run('recovery',a,label(a)+' · host '+asHost+' · target '+asOther.length+' · towtruck '+has(wheel)+' · Wastelander '+has(flat)+' · table evidence only');
 }
 for(const [family,field,host,subgroup,other] of links){
   idx.run('connection',host+'/'+other,label(host)+' → '+label(other)+' · '+family+' / '+field+' '+subgroup+(host===wheel?' · towtruck':''));
 }
 assert.equal(q("select tow_model,subgroup,other_model from tow_links except select host,subgroup,other from recovery_links where field='03bd7a73'").length,0);
 assert.equal(q("select * from recovery_links where host='"+wheel+"'").length,124);
 assert.equal(q("select * from recovery_links where host='"+flat+"' or other='"+flat+"'").length,0);
 db.exec('commit');
 fs.writeFileSync('Recovery-models.csv',sheet.map(r=>r.map(csv).join(',')).join('\r\n')+'\r\n');
 console.log(roots.length,links.length,points.length,named.length,[...ids].filter(a=>models(a).length!==1).map(a=>[a,models(a)]));
}catch(e){db.exec('rollback');throw e}finally{db.close()}
