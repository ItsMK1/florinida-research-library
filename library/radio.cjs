const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const files='../Lab/bench/sound-links/';
const data=JSON.parse(fs.readFileSync(files+'dispatch/dispatch.json','utf8'));
const found=fs.readFileSync(files+'script_code/find.jsonl','utf8').trim().split(/\r?\n/).map(s=>JSON.parse(s));
assert.equal(found.length,17);
db.exec("begin;drop table if exists radio_rules;drop table if exists radio_slots;drop table if exists radio_constants;create table radio_rules(bank text,id text,label text,root integer,lookup integer,variants integer,primary key(bank,id));create table radio_slots(bank text,rule text,variant integer,position integer,slot text,label text);create table radio_constants(program text,routine text,site text,id text);delete from catalog where kind='radio';");
const rule=db.prepare('insert into radio_rules values(?,?,?,?,?,?)'),slot=db.prepare('insert into radio_slots values(?,?,?,?,?,?)'),ref=db.prepare('insert into radio_constants values(?,?,?,?)'),add=db.prepare("insert into catalog values('radio',?,?)");
const csv=['bank,event,key,variants,distinct_inputs'];
for(const g of data.grammars){
 const bank=g.entry_id.split('@')[1];
 const root=new Set(g.root_events.map(s=>s.toLowerCase().trim()));
 const slots=new Map(g.slots.map(e=>[e.key_hash,e.name]));
 let n=0;
 for(const r of g.rules){
  const id=r.key_hash,active=root.has(r.name.toLowerCase().trim());
  rule.run(bank,id,r.name,+active,+r.is_lookup_table,r.lines.length);
  const uses=new Set();
  for(const [i,line] of r.lines.entries())for(const [j,p] of line.parts.entries()){
   if(p.kind!=='slot')continue;
   assert(slots.has(p.slot_hash));
   uses.add(p.slot_name);
   slot.run(bank,id,i,j,p.slot_hash,p.slot_name);
  }
  if(!active)continue;
  n++;
  const label=r.name.replace(/^(\w+): /,'$1 / ');
  const inputs=[...uses].join(' · ');
  add.run(bank+' / '+id,label+' · '+r.lines.length+' variants'+(inputs?' · inputs across variants / '+inputs:' · no variable input'));
  csv.push([bank,label,id,r.lines.length,inputs].map(s=>'"'+String(s).replaceAll('"','""')+'"').join(','));
 }
 assert.equal(n,root.size);
}
for(const f of found)ref.run(f.script,f.function,f.offset,f.value);
assert.equal(db.prepare("select count(*) n from radio_constants join radio_rules using(id) where root=1").get().n,0);
for(const [t,n] of [['radio_rules',650],['radio_slots',2466],['radio_constants',17]]){
 assert.equal(db.prepare('select count(*) n from '+t).get().n,n);
 db.prepare('delete from coverage where dataset=?').run(t);
 db.prepare('insert into coverage values(?,?,?)').run(t,n,'SixNG dispatch grammar and script constants. Metadata only, no speech text or audio');
}
assert.equal(csv.length,499);
db.exec('commit');db.close();
fs.writeFileSync('Radio-events.csv',csv.join('\r\n')+'\r\n');
console.log('498 root events. No direct root constants.');
