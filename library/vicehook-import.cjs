// Import a hash-checked, commit-pinned ViceHook snapshot. Never executes upstream code.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const manifest=JSON.parse(fs.readFileSync('ViceHook-snapshot.json','utf8'));
const root=path.resolve('../Lab/upstream/vicehook',manifest.commit),read=p=>fs.readFileSync(path.join(root,p),'utf8');
for(const f of manifest.files){const b=fs.readFileSync(path.join(root,f.path));assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256,f.path);assert.equal(createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex'),f.blob,f.path)}
const db=new DatabaseSync('events.sqlite'),all=(s,...a)=>db.prepare(s).all(...a);
const nativeRows=all('select hash,rva,name from natives'),byHash=new Map(nativeRows.map(n=>[n.hash.toLowerCase(),n])),byName=new Map(nativeRows.map(n=>[n.name,n]));
const sections=[],records=[],nativeLinks=[];
const record=(kind,key,label,details,source,line,metadata={})=>records.push({kind,key,label,details,source,line,metadata});
for(const f of manifest.files.filter(f=>f.path.endsWith('.md')&&f.path!=='NOTICE.md')){
 const lines=read(f.path).split(/\r?\n/);let heading='Overview',start=1,body=[],fence=false;
 const save=()=>{if(!body.join('\n').trim())return;const key=f.path+'@'+start,content=body.join('\n').trim();sections.push({key,source:f.path,line:start,heading,content});
  const refs=new Map();for(const m of content.matchAll(/\b(?:0x)?([a-fA-F0-9]{16})\b/g)){const n=byHash.get(m[1].toLowerCase());if(n)refs.set(n.hash,n)}
  for(const m of content.matchAll(/\b[A-Z][A-Z0-9_]{3,}\b/g)){const n=byName.get(m[0]);if(n)refs.set(n.hash,n)}
  for(const n of refs.values())nativeLinks.push({section:key,hash:n.hash,rva:n.rva,name:n.name});
 };
 for(let i=0;i<lines.length;i++){const line=lines[i];if(/^\s*(```|~~~)/.test(line))fence=!fence;const h=!fence&&line.match(/^#{1,6}\s+(.+)/);if(h){save();heading=h[1];start=i+1;body=[]}else body.push(line)}save();
}
const main=read('sdk/inc/main.h').split(/\r?\n/);let context=[];
for(let i=0;i<main.length;i++){const l=main[i];if(l.startsWith('//'))context.push(l.replace(/^\/\/\s?/,''));else if(/^VH_API\s/.test(l)){let declaration=l;while(!declaration.includes(';')&&i+1<main.length)declaration+=' '+main[++i].trim();const m=declaration.match(/\b([a-zA-Z_]\w*)\s*\(/);assert(m);record('sdk',m[1],m[1],context.join('\n')+'\n'+declaration,'sdk/inc/main.h',i+1);context=[]}else if(l.trim())context=[]}
const spawnLines=read('menu/spawnlist.h').split(/\r?\n/);let array='';
for(let i=0;i<spawnLines.length;i++){const l=spawnLines[i],a=l.match(/^inline const SpawnModel (\w+)\[\]/);if(a)array=a[1];const m=l.match(/^\s*\{"([^"]+)", 0x([a-fA-F0-9]+)ull\}/);if(m)record('model',m[2].toLowerCase().padStart(16,'0'),m[1],'Upstream model name and 64-bit key; presence in a generated list does not prove spawn success.','menu/spawnlist.h',i+1,{array})}
assert(records.filter(r=>r.kind==='model').length>14000);
const perf=read('menu/perflist.h'),slotNames={'1324c9da':'Engine','03bc4fb4':'Transmission','3a25339a':'Brakes',e6de018f:'Suspension'};
const optionRows=fs.readFileSync('Vehicle-options.csv','utf8').split(/\r?\n/).slice(1).filter(Boolean).map(l=>[...l.matchAll(/"((?:""|[^"])*)"/g)].map(m=>m[1].replaceAll('""','"')));
for(const m of perf.matchAll(/kPerf([a-f0-9]{8})\[\] = \{([^}]+)\}/g))for(const p of m[2].matchAll(/0x([a-fA-F0-9]{8})/g)){
 const part=p[1].toLowerCase(),matches=optionRows.filter(r=>r[4]===m[1]&&r[6]===part),models=[...new Set(matches.map(r=>r[0]))];
 record('performance',m[1]+':'+part,slotNames[m[1]]+' part '+part,'Upstream slot membership. Local vehicle metadata matches: '+models.length+'. Effect and cross-model compatibility remain unverified.','menu/perflist.h',perf.slice(0,m.index).split('\n').length,{slot:m[1],part,models});
}
assert.equal(records.filter(r=>r.kind==='performance').length,115);
for(const [i,l] of read('menu/landmarks.h').split(/\r?\n/).entries()){const m=l.match(/^\s*\{"([^"]+)", (-?[\d.]+)f, (-?[\d.]+)f, (-?[\d.]+)f\}/);if(m)record('landmark',m[1],m[1],'Mission start coordinate from upstream generated script data; not a verified safe teleport.','menu/landmarks.h',i+1,{x:+m[2],y:+m[3],z:+m[4]})}
assert.equal(records.filter(r=>r.kind==='landmark').length,149);
for(const [i,l] of read('menu/storylist.h').split(/\r?\n/).entries()){const m=l.match(/^\s*\{0x([a-fA-F0-9]+), "([^"]+)", "([^"]*)", "([^"]+)", (\d+), (true|false)\}/);if(m)record('mission',m[1].toLowerCase(),m[2],'Upstream flow node '+m[1].toLowerCase()+'; '+m[4]+', chapter '+m[5]+', selfStart '+m[6]+'.','menu/storylist.h',i+1,{id:m[3],kind:m[4],chapter:+m[5],selfStart:m[6]==='true'})}
for(const [i,l] of read('menu/weaponlist.h').split(/\r?\n/).entries()){const m=l.match(/^\s*\{"([^"]+)", 0x([a-fA-F0-9]{8})\}/);if(m)record('weapon',m[2].toLowerCase(),m[1],'Upstream weapon catalogue label and 32-bit WEAPONSPEC key; not a model key.','menu/weaponlist.h',i+1)}
// Preserve native metadata differences separately; never silently relabel the original snapshot.
const old=JSON.parse(fs.readFileSync('natives.json','utf8')),current=JSON.parse(read('data/natives-1794606036.json'));
assert.equal(old.build.pe_timestamp,current.build.pe_timestamp);
const stable=x=>JSON.stringify(x&&typeof x==='object'?Array.isArray(x)?x.map(v=>JSON.parse(stable(v))):Object.fromEntries(Object.keys(x).sort().map(k=>[k,JSON.parse(stable(x[k]))])):x);
const oldById=new Map(Object.entries(old.natives).map(([name,n])=>[n.id.toLowerCase(),{name,...n}])),deltas=[];
for(const [name,n] of Object.entries(current.natives)){const prev=oldById.get(n.id.toLowerCase()),next={name,...n};if(!prev||stable(prev)!==stable(next))deltas.push({hash:n.id.toLowerCase(),previous:prev||null,current:next})}
for(const [id,n] of oldById)if(!Object.values(current.natives).some(v=>v.id.toLowerCase()===id))deltas.push({hash:id,previous:n,current:null});
const j32=s=>{let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return(h>>>0).toString(16).padStart(8,'0')};
const expected=new Map();for(const p of all("select distinct kind,model,asset from placements where kind in ('objects','peds') and asset is not null")){const key=p.model+':'+p.asset;expected.set(key,{kind:p.kind==='objects'?'prop':'ped',id:p.model,hash:p.asset})}
const matches=[];for(const r of records.filter(r=>r.kind==='model')){const id=j32(r.label),e=expected.get(id+':'+r.key);if(e)matches.push({...e,name:r.label,source:r.source,line:r.line})}
const candidates=[...new Set(matches.map(m=>m.name))];
const vice=path.resolve('../Lab/0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe'),independent=new Map();
for(let i=0;i<candidates.length;i+=80){const batch=candidates.slice(i,i+80),hashes=execFileSync(vice,['hash','name64',...batch],{windowsHide:true,encoding:'utf8'}).trim().toLowerCase().split(/\s+/).map(s=>s.replace(/^0x/,''));assert.equal(hashes.length,batch.length);batch.forEach((n,j)=>independent.set(n,hashes[j].padStart(16,'0')))}
for(const m of matches)assert.equal(independent.get(m.name),m.hash,m.name);
let newNames=0;
db.exec('BEGIN IMMEDIATE');
try{
 for(const t of ['upstream_sources','upstream_sections','upstream_records','upstream_native_links','upstream_identity_matches','upstream_native_delta']){db.exec('DROP TABLE IF EXISTS '+t);db.prepare('DELETE FROM coverage WHERE dataset=?').run(t)}
 db.exec(`CREATE TABLE upstream_sources(path TEXT PRIMARY KEY,commit_sha TEXT,blob TEXT,sha256 TEXT,bytes INTEGER,url TEXT);
 CREATE TABLE upstream_sections(key TEXT PRIMARY KEY,source TEXT,line INTEGER,heading TEXT,content TEXT);
 CREATE TABLE upstream_records(kind TEXT,key TEXT,label TEXT,details TEXT,source TEXT,line INTEGER,metadata TEXT,PRIMARY KEY(kind,key,label));
 CREATE TABLE upstream_native_links(section TEXT,hash TEXT,rva TEXT,name TEXT,PRIMARY KEY(section,hash));
 CREATE TABLE upstream_identity_matches(kind TEXT,id TEXT,hash TEXT,name TEXT,source TEXT,line INTEGER,PRIMARY KEY(kind,id,hash));
 CREATE TABLE upstream_native_delta(hash TEXT PRIMARY KEY,previous TEXT,current TEXT);
 DELETE FROM catalog WHERE kind IN ('upstream','upstreammodel','upstreamapi','upstreampart','upstreammission','upstreamweapon','upstreamplace');`);
 const source=db.prepare('INSERT INTO upstream_sources VALUES(?,?,?,?,?,?)'),section=db.prepare('INSERT INTO upstream_sections VALUES(?,?,?,?,?)'),rec=db.prepare('INSERT OR IGNORE INTO upstream_records VALUES(?,?,?,?,?,?,?)'),link=db.prepare('INSERT INTO upstream_native_links VALUES(?,?,?,?)'),identity=db.prepare('INSERT OR IGNORE INTO upstream_identity_matches VALUES(?,?,?,?,?,?)'),delta=db.prepare('INSERT INTO upstream_native_delta VALUES(?,?,?)'),cat=db.prepare('INSERT INTO catalog VALUES(?,?,?)');
 for(const f of manifest.files)source.run(f.path,manifest.commit,f.blob,f.sha256,f.bytes,f.url);
 for(const s of sections){section.run(s.key,s.source,s.line,s.heading,s.content);cat.run('upstream',s.key,'ViceHook upstream / '+s.heading+' / '+s.content.replace(/\s+/g,' '))}
 const kinds={model:'upstreammodel',sdk:'upstreamapi',performance:'upstreampart',landmark:'upstreamplace',mission:'upstreammission',weapon:'upstreamweapon'};
 for(const r of records){const result=rec.run(r.kind,r.key,r.label,r.details,r.source,r.line,JSON.stringify(r.metadata));if(result.changes)cat.run(kinds[r.kind],r.key,'ViceHook upstream / '+r.label+' / '+r.details+' / '+JSON.stringify(r.metadata))}
 for(const n of nativeLinks)link.run(n.section,n.hash,n.rva,n.name);
 for(const m of matches){identity.run(m.kind,m.id,m.hash,m.name,m.source,m.line);const oldName=db.prepare('SELECT name FROM verified_names WHERE kind=? AND id=? AND hash=?').get(m.kind,m.id,m.hash);if(oldName){assert.equal(oldName.name,m.name);continue}db.prepare('INSERT INTO verified_names VALUES(?,?,?,?)').run(m.kind,m.id,m.hash,m.name);cat.run('identity',m.hash,m.kind+' / '+m.name+' / '+m.id+' / ViceHook candidate independently matches both identifiers with ViceRPF');newNames++}
 for(const d of deltas)delta.run(d.hash,JSON.stringify(d.previous),JSON.stringify(d.current));
 for(const t of ['upstream_sources','upstream_sections','upstream_records','upstream_native_links','upstream_identity_matches','upstream_native_delta'])db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,all('SELECT count(*) n FROM '+t)[0].n,'ViceHook '+manifest.commit+' / attributed snapshot; upstream runtime claims not locally repeated');
 db.prepare("UPDATE coverage SET records=(SELECT count(*) FROM verified_names) WHERE dataset='verified_names'").run();
 db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
function csv(file,rows,fields){const escape=v=>'"'+String(v??'').replaceAll('"','""')+'"';fs.writeFileSync(file,[fields.join(','),...rows.map(r=>fields.map(k=>escape(typeof r[k]==='object'?JSON.stringify(r[k]):r[k])).join(','))].join('\r\n')+'\r\n')}
csv('ViceHook-records.csv',all('SELECT * FROM upstream_records'),['kind','key','label','details','source','line','metadata']);
csv('ViceHook-model-matches.csv',all('SELECT * FROM upstream_identity_matches'),['kind','id','hash','name','source','line']);
csv('ViceHook-native-links.csv',nativeLinks,['section','hash','rva','name']);
fs.writeFileSync('ViceHook-native-delta.json',JSON.stringify(deltas,null,2)+'\n');
const summary={commit:manifest.commit,sources:manifest.files.length,sections:sections.length,records:all('SELECT kind,count(*) n FROM upstream_records GROUP BY kind'),nativeLinks:nativeLinks.length,nativeDifferences:deltas.length,independentlyMatchedNames:matches.length,newNames};
fs.writeFileSync('ViceHook-import.json',JSON.stringify(summary,null,2)+'\n');
// An offline reader with source links; original Markdown remains plain text to preserve its evidence wording.
const pageRows=[...sections.map(s=>['documentation',s.heading,s.content,s.source,s.line]),...all('SELECT * FROM upstream_records').map(r=>[r.kind,r.label,r.key+'\n'+r.details+'\n'+r.metadata,r.source,r.line])];
const safe=s=>s.replace(/</g,'\\u003c');
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ViceHook research reference</title><style>body{background:#101e27;color:#e3edf1;font:16px/1.5 system-ui;margin:3rem auto;max-width:1100px;padding:0 20px}a{color:#85e3c1}input,select,button{font:inherit;padding:10px;background:#182e3a;color:inherit;border:1px solid #426776;border-radius:6px}input{width:60%}article{border-top:1px solid #426776;padding:15px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.5 ui-monospace,monospace}small{color:#adc2ce}</style><h1>ViceHook research reference</h1><p><a href="Library.html">Library</a> · <a href="ViceHook-notes.md">Findings and validation limits</a> · <a href="ViceHook-records.csv">CSV records</a></p><p>Commit ${manifest.commit}. Upstream statements retain their original context and test status. Runtime claims have not been repeated locally. Model matches in the notes were independently checked against both identifiers.</p><input id="q" aria-label="Search ViceHook reference" placeholder="Try CHANGE_PLAYER_PED, vehicle_parts, ambulance or gurney"><select id="kind" aria-label="Record kind"><option value="">All categories</option>${[...new Set(pageRows.map(r=>r[0]))].sort().map(k=>'<option>'+k+'</option>').join('')}</select><p id="status"></p><div id="results"></div><button id="prev">Previous</button> <button id="next">Next</button><script>const rows=${safe(JSON.stringify(pageRows))},commit=${JSON.stringify(manifest.commit)},el=id=>document.getElementById(id);let start=0;function show(){const terms=el('q').value.toLowerCase().trim().split(/\\s+/),kind=el('kind').value,found=rows.filter(r=>(!kind||r[0]===kind)&&terms.every(t=>r.join(' ').toLowerCase().includes(t)));el('results').replaceChildren();el('status').textContent=found.length+' results · '+(found.length?start+1:0)+'–'+Math.min(start+40,found.length);for(const [k,title,body,source,line] of found.slice(start,start+40)){const a=document.createElement('article'),h=document.createElement('h2'),s=document.createElement('small'),p=document.createElement('pre'),link=document.createElement('a');h.textContent=title;s.textContent=k+' · '+source+':'+line;p.textContent=body;link.textContent='Pinned upstream source';link.href='https://github.com/0x000NULL/vicehook/blob/'+commit+'/'+source+'#L'+line;a.append(h,s,p,link);el('results').append(a)}el('prev').disabled=!start;el('next').disabled=start+40>=found.length}el('q').oninput=el('kind').onchange=()=>{start=0;show()};el('prev').onclick=()=>{start-=40;show()};el('next').onclick=()=>{start+=40;show()};show();</script></html>`;
new Function(html.split('<script>')[1].split('</script>')[0]);fs.writeFileSync('ViceHook.html',html);
db.close();console.log(JSON.stringify(summary,null,2));
