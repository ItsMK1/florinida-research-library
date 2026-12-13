const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const snapshot=JSON.parse(fs.readFileSync('ViceHook-snapshot.json','utf8'));
const db=new DatabaseSync('events.sqlite'),all=(q,...a)=>db.prepare(q).all(...a);
const leads=[
 ['CHANGE_PLAYER_PED','0ab768c90340657c','docs/research/player-model.md'],
 ['SET_PLAYER_MODEL','895ceaf912bfc7ff','docs/research/player-model.md'],
 ['vehicle add-part','f8d9720ab9633c40','docs/research/vehicle-parts.md'],
 ['vehicle remove-part','baf45734dd937c4e','docs/research/vehicle-parts.md'],
 ['VI_GIVE_ITEM_TO_PED_ASYNC','f6b90b9a3b4f8493','docs/MONEY-LOOKS-MOVEMENT.md']
];
for(const n of all("select name,hash from natives where name in ('VI_CREATE_PED_ASYNC','VI_CREATE_VEHICLE_ASYNC','VI_CREATE_OBJECT_ASYNC')"))leads.push([n.name,n.hash,'docs/SPAWNING.md']);
assert.equal(leads.length,8);
const sites=[],summaries=[],cache=new Map();
for(const [label,hash,source] of leads){
 const n=all('select name,rva from natives where hash=?',hash)[0];assert(n);
 const rows=all("select c.program,coalesce(p.name,'') script,c.routine,c.site,c.argc,c.results from routine_calls c left join program_names p on p.id=c.program where c.rva=? order by c.program,c.site",n.rva);
 for(const r of rows){
  if(!cache.has(r.program))cache.set(r.program,new Map(fs.readFileSync(path.resolve('../Lab/bench/all-routines/script_code',r.program+'.txt'),'utf8').split(/\r?\n/).map(l=>[l.trim().split(/\s+/)[0],l])));
  const line=cache.get(r.program).get(r.site);assert(line?.includes('native 0x'+n.rva+' args='+r.argc+' results='+r.results),label+' '+r.program+' '+r.site);
  sites.push({label,hash,database_name:n.name,handler_rva:n.rva,...r,source});
 }
 summaries.push({label,hash,database_name:n.name,sites:rows.length,programs:new Set(rows.map(r=>r.program)).size,routines:new Set(rows.map(r=>r.program+':'+r.routine)).size,source});
}
const model=summaries.find(r=>r.label==='CHANGE_PLAYER_PED');assert.equal(model.sites,9);assert.equal(model.programs,5);
assert.equal(summaries.find(r=>r.label==='SET_PLAYER_MODEL').sites,1);
db.exec('BEGIN IMMEDIATE');
try{
 db.exec("DROP TABLE IF EXISTS upstream_call_evidence;CREATE TABLE upstream_call_evidence(label TEXT,hash TEXT,database_name TEXT,handler_rva TEXT,program TEXT,script TEXT,routine TEXT,site TEXT,argc INTEGER,results INTEGER,source TEXT,PRIMARY KEY(program,site));DELETE FROM catalog WHERE kind='upstreamcall';DELETE FROM coverage WHERE dataset='upstream_call_evidence'");
 const add=db.prepare('INSERT INTO upstream_call_evidence VALUES(?,?,?,?,?,?,?,?,?,?,?)'),cat=db.prepare("INSERT INTO catalog VALUES('upstreamcall',?,?)");
 for(const r of sites){add.run(...['label','hash','database_name','handler_rva','program','script','routine','site','argc','results','source'].map(k=>r[k]));cat.run(r.program+'@'+r.site,'ViceHook lead / '+r.label+' / '+r.hash+' / '+(r.script||'unnamed')+' routine '+r.routine+' / '+r.argc+' input cells / local static site checked; runtime meaning from upstream '+r.source)}
 db.prepare('INSERT INTO coverage VALUES(?,?,?)').run('upstream_call_evidence',sites.length,'Eight ViceHook research leads / local SixNG instruction checks / '+snapshot.commit);
 db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
const fields=Object.keys(sites[0]),escape=v=>'"'+String(v??'').replaceAll('"','""')+'"';
fs.writeFileSync('ViceHook-call-evidence.csv',[fields.join(','),...sites.map(r=>fields.map(k=>escape(r[k])).join(','))].join('\r\n')+'\r\n');
fs.writeFileSync('ViceHook-call-summary.json',JSON.stringify({commit:snapshot.commit,scope:'746 local programs; static references, not runtime calls',summaries},null,2)+'\n');
db.close();console.log(JSON.stringify({checkedSites:sites.length,summaries},null,2));
