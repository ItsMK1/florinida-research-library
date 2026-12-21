// Series X 1.0.2.1. Import the short list only after checking both archive identifiers.
// OpenRage 0.2.0 names and confidences (MIT). Original NativeDB rows stay unchanged.
const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8'),lines=f=>read(f).trim().split(/\r?\n/);
const sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const dir='../Lab/ragetools/openrage-0.2.0-windows-x64/gta6_script_names/';
const inputs={
 'natives-gta6-merged.json':'5256aaaabf2df2302c9f38c0a28f06b32b8a52639a723278e0c5349a4d3d8f50',
 'natives-gta6-labels.tsv':'8b2c32616b75d7238568440ec729a98252ad2498e8bf5b05be96fb172180365d',
 'handlers.tsv':'32db4c4e7f801fb5a896c4b8bc511646dc48bdb75b4b41f72715e3f9786d9f6c'
};
for(const [f,digest] of Object.entries(inputs))assert.equal(sha(dir+f),digest,f);
const db=new DatabaseSync('events.sqlite'),all=s=>db.prepare(s).all();
const resources=new DatabaseSync('Resources.sqlite',{readOnly:true});
const archives=resources.prepare("SELECT joaat,hash FROM files WHERE kind='zscript'").all();
const signatureNotes=require('./native-signatures.cjs').verify(db,resources);
const patternNotes=require('./native-call-patterns.cjs').verify(db);
const presetNotes=require('./investigation.cjs').verify(db);
resources.close();
const files=new Map(archives.map(r=>[r.joaat,r.hash]));
assert.equal(files.size,746);
const scripts=['Script-name-matches.csv','Script-name-followup.csv','Script-name-text.csv','Script-name-families.csv','Script-name-prefixes.csv','Script-name-layouts.csv','Script-name-references.csv','Script-name-kerosene.csv','Script-name-recordings.csv','Script-name-tasks.csv'].flatMap(f=>lines(f).slice(1).map(l=>l.split(',')));
assert.equal(new Set(scripts.map(r=>r[0])).size,278);
const researchIds=new Set(lines('Script-name-kerosene.csv').slice(1).map(line=>line.split(',')[0]));
const aliases=new Map(lines('Native-alias-notes.csv').slice(1).map(l=>l.split(',')));
const checks=new Map(lines('Native-conflict-checks.csv').slice(1).map(l=>l.split(',')).map(([hash,...r])=>[hash,r]));
assert.equal(aliases.size,24);assert.equal(checks.size,241);
const nearby=require('./native-neighbors.cjs').verify(db);
for(const [hash,note] of nearby){assert(!aliases.has(hash));aliases.set(hash,note)}
for(const [hash,note] of require('./native-routines.cjs').verify(db)){assert(!aliases.has(hash));aliases.set(hash,note)}
for(const [hash,note] of require('./native-parents.cjs').verify(db)){assert(!aliases.has(hash));aliases.set(hash,note)}
for(const [hash,note] of require('./native-windows.cjs').verify(db)){assert(!aliases.has(hash));aliases.set(hash,note)}
const operands=require('./native-operands.cjs').verify(db);
for(const [hash,note] of operands.accepted){assert(!aliases.has(hash));aliases.set(hash,note)}
const branchNotes=require('./native-branches.cjs').verify(db);
const evidence=require('./native-inputs.cjs').verify(db);
const disputed='bf3072e0cffae89e';
branchNotes.set(disputed,branchNotes.get(disputed)+'. '+evidence.detail+'. '+require('./interaction-callbacks.cjs').note);
for(const hash of branchNotes.keys())assert(operands.held.has(hash));
const requests=require('./native-requests.cjs').verify(db);
for(const [hash,note] of requests){assert(!aliases.has(hash));aliases.set(hash,note)}
const typeCheck=require('./native-types.cjs').verify(db);
assert(!aliases.has(typeCheck.hash));aliases.set(typeCheck.hash,typeCheck.note);
const goalID='a2bd4f18e965537b';
branchNotes.set(goalID,branchNotes.get(goalID)+'. '+typeCheck.goal);
const fresh=new Map(lines('Native-reader-counts.csv').slice(1).map(l=>l.split(',')).map(([rva,n,p])=>[rva,[+n,+p]]));
assert.equal(fresh.size,6829);
const contexts=lines('Native-context-sites.csv').slice(1).map(l=>l.split(','));
const contextCount=key=>contexts.filter(r=>r[0]===key).length;
assert.equal(contextCount('bf3072e0cffae89e'),154);
assert.equal(contextCount('27af2b2cb362ac7b'),78);
assert.equal(contextCount('6fd083ffcf8d1155'),53);
const vice='../Lab/0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe';
const hex=x=>x.toLowerCase().replace(/^0x/,'');
for(const [kind,col] of [['joaat',0],['name64',2]]){
 const hashes=execFileSync(vice,['hash',kind,...scripts.map(r=>r[1])],{windowsHide:true,encoding:'utf8'}).trim().split(/\s+/).map(hex);
 assert.deepEqual(hashes,scripts.map(r=>r[col]));
}
for(const [id,name,key] of scripts){assert.match(name,/^[a-z0-9]+(?:[._][a-z0-9]+)*$/);assert.equal(files.get(id),key)}
const merged=JSON.parse(read(dir+'natives-gta6-merged.json')),source=new Map();
assert.match(merged.build,/Xbox 1\.0\.2\.1/);
for(const [ns,group] of Object.entries(merged))if(ns!=='build')
 for(const [hash,v] of Object.entries(group)){assert(!source.has(hex(hash)));source.set(hex(hash),{ns,...v})}
const tsv=(file,skip)=>new Map(lines(dir+file).slice(skip).map(l=>l.split('\t')).map(r=>[hex(r[0]),r]));
const handlers=tsv('handlers.tsv',1),guesses=tsv('natives-gta6-labels.tsv',2);
assert.equal(source.size,6829);assert.equal(handlers.size,6829);
const stats=new Map(all('SELECT rva,min(argc) a,max(argc) b,min(results) c,max(results) d,count(*) sites,count(distinct program) scripts FROM routine_calls GROUP BY rva').map(r=>[r.rva,r]));
const norm=s=>s.split('::').pop().toLowerCase().replace(/^_+/,'');
const base=all("SELECT * FROM natives WHERE confidence='unnamed' ORDER BY hash");
const taken=new Set(all("SELECT name FROM natives WHERE confidence<>'unnamed'").map(r=>norm(r.name))),counts=new Map();
for(const n of base){const k=norm(source.get(n.hash).name);counts.set(k,(counts.get(k)||0)+1)}
const records=[],decisions=[];
const example=db.prepare('SELECT program,routine,site FROM routine_calls WHERE rva=? ORDER BY program,length(site),site LIMIT 1');
for(const {hash,rva,metadata} of base){
 const v=source.get(hash),h=handlers.get(hash),g=guesses.get(hash),s=stats.get(rva);
 assert.equal(parseInt(v.rva,16).toString(16),rva);assert.equal(+h[1],+v.rva);
 assert.equal(v.arg_cells,JSON.parse(metadata).args);
 assert.deepEqual(h.slice(5,7).map(Number),[v.arg_cells,v.return_cells]);assert.equal(+h[8],v.calls);
 if(s)assert.deepEqual([s.a,s.b,s.c,s.d],[v.arg_cells,v.arg_cells,v.return_cells,v.return_cells]);
 if(g)assert.equal(+g[1],+v.rva);
 const estimate=v.confidence==='unnamed',label=estimate?v.estimate:v.ns+'::'+v.name;
 assert.match(label,/^[a-zA-Z0-9_]+::[a-zA-Z0-9_]+$/);
 const flags=[];
 if(!s)flags.push('no local site');
 if((s?.sites||0)!==v.calls)flags.push('site count differs');
 if((s?.scripts||0)!==+h[7])flags.push('caller count differs');
 if(v.confidence.includes('signature-differs'))flags.push('source signature warning');
 if(!estimate&&(taken.has(norm(label))||counts.get(norm(label))>1))flags.push('name reused on another ID');
 const alt=estimate?g?.[2]:v.estimate;
 const different=alt&&alt!==label;
 if(different&&norm(alt)!==norm(label))flags.push('alternate label differs');
 assert.deepEqual(fresh.get(rva),[s?.sites||0,s?.scripts||0],hash);
 let status=estimate?'estimate':flags.length?'review':'provisional';
 if(status==='review'){
  const reasons=flags.filter(x=>!['site count differs','caller count differs'].includes(x));
  let decision='Keep open: '+reasons.join(' / ');
  if(hash==='bf3072e0cffae89e'){
   decision='Keep open: 154 repeated loads before conditional interaction removal challenge the control-check label';
  }else if(hash==='27af2b2cb362ac7b'){
   status='provisional';decision='Fuel label supported by Kerosene fuel.cpp and 78 sites with a preceding 1.0f';
  }else if(hash==='6fd083ffcf8d1155'){
   status='provisional';decision='Temperament label supported by Kerosene criminal.cpp and 53 preceding character hashes';
  }else if(!reasons.length&&s?.sites){
   status='provisional';decision='Both current readers agree on all sites and callers. Bundled totals retained';
  }
  if(status==='review'){
   const check=checks.get(hash);
   assert.deepEqual(check.slice(0,3),[rva,String(s?.sites||0),String(s?.scripts||0)]);
   if(aliases.has(hash)){
    assert.deepEqual(reasons,['alternate label differs']);assert(s?.sites&&v.confidence!=='low');
    status='provisional';decision=aliases.get(hash);
   }
  }
  if(operands.held.has(hash)){assert.equal(status,'review');decision=branchNotes.get(hash)||operands.held.get(hash)}
  if(hash==='24e30812cedc0559'){
   assert.equal(status,'review');assert.equal(s.sites,573);
   const matched=db.prepare("SELECT count(*) n FROM waypoint_calls WHERE rva=? AND route_id IS NOT NULL").get(rva);
   assert.equal(matched.n,358);
   decision='Keep open: vehicle waypoint role supported by 358 route literals and 161 adjacent vehicle lookups. Four of those vehicle sites have branch alternatives. Another 74 sites have candidates, 66 shared with named waypoint literals in the same program. Source signature warning remains';
  }
  if(signatureNotes.has(hash)){
   assert.equal(status,'review');assert.deepEqual(reasons,['source signature warning']);
   assert.deepEqual([v.arg_cells,v.return_cells],[1,1]);assert(s.sites>0&&s.scripts===+h[7]);
   status='provisional';decision=signatureNotes.get(hash);
  }
  if(patternNotes.has(hash)){
   assert.equal(status,'review');assert.deepEqual(reasons,['source signature warning']);
   assert.equal(s.scripts,+h[7]);assert.equal(s.sites-v.calls,hash==='656f4e4d7bf52db0'?1:0);
   status='provisional';decision=patternNotes.get(hash);
  }
  if(presetNotes.has(hash)){
   assert.equal(status,'review');assert.deepEqual(reasons,['alternate label differs']);
   assert.equal(label,'TASK::_TASK_INVESTIGATION_ADVANCED');assert.equal(alt,'TASK::_TASK_ITEM_INTERACTION_WITH_ENTITY');
   assert.deepEqual([v.arg_cells,v.return_cells,s.sites,s.scripts],[3,0,60,28]);
   assert.equal(s.sites,v.calls);assert.equal(s.scripts,+h[7]);
   status='provisional';decision=presetNotes.get(hash);
  }
  const sample=example.get(rva);
  decisions.push({hash,rva,label,alternate:different?alt:'',original_flags:flags.join(' / '),status,decision,
   sites:s?.sites||0,source_sites:v.calls,callers:s?.scripts||0,source_callers:+h[7],
   example_program:sample?.program||'',routine:sample?.routine||'',site:sample?.site||''});
 }
 records.push({hash,rva,label,status,source_confidence:estimate?v.estimate_confidence:v.confidence,
   alternate:different?alt:'',alternate_confidence:different?(estimate?g[3]:v.estimate_confidence):'',
   flags:flags.join(' / '),args:v.arg_cells,results:v.return_cells,sites:s?.sites||0,source_sites:v.calls,
   callers:s?.scripts||0,source_callers:+h[7]});
}
assert.equal(records.length,4776);
assert.equal(decisions.length,378);
assert.equal(decisions.filter(d=>d.status==='provisional').length,276);
const columns=Object.keys(records[0]);
const report={build:merged.build,inputs,scripts:scripts.length,taskPass:{newScripts:2,layoutMatches:1},recordingPass:{newScripts:2,layoutMatches:2},baselineNames:462,baselineNativeLabels:2053,followup:{newScripts:67,reviewed:378,provisional:137,held:241,readerSites:1310990,programs:746},
 textPass:{newScripts:73,reviewed:241,provisional:24,held:217,sites:31725,textTables:2347,textKeys:579458},
 neighborPass:{newScripts:23,reviewed:217,provisional:37,held:180,sites:26731},
 routinePass:{newScripts:21,reviewed:180,provisional:19,held:161,sites:19766},
 parentPass:{newScripts:6,reviewed:161,provisional:19,held:142,sites:16664},
 windowPass:{newScripts:2,reviewed:142,provisional:19,held:123,sites:16096},
 operandPass:{newScripts:0,reviewed:123,provisional:9,held:114,sites:15709,scriptClues:116},
 branchPass:{reviewed:2,sites:5896,held:2,nonzeroMatches:1088,fieldMatches:225},
 requestPass:{reviewed:3,sites:1456,provisional:3,controlKeys:9,keyMatches:51},
 inputPass:{sites:11225,linked:607,queryLinks:47,sharedConstants:420,firstSites:1333},
 typePass:{reviewed:2,provisional:1,held:1,flagSites:129,activationPattern:2886,deactivationPattern:2884},
 signaturePass:{reviewed:3,provisional:3,sites:4367,staticReads:8,textMatches:165,registrationMatches:83},
 investigationPass:{reviewed:1,provisional:1,sites:60,contexts:50,emotions:165,contextPaths:28},
 patternPass:{reviewed:4,provisional:4,sites:401,comparisons:560,removalPairs:23},
 nativeRows:records.length,localSites:records.reduce((a,r)=>a+r.sites,0),
 siteDifferences:records.filter(r=>r.sites!==r.source_sites).length,withoutSites:records.filter(r=>!r.sites).length,
 statuses:Object.fromEntries(['provisional','review','estimate'].map(k=>[k,records.filter(r=>r.status===k).length]))};
db.exec('BEGIN IMMEDIATE');
try{
 db.exec('CREATE TABLE IF NOT EXISTS native_label_review(hash TEXT PRIMARY KEY,rva TEXT UNIQUE,label TEXT,status TEXT,source_confidence TEXT,alternate TEXT,alternate_confidence TEXT,flags TEXT,args INTEGER,results INTEGER,sites INTEGER,source_sites INTEGER,callers INTEGER,source_callers INTEGER); DELETE FROM native_label_review');
 db.exec('CREATE TABLE IF NOT EXISTS native_review_decisions(hash TEXT PRIMARY KEY, decision TEXT, example_program TEXT, routine TEXT, site TEXT); DELETE FROM native_review_decisions');
 const recordDecision=db.prepare('INSERT INTO native_review_decisions VALUES(?,?,?,?,?)');
 const why=new Map();
 for(const d of decisions){recordDecision.run(d.hash,d.decision,d.example_program,d.routine,d.site);why.set(d.hash,d.decision)}
 db.exec("DELETE FROM coverage WHERE dataset='native_review_decisions'; INSERT INTO coverage VALUES('native_review_decisions',378,'OpenRage compiled reader and SixNG / original review cohort')");
 const add=db.prepare('INSERT INTO native_label_review VALUES('+columns.map(()=>'?').join(',')+')');
 const rowids=new Map(all("SELECT ref,rowid FROM catalog WHERE kind='native'").map(r=>[r.ref,r.rowid]));
 const catalog=db.prepare("UPDATE catalog SET title=? WHERE rowid=?");
 for(const r of records){
  add.run(...Object.values(r));
  const summary='_0x'+r.hash.toUpperCase()+' unnamed '+r.rva+' / OpenRage '+r.status+' '+r.label+' ('+r.source_confidence+')'+(r.flags?' / '+r.flags:'')+(why.has(r.hash)?' / '+why.get(r.hash):'');
  assert.equal(catalog.run(summary,rowids.get(r.hash)).changes,1);
 }
 const clueRows=lines('Script-clues.csv').slice(1).map(line=>line.split(','));
 const updateClue=db.prepare("UPDATE catalog SET title=? WHERE kind='script' AND ref=?");
 for(const [id,terms,note] of clueRows){
  const old=db.prepare("SELECT title FROM catalog WHERE kind='script' AND ref=?").get(id).title.split(' / Research clues: ')[0];
  assert.equal(updateClue.run(old+' / Research clues: '+terms+' / '+note+' / Shared constants '+evidence.clues.get(id).join(' '),id).changes,1);
 }
 const existing=new Map(all('SELECT * FROM program_names').map(r=>[r.id,r]));
 for(const [id,name,key] of scripts){
  if(existing.has(id)){assert.equal(existing.get(id).name,name);assert.equal(existing.get(id).name64,key);continue}
  db.prepare("INSERT INTO program_names VALUES(?,?,?,?)").run(id,name,key,researchIds.has(id)?'Kerosene Research 2026-12-14 / ViceRPF dual hash':'Local vocabulary / ViceRPF dual hash');
  db.prepare("INSERT INTO verified_names VALUES('script',?,?,?)").run(id,key,name);
  db.prepare("UPDATE catalog SET title=?||' / '||title WHERE ref=? AND kind IN ('script','event')").run(name,id);
  db.prepare("UPDATE catalog SET title=?||substr(title,8) WHERE (ref=? OR ref GLOB ?) AND kind IN ('routine','lead') AND title LIKE 'Unnamed / %'").run(name,id,id+'@*');
  db.prepare("UPDATE catalog SET title=?||substr(title,8) WHERE kind='placement' AND title LIKE ?").run(name,'Unnamed · '+id+' · %');
 }
 db.exec("UPDATE coverage SET records=(SELECT count(*) FROM program_names),source='OpenRage, Kerosene Research and local vocabulary / ViceRPF dual hash' WHERE dataset='program_names'; UPDATE coverage SET records=(SELECT count(*) FROM verified_names) WHERE dataset='verified_names'; DELETE FROM coverage WHERE dataset='native_label_review'");
 db.prepare('INSERT INTO coverage VALUES(?,?,?)').run('native_label_review',records.length,'OpenRage 0.2.0 compared to local script calls. Provisional labels, review cases and estimates.');
 assert.equal(all('SELECT * FROM program_names').length,741);
 db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
db.close();
const csv=v=>'"'+String(v).replaceAll('"','""')+'"';
fs.writeFileSync('Native-label-review.csv',[columns.join(','),...records.map(r=>Object.values(r).map(csv).join(','))].join('\r\n')+'\r\n');
fs.writeFileSync('Native-decisions.csv',[Object.keys(decisions[0]).join(','),...decisions.map(r=>Object.values(r).map(csv).join(','))].join('\r\n')+'\r\n');
fs.writeFileSync('Name-review.json',JSON.stringify(report,null,2)+'\n');
console.log(report);
