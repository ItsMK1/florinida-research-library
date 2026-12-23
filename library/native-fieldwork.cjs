'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=name=>path.join(__dirname,'Native-fieldwork.'+name);
const load=()=>JSON.parse(fs.readFileSync(file('json'),'utf8'));
function verify(db,d=load()){
 const list=d.output;
 assert.equal(list.length,15);
 const count=list.reduce((n,r)=>n+r.sites.length,0);
 assert.equal(count,464);
 assert.equal(new Set(list.flatMap(r=>r.sites.map(x=>x.program))).size,100);
 assert.equal(list.filter(x=>x.alias).length,4);
 assert.equal(Object.keys(d.kerosene.tables).length,22);
 assert.equal(db.prepare('select count(*) n from native_field_sites').get().n,count);
 assert.equal(db.prepare('select count(*) n from native_field_notes').get().n,list.length);
 const notes=db.prepare('select * from native_field_notes where id=?');
 const site=db.prepare('select * from native_field_sites where program=? and site=?');
 const raw=db.prepare('select c.*,p.name as script from routine_calls c left join program_names p on c.program=p.id where c.rva=? order by c.program,c.site');
 for(const r of list){
  assert.equal(db.prepare('select hash from natives where rva=?').get(r.rva).hash,r.id);
  const prev=notes.get(r.id);
  assert.equal(prev.note,r.note);
  assert.equal(db.prepare("select title from catalog where kind='native' and ref=?").get(r.id).title,prev.title);
  const calls=raw.all(r.rva);
  assert.equal(calls.length,r.sites.length);
  for(const [i,s] of r.sites.entries()){
   const c=calls[i],saved=site.get(s.program,s.site);
   for(const k of ['program','script','routine','site','argc','results'])assert.equal(c[k],s[k]);
   assert.equal(saved.id,r.id);
   assert.deepEqual([saved.tail,saved.comparison,saved.branch],[s.tail,s.compare,s.next]);
  }
 }
 assert.equal(list[0].sites.find(x=>x.program==='12eb4cc4'&&x.site==='001f72').compare,'gt 0.2');
 assert.equal(list.flatMap(x=>x.sites).filter(x=>x.compare).length,82);
 console.log('Checked 464 native sites, 82 immediate float comparisons and 15 enriched records across 100 scripts.');
}
function install(db,d){
 assert.equal(db.prepare('select count(*) n from catalog').get().n,857994);
 db.exec('begin immediate');
 try{
 db.exec('CREATE TABLE native_field_notes(id TEXT PRIMARY KEY, original TEXT NOT NULL, title TEXT NOT NULL, note TEXT NOT NULL) WITHOUT ROWID; CREATE TABLE native_field_sites(program TEXT,site TEXT,id TEXT REFERENCES native_field_notes(id),tail TEXT,comparison TEXT,branch TEXT,PRIMARY KEY(program,site)) WITHOUT ROWID;');
 const add=db.prepare('insert into native_field_notes values(?,?,?,?)'),site=db.prepare('insert into native_field_sites values(?,?,?,?,?,?)');
 for(const r of d.output){
  const prior=db.prepare("select title from catalog where kind='native' and ref=?").get(r.id).title;
  const label=r.alias?'ViceHook '+r.alias.confidence+' / '+r.alias.name:r.topic+' / '+r.title;
  const title=prior+' / '+label+' / '+r.sites.length+' script sites';
  add.run(r.id,prior,title,r.note);
  assert.equal(db.prepare("update catalog set title=? where kind='native' and ref=? and title=?").run(title,r.id,prior).changes,1);
  for(const s of r.sites)site.run(s.program,s.site,r.id,s.tail,s.compare,s.next);
 }
 for(const t of ['native_field_sites','native_field_notes'])db.prepare('insert into coverage(dataset,records,source) values(?,?,?)').run(t,db.prepare('select count(*) n from '+t).get().n,'Native-fieldwork.json');
 verify(db,d);
 db.exec('commit');
 }catch(e){db.exec('rollback');throw e}
}
if(require.main===module){
 const {DatabaseSync}=require('node:sqlite'),apply=process.argv.includes('--apply');
 const db=new DatabaseSync(path.join(__dirname,'events.sqlite'),{readOnly:!apply});
 if(apply)install(db,load());else verify(db);
 db.close();
}
module.exports={verify};
