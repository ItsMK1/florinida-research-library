const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const base=path.resolve('../Lab/bench/scenario-chain/story-clips'),work=path.resolve('../Lab/story-motion'),index=JSON.parse(fs.readFileSync(path.join(work,'index/pack__story000__story000.json'),'utf8'));
assert.equal(index.archive,'pack/story000/story000.rpf');
const entries=new Map(index.entries.map(e=>[e.id,e])),game=fs.readFileSync('../../Florinida FR Pursuit Test/out/Series X/game-dir.txt','utf8').trim(),six=path.resolve('../../TKFR-work/out/vehicle-research/sixng.exe'),vice=path.resolve('../Lab/0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe');
fs.mkdirSync(base,{recursive:true});const db=new DatabaseSync('events.sqlite'),all=(sql,...a)=>db.prepare(sql).all(...a),sha=b=>createHash('sha256').update(b).digest('hex');
const hash=s=>{let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return(h>>>0).toString(16).padStart(8,'0')};
// Select against the immutable primary inventory, not the current route status, so reruns remain complete.
const targets=all("SELECT DISTINCT s.dictionary FROM scenario_conditionals c JOIN clip_sets s ON s.id=c.set_id LEFT JOIN dictionaries d ON d.id=s.dictionary WHERE d.id IS NULL ORDER BY s.dictionary");
assert.equal(targets.length,255);const decoded=[];
for(const {dictionary:id} of targets){
 const paths=all("SELECT * FROM archive_entries WHERE joaat=? AND kind='zcd'",id);assert.equal(paths.length,1,id);const source=paths[0];assert(source.path.startsWith('pack/story000/story000.rpf/'));
 const entry=entries.get(source.payload);assert(entry,id+' missing in physical index');assert.equal(entry.usize,source.size,id);
 const file=path.join(base,id+'.json');let record;
 if(fs.existsSync(file)){record=JSON.parse(fs.readFileSync(file,'utf8'));assert.equal(record.archive_path,source.path);assert.equal(record.source,source.payload)}
 else{
  const raw=execFileSync(vice,['cat',game+'/'+source.path],{windowsHide:true,maxBuffer:16777216});assert.equal(raw.length,source.size,id);
  const result=JSON.parse(execFileSync(six,['clips',source.payload,'--game',game,'--work',work,'--limit','8000','--quiet'],{windowsHide:true,encoding:'utf8',maxBuffer:16777216}));
  assert.equal(result.ok,true,id);assert.equal(result.id,source.payload);assert.equal(result.clip_count,result.clips.length,id);
  record={id,hash:source.hash,source:source.payload,archive_path:source.path,bytes:source.size,raw_sha256:sha(raw),result};fs.writeFileSync(file,JSON.stringify(record)+'\n');
 }
 assert.equal(hash(record.result.dictionary),id,id+' dictionary-name hash');assert.equal(record.result.clip_count,record.result.clips.length);
 decoded.push({...record,cache_sha256:sha(fs.readFileSync(file))});
 if(decoded.length%50===0)console.log('Decoded story dictionaries: '+decoded.length+'/'+targets.length);
}
for(let i=0;i<decoded.length;i+=70){const batch=decoded.slice(i,i+70),keys=execFileSync(vice,['hash','name64',...batch.map(r=>r.result.dictionary)],{windowsHide:true,encoding:'utf8'}).trim().toLowerCase().split(/\s+/).map(s=>s.replace(/^0x/,''));assert.equal(keys.length,batch.length);batch.forEach((r,j)=>assert.equal(keys[j],r.hash,r.id+' name64'))}
const clips=[];
for(const r of decoded){const occurrences=new Map();for(const [ordinal,c] of r.result.clips.entries()){
 const id=c.hash.toLowerCase().replace(/^0x/,''),occurrence=(occurrences.get(id)||0)+1;occurrences.set(id,occurrence);
 const validName=typeof c.name==='string'&&hash(c.name)===id,validTime=Number.isFinite(c.duration)&&c.duration>=0,validWindows=c.missing_windows===0;
 clips.push({source:r.source,ordinal,id,name:c.name,seconds:validTime?c.duration:null,bones:c.bones,tracks:c.tracks,variant:occurrence,missing_windows:c.missing_windows,verified:validName&&validTime&&validWindows?1:0,metadata:JSON.stringify(c)});
}}
db.exec('BEGIN IMMEDIATE');
try{
 for(const table of ['scenario_story_dictionaries','scenario_story_clips']){db.exec('DROP TABLE IF EXISTS '+table);db.prepare('DELETE FROM coverage WHERE dataset=?').run(table)}
 db.exec(`CREATE TABLE scenario_story_dictionaries(id TEXT PRIMARY KEY,source TEXT UNIQUE,name TEXT,hash TEXT,archive_path TEXT,bytes INTEGER,raw_sha256 TEXT,cache_sha256 TEXT,clip_count INTEGER,animations INTEGER);
 CREATE TABLE scenario_story_clips(source TEXT,ordinal INTEGER,id TEXT,name TEXT,seconds REAL,bones INTEGER,tracks INTEGER,variant INTEGER,missing_windows INTEGER,verified INTEGER,metadata TEXT,PRIMARY KEY(source,id,variant));CREATE INDEX scenario_story_clip_lookup ON scenario_story_clips(source,id);
 DELETE FROM catalog WHERE kind IN ('storydictionary','storyclip');`);
 const save=db.prepare('INSERT INTO scenario_story_dictionaries VALUES(?,?,?,?,?,?,?,?,?,?)'),clip=db.prepare('INSERT INTO scenario_story_clips VALUES(?,?,?,?,?,?,?,?,?,?,?)'),cat=db.prepare('INSERT INTO catalog VALUES(?,?,?)');
 for(const r of decoded){save.run(r.id,r.source,r.result.dictionary,r.hash,r.archive_path,r.bytes,r.raw_sha256,r.cache_sha256,r.result.clip_count,r.result.animations);cat.run('storydictionary',r.id,r.result.dictionary+' / '+r.source+' / '+r.result.clip_count+' clips / both dictionary identifiers independently checked')}
 for(const c of clips){clip.run(c.source,c.ordinal,c.id,c.name,c.seconds,c.bones,c.tracks,c.variant,c.missing_windows,c.verified,c.metadata);cat.run('storyclip',c.source+'/'+c.id+'#'+c.variant,c.name+' / '+decoded.find(r=>r.source===c.source).result.dictionary+' / '+(c.seconds==null?'unknown timing':c.seconds.toFixed(3)+' s')+' / '+(c.verified?'verified metadata':'flagged metadata; not used as a timing candidate'))}
 for(const table of ['scenario_story_dictionaries','scenario_story_clips'])db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(table,all('SELECT count(*) n FROM '+table)[0].n,'255 scenario-referenced story dictionaries / ViceRPF archive reads + SixNG 0.38.1 clips + both name hashes');
 db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
const report={dictionaries:decoded.length,clips:clips.length,verified_clips:clips.filter(c=>c.verified).length,flagged_clips:clips.filter(c=>!c.verified).length,repeated_occurrences:clips.filter(c=>c.variant>1).length,tool:'SixNG 0.38.1 and ViceRPF 0.3.3',archive:'pack/story000/story000.rpf',sources:decoded.map(r=>({id:r.id,source:r.source,hash:r.hash,archive_path:r.archive_path,bytes:r.bytes,raw_sha256:r.raw_sha256,cache_sha256:r.cache_sha256}))};
fs.writeFileSync('Scenario-story-report.json',JSON.stringify(report,null,2)+'\n');
const fields=['source','id','name','seconds','bones','tracks','variant','missing_windows','verified'],esc=v=>'"'+String(v??'').replaceAll('"','""')+'"';
fs.writeFileSync('Scenario-story-clips.csv',[fields.join(','),...clips.map(c=>fields.map(k=>esc(c[k])).join(','))].join('\r\n')+'\r\n');
db.close();console.log(JSON.stringify({...report,sources:report.sources.length},null,2));
