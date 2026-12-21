// Portable checks use the release databases. Run directly in the working folder
// to also compare each native instruction with the 746 saved SixNG listings.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
function joaat(s){
 let h=0;
 for(const ch of Buffer.from(s.toLowerCase())){h=Math.imul(h+ch,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;
 return (Math.imul(h,32769)>>>0).toString(16).padStart(8,'0');
}
// Low word of MurmurHash3 x64_128, zero seed, matching the script archive.
function name64(name){
 const u=x=>BigInt.asUintN(64,x),rot=(x,n)=>u((x<<n)|(x>>(64n-n)));
 const mix=x=>{
  x=u((x^(x>>33n))*0xff51afd7ed558ccdn);
  x=u((x^(x>>33n))*0xc4ceb9fe1a85ec53n);
  return x^(x>>33n);
 };
 const data=Buffer.from(name.toLowerCase()),c=0x87c37b91114253d5n,d=0x4cf5ad432745937fn;
 let a=0n,b=0n;
 for(let i=0;i<data.length;i+=16){
  const chunk=Buffer.alloc(16);
  data.copy(chunk,0,i,i+16);
  a^=u(rot(u(chunk.readBigUInt64LE(0)*c),31n)*d);
  if(i+16<=data.length)a=u((rot(a,27n)+b)*5n+0x52dce729n);
  b^=u(rot(u(chunk.readBigUInt64LE(8)*d),33n)*c);
  if(i+16<=data.length)b=u((rot(b,31n)+a)*5n+0x38495ab5n);
 }
 a^=BigInt(data.length);b^=BigInt(data.length);
 a=u(a+b);b=u(a+b);
 return u(mix(a)+mix(b)).toString(16).padStart(16,'0');
}
function verify(db,resources){
 const q=s=>db.prepare(s).all(),report=JSON.parse(read('Name-review.json'));
 const files=new Map(resources.prepare("SELECT joaat,hash FROM files WHERE kind='zscript'").all().map(r=>[r.joaat,r.hash]));
 const named=new Map(q("SELECT p.id,p.name,p.name64 FROM program_names p JOIN verified_names v ON v.kind='script' AND v.id=p.id AND v.hash=p.name64 AND v.name=p.name JOIN programs s ON s.id=p.id").map(r=>[r.id,r]));
 assert.equal(named.size,741);
 assert.equal(named.get('b1501266').name,'utilitymarkingspuzzlestorageunit');
 for(const r of named.values()){assert.equal(joaat(r.name),r.id);assert.equal(name64(r.name),r.name64,r.name);assert.equal(files.get(r.id),r.name64)}
 const rows=read('Script-name-matches.csv').trim().split(/\r?\n/).slice(1);
 assert.equal(rows.length,80);assert.equal(new Set(rows.map(s=>s.split(',')[0])).size,80);
 for(const line of rows){const [id,name,key]=line.split(',');assert.equal(named.get(id).name,name);assert.equal(files.get(id),key)}
 const extra=read('Script-name-followup.csv').trim().split(/\r?\n/).slice(1);
 assert.equal(extra.length,67);assert.equal(new Set([...rows,...extra].map(s=>s.split(',')[0])).size,147);
 const latest=read('Script-name-text.csv').trim().split(/\r?\n/).slice(1);
 assert.equal(latest.length,73);assert.equal(new Set([...rows,...extra,...latest].map(s=>s.split(',')[0])).size,220);
 const families=read('Script-name-families.csv').trim().split(/\r?\n/).slice(1);
 assert.equal(families.length,23);assert.equal(new Set([...rows,...extra,...latest,...families].map(s=>s.split(',')[0])).size,243);
 const prefixes=read('Script-name-prefixes.csv').trim().split(/\r?\n/).slice(1);
 const layouts=read('Script-name-layouts.csv').trim().split(/\r?\n/).slice(1);
 assert.equal(layouts.length,6);latest.push(...layouts);
 const references=read('Script-name-references.csv').trim().split(/\r?\n/).slice(1);
 assert.equal(references.length,2);latest.push(...references);
 const research=read('Script-name-kerosene.csv').trim().split(/\r?\n/).slice(1);
 assert.equal(research.length,2);latest.push(...research);
 for(const line of research)assert.equal(db.prepare('SELECT source FROM program_names WHERE id=?').get(line.split(',')[0]).source,'Kerosene Research 2026-12-14 / ViceRPF dual hash');
 require('./script-call-checks.cjs').verify(db);
 const recordings=read('Script-name-recordings.csv').trim().split(/\r?\n/).slice(1);
 assert.equal(recordings.length,2);latest.push(...recordings);
 assert.deepEqual(report.recordingPass,{newScripts:2,layoutMatches:2});
 for(const [id,layout,stem,dictionary,clue] of [['e15a8196','e15a8196','smallcamperspotsmithridatismguy','e428b918','mithridatism_guy'],['c4b4af16','8193cbb1','perineumsunningguys','210b6720','sunning_guys']]){
  assert(recordings.some(line=>line.startsWith(id+',')));
  assert(db.prepare('SELECT name FROM story_motion_files WHERE dictionary=?').get(dictionary).name.includes(clue));
  const key='scriptlayout/'+stem;
  assert.equal(joaat(stem),layout);
  assert.equal(db.prepare('SELECT count(*) n FROM layout_pairs WHERE program=? AND layout=? AND layout_name=? AND archive_key=? AND archive_hash=?').get(id,layout,stem,joaat(key),name64(key)).n,1);
 }
 const tasks=read('Script-name-tasks.csv').trim().split(/\r?\n/).slice(1);
 assert.deepEqual(tasks.map(x=>x.split(',')[0]),['eb70469c','97b68a88']);latest.push(...tasks);
 assert.deepEqual(report.taskPass,{newScripts:2,layoutMatches:1});
 const taskLinks=q("SELECT * FROM layout_pairs WHERE program='eb70469c'");
 assert.equal(taskLinks.length,16);
 for(const example of ['keysgroceriesdeliver','motelhaircut','mechanicintro'])assert(taskLinks.some(x=>x.layout_name===example));
 const trunk=named.get('97b68a88').name,key='scriptlayout/'+trunk;
 assert.equal(db.prepare("SELECT count(*) n FROM layout_pairs WHERE program='97b68a88' AND layout=program AND layout_name=? AND archive_key=? AND archive_hash=?").get(trunk,joaat(key),name64(key)).n,1);
 assert(q("SELECT name FROM story_motion_files WHERE dictionary='48bc100c'")[0].name.includes('gator_driver_killed'));
 assert(q("SELECT * FROM named_placements WHERE layout='97b68a88' AND name='crr_alligator_american_m_02'").length);
 assert.equal(prefixes.length,21);assert.equal(new Set([...rows,...extra,...latest,...families,...prefixes].map(s=>s.split(',')[0])).size,278);
 assert.equal(report.scripts,278);
 require('./script-layout-checks.cjs').verify(db);
 latest.push(...prefixes);
 latest.push(...families);
 for(const line of [...extra,...latest]){const [id,name,key,hint]=line.split(',');assert.equal(named.get(id).name,name);assert.equal(files.get(id),key);assert.equal(hint.split(' + ').join(''),name)}
 const programs=new Map(read('Programs.csv').trim().split(/\r?\n/).slice(1).map(l=>l.split(',').slice(0,2)));
 assert.equal(programs.size,746);for(const [id,name] of programs)assert.equal(name,named.get(id)?.name||'');
 const reviews=q("SELECT r.* FROM native_label_review r JOIN natives n USING(hash,rva) WHERE n.confidence='unnamed' AND r.args=json_extract(n.metadata,'$.args') ORDER BY hash");
 assert.equal(reviews.length,4776);
 const csv=read('Native-label-review.csv').trim().split(/\r?\n/);
 assert.equal(csv.shift(),Object.keys(reviews[0]).join(','));assert.equal(csv.length,reviews.length);
 const original=new Set(q("SELECT name FROM natives WHERE confidence<>'unnamed'").map(r=>r.name.toLowerCase().replace(/^_+/,'')));
 const refs=new Map(JSON.parse(read('Function-data.js').slice('const functionsByName='.length).trim().slice(0,-1)).map(f=>[f[2],f]));
 const titles=new Map(q("SELECT ref,title FROM catalog WHERE kind='native'").map(r=>[r.ref,r.title]));
 const decisions=new Map(q('SELECT * FROM native_review_decisions').map(r=>[r.hash,r]));assert.equal(decisions.size,378);
 const decisionLines=read('Native-decisions.csv').trim().split(/\r?\n/).slice(1);assert.equal(decisionLines.length,378);
 const getSite=db.prepare('SELECT rva FROM routine_calls WHERE program=? AND routine=? AND site=?');
 const hashes=new Map(q('SELECT hash,rva FROM natives').map(r=>[r.hash,r.rva]));
 const context=read('Native-context-sites.csv').trim().split(/\r?\n/).slice(1);
 assert.equal(context.length,285);assert.equal(new Set(context.map(l=>l.split(',').slice(1,4).join(','))).size,285);
 for(const line of context){const [hash,p,fn,s]=line.split(',');assert.equal(getSite.get(p,fn,s).rva,hashes.get(hash))}
 const evidence=file=>read(file).trim().split(/\r?\n/).slice(1).map(l=>l.split(','));
 const aliases=new Map(evidence('Native-alias-notes.csv')),checks=evidence('Native-conflict-checks.csv');
 assert.equal(aliases.size,24);assert.equal(checks.length,241);
 const nearby=require('./native-neighbors.cjs').verify(db);
 for(const [hash,note] of nearby){assert(!aliases.has(hash));aliases.set(hash,note)}
 assert.equal(aliases.size,61);
 for(const [hash,note] of require('./native-routines.cjs').verify(db)){assert(!aliases.has(hash));aliases.set(hash,note)}
 assert.equal(aliases.size,80);
 for(const [hash,note] of require('./native-parents.cjs').verify(db)){assert(!aliases.has(hash));aliases.set(hash,note)}
 assert.equal(aliases.size,99);assert.deepEqual(report.parentPass,{newScripts:6,reviewed:161,provisional:19,held:142,sites:16664});
 for(const [hash,note] of require('./native-windows.cjs').verify(db)){assert(!aliases.has(hash));aliases.set(hash,note)}
 assert.equal(aliases.size,118);assert.deepEqual(report.windowPass,{newScripts:2,reviewed:142,provisional:19,held:123,sites:16096});
 const operands=require('./native-operands.cjs').verify(db);
 for(const [hash,note] of operands.accepted){assert(!aliases.has(hash));aliases.set(hash,note)}
 assert.equal(aliases.size,127);assert.deepEqual(report.operandPass,{newScripts:0,reviewed:123,provisional:9,held:114,sites:15709,scriptClues:116});
 require('./native-operands.cjs').checkClues(db,joaat);
 const branchNotes=require('./native-branches.cjs').verify(db);
const inputEvidence=require('./native-inputs.cjs').verify(db);
const disputed='bf3072e0cffae89e';
branchNotes.set(disputed,branchNotes.get(disputed)+'. '+inputEvidence.detail+'. '+require('./interaction-callbacks.cjs').note);
 assert.deepEqual(report.inputPass,{sites:11225,linked:607,queryLinks:47,sharedConstants:420,firstSites:1333});
 const scriptTitle=db.prepare("SELECT title FROM catalog WHERE kind='script' AND ref=?");
 for(const [id,keys] of inputEvidence.clues)assert(scriptTitle.get(id).title.endsWith(' / Shared constants '+keys.join(' ')));
 for(const hash of branchNotes.keys())assert(operands.held.has(hash));
const requests=require('./native-requests.cjs').verify(db);
for(const [hash,note] of requests){assert(!aliases.has(hash));aliases.set(hash,note)}
 require('./native-requests.cjs').checkKeys(joaat);
 assert.deepEqual(report.requestPass,{reviewed:3,sites:1456,provisional:3,controlKeys:9,keyMatches:51});assert.equal(aliases.size,130);
const typeCheck=require('./native-types.cjs').verify(db);
assert(!aliases.has(typeCheck.hash));aliases.set(typeCheck.hash,typeCheck.note);
const goalID='a2bd4f18e965537b';
branchNotes.set(goalID,branchNotes.get(goalID)+'. '+typeCheck.goal);
 assert.deepEqual(report.typePass,{reviewed:2,provisional:1,held:1,flagSites:129,activationPattern:2886,deactivationPattern:2884});assert.equal(aliases.size,131);
 assert.deepEqual(report.branchPass,{reviewed:2,sites:5896,held:2,nonzeroMatches:1088,fieldMatches:225});
 const signatureNotes=require('./native-signatures.cjs').verify(db,resources);
 assert.deepEqual(report.signaturePass,{reviewed:3,provisional:3,sites:4367,staticReads:8,textMatches:165,registrationMatches:83});
 const presetNotes=require('./investigation.cjs').verify(db);
 assert.deepEqual(report.investigationPass,{reviewed:1,provisional:1,sites:60,contexts:50,emotions:165,contextPaths:28});
 const patterns=require('./native-call-patterns.cjs').verify(db);
 assert.deepEqual(report.patternPass,{reviewed:4,provisional:4,sites:401,comparisons:560,removalPairs:23});
 for(const [h,note] of operands.held)assert.equal(decisions.get(h).decision,presetNotes.get(h)||patterns.get(h)||signatureNotes.get(h)||branchNotes.get(h)||note);
 for(const [h,note] of signatureNotes){
  assert(!aliases.has(h));assert.equal(decisions.get(h).decision,note);
  const r=reviews.find(row=>row.hash===h);
  assert.equal(r.status,'provisional');assert.deepEqual([r.args,r.results,r.callers],[1,1,r.source_callers]);
  assert.equal(r.flags,(h===goalID?'site count differs / ':'')+'source signature warning');
  assert.equal(r.sites-r.source_sites,h===goalID?4:0);
  assert(r.source_confidence.includes('signature-differs'));
 }
 for(const [h,note] of patterns){
  assert(!aliases.has(h)&&!signatureNotes.has(h));assert.equal(decisions.get(h).decision,note);
  const r=reviews.find(x=>x.hash===h),extra=r.rva==='4a944e0'?1:0;
  assert.equal(r.status,'provisional');assert.equal(r.callers,r.source_callers);
  assert.equal(r.flags,(extra?'site count differs / ':'')+'source signature warning');
  assert.equal(r.sites-r.source_sites,extra);assert(r.source_confidence.includes('signature-differs'));
  signatureNotes.set(h,note);
 }
 for(const [h,note] of presetNotes){
  assert(!aliases.has(h)&&!signatureNotes.has(h));assert.equal(decisions.get(h).decision,note);
  const r=reviews.find(x=>x.hash===h);
  assert.deepEqual([r.status,r.flags,r.label,r.alternate],['provisional','alternate label differs','TASK::_TASK_INVESTIGATION_ADVANCED','TASK::_TASK_ITEM_INTERACTION_WITH_ENTITY']);
  assert.deepEqual([r.args,r.results,r.sites,r.source_sites,r.callers,r.source_callers],[3,0,60,60,28,28]);
  signatureNotes.set(h,note);
 }
 assert.deepEqual(report.routinePass,{newScripts:21,reviewed:180,provisional:19,held:161,sites:19766});
 assert.deepEqual(report.neighborPass,{newScripts:23,reviewed:217,provisional:37,held:180,sites:26731});
 const conflicts=new Map(checks.map(row=>[row[1],{row,previous:new Map(),first:null}]));
 assert.equal(conflicts.size,241);
 const ordered=db.prepare('SELECT site,rva,argc,results,routine FROM routine_calls WHERE program=? ORDER BY length(site),site');
 const byRva=new Map(),checked=new Set();
 for(const line of read('Native-program-checks.csv').trim().split(/\r?\n/).slice(1)){
  const [id,file,body,n,k,digest]=line.split(',');
  assert(!checked.has(id));checked.add(id);assert.equal(files.get(id),file);assert.match(body,/^[0-9a-f]{64}$/);
  const hasher=require('node:crypto').createHash('sha256'),calls=ordered.all(id),seen=new Set();
  let previous;
  for(const r of calls){
   const c=conflicts.get(r.rva);
   if(c){
    if(!c.first||id<c.first)c.first=id;
    if(previous?.routine===r.routine)c.previous.set(previous.rva,(c.previous.get(previous.rva)||0)+1);
   }
   previous=r;
   hasher.update([parseInt(r.site,16),r.rva,r.argc,r.results].join(',')+'\n');
   if(!byRva.has(r.rva))byRva.set(r.rva,[0,0]);
   byRva.get(r.rva)[0]++;seen.add(r.rva);
  }
  assert.equal(hasher.digest('hex'),digest,id);assert.equal(calls.length,+n);assert.equal(seen.size,+k);
  for(const key of seen)byRva.get(key)[1]++;
 }
 assert.equal(checked.size,746);
 const reader=read('Native-reader-counts.csv').trim().split(/\r?\n/).slice(1);
 const expected=new Set(hashes.values());
 for(const line of reader){const [rva,n,p]=line.split(',');assert(expected.delete(rva));assert.deepEqual(byRva.get(rva)||[0,0],[+n,+p])}
 assert.equal(expected.size,0);
 let conflictSites=0,empty=0;
 for(const {row,previous,first} of conflicts.values()){
  const [hash,rva,n,p,example,before,b,after,a,prior,k,tables,text,stores]=row;
  assert.equal(row.length,14);assert.equal(hashes.get(hash),rva);assert(decisions.has(hash));
  assert.deepEqual(byRva.get(rva)||[0,0],[+n,+p]);assert.equal(first||'',example);
  const mode=[...previous].sort(([x,i],[y,j])=>j-i||(x<y?-1:1))[0]||['',0];
  assert.deepEqual([prior,+k],mode,hash);
  for(const v of [b,a,k,tables,text,stores])assert(Number.isInteger(+v)&&+v>=0&&+v<=+n);
  assert(+stores<=+text);
  if(!+n)empty++;
  conflictSites+=+n;
  if(aliases.has(hash)){
   assert(+n);assert.equal(decisions.get(hash).decision,aliases.get(hash));
  }else if(signatureNotes.has(hash))assert.equal(decisions.get(hash).decision,signatureNotes.get(hash));
  else assert(decisions.get(hash).decision.startsWith('Keep open'));
 }
 assert.equal(conflictSites,31725);assert.equal(empty,14);
 assert.equal(require('node:crypto').createHash('sha256').update(read('Native-conflict-checks.csv').trim().replaceAll('\r','')).digest('hex'),'b21bea03c132b9c05734204f95d1e7e2d46d87daab53de9a6ada3fb52e4b1dbc');
 const totals={estimate:0,provisional:0,review:0};
 let sites=0;
 for(const [i,r] of reviews.entries()){
  assert.equal(csv[i],Object.values(r).map(v=>'"'+v+'"').join(','));
  const f=refs.get(r.hash);assert.equal(f[4],'unnamed');assert.deepEqual(f[12],{...r});assert.equal(f[3],r.rva);
  assert.equal(f[8],r.sites);assert.equal(f[9],r.callers);assert.equal(f[5],r.args);
  if(r.sites)assert.equal(f[7],String(r.results));
  assert.equal(f[11].reduce((n,v)=>n+v[2],0),r.sites);
  for(const [program,name] of f[11])assert.equal(name,named.get(program)?.name||'');
  assert(titles.get(r.hash).includes('OpenRage '+r.status+' '+r.label+' '));
  assert.equal(r.flags.includes('site count differs'),r.sites!==r.source_sites);
  assert.equal(r.flags.includes('caller count differs'),r.callers!==r.source_callers);
  assert.equal(r.flags.includes('no local site'),!r.sites);
  const d=decisions.get(r.hash);
  assert.equal(f[13],d?.decision||'');
  if(d){
   assert.equal(r.status,d.decision.startsWith('Keep open')?'review':'provisional');
   assert.equal(Boolean(d.site),r.sites>0);
   if(d.site)assert.equal(getSite.get(d.example_program,d.routine,d.site).rva,r.rva);
   const row=[r.hash,r.rva,r.label,r.alternate,r.flags,r.status,d.decision,r.sites,r.source_sites,r.callers,r.source_callers,d.example_program,d.routine,d.site];
   assert.equal(decisionLines.shift(),row.map(v=>'"'+v+'"').join(','));
  }
  if(r.status==='provisional'){
   if(r.flags){assert(d);assert(signatureNotes.has(r.hash)||['site count differs','site count differs / caller count differs'].includes(r.flags)||['27af2b2cb362ac7b','6fd083ffcf8d1155'].includes(r.hash)||(aliases.has(r.hash)&&conflicts.has(r.rva)&&r.flags.endsWith('alternate label differs')));assert.notEqual(r.hash,'bf3072e0cffae89e')}
   assert(r.sites&&r.source_confidence!=='low'&&(!r.source_confidence.includes('signature-differs')||signatureNotes.has(r.hash)));
   assert(!original.has(r.label.split('::')[1].toLowerCase().replace(/^_+/,'')));
  }else if(r.status==='review')assert(r.flags);
  else assert.equal(r.source_confidence,'low');
  totals[r.status]++;sites+=r.sites;
 }
 assert.equal(decisionLines.length,0);assert.equal(totals.provisional,2619);assert.equal(totals.review,102);
 assert.deepEqual(totals,report.statuses);assert.equal(totals.estimate,2055);assert.equal(sites,400605);
 assert.equal(reviews.filter(r=>r.sites!==r.source_sites).length,199);
 assert.equal(reviews.filter(r=>!r.sites).length,24);
 console.log('Checked all script identities and native review rows',totals,sites);
}
module.exports=verify;
if(require.main===module){
 process.chdir(__dirname);
 const db=new DatabaseSync('events.sqlite',{readOnly:true});
 const byProgram=db.prepare('SELECT routine,site,rva,argc,results FROM routine_calls WHERE program=?');
 let total=0,open=0;
 const unnamed=new Set(db.prepare("SELECT rva FROM natives WHERE confidence='unnamed'").all().map(r=>r.rva));
 for(const {id} of db.prepare('SELECT id FROM programs').all()){
  const expected=new Map(byProgram.all(id).map(r=>[r.site,r]));
  const listing=fs.readFileSync('../Lab/bench/all-routines/script_code/'+id+'.txt','utf8');
  let fn;
  for(const m of listing.matchAll(/^function 0x([0-9a-f]+)|^ +(\w+)\s+08b\s+([0-9a-f]{12})\s+native 0x([0-9a-f]+) args=(\d+) results=(\d+)/gm)){
   if(m[1]){fn=m[1];continue}
   const b=Buffer.from(m[3],'hex'),r=expected.get(m[2]);
   assert(r&&r.routine===fn&&r.rva===m[4]&&r.argc===+m[5]&&r.results===+m[6],id+'@'+m[2]);
   assert.equal(b.readUInt32LE().toString(16),r.rva);assert.equal(b[4],r.argc);assert.equal(b[5],r.results);
   expected.delete(m[2]);total++;if(unnamed.has(r.rva))open++;
  }
  assert.equal(expected.size,0,id);
 }
 assert.equal(total,1310990);assert.equal(open,400605);
 console.log('Saved instruction bytes and sites checked',total,open);db.close();
}
