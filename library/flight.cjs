const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const raw=f=>JSON.parse(fs.readFileSync('../Lab/bench/'+f+'.json','utf8'));
const q=(sql,...a)=>db.prepare(sql).all(...a);
const n=t=>q('select count(*) n from '+t)[0].n;
db.exec('begin');
try{
db.exec("drop table if exists foot_calls;drop table if exists extended_calls;drop table if exists encounter_pairs;create table foot_calls(program text,site text,arg3 text,arg4 text,primary key(program,site));create table extended_calls(program text,routine text,site text,rva text,ped text,vehicle text,player_near integer,empty_near integer,wide_near integer,primary key(program,site));delete from catalog where kind='flight'");
const add=db.prepare("insert into catalog values('flight',?,?)"),foot=db.prepare('insert into foot_calls values(?,?,?,?)'),ext=db.prepare('insert into extended_calls values(?,?,?,?,?,?,?,?,?)');
for(const x of raw('foot-values'))foot.run(x.program,x.site,x.a,x.b);
for(const x of raw('extended-sites'))ext.run(x.program,x.routine,x.site,x.rva,x.entity,x.vehicle,+x.player,+x.empty,+x.wide);
assert.equal(n("foot_calls f where not exists(select 1 from routine_calls r where f.program=r.program and f.site=r.site and r.rva='44c5260')"),0);
assert.equal(n("extended_calls e where not exists(select 1 from routine_calls r where e.program=r.program and e.site=r.site and r.rva=e.rva and e.routine=r.routine)"),0);
assert.equal(n("foot_calls where arg3 is not null and arg4 is not null"),943);
assert.equal(n("foot_calls where arg4 in ('4294967295','18446744073709551615')"),0);
assert.equal(n("foot_calls f join task_checks t on t.program=f.program and t.skipped_site=f.site where t.task=55 and f.arg3='18' and f.arg4='0'"),3);
db.exec("create index if not exists by_layout_actor on placements(layout,entity);create table encounter_pairs as select distinct e.program,e.site,e.ped,e.vehicle,l.layout,p.model ped_model,v.model preset,x.model vehicle_model from extended_calls e join layout_refs l using(program) join placements p on p.layout=l.layout and p.entity=e.ped and p.kind='peds' join placements v on v.layout=l.layout and v.entity=e.vehicle and v.kind='vehicles' left join presets x on x.id=v.model where e.rva='44c5080'");
assert.equal(n("encounter_pairs where program='9d877d9e' and site='017f15' and preset='b27b43d5'"),9);
assert.equal(n("encounter_pairs where program='e27526d0' and site='01338a'"),5);
const csv=['program,name,site,ped,vehicle,layout,ped_model,preset,vehicle_model,display_name'];
const refs=q("select e.*,v.label,labelname.name title from encounter_pairs e left join vehicle_names v on v.model=e.vehicle_model left join program_names labelname on e.program=labelname.id order by e.program,e.site,e.layout");
for(const x of refs){
 const label=x.title||(x.program==='9d877d9e'?'Banana robbery candidate':'Unnamed');
 const info=[x.program,label,x.site,x.ped,x.vehicle,x.layout,x.ped_model,x.preset,x.vehicle_model,x.label];
 csv.push(info.map(e=>'"'+String(e??'').replaceAll('"','""')+'"').join(','));
 add.run(x.program+' / '+x.site,[label,'_0xEEA36FAE7FABEB0A','nearby named entity '+x.ped,'vehicle '+x.vehicle,'layout '+x.layout,'preset '+x.preset,x.label||x.vehicle_model].join(' · '));
}
for(const [id,text] of [
 ['e27526d0@12fb2','freewaychallenge · green Elegy · drivability branch · TASK_FLEE_PED 18, 0 when the check fails. Other branch references driver c91319c6, player and vehicle f9a930dc at _0xEEA36FAE7FABEB0A. Unnamed task.'],
 ['3dbf3026@70fa','dirtracermallrobbery · vehicle mission 8 gated by status 227 · alternate TASK_FLEE_PED 18, 0 gated by status 55 · repeated three times.'],
 ['9d877d9e@17a90','Banana robbery candidate · Impaler SZ · config b27b43d5 · ped 03fa3581 · named vehicle 1f3808a2 and empty reference variants.'],
 ['44c5260','TASK_FLEE_PED · 943 of 1074 trailing pairs are direct numeric constants. Zero match Test 10 values 0, -1. The 18, 0 pair occurs 15 times. Dynamic arguments remain unknown.'],
 ['44c5080','_0xEEA36FAE7FABEB0A · unnamed task · 650 sites in 134 programs · all vehicle and actor links are static candidates.']
])add.run(id,text);
for(const [t,expected] of [['foot_calls',1074],['extended_calls',837],['encounter_pairs',refs.length]]){
 assert.equal(n(t),expected);
 db.prepare('delete from coverage where dataset=?').run(t);
 db.prepare('insert into coverage values(?,?,?)').run(t,expected,'Direct flee task constants and nearby entity reference analysis across 746 programs');
}
db.exec('commit');
fs.writeFileSync('Encounter-pairs.csv',csv.join('\r\n')+'\r\n');
console.log(q("select count(*) rows,count(distinct program) programs,count(distinct program||site) sites,count(distinct layout) layouts from encounter_pairs"));
}catch(e){db.exec('rollback');throw e}finally{db.close()}
