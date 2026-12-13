const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);const db=new DatabaseSync('events.sqlite');
db.exec('BEGIN IMMEDIATE');
try{
 db.exec(`DROP VIEW IF EXISTS named_placements;CREATE VIEW named_placements AS
 SELECT p.layout,p.kind,p.model,p.asset,p.entity,v.name FROM placements p JOIN verified_names v
 ON p.model=v.id AND p.asset=v.hash AND v.kind=CASE p.kind WHEN 'peds' THEN 'ped' WHEN 'objects' THEN 'prop' END;
 DELETE FROM coverage WHERE dataset='named_placements';DELETE FROM catalog WHERE kind='namedplacement';`);
 const rows=db.prepare('SELECT * FROM named_placements ORDER BY name,layout,entity').all();
 const summary=db.prepare('SELECT layout,kind,model,asset,name,count(*) AS placements FROM named_placements GROUP BY layout,kind,model,asset,name ORDER BY name,layout').all();
 const names=new Map(db.prepare('SELECT id,name FROM program_names').all().map(r=>[r.id,r.name]));
 const refs=new Map();for(const r of db.prepare('SELECT DISTINCT layout,program FROM layout_refs').all()){if(!refs.has(r.layout))refs.set(r.layout,[]);refs.get(r.layout).push(r.program+(names.has(r.program)?' '+names.get(r.program):''))}
 const cat=db.prepare("INSERT INTO catalog VALUES('namedplacement',?,?)");
 for(const r of summary)cat.run(r.layout+'@'+r.asset,r.name+' / '+r.kind+' / '+r.model+' / '+r.asset+' / '+r.placements+' layout placements / candidate script links: '+(refs.get(r.layout)||[]).join(' · '));
 assert(rows.length>30000);
 db.prepare('INSERT INTO coverage VALUES(?,?,?)').run('named_placements',rows.length,'Placement identity join on both JOAAT and 64-bit asset ID. Script/layout links remain candidates.');
 db.exec('COMMIT');
 const fields=['name','kind','model','asset','layout','entity'],esc=v=>'"'+String(v??'').replaceAll('"','""')+'"';
 fs.writeFileSync('Named-placements.csv',[fields.join(','),...rows.map(r=>fields.map(k=>esc(r[k])).join(','))].join('\r\n')+'\r\n');
 const report={placementRows:rows.length,layoutModelPairs:summary.length,models:new Set(rows.map(r=>r.kind+':'+r.asset)).size,layouts:new Set(rows.map(r=>r.layout)).size};
 fs.writeFileSync('Named-placements.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}finally{db.close()}
