const {DatabaseSync}=require('node:sqlite'),assert=require('node:assert/strict');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite'), all=(sql,...a)=>db.prepare(sql).all(...a);
const program='9d877d9e';
const layouts=all('select distinct layout from layout_refs where program=?',program);
assert.equal(layouts.length,9);
const points=all("select * from ambient_points where type in (select id from ambient_refs where program=? and routine='12edd')",program);
const hits=[];
for(const {layout} of layouts){
 const metadata=JSON.parse(all('select metadata from layouts where id=?',layout)[0].metadata);
 let best;
 for(const actor of metadata.peds){
  const [x,y,z]=actor.position;
  for(const p of points){
   const d=Math.hypot(x-p.x,y-p.y,z-p.z);
   if(!best||d<best.d)best={d,p,actor};
  }
 }
 const {d,p,actor}=best;
 assert(d<1.6&&actor.entity_hash==='fdc5eec6'&&p.flags.includes('NoSpawn')&&p.flags.includes('NoAttraction'));
 hits.push([layout,actor.entity_hash,actor.model_hash,p.type,p.guid,p.source,+d.toFixed(3),p.flags]);
}
db.exec('BEGIN IMMEDIATE');
try{
 db.exec("drop table if exists shop_points;delete from coverage where dataset='shop_points';delete from catalog where kind='shop';create table shop_points(layout text primary key,actor text,actor_model text,scenario text,guid text,source text,metres real,flags text)");
 for(const hit of hits){
  db.prepare('insert into shop_points values(?,?,?,?,?,?,?,?)').run(...hit);
  db.prepare("insert into catalog values('shop',?,?)").run(hit[0],'Banana robbery 9d877d9e / actor '+hit[1]+' / nearby standing point '+hit[3]+' / '+hit[6]+' m / '+hit[7]+' / proximity only');
 }
 db.prepare("insert into coverage values('shop_points',?,?)").run(hits.length,'Nearest scripted actor to selected ambient point / 9d877d9e');
 db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
db.close();
