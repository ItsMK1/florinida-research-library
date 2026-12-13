const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const read=f=>fs.readFileSync('../Lab/bench/'+f,'utf8').replace(/^\uFEFF/,'');
const objects=JSON.parse(read('behavior-config/pso/anim/1062d4000.json')).objects;
const summary=objects['2de668a43e7b0f63'][0];
const groups=objects['78f1860a00000101'];
const hex=n=>(n>>>0).toString(16).padStart(8,'0');
const xml=read('metadata/anim.rpf/anim/clip_sets/runtime_clip_sets.zmt.xml');
const header=Buffer.from(xml.match(/<_0x92A55D9A hex="1">([0-9a-f]+)</i)[1],'hex');
assert.equal(header.readUInt32LE(0),groups.length);
assert.equal(header.readUInt32LE(4),65673);
assert.equal(summary.ClipSets.length,32767);
let seen=0;
try{
db.exec("begin;drop table if exists clip_sets;drop table if exists carry_fields;create table clip_sets(id text primary key,dictionary text,variant text,flags text);create index set_dictionary on clip_sets(dictionary);create table carry_fields(ordinal integer,config text,field text,value text);create index config_links on carry_fields(config,value);delete from catalog where kind in ('clipset','evidence')");
const insert=db.prepare('insert into clip_sets values(?,?,?,?)'),field=db.prepare('insert into carry_fields values(?,?,?,?)'),add=db.prepare('insert into catalog values(?,?,?)');
for(const bucket of groups){
 assert.equal(bucket.b8794c89.length,16);
 for(const [i,pair] of bucket['93c495af'].entries()){
  const tag=bucket.b8794c89[i];
  if(tag===128)continue;
  assert.equal(pair.Key & 127,tag);
  const sample=summary.ClipSets[seen++];
  if(sample){assert.equal(pair.Key,sample.key);assert.deepEqual(pair.Item,sample.value)}
  assert.equal(pair.Item.a9ef18ff.length,2);
  insert.run(hex(pair.Key),...pair.Item.a9ef18ff.map(hex),hex(pair.Item['25e2d44d']));
 }
}
assert.equal(seen,65673);
const configs=read('metadata/data.rpf/data/ai/carrydata.zmt.xml').split('<Item type="_0x00000100">').slice(1);
assert.equal(configs.length,870);
for(const [i,xml] of configs.entries()){
 const values=[...xml.matchAll(/<_0x([A-F0-9]+)>0x([A-F0-9]{8})</g)];
 const config=xml.match(/<_0x6098A50E>([^<]+)</)[1].toLowerCase().replace(/^0x/,'');
 assert(/^[0-9a-f]{8}$/.test(config)||config==='loco_dog_leash_handle');
 for(const [,k,v] of values)if(v!=='00000000'&&k!=='6098A50E')field.run(i,config,k.toLowerCase(),v.toLowerCase());
}
const q=sql=>db.prepare(sql).all();
const qty=t=>db.prepare('select count(*) n from '+t).get().n;
assert.equal(qty('clip_sets s join dictionaries d on d.id=s.dictionary'),58865);
const rows=q("select distinct s.id,d.id dict,d.name from clip_sets s join dictionaries d on s.dictionary=d.id join clips c using(source)");
for(const x of rows)add.run('clipset',x.id,x.name+' · dictionary '+x.dict+' · runtime_clip_sets');
const trace=q("select distinct a.config,b.config link,s.id clipset,s.dictionary,c.name from carry_fields a join carry_fields b on a.value=b.config join clip_sets s on b.value=s.id join dictionaries d on s.dictionary=d.id join clips c using(source) join carry_fields f on f.ordinal=b.ordinal and f.value=c.id where a.field='30b9db63' and b.field='ea122348' and f.field='b28db440' and a.config='e6e49fba'");
assert.equal(trace.length,1);assert.equal(trace[0].name,'idle_ped2');assert.equal(trace[0].dictionary,'8ec49363');
const bags=q("select distinct a.config,c.name from carry_fields a join carry_fields b on a.value=b.config join clip_sets s on b.value=s.id join dictionaries d on s.dictionary=d.id join clips c using(source) join carry_fields f on f.ordinal=b.ordinal and f.value=c.id where a.field='30b9db63' and b.field='ea122348' and f.field='b28db440' and d.id='b4667c7d'");
assert.equal(bags.length,11);
for(const bag of bags){
 assert.equal(bag.name,'idle_ground_duffle');
 add.run('evidence',bag.config,'Bag prop · '+bag.config+' → 898e8e19 → set 85f0f585 → dictionary b4667c7d → idle_ground_duffle 1aa523c9 · ground pose, no proof of hand placement');
}
const details=[
 ['e6e49fba','Injured carry · TASK_CARRIABLE · config → a9fdb44d → set 14f1e66e → dictionary 8ec49363 → idle_ped2 8649ab47 · 7 task calls, 3 requests and 1 load check across 2 programs.'],
 ['80b5a349','ecogroupfracking · carry config e6e49fba · routine 1c449 checks state for ped 0a1eff77 and references the player as the other entity. In 1d69d the same named ped appears at DETACH_ENTITY. Branch conditions unconfirmed.'],
 ['0fa08ab5','stuntpromoterstadiumjump · carry config e6e49fba · routine 10f73 includes a load check and a task with an empty second entity reference.'],
 ['ab5ca883','escapetime · cuffed get-up to prone · 1c2571b7 plus front clip 89f230a2 before an unnamed native in 25991. No proof of restraint application.'],
 ['de343eee','billionairefinale · surrender idle a1bf7c53 · REQUEST_ANIM_DICT at 17869 and REMOVE_ANIM_DICT at 17a76. No direct evidence of which entry clip is used by TASK_HANDS_UP.']
];
for(const row of details)add.run('evidence',...row);
for(const t of ['clip_sets','carry_fields']){
 db.prepare('delete from coverage where dataset=?').run(t);
 db.prepare('insert into coverage values(?,?,?)').run(t,qty(t),'SixNG runtime clip set buckets checked against ViceRPF count or carry data XML values');
}
console.log(seen,rows.length,trace);
db.exec('commit');
}catch(e){db.exec('rollback');throw e}finally{db.close()}
