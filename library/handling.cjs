const assert=require('node:assert/strict'),fs=require('node:fs'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const records=JSON.parse(fs.readFileSync('../Lab/bench/handling/pso/handling.json','utf8')).records;
assert.equal(records.length,1097);
const models=new Map(db.prepare('select p.model, v.make,v.label,v.asset,count(*) as presets from presets p left join vehicle_names v on p.model=v.model group by p.model').all().map(r=>[r.model,r]));
const seen=new Set();
db.exec("begin;drop table if exists handling; create table handling(ordinal integer primary key,id text,base text,mass real,brake real,steering real,components integer,source text); create index handling_id on handling(id); delete from catalog where kind='handling'; delete from coverage where dataset='handling';");
const insert=db.prepare('insert into handling values(?,?,?,?,?,?,?,?)'),add=db.prepare("insert into catalog values('handling',?,?)");
const csv=['model,asset,make,vehicle,base,mass,brake_force,steering_lock,preset_count'];
for(const [i,record] of records.entries()){
 const {handling:id,components,base,file}=record;
 const read=k=>{const values=components.filter(c=>k in c).map(c=>c[k]);return values.length===1&&Number.isFinite(values[0])?values[0]:null};
 const stats=['fMass','fBrakeForce','fSteeringLock'].map(read);
 insert.run(i,id,base,...stats,components.length,file);
 const model=models.get(id);if(!model)continue;
 assert(!seen.has(id));seen.add(id);
 const {asset,make,label,presets}=model;
 const display=stats.map(x=>x==null?'':+x.toFixed(4));
 csv.push([id,asset||'',make||'',label||'',base,...display,presets].map(x=>'"'+String(x).replaceAll('"','""')+'"').join(','));
 const summary=display.map((x,i)=>x===''?'':['mass','brake force','steering lock'][i]+' '+x).filter(Boolean);
 add.run(id,[make?make+' '+label:'Unknown vehicle',asset,'base '+base,...summary,presets+' presets','Raw record only'].filter(Boolean).join(' · '));
}
assert.equal(seen.size,339);
db.exec("insert into coverage values('handling',1097,'SixNG data.rpf handling records, direct fields only');commit");
db.close();
fs.writeFileSync('Vehicle-handling.csv',csv.join('\r\n')+'\r\n');
console.log(seen.size,'distinct preset models matched');
