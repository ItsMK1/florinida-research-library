const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const q=s=>db.prepare(s).all().map(e=>Object.values(e));
const b=fs.readFileSync('../Lab/bench/sound-links/relations/audio.rpf/224809cfb0444ed7.rpf/eea904bacae41bbe.bin');
const word=pos=>b.readUInt32LE(pos),hex=n=>n.toString(16).padStart(8,'0');
let p=8+word(4);const sections=[];for(let w of [1,1,8,4,4,4,8,4]){let size=word(p);sections.push([p+4,size]);p+=4+w*size}if(p!==b.length)throw Error('unexpected byte count');const [,,keys,,,,refs,positions]=sections;
const types=new Map(q('select sound,class from sound_objects'));let links=new Map(),stats={},r=0;const entries=q("select offset+8 as start,offset+size+8 as end,sound,class from sound_objects order by offset");let skip=0,missing=0,back=0,cycles=0;
for(let i=0;i<positions[1];i++){let pos=word(positions[0]+4*i);while(entries[r][1]<=pos)r++;
 const [start,end,sound,cls]=entries[r];if(pos<start||pos+4>end){skip++;continue}
 let idx=word(pos);if(idx>=refs[1]){missing++;continue}
 let key=hex(word(refs[0]+idx*8)),kind=word(refs[0]+idx*8+4);stats[kind]=(stats[kind]||0)+1;
 if(!types.has(key)){back++;continue}if(sound===key)cycles++;
 if(!links.has(sound))links.set(sound,[]);links.get(sound).push({key,kind,slot:pos-start,cls,t:types.get(key)});
}
const waves=new Map(q("select sound,bank,stream from sound_objects where bank is not null").map(([a,b,c])=>[a,[b,c]]));function terminals(id){let results=[],seen=new Set([id]);for(let s of seen){if(waves.has(s))results.push([s,...waves.get(s)]);if(types.get(s)===49)continue;for(let e of links.get(s)||[])if(e.kind===2)seen.add(e.key)}return results}
assert.equal(skip+missing,0);assert.equal(word(0),166);
assert.equal(keys[1],entries.length);
const positionsByHash=new Map(entries.map(([start,end,s,c])=>[s,start]));
for(let i=0;i<keys[1];i++){
 const at=keys[0]+i*8;
 assert.equal(positionsByHash.get(hex(word(at))),8+word(at+4));
}
const connections=[],events=[],eventHits=[];
for(const [s,refs] of links)for(const e of refs)if(e.kind===2)connections.push([s,e.slot,e.key]);
for(const [start,end,s,c] of entries){
 assert.equal(b[start],c);
 if(c!==49)continue;
 const items=b.readUInt16LE(start+5);assert.equal(end-start,7+items*12);
 for(let i=start+7;i<end;i+=12){
   const name=hex(word(i)),ref=word(i+4),extra=word(i+8);assert(ref<refs[1]);
   const child=hex(word(refs[0]+ref*8)),kind=word(refs[0]+ref*8+4);
   events.push([s,name,child,kind,extra===4294967295?null:extra]);
 }
}
const picks=new Map(q("select bank,name from audio_files where name in ('alarms.awc','cash_register.awc','handcuffs.awc','siren.awc','zip_ties.awc')"));
const graph=new Map();
for(const [parent,,child] of connections)if(types.get(parent)!==49){
 if(!graph.has(child))graph.set(child,[]);
 graph.get(child).push(parent);
}
const found=new Map();
for(const [h,[bank,stream]] of waves)if(picks.has(bank)){
 const seen=new Set([h]);
 for(const c of seen)for(const parent of graph.get(c)||[])seen.add(parent);
 for(const c of seen){
   if(!found.has(c))found.set(c,[]);
   found.get(c).push([bank,stream,h]);
 }
}
for(const [set,event,child,kind] of events)if(kind===2&&found.has(child)){
 const reach=terminals(child).length;
 for(const [bank,stream,h] of found.get(child))eventHits.push([set,event,child,bank,stream,h,reach]);
}
assert.equal(eventHits.filter(e=>e[4]==='0f4ca07f').length,3);
assert(eventHits.some(e=>e[0]==='80f7d327'&&e[1]==='11de9f6c'&&e[4]==='0f4ca07f'&&e[6]===1));
const cfg=JSON.parse(fs.readFileSync('../Lab/bench/behavior-config/pso/data/1ab96000.json','utf8')).root.afd5e93e;
assert.equal(hex(cfg[29].Item['00225e22']),'80f7d327');assert.equal(hex(cfg[42].Item.bdfb6662.SoundSet),'80f7d327');
const tables=[
 ['audio_links','parent text,slot integer,child text',connections,'Local schema 166 type 2 references with a known object at both ends'],
 ['audio_events','soundset text,event text,child text,kind integer,extra integer',events,'All class 49 keys, including unresolved and external references'],
 ['audio_routes','soundset text,event text,child text,bank text,stream text,wave text,terminal_count integer',eventHits,'Service bank events through local type 2 references, stopping at nested sets']
];
db.exec("begin;delete from catalog where kind in ('alarm','sound','soundcheck')");
try{
 for(const [t,cols,data,desc] of tables){
   db.exec('drop table if exists '+t+';create table '+t+'('+cols+')');
   const stmt=db.prepare('insert into '+t+' values('+data[0].map(()=>'?').join(',')+')');
   for(const row of data)stmt.run(...row);
   db.prepare('delete from coverage where dataset=?').run(t);
   db.prepare('insert into coverage values(?,?,?)').run(t,data.length,desc);
 }
 db.exec("create index ae_idx on audio_events(soundset,event);create index al_parent on audio_links(parent);create index al_child on audio_links(child)");
 const insert=db.prepare('insert into catalog values(?,?,?)');
 for(const [h,rows] of found)for(const [bank,stream,root] of rows)insert.run('sound',h,picks.get(bank)+' · '+(h===root?'direct':'indirect')+' · bank '+bank+' · stream '+stream+' · wave '+root+' · local type 2 references');
 for(const [bank,name] of picks){
  const w=[...waves].filter(([,[k]])=>k===bank);
  insert.run('soundcheck',bank,name+' · '+w.length+' direct · '+eventHits.filter(r=>r[3]===bank).length+' local event paths · '+(w.length?'playback untested':'no mapped sound in this schema'));
 }
 for(const [set,event,child,bank,stream,h,count] of eventHits)insert.run('alarm',set+'/'+event,picks.get(bank)+' · '+stream+' · '+child+' → '+h+' · '+count+' mapped waves'+(stream==='0f4ca07f'?' · listener confirmed business alarm · native playback untested':'')+(set==='80f7d327'?' · robbery configuration 29 and 42':''));
 db.exec('commit');
 fs.writeFileSync('Audio-routes.csv',['soundset,event,child,bank,stream,wave,mapped_waves',...eventHits.map(e=>e.join(','))].join('\r\n')+'\r\n');
 console.log(connections.length,events.length,eventHits.length,found.size);
}catch(e){db.exec('rollback');throw e}finally{db.close()}
