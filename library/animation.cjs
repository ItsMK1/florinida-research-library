const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const json=p=>JSON.parse(fs.readFileSync('../Lab/bench/'+p+'.json','utf8'));
const hash=s=>{let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return(h>>>0).toString(16).padStart(8,'0')};
const source=json('md-index/index/anim.clipdicts'),verified=new Set(json('verified-dictionaries')),subset=json('clip-analysis'),refs=json('animation-constant-refs');
for(const file of fs.readdirSync('../Lab/bench/service-clip-cache').filter(n=>n.endsWith('.json')).sort()){
 const entry=json('service-clip-cache/'+file.slice(0,-5));
 subset.push({...entry,count:entry.clips.length});
}
assert.equal(new Set(subset.map(e=>e.id)).size,681);
const entries=new Map(db.prepare("select payload,joaat,hash from archive_entries where payload like 'anim.rpf@%'").all().map(e=>[e.payload,e]));
assert.equal(source.length,52928);assert.equal(verified.size,source.length);
db.exec("begin;drop table if exists dictionaries;drop table if exists clips;drop table if exists animation_refs;create table dictionaries(source text primary key,id text,hash text,name text);create index dict_id on dictionaries(id);create table clips(source text,id text,name text,seconds real,missing integer,bones integer,tracks integer,primary key(source,id));create table animation_refs(program text,routine text,site text,id text,next_native text,instructions integer);delete from catalog where kind in ('animation','clip');");
const dict=db.prepare("insert into dictionaries values(?,?,?,?)"),clip=db.prepare("insert into clips values(?,?,?,?,?,?,?)"),ref=db.prepare("insert into animation_refs values(?,?,?,?,?,?)"),add=db.prepare('insert into catalog values(?,?,?)');
db.exec("delete from catalog where kind='dictionary'");
for(const e of source){
 const entry=entries.get(e.id);
 assert(verified.has(e.id));assert.equal(entry.joaat,hash(e.name));dict.run(e.id,entry.joaat,entry.hash,e.name);
 add.run('dictionary',entry.joaat,e.name+' · '+entry.hash+' · '+e.id);
}
for(const r of refs)ref.run(r.program,r.routine,r.site,r.id,r.native,r.dist);
const csv=['dictionary,archive,joaat,archive_id,clip,clip_id,duration_seconds,missing_windows'];
let pairs=0;
for(const e of subset){
 const key=hash(e.name);assert.equal(entries.get(e.id).joaat,key);
 const seconds=e.clips.map(c=>c.duration);
 const span=seconds.length?Math.min(...seconds).toFixed(2)+'–'+Math.max(...seconds).toFixed(2)+' s':'no duration';
 const mentions=refs.filter(r=>r.id===key).map(r=>r.program+'@'+r.routine+' '+r.native);
 const role=e.name.includes('@surrender@')?'surrender / hands up':e.name.includes('arrest@noncombat')||e.name.includes('arrest_pt2@noncombat')?'arrest / cuffing candidate':e.name.includes('carry@injured')?'injured carry / EMS':e.name.includes('carry@dead')?'coroner / carry':/duffle|duffel/.test(e.name)?'bag / prop':e.name.includes('handcuffed')?'restrained movement':/cashier|shopkeep|robbery|store_clerk/.test(e.name)?'shop robbery candidate':'motion reference';
 add.run('animation',key,role+' · '+e.name+' · '+entries.get(e.id).hash+' · '+e.count+' clips · '+span+(mentions.length?' · '+mentions.join(' · '):''));
 for(const c of e.clips){
  assert.equal(c.id,hash(c.name));assert.equal(c.missing,0);
  clip.run(e.id,c.id,c.name,c.duration,c.missing,c.bones,c.tracks);
  if(e.name.endsWith('@noncombat')&&c.name.endsWith('_att')){
   const other=e.clips.find(v=>v.name===c.name.replace(/_att$/,'_vic'));
   assert.equal(other.duration,c.duration);pairs++;
  }
  add.run('clip',c.id,role+' · '+c.name+' · '+c.duration.toFixed(2)+' s · '+e.name+' · '+key);
  csv.push([e.name,e.id,key,entries.get(e.id).hash,c.name,c.id,c.duration.toFixed(4),c.missing].map(s=>'"'+String(s).replaceAll('"','""')+'"').join(','));
 }
}
assert.equal(pairs,34);
for(const [t,n] of [['dictionaries',52928],['clips',4679],['animation_refs',418]]){
 assert.equal(db.prepare('select count(*) n from '+t).get().n,n);
 db.prepare('delete from coverage where dataset=?').run(t);
 db.prepare('insert into coverage values(?,?,?)').run(t,n,'SixNG named anim dictionaries / ViceRPF ID checks / selected clip metadata and direct constant matches');
}
db.exec("commit");db.close();
fs.writeFileSync('Animation-clips.csv',csv.join('\r\n')+'\r\n');
console.log(pairs,'paired noncombat roles checked');
