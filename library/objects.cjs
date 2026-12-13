const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(path.resolve(__dirname,'../Lab/bench'));
const db=new DatabaseSync(path.join(__dirname,'events.sqlite'));
const loadFile=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s));
const all=(s,...a)=>db.prepare(s).all(...a);
const j32=s=>{let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return(h>>>0).toString(16).padStart(8,'0')};
const mds=[['ai/carrydata','6098A50E','00000100'],['scenario/info/carry','ACEC22BE','4D378A77'],['scenario/conditionalanims/carry_ca','ACEC22BE','81BAD288']];const mdsets=mds.map(([path,field,type])=>{let xml=loadFile('metadata/data.rpf/data/'+path+'.zmt.xml');let s=xml.split('<Item type="_0x'+type+'">').slice(1);return {path,items:s.map(t=>t.match(new RegExp('<_0x'+field+'>([^<]+)'))?.[1]?.toLowerCase().replace(/^0x/,''))}});
assert.equal(json('levels-check.json').count,526538);
const tables=['level_links','carry_keys','carry_refs'];
db.exec('BEGIN IMMEDIATE');
try {
for(const t of tables){
 db.exec('DROP TABLE IF EXISTS '+t);
 db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
}
db.exec("DELETE FROM catalog WHERE kind IN ('carry','prop');CREATE TABLE level_links(path TEXT,hash TEXT,joaat TEXT,name TEXT,kind TEXT,size INTEGER);CREATE INDEX level_hash ON level_links(hash);CREATE TABLE carry_keys(bank TEXT,id TEXT);CREATE TABLE carry_refs(program TEXT,routine TEXT,site TEXT,id TEXT);CREATE INDEX carry_id ON carry_refs(id)");
const link=db.prepare('insert into level_links values(?,?,?,?,?,?)');
for(const r of rows('level-links.jsonl'))link.run(...r);
const carry=db.prepare('insert into carry_keys values(?,?)');
for(const g of mdsets)for(const id of g.items)carry.run(g.path,/^[0-9a-f]{8}$/.test(id)?id:j32(id));
const ref=db.prepare('insert into carry_refs values(?,?,?,?)');
for(const r of rows('carry-refs/script_code/find.jsonl'))ref.run(r.script,r.function,r.offset,r.value);
const cat=db.prepare("insert into catalog values(?,?,?)");
for(const e of all("select l.hash,x.model,l.path,count(distinct x.layout) as n from level_links l join placements x on l.hash=x.asset where x.kind='objects' group by l.hash,x.model,l.path")){
 cat.run('prop',e.hash,(e.model==='7e2afdb7'?'Banana prop / ':'')+e.model+' / '+e.n+' layouts / '+e.path);
}
for(const e of all("select id,count(distinct program) as n from carry_refs group by id"))cat.run('carry',e.id,'Carry table key / '+e.n+' programs contain this constant / actor role unknown');
cat.run('carry','774bf99e','Routine 8437 / optimal carry config and TASK_CARRIABLE / ten linked layouts contain one distinct fast-food prop 7c2559c6a0b414af / human carry unverified');
for(const e of all("select hash,path from service_entries where name like '%carry%'"))cat.run('carry',e.hash,e.path);
for(const table of tables){
 const n=all('select count(*) n from '+table)[0].n;
 db.prepare('insert into coverage values(?,?,?)').run(table,n,table==='level_links'?'Selected metadata from levels.rpf':'Carry data and scenario table search');
 console.log(table,n);
}
db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
db.close();
