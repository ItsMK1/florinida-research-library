const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const q=s=>db.prepare(s).all();
const md='../Lab/bench/sound-links/audio_meta/audio/';
const list=fs.readFileSync(md+'index.jsonl','utf8').trim().split(/\r?\n/).map(s=>JSON.parse(s));
const {file,objects}=list.find(e=>e.schema===166);
const folders=new Map(q("select path,offset from service_entries where archive='audio' and kind='rpf'").map(x=>[x.path,x.offset]));
const banks=q("select path,offset,name,hash from service_entries where archive='audio' and kind is null").map(x=>{
 const parent=folders.get(x.path.split('/').slice(0,2).join('/'));assert(Number.isInteger(parent));
 return [(parent+x.offset).toString(16),x.name,x.hash,x.path];
});
const selected=new Map(banks.filter(r=>/^(alarms|handcuffs|cash_register|siren|zip_ties)\.awc$/.test(r[1])).map(r=>r.slice(0,2)));
assert.equal(selected.get('277dbd000'),'alarms.awc');
const sounds=[],edges=[],relevant=[];
function parseRecord(s){
 if(!s.includes('"class":'))return;
 const obj=JSON.parse(s.slice(0,s.lastIndexOf('\n      }')+8));
 const {hash,wave,streams=[],children=[]}=obj;
 sounds.push([hash,obj.class,wave?.bank||null,wave?.container||null,wave?.stream||null,streams.length,obj.offset,obj.size]);
 for(const c of new Set(children))edges.push([hash,c]);
 const selectedStreams=new Map();
 for(const [bank,stream] of streams)if(selected.has(bank))selectedStreams.set(bank+'/'+stream,[bank,stream]);
 if(wave?.bank&&selected.has(wave.bank))selectedStreams.set(wave.bank+'/'+wave.stream,[wave.bank,wave.stream]);
 for(const [bank,stream] of selectedStreams.values())relevant.push([hash,bank,stream,Number(wave?.bank===bank&&wave?.stream===stream),streams.length]);
}
const buf=Buffer.alloc(2**20);
const fd=fs.openSync(md+file,'r');
let n,carry='';const delim='\n      {\n';
while((n=fs.readSync(fd,buf))>0){
 const pieces=(carry+buf.toString('utf8',0,n)).split(delim);
 carry=pieces.pop();
 for(const s of pieces)if(s.startsWith('        "'))parseRecord('{\n'+s);
}
fs.closeSync(fd);
parseRecord('{\n'+carry);
assert.equal(sounds.length,objects);
const fields=[
 ['audio_files','bank text primary key,name text,asset text,path text',banks,'ViceRPF nested absolute offsets. Includes metadata as well as sound banks.'],
 ['sound_objects','sound text,class integer,bank text,container text,stream text,reach integer,offset integer,size integer',sounds,'SixNG audio schema 166. No sound data included.'],
 ['sound_edges','parent text,child text',edges,'Child hash references, including unresolved references.'],
 ['service_sounds','sound text,bank text,stream text,direct integer,reach integer',relevant,'Selected bank reachability, including wrapper sounds.']
];
db.exec("begin;delete from catalog where kind='sound'");
try{
 for(const [name,schema,rows,desc] of fields){
   db.exec('drop table if exists '+name+';create table '+name+'('+schema+')');
   const insert=db.prepare('insert into '+name+' values('+rows[0].map(()=>'?').join(',')+')');
   for(const row of rows)insert.run(...row);
   db.prepare('delete from coverage where dataset=?').run(name);
   db.prepare('insert into coverage values(?,?,?)').run(name,rows.length,desc);
 }
 db.exec('create index ss_hash on sound_objects(sound);create index se_child on sound_edges(child);create index se_parent on sound_edges(parent);create index ss_bank on sound_objects(bank)');
 const idx=db.prepare("insert into catalog values('sound',?,?)");
 const csv=['bank,name,sound,stream,direct,total_streams'];
 for(const [hash,bank,stream,direct,reach] of relevant){
   idx.run(hash,selected.get(bank)+' · '+(direct?'direct':'reachable')+' · bank '+bank+' · stream '+stream+' · total streams '+reach+' · playback event unverified');
   csv.push([bank,selected.get(bank),hash,stream,direct,reach].join(','));
 }
 assert.equal(q("select * from service_sounds where bank='277dbd000' and direct=1").length,16);
 db.exec('commit');
 fs.writeFileSync('Service-sounds.csv',csv.join('\r\n')+'\r\n');
 console.log(sounds.length,edges.length,relevant.length,q("select name,bank,count(distinct sound) n,sum(direct) direct,count(distinct stream) streams from service_sounds join audio_files using(bank) group by bank").map(Object.values));
}catch(e){db.exec('rollback');throw e}finally{db.close()}
