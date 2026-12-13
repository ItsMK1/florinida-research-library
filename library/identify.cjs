const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite'),{execFileSync}=require('node:child_process');
process.chdir(path.resolve(__dirname,'../Lab/bench'));
const db=new DatabaseSync(path.join(__dirname,'events.sqlite'));
const loadFile=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s));
const all=(s,...a)=>db.prepare(s).all(...a);
const j32=s=>{let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return(h>>>0).toString(16).padStart(8,'0')};
const expected=new Map();
function note(kind,id,hash){
 if(!expected.has(id))expected.set(id,[]);
 expected.get(id).push({kind,hash});
}
for(const f of ['named-story.jsonl','named-script.jsonl'])for(const e of rows(f).filter(e=>e.type==='zscript'))note('script',e.joaat,e.hash);
for(const e of all("select a.joaat,a.hash from archive_entries a join motion_inventory m on a.source=m.source and a.hash=m.hash"))note('motion',e.joaat,e.hash);
for(const e of all("select distinct model,asset from placements where kind='objects'"))note('prop',e.model,e.asset);
for(const e of all("select distinct model,asset from placements where kind='peds' and asset is not null"))note('ped',e.model,e.asset);
const vocab=['../ragetools/openrage-0.2.0-windows-x64/gta6_names/vocabulary.txt','program-list.txt','observed-offline.txt','observed-small.txt','targeted.txt'].filter(f=>fs.existsSync(f));
const pool=new Set(['prop_am_banana_01a']);
for(const f of vocab)for(const line of loadFile(f).split(/\r?\n/)){
 const name=line.toLowerCase().trim();
 if(/^[a-z0-9_@./][a-z0-9_@./ -]*$/.test(name)&&expected.has(j32(name)))pool.add(name);
}
const candidates=[...pool];
const verified=[];
for(let i=0;i<candidates.length;i+=90){
 const batch=candidates.slice(i,i+90);
 const raw=execFileSync(path.resolve('../0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe'),['hash','name64',...batch],{windowsHide:true,encoding:'utf8'});
 const hashes=raw.trim().toLowerCase().split(/\s+/).map(s=>s.slice(2));assert.equal(hashes.length,batch.length);
 for(const [j,name] of batch.entries()){
  const id=j32(name);
  for(const {kind,hash} of expected.get(id))if(hashes[j]===hash)verified.push({kind,id,hash,name});
 }
}
assert(verified.filter(x=>x.kind==='script').length>=445);
db.exec('begin immediate');
try{
 db.exec("drop table if exists verified_names; create table verified_names(kind text,id text,hash text,name text,primary key(kind,id,hash)); delete from coverage where dataset='verified_names'; delete from catalog where kind='identity'");
 const add=db.prepare('insert into verified_names values(?,?,?,?)');
 const cat=db.prepare("insert into catalog values('identity',?,?)");
 for(const {kind,id,hash,name} of verified){
  add.run(kind,id,hash,name);
  if(kind==='script'){
   const old=all("select name from program_names where id=?",id)[0];
   if(old)assert.equal(old.name,name);
   else{
    db.prepare("insert into program_names values(?,?,?,'ViceRPF offline / both identifiers')").run(id,name,hash);
    db.prepare("update catalog set title=?||' / '||title where ref=? and kind in ('script','event')").run(name,id);
   }
  }else if(kind==='motion'){
   db.prepare("update motion_inventory set name=? where hash=? and name is null").run(name,hash);
   db.prepare("update catalog set title=replace(title,'Unnamed / ',?||' / ') where ref=? and kind='motion'").run(name,hash);
  }else{
   cat.run(hash,kind+' / '+name+' / '+id+' / matches both identifiers');
  }
 }
 db.exec("update coverage set records=(select count(*) from program_names),source='ViceRPF and RageTools / two identifiers' where dataset='program_names'");
 db.prepare("insert into coverage values('verified_names',?,'Offline names matching both JOAAT and 64-bit ID')").run(verified.length);
 db.exec('commit');
}catch(e){db.exec('rollback');throw e}
console.log(all('select kind,count(*) n from verified_names group by kind'),all('select count(*) n from program_names'));
db.close();
