const fs=require('node:fs'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true});
const entries=db.prepare("SELECT kind, ref, title FROM catalog ORDER BY CASE kind WHEN 'comparison' THEN 0 WHEN 'event' THEN 1 WHEN 'animation' THEN 2 WHEN 'lead' THEN 3 WHEN 'native' THEN 4 WHEN 'script' THEN 5 WHEN 'dictionary' THEN 8 ELSE 6 END,title").all();
const patrolKeys=db.prepare("select kind||'-'||ref id from patrol_research").all().map(x=>x.id);
const recent=new Map(db.prepare('select kind,ref,title,fresh from research_notes').all().map(x=>[x.kind+'-'+x.ref,x]));
for(const e of entries){
 const x=recent.get(e.kind+'-'+e.ref)
 if(x&&!x.fresh)e.title+=' / '+x.title
}
const uses={},byScript={},names=new Map(db.prepare('select id,name from program_names').all().map(e=>[e.id,e.name]));
for(const {name,program} of db.prepare('SELECT DISTINCT n.name,c.program FROM natives n JOIN calls c USING(rva) ORDER BY n.name,c.program').all()){
 (uses[name]??=[]).push(program+(names.has(program)?' ('+names.get(program)+')':''));
 if(!name.startsWith('0x')&&!/^_?0x/i.test(name))(byScript[program]??=[]).push(name);
}
const layouts={},cars={},programs={},points={},shapes={};
const carNames=new Map(db.prepare("select model,make,label from vehicle_names where model is not null").all().map(e=>[e.model,e.make+' '+e.label]));
const presets=new Map(db.prepare("select id,model from presets").all().map(e=>[e.id,carNames.get(e.model)]));
for(const {id,program} of db.prepare('select distinct id,program from ambient_refs order by id,program').all()){
 (points[id]??=[]).push('Script '+program+(names.has(program)?' ('+names.get(program)+')':''));
}
for(const {id,program} of db.prepare('select distinct id,program from carry_refs order by id,program').all()){
 (shapes[id]??=[]).push('Script '+program+(names.has(program)?' ('+names.get(program)+')':''));
}
for(const {layout,program} of db.prepare("select distinct layout,program from layout_refs order by layout,program").all()){
 (layouts[layout]??=[]).push('Script '+program+(names.has(program)?' ('+names.get(program)+')':''));
 (programs[program]??=[]).push('Layout '+layout);
}
for(const {layout,preset,model} of db.prepare('select distinct layout,preset,model from placed_presets order by layout,preset').all()){
 (cars[preset]??=[]).push('Layout '+layout);
 (layouts[layout]??=[]).push('Preset '+preset+' (model '+model+(carNames.has(model)?' '+carNames.get(model):'')+')');
}
const rows=entries.map(({kind,ref,title})=>{
 const related=kind==='native'?uses[title.split(' ')[0]]:kind==='script'?[...(byScript[ref]||[]),...(programs[ref]||[])]:kind==='layout'?layouts[ref]:kind==='preset'?cars[ref]:kind==='ambient'?points[ref]:kind==='carry'?shapes[ref]:null;
 if(kind==='preset'&&presets.has(ref))title=presets.get(ref)+' / '+title;
 return [kind,ref,title,related||[]];
});
const community=JSON.parse(fs.readFileSync('Community-sources.json','utf8'));
const nativeEvidence=db.prepare('select id from native_field_notes order by id').all().map(x=>x.id);
const changeKeys=Object.fromEntries(db.prepare("select kind||'/'||ref k,id from community_updates where added=0 order by id").all().map(x=>[x.k,x.id]));
const freshLabels={...JSON.parse(fs.readFileSync('Patrol.json','utf8')).labels,...JSON.parse(fs.readFileSync('Research.json','utf8')).labels,native:'Native functions',weaponrecord:'Weapon metadata',business:'Commercial businesses',venue:'Venue references',picturelink:'UI picture links',communitypart:'Additional vehicle parts',communitywardrobe:'Additional wardrobe',assetname:'New archive names',inventoryitem:'Inventory items',gameanimaltunings:'Animal tuning',gamedoortunings:'Door tuning',gamepedcapsules:'Ped collision capsules',gamepednavcapabilities:'Ped navigation',gamepickups:'Pickups',gamevehiclecolors:'Vehicle colors',gamevehicleplates:'Plate styles',gameexplosions:'Explosion types'};
const options=[...new Set(entries.map(e=>e.kind))].sort().map(k=>'<option value="'+k+'">'+(freshLabels[k]|| (k==='speechstream'?'Speech streams':k==='audioname'?'Audio file names':k==='dialogueline'?'Conversation line references':k==='dialoguekey'?'Conversation keys':k==='conversationfile'?'Conversation files':k==='motionname'?'Names from animations':k==='embeddedname'?'Embedded animation names':k==='worldmotion'?'World animation dictionaries':k==='storymotion'?'Additional story dictionaries':k==='filename'?'File name evidence':k==='archivename'?'Archive names':k==='kerosene'?'Kerosene · additions':k[0].toUpperCase()+k.slice(1)))+'</option>').join('');
const sourceTables=Object.fromEntries(db.prepare("SELECT topic,schema_json FROM kerosene_sources").all().map(({topic,schema_json})=>{
 const {title,columns}=JSON.parse(schema_json);
 return [topic,[title,columns.map(c=>c.label),[]]];
}));
for(const {topic,identity,relation,data} of db.prepare("SELECT topic,identity,relation,data FROM kerosene_research ORDER BY topic,row_no").iterate()){
 sourceTables[topic][2].push([identity,relation,JSON.parse(data)]);
}
db.close();
// Store repeated categories and links once while keeping Library.html self-contained.
function compact(rows){
 const keys=[],ids=new Map(),body=[],links=[],refs=new Map();
 function index(map,arr,v){if(!map.has(v)){map.set(v,arr.length);arr.push(v)}return map.get(v)}
 for(const [k,r,t,a] of rows){
  const item=[index(ids,keys,k),r,t];if(a.length)item.push(a.map(s=>index(refs,links,s)));
  body.push(item);
 }
 return [keys,links,body];
}
function expand([keys,links,body]){
 return body.map(([i,r,t,rel])=>[keys[i],r,t,rel?rel.map(j=>links[j]):[]]);
}
const packed=JSON.stringify(compact(rows));
if(JSON.stringify(expand(JSON.parse(packed)))!==JSON.stringify(rows))throw Error('Catalog expansion changed a search record');
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Florinida FR · Event library</title><style>
body{margin:0;background:#101e27;color:#e3edf1;font:16px/1.5 system-ui}main{max-width:1060px;margin:5vh auto;padding:0 4vw}
header,button,code,a{color:#85e3c1}header{font-weight:650;letter-spacing:2px;font-size:13px}h1{font-size:2rem;margin:.25em 0}
p,small{color:#adc2ce}input,select,button{border:1px solid #426776;background:#182e3a;color:inherit;border-radius:6px;padding:11px;font:inherit}
form{display:flex;gap:8px;flex-wrap:wrap}input{flex:auto;min-width:12em}button{cursor:pointer}button:hover{background:#285065}
article{padding:13px 4px;border-top:1px solid #30505c;display:grid;grid-template-columns:7em 13em 1fr;gap:10px;align-items:start;overflow-wrap:anywhere}
nav{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0}nav button{padding:5px 10px;font-size:.9em}
code{font-size:15px}summary{cursor:pointer;color:#85e3c1;font-size:.9em}#status{margin:20px 0}button:disabled{opacity:.45}
@media(max-width:720px){article{display:block}code{margin-left:1em}section{margin-top:6px}}
.progress{background:#172c38;border:1px solid #365263;border-radius:10px;padding:14px 18px;margin:14px 0;font-size:.92rem}.progress b{color:#a4ecd3}.progress p{margin:5px 0}.meters{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:14px 0}.meters progress{width:100%;height:9px;accent-color:#6addbd}.progress summary{cursor:pointer;color:#a8cbde}
</style><main>
<header>FLORINIDA FR &nbsp; / &nbsp; SERIES X &nbsp; 1.0.2.1</header>
<h1>Event library</h1>
<p><a href="Patrol.html">Custody, transport and map evidence</a> · Seat recovery, map visibility, HUD and keyboard APIs. <a href="Patrol.md">Evidence guide</a></p>
<p><a href="Research.html">Agency and field research</a> · Officers, uniforms, marked vehicles, paired clips, script evidence and community revisions. <a href="Research.md">Methods and credits</a> · <a href="Research.csv">CSV</a> · <a href="Research.json">JSON</a></p>
<p><a href="Business-locations.html">Commercial businesses and venues</a> · 863 business records and 47 venue references with world coordinates. <a href="Business-locations.md">Sources and limits</a> · <a href="Business-locations.csv">CSV</a> · <a href="Business-locations.json">JSON</a></p>
<p><a href="Tuning.html">December 25 · Tuning and dispatch</a> &nbsp; Search 828 VISE fields, including 91 numeric matches in local definitions. <a href="Tuning.md">Methods and credits</a> · <a href="Tuning.csv">CSV</a></p>
<p><a href="Native-fieldwork.html">December 23 · Native call explorer</a> &nbsp; 464 calls across 100 scripts. Check door angles, movement, driving and light groups. <a href="Native-fieldwork.md">Research notes</a> · <a href="Native-fieldwork.csv">CSV</a></p>
<p><a href="Community-merge.html">December 22 update · 1,137 additions</a> &nbsp; Picture IDs, vehicle part labels, wardrobe and native notes. <a href="Community-merge.md">Credits and evidence</a> · <a href="Weapon-archive.html">Weapon archive supplement</a></p>
<p><a href="Community.html">December 21 update · ${community.delta.toLocaleString('en-US')} additions</a> &nbsp; Search item and weapon details, vehicle data and native label comparisons. <a href="Community-sources.json">Sources</a></p>
<p><a href="Script-types.html">Script types and import lookup</a> &nbsp; 167,026 records · 1,473 distinct names · 1,284,365 virtual slots &nbsp; <a href="Script-types.md">Methods</a> &nbsp; <a href="Native-type-sites.csv">Native type evidence</a></p>
<p><a href="Walking-styles.html">Walking styles and locomotion</a> &nbsp; <a href="Weapon-options.html">Weapon attachments and modifications</a> &nbsp; <a href="Walk-weapon-notes.md">Coverage and source checks</a></p>
<p><a href="Ambient-modelsets.html">Ambient character and weapon sets</a> &nbsp; <a href="Ambient-modelsets-notes.md">Source checks and world-point joins</a></p>
<p><a href="Scenario-links.html">Scenario definitions and animation chains</a> &nbsp; <a href="Scenario-links-notes.md">Local source checks</a> &nbsp; <a href="Scenario-story-clips.csv">256 additional story clips</a></p>
<p><a href="Global-parts-notes.md">Global vehicle parts and performance evidence</a> &nbsp; <a href="Global-part-slots.csv">699 slot IDs</a> &nbsp; <a href="Global-vehicle-parts.csv">32,804 records</a></p>
<p><a href="Story-layouts.md">Story layout checks</a> &nbsp; 34 recovered layouts · <a href="Story-inputs.csv">4,533 script references</a> · <a href="Story-ambiguous.csv">Ambiguous sites</a></p>
<p><a href="Enumerations.html">Enumeration lookup</a> &nbsp; 1,913 definitions · 33,900 members · <a href="Enumerations.md">Compare versions</a></p>
<p><a href="Interactions.md">Player actions and verbs</a> &nbsp; 1,053 records · <a href="Interaction-calls.csv">18,366 calls</a> · <a href="Interaction-guards.csv">Paired checks</a> &nbsp; <a href="Interaction-callbacks.md">Callback evidence</a> · <a href="Interaction-callbacks.csv">3,169 sites</a></p>
<p><a href="Contexts.html">Goal context inputs</a> &nbsp; 314 IDs · 10,109 calls · <a href="Contexts.md">Evidence and remaining gaps</a></p>
<p><a href="Waypoints.html">Waypoint recordings</a> &nbsp; 3,855 routes · 447 named · 270,335 primary nodes · <a href="Language-tables.html">Language tables</a> · 13 locales · 333 candidate names &nbsp; <a href="Text-calls.html">Text calls</a> · 6,580 calls &nbsp; <a href="Text-keys.html">Text keys</a> · 19,817 keys &nbsp; <a href="Route-fields.html">Route fields</a> · 186 reads &nbsp; <a href="Interaction-inputs.html">Interaction inputs</a> · 360 checks &nbsp; <a href="Ambient-sources.html">Ambient sources</a> · 9,466 files &nbsp; <a href="Scenario-calls.html">Scenario calls</a> · 2,307 calls &nbsp; <a href="Scenario-groups.html">Scenario groups</a> · 3,105 groups &nbsp; <a href="Scenario-layouts.html">Scenario layouts</a> · 10,837 points &nbsp; <a href="Interaction-fields.html">Interaction fields</a> · 721 reads &nbsp; <a href="Route-matches.html">Route ID matches</a> · 258 leads &nbsp; <a href="Route-endpoints.html">Route endpoints</a> · 7,710 comparisons &nbsp; <a href="Interaction-arrays.html">Interaction arrays</a> · 842 reads &nbsp; <a href="Speech-streams.html">Speech streams</a> · 228,313 streams &nbsp; <a href="Audio-names.html">Audio file names</a> · 60,739 files &nbsp; <a href="Conversation-lines.html">Conversation lines</a> · 180,346 references &nbsp; <a href="Conversation-keys.html">Conversation keys</a> · 68,695 records &nbsp; <a href="Conversation-files.html">Conversation files</a> · 745 files &nbsp; <a href="Conversations.html">Conversation paths</a> · 184 stop pairs &nbsp; <a href="Audio-keys.html">Audio keys</a> · 589 keys &nbsp; <a href="Native-paths.html">Native call paths</a> · 351 sites outside entry paths &nbsp; <a href="Asset-list.html">Asset identifiers</a> · 36,510 values &nbsp; <a href="Enum-layouts.html">Enum layout matches</a> · 40,281 positions &nbsp; <a href="Script-enums.html">Script enums</a> · 605,352 values &nbsp; <a href="Slot-paths.html">Slot paths</a> · 450 disputed sites &nbsp; <a href="Type-windows.html">Interface slots</a> · 5,176 references &nbsp; <a href="Type-families.html">Type families</a> · 25,244 links &nbsp; <a href="Vehicle-speed.html">Vehicle speed</a> · 846 calls &nbsp; <a href="Investigation.html">Investigation presets</a> · 215 keys &nbsp; <a href="Vehicle-tasks.html">Vehicle tasks</a> · 791 calls &nbsp; <a href="Vehicle-inputs.html">Vehicle inputs</a> · 209 calls &nbsp; <a href="Route-choices.html">Route choices</a> · 2,430 comparisons &nbsp; <a href="Waypoint-inputs.csv">672 recording inputs</a> · <a href="Waypoint-paths.csv">996 paths</a> · <a href="Waypoints.md">Call evidence and methods</a></p>
<p><a href="Motion-matches.html">Names from animations</a> · 3,177 files &nbsp; <a href="Embedded-names.html">ZPM and ZAD names</a> · 34,051 files &nbsp; <a href="World-motion.html">World animations</a> · 2,979 clips &nbsp; <a href="Story-motion.html">Story animations</a> · 181,472 clips &nbsp; <a href="File-names.html">File name evidence</a> · 5,641 files &nbsp; <a href="Archive-names.md">Archive name coverage</a> &nbsp; <a href="Archive-name-matches.csv">72,768 file matches</a> &nbsp; <a href="Layout-pairs.md">Layout identifiers</a> · <a href="Story-layout-pairs.csv">2,597 script links</a> &nbsp; <a href="Interaction-checks.html">Interaction checks</a> · 1,923 sites &nbsp; <a href="Stage-records.html">Stage records</a> · 7,085 points &nbsp; <a href="Persistent-characters.html">Persistent characters</a> · 3,689 profiles &nbsp; <a href="Script-lookups.html">Script lookups</a> · 27,131 grouped keys &nbsp; <a href="Script-review-overlap.csv">2 disputed native calls in unnamed scripts</a> &nbsp; <a href="Native-call-patterns.md">Native call patterns</a> &nbsp; <a href="Native-signatures.md">Native signature checks</a></p>
<p><a href="Kerosene-research.html">Kerosene Research comparison</a> &nbsp; <a href="Kerosene-research-source.json">Source hashes</a> &nbsp; 22,023 new records in search. Choose the full snapshot to include shared entries and alternate areas. &nbsp; <a href="Script-name-kerosene.csv">Two verified script names</a></p>
<p><a href="Menu-catalogs.html">Animations, spawners and menu catalogs</a> &nbsp; <a href="Menu-notes.md">What was missing and what was checked</a></p>
<p><a href="ViceHook.html">ViceHook research, SDK and catalogs</a> &nbsp; <a href="ViceHook-notes.md">Imported findings and local cross-checks</a></p>
<p><a href="Named-placements.csv">Named props and characters in layouts</a> &nbsp; Names checked against both identifiers; script/layout associations remain candidates.</p>
<p><a href="Fleet-and-uniforms.html">Fleet &amp; uniforms</a> &nbsp; 373 models · 3,879 configurations · 22 kits &nbsp; <a href="Service-notes.md">Coverage</a></p>
<details><summary>How to use the library</summary><p>Pick a topic or enter part of a name, ID or action. Choose Everything to search across categories. A reference like ca6d261c@0266d0 gives the script and the call location. Use Findings for the evidence and limitations. The CSV files contain the corresponding tables. The SQLite database holds the larger indexes.</p><p>Search runs locally in this HTML file. Keep the companion files beside it for working links. This is a research tool. It does not launch or modify the game.</p></details>
<!--progress-start--><p>Validation pending for this refresh.</p><!--progress-end-->
<p>746 scripts · ${names.size} verified names · 2,309 layouts · 6,829 native definitions · 443 motion graphs<br>478,746 ambient points · 3,879 vehicle presets · 516,183 scene records</p>
<p>Search by name, topic or ID. Combine terms such as <b>coppatdown cuff_ped</b>. A reference shows that a script mentions a function. The timing and actor roles still need verification.</p>
<p><a href="Findings.md">Findings and tool tests</a> &nbsp; <a href="Patrol-liveries.csv">Patrol textures</a> &nbsp; <a href="README.md">Sources and coverage</a></p>
<p><a href="Archive-coverage.csv">22 archives</a> &nbsp; <a href="Driving-calls.csv">Driving calls</a> &nbsp; <a href="Vehicle-handling.csv">Vehicle handling</a></p>
<p><a href="README.md">Search all tables</a> &nbsp; Includes 1,255,039 archive entries in Resources.sqlite. Look up a name or ID with find.cjs.</p>
<p><a href="Clip-index.html">Search all verified clip timings</a> &nbsp; Filter by name, dictionary or clip ID. Keep Clip-data.js next to this page.</p>
<p><a href="Animation-clips.csv">4,679 animation clips</a> &nbsp; <a href="Radio-events.csv">498 radio events</a> &nbsp; 52,928 named dictionaries</p>
<p><a href="Task-status.csv">Task status checks</a> &nbsp; 65,673 runtime clip sets in SQLite</p>
<p><a href="Encounter-pairs.csv">Actor and vehicle references</a></p>
<p><a href="Task-guards.csv">Status branches</a> &nbsp; <a href="Escape-patterns.csv">Escape argument comparison</a></p>
<p><a href="Recovery-models.csv">Recovery model lookup</a> &nbsp; Missing records do not rule out custom loading.</p>
<p><a href="Audio-routes.csv">Service audio paths</a> &nbsp; Business alarm 0f4ca07f confirmed by ear. Native playback untested.</p>
<p><a href="Audio-usage.csv">Script sound sets and events</a> &nbsp; Keep the sound set and event together.</p>
<p><a href="Custody-roles.csv">Custody roles and follow settings</a> &nbsp; Flags read left to right in argument order.</p>
<p><a href="Driving-controls.csv">Cruise, chase and follow controls</a> &nbsp; Direct arguments from 76 programs.</p>
<p><a href="Escape-routes.csv">Escape calls via shared routines</a> &nbsp; 208 forwarded and 156 conditional references.</p>
<p><a href="Inventory.md">Build inventory and gaps</a> &nbsp; <a href="Programs.csv">746 programs</a> &nbsp; <a href="Layouts.csv">2,309 layouts</a></p>
<p><a href="Name-review.md">Script and native name checks</a> &nbsp; <a href="Script-name-matches.csv">First 80 names</a> &nbsp; <a href="Script-name-followup.csv">67 more script names</a> &nbsp; <a href="Script-name-text.csv">73 script names</a> &nbsp; <a href="Script-name-families.csv">23 script names</a> &nbsp; <a href="Script-name-prefixes.csv">21 script names</a> &nbsp; <a href="Script-name-layouts.csv">6 script names</a> &nbsp; <a href="Script-name-references.csv">2 script names</a> &nbsp; <a href="Script-name-recordings.csv">2 names from story animations</a> &nbsp; <a href="Script-name-tasks.csv">2 task and encounter names</a> &nbsp; <a href="Script-clues.csv">12 original script leads</a> &nbsp; <a href="Script-clue-sites.csv">116 constant matches</a> &nbsp; <a href="Script-shared-constants.csv">420 shared script constants</a> &nbsp; <a href="Native-input-sites.csv">11,225 input checks</a> &nbsp; <a href="Native-request-notes.csv">Three request and tag decisions</a> &nbsp; <a href="Native-request-sites.csv">1,456 sites</a> &nbsp; <a href="Native-control-keys.csv">Nine candidate control keys</a> &nbsp; <a href="Native-branch-notes.csv">Two high-use cases</a> &nbsp; <a href="Native-branch-sites.csv">1,923 branch checks</a> &nbsp; <a href="Native-goal-results.csv">3,973 result checks</a> &nbsp; <a href="Native-operand-checks.csv">123 operand checks</a> &nbsp; <a href="Native-operand-notes.csv">9 provisional and 2 open decisions</a> &nbsp; <a href="Native-operand-sites.csv">Supporting instruction sites</a> &nbsp; <a href="Script-call-checks.csv">14 script comparisons</a> &nbsp; <a href="Native-window-checks.csv">142 native comparisons</a> &nbsp; <a href="Native-window-notes.csv">19 label decisions</a> &nbsp; <a href="Native-window-sites.csv">109 supporting call pairs</a> &nbsp; <a href="Native-parent-checks.csv">161 caller comparisons</a> &nbsp; <a href="Native-parent-notes.csv">19 label decisions</a> &nbsp; <a href="Native-pattern-sites.csv">Supporting call sites</a> &nbsp; <a href="Native-routine-checks.csv">180 routine comparisons</a> &nbsp; <a href="Native-routine-notes.csv">19 label decisions</a> &nbsp; <a href="Native-neighbors.csv">217 call comparisons</a> &nbsp; <a href="Native-neighbor-notes.csv">37 label decisions</a> &nbsp; <a href="Native-conflict-checks.csv">241 native checks</a> &nbsp; <a href="Native-decisions.csv">Native review decisions</a> &nbsp; <a href="Native-label-review.csv">Native label comparison</a></p>
<p><a href="Functions.html">Look up a game function</a> &nbsp; All 6,829 entries, topics, callers and nearby commands. &nbsp; <a href="Native-reference.csv">CSV</a></p>
<p><a href="Scenario-cross-check.csv">Scenario cross-check</a> &nbsp; Script constants cross-referenced against unique layout keys.</p>
<p><a href="Shared-routines.csv">Shared routines</a> &nbsp; 7,608 destinations in 15 modules. Search by native name or destination.</p>
<nav id="topics" aria-label="Quick searches"></nav>
<form id="search"><input id="query" type="search" placeholder="Try banana, surrender, TASK_ARREST_PED, or 3dbf3026" aria-label="Search library">
<select id="kind" aria-label="Category"><option value="">Everything</option>${options}<option value="kerosene-source">Kerosene · full snapshot</option></select>
<button type="reset">Clear</button></form>
<p id="status" role="status"></p><div id="results"></div><button id="prev">Previous</button> <button id="next">Next</button>
<p>All 22 archive listings are covered. Detailed results here are selected from the database. All 516,183 scene records, 572,590 procedures and 1,310,990 native calls are in events.sqlite. Original native IDs and labels come from ViceHook 0.3.2 and ScriptHook VI NativeDB. OpenRage suggestions are separate and untested.</p>
</main><script>
const rows=(${expand.toString()})(${packed.replace(/</g,'\\u003c')}), el=id=>document.getElementById(id);
const searchable=rows.map(([k,r,t,u])=>(r+' '+t+' '+u.join(' ')).toLowerCase());
let sourceRows;
function research(){
 if(!sourceRows){
  sourceRows=[];
  const data=${JSON.stringify(sourceTables).replace(/</g,'\\u003c')};
  for(const [topic,[title,labels,items]] of Object.entries(data)){
   for(const [ref,state,values] of items)sourceRows.push([title,ref,topic+' / '+state+' / '+values.flatMap((v,i)=>v==null?[]:[labels[i]+' = '+v]).join(' / '),[]]);
  }
 }
 return sourceRows;
}
const patrolSet=new Set(${JSON.stringify(patrolKeys)});
const researchKeys=new Set(${JSON.stringify([...recent.keys()])});
let start=0;
function show(){
 const q=el('query').value.trim().toLowerCase().replace(/^0x/,''),kind=el('kind').value;
 const terms=q.split(/\\s+/).map(s=>s.replace(/^0x/,''));
 const found=kind==='kerosene-source'?research().filter(([k,r,t])=>{if(!q)return true;const text=(k+' '+r+' '+t).toLowerCase();return terms.every(s=>text.includes(s))}):!kind&&!q?rows:rows.filter(([k],i)=>(!kind||k===kind)&&terms.every(s=>searchable[i].includes(s)));
 el('status').textContent=found.length? (start+1)+'–'+Math.min(start+40,found.length)+' of '+found.length:'No match in this snapshot.';
 el('results').replaceChildren();
 function add(p,tag,text){const x=document.createElement(tag);x.textContent=text;p.append(x);return x}
 for(const [k,r,t,u] of found.slice(start,start+40)){
 const a=add(el('results'),'article','');add(a,'small',k.toUpperCase());add(a,'code',r);const s=add(a,'section',k==='textkey'&&t.length>310?t.slice(0,310).replace(/ [^ ]*$/,'')+' …':k==='waypointinput'?t.replace('no traced literal','no traced literal in the earlier scan'):t);
 const changes=${JSON.stringify(changeKeys)};
 if(k==='native'&&${JSON.stringify(nativeEvidence)}.includes(r)){add(s,'br','');add(s,'a','Inspect native call sites').href='Native-fieldwork.html#'+r}
 const changeRef=['picturelink','communitypart','communitywardrobe'].includes(k)?r:changes[k+'/'+r];
 if(changeRef){add(s,'br','');add(s,'a','Inspect December 22 evidence').href='Community-merge.html#'+changeRef}
 if(patrolSet.has(k+'-'+r)){add(s,'br','');add(s,'a','Inspect patrol evidence').href='Patrol.html#'+encodeURIComponent(k+'-'+r)}
 if(researchKeys.has(k+'-'+r)){add(s,'br','');add(s,'a','Inspect research and sources').href='Research.html#'+encodeURIComponent(k+'-'+r)}
 if(k==='business'||k==='venue'){add(s,'br','');add(s,'a','Inspect location and evidence').href='Business-locations.html#'+r}
 if(k==='assetname'){add(s,'br','');add(s,'a','See every matching archive entry').href='Community.html#'+r}
 if(k==='native'||k==='inventoryitem'||k.startsWith('game')){add(s,'br','');add(s,'a','Inspect community reference').href='Community.html#'+r}
 if(k==='speechstream'){add(s,'br','');add(s,'a','Compare speech streams and line intervals').href='Speech-streams.html#key-'+r}
 if(k==='audioname'){add(s,'br','');add(s,'a','Inspect audio name and archive evidence').href='Audio-names.html#'+r}
 if(k==='dialogueline'){add(s,'br','');add(s,'a','Inspect line references and locale matches').href='Conversation-lines.html#table-'+r}
 if(k==='dialoguekey'){add(s,'br','');add(s,'a','Inspect conversation key and list').href='Conversation-keys.html#'+r}
 if(k==='conversationfile'){add(s,'br','');add(s,'a','Inspect conversation file evidence').href='Conversation-files.html#'+r}
 if(k==='motionname'){add(s,'br','');add(s,'a','Inspect the animation source and archive matches').href='Motion-matches.html#'+r}
 if(k==='embeddedname'){add(s,'br','');add(s,'a','Inspect individual names and hashes').href='Embedded-names.html#'+r}
 if(k==='worldmotion'){add(s,'br','');add(s,'a','Inspect world animation clips').href='World-motion.html#'+r}
 if(k==='storymotion'||k==='storydictionary'){add(s,'br','');add(s,'a','Inspect story animation clips').href='Story-motion.html#'+r}
 if(k==='filename'){add(s,'br','');add(s,'a','Check file name evidence').href='File-names.html#'+r}
 if(k==='langtable'){add(s,'br','');add(s,'a','Compare localized keys').href='Language-tables.html#'+r}
 if(k==='textcall'){add(s,'br','');add(s,'a','Inspect text call').href='Text-calls.html#'+r}
 if(k==='textkey'){add(s,'br','');add(s,'a','Inspect text key sites').href='Text-keys.html#'+r}
 if(k==='routefield'){add(s,'br','');add(s,'a','Compare field writes').href='Route-fields.html#'+r}
 if(k==='optioninput'){add(s,'br','');add(s,'a','Inspect input paths').href='Interaction-inputs.html#'+r}
 if(k==='ambientfile'){add(s,'br','');add(s,'a','See ambient point types').href='Ambient-sources.html#'+r}
 if(k==='scenariocall'){add(s,'br','');add(s,'a','Inspect scenario input').href='Scenario-calls.html#'+r}
 if(k==='scenariogroup'){add(s,'br','');add(s,'a','Compare membership and vehicle keys').href='Scenario-groups.html#'+r}
 if(k==='scenariolayout'){add(s,'br','');add(s,'a','Plot scenario points').href='Scenario-layouts.html#'+r}
 if(k==='optionfield'){add(s,'br','');add(s,'a','Compare field reads and writes').href='Interaction-fields.html#'+r}
 if(k==='routematch'){add(s,'br','');add(s,'a','Inspect constants and enum values').href='Route-matches.html#'+r}
 if(k==='routeendpoint'){add(s,'br','');add(s,'a','Compare vehicle distances').href='Route-endpoints.html#'+r}
 if(k==='optionarray'){add(s,'br','');add(s,'a','Compare indexed actions').href='Interaction-arrays.html#'+r}
 if(k==='conversation'){add(s,'br','');add(s,'a','Inspect conversation paths').href='Conversations.html#'+r}
 if(k==='audiokey'){add(s,'br','');add(s,'a','Inspect audio calls').href='Audio-keys.html#'+r}
 if(k==='nativepath'){add(s,'br','');add(s,'a','Compare native counts').href='Native-paths.html#'+r}
 if(k==='assetlist'){add(s,'br','');add(s,'a','Inspect asset records').href='Asset-list.html#'+r}
 if(k==='enumlayout'){add(s,'br','');add(s,'a','Inspect matched positions').href='Enum-layouts.html#'+r}
 if(k==='scriptenum'){add(s,'br','');add(s,'a','Explore script enum values').href='Script-enums.html#'+r}
 if(k==='slotpath'){add(s,'br','');add(s,'a','Follow slot paths').href='Slot-paths.html#'+r}
 if(k==='typewindow'){add(s,'br','');add(s,'a','Inspect interface slots').href='Type-windows.html#'+r}
 if(k==='typefamily'){add(s,'br','');add(s,'a','Inspect type family').href='Type-families.html#'+r}
 if(k==='vehiclespeed'){add(s,'br','');add(s,'a','Inspect speed inputs').href='Vehicle-speed.html#'+r}
 if(k==='investigation'){add(s,'br','');add(s,'a','Inspect preset evidence').href='Investigation.html#'+r}
 if(k==='vehicletask'){add(s,'br','');add(s,'a','Inspect vehicle task').href='Vehicle-tasks.html#'+r}
 if(k==='vehicleinput'){add(s,'br','');add(s,'a','Inspect vehicle input').href='Vehicle-inputs.html#'+r}
 if(k==='waypoint'){add(s,'br','');add(s,'a','View recording').href='Waypoints.html#'+r}
 if(k==='routechoice'||k==='waypointinput'){add(s,'br','');add(s,'a','Inspect route evidence').href='Route-choices.html#'+r}
 if(k==='interactioncheck'){add(s,'br','');add(s,'a','Show interaction evidence').href='Interaction-checks.html#'+r}
 if(k==='stagefield'){add(s,'br','');add(s,'a','Show stage records').href='Stage-records.html#'+r}
 if(k==='persistent'){add(s,'br','');add(s,'a','Show character records').href='Persistent-characters.html#'+r}
 if(k==='lookup'){add(s,'br','');add(s,'a','Show layouts and call sites').href='Script-lookups.html#'+r}
 if(u.length){const d=add(s,'details','');add(d,'summary',u.length+(k==='native'?' script references':' related entries'));add(d,'small',u.join(' · '))}
 }
 el('prev').disabled=!start;el('next').disabled=start+40>=found.length;
}
const presets=[['Police kits','montagne marked','preset'],['Surrender','task_hands_up','routine'],['Arrest','task_arrest_ped','routine'],['Dragging','behaviordragged','motion'],['Shop locations','banana nospawn','shop'],['Green Elegy','freewaychallenge 620014af','layout'],['Escape calls','mode 8','driving'],['Parking','vehicle_park','driving'],['Buffalo','buffalo','handling'],['Ambulance','d23ac207','fleet'],['Archives','','archive']];
presets.unshift(['Test 10 comparison','','comparison'],['Surrender clips','surrender@enter','clip'],['Paired arrest','arrest noncombat','animation'],['Injured carry','carry@injured','animation'],['Shop props','robbery duffle','animation'],['EMT radio','emt','radio']);
presets.unshift(['Task checks','skips','status'],['Evidence','','evidence'],['Carry configuration','e6e49fba','evidence']);
presets.unshift(['Vehicle escape','freewaychallenge','flight'],['Impaler','impaler','flight']);
presets.unshift(['Elegy branches','e27526d0 f9a930dc','pattern'],['Flee checks','task 55 eea36','guard']);
presets.unshift(['Montagne variants','vapid montagne','recovery'],['Tow truck targets','3f0d910b190db6fc towtruck','connection']);
presets.unshift(['Sound banks','','soundcheck'],['Alarm streams','alarms.awc direct','sound']);
presets.unshift(['Business alarm','0f4ca07f confirmed','alarm']);
presets.unshift(['Airport comparison','airport alarm 11de9f6c','soundusage']);
presets.unshift(['Surrender retries','task_hands_up status 97','custody'],['Walking escort','task_follow_to_offset','custody']);
presets.unshift(['Backup follow','task_vehicle_follow','driver'],['Cruise controls','cruise_speed','driver']);
presets.unshift(['Cuffed movement','male_generic@handcuffed','clip'],['Bag poses','idle_ground_duffle','evidence']);
presets.unshift(['Robbery on foot','robbery 18, 0','escape']);
presets.unshift(['Shared calls','task_flee_ped','module']);
presets.unshift(['ViceHook research','CHANGE_PLAYER_PED','upstream'],['Player switch sites','CHANGE_PLAYER_PED','upstreamcall']);
presets.unshift(['Named cash props','cash_bundle','namedplacement'],['Firefighter placements','firefighter','namedplacement']);
presets.unshift(['Scenario animations','Dance','menuanimation'],['Animal spawners','alligator','menuspawner'],['Menu wardrobe','T-Shirts','menuwardrobe']);
presets.unshift(['Performance evidence','','performancecheck'],['Global engine parts','Engine','globalpart'],['Model part links','Lowline','partmodel']);
presets.unshift(['Local scenario definitions','','scenariodef'],['Fishing animation links','fishing','animroute'],['Story character clips','tyrone','storyclip']);
presets.unshift(['Speech streams','','speechstream'],['Audio file names','','audioname'],['Conversation lines','','dialogueline'],['Conversation keys','','dialoguekey'],['Conversation files','','conversationfile'],['Names from animations','','motionname'],['Embedded names','','embeddedname'],['World animations','','worldmotion'],['Story animations','','storymotion'],['File name evidence','','filename'],['Language tables','','langtable'],['Table name matches','candidate','langtable'],['Locale differences','changed','langtable'],['Text calls','','textcall'],['Paired text calls','paired','textcall'],['Text keys','','textkey'],['Unnamed script keys','unnamed','textkey'],['Route fields','','routefield'],['Route field paths','path','routefield'],['Interaction inputs','','optioninput'],['Alternate inputs','alternate','optioninput'],['Ambient sources','','ambientfile'],['Missing point definitions','missing','ambientfile'],['Scenario calls','','scenariocall'],['Scenario switches','switch','scenariocall'],['Scenario groups','','scenariogroup'],['Group discrepancies','discrepancy','scenariogroup'],['Scenario layouts','','scenariolayout'],['Unknown scenario IDs','undefined_id','scenariolayout'],['Interaction fields','','optionfield'],['Direct field calls','direct','optionfield'],['Route ID matches','','routematch'],['Same program matches','same','routematch'],['Route endpoints','','routeendpoint'],['Numbered route choices','28497506 numbered','routeendpoint'],['Recovered route names','recovered route name','waypoint'],['Interaction arrays','','optionarray'],['Multiple array actions','ambiguous','optionarray'],['Conversation paths','','conversation'],['Unnamed script conversations','unnamed','conversation'],['Audio keys','','audiokey'],['Guarded audio calls','guarded','audiokey'],['Native call paths','','nativepath'],['Disputed count gaps','priority','nativepath'],['Placed asset IDs','','assetlist'],['Unnamed script assets','unnamed-script','assetlist'],['Enum layout matches','','enumlayout'],['Unnamed layout matches','unnamed','enumlayout'],['Script enums','','scriptenum'],['Unnamed script enums','unnamed','scriptenum'],['Slot paths','','slotpath'],['Both paths','both','slotpath'],['Interface slots','','typewindow'],['Disputed interface calls','review','typewindow'],['Type families','','typefamily'],['Unnamed script families','unnamed lead','typefamily'],['Vehicle speed','','vehiclespeed'],['Measured speeds','GET_ENTITY_SPEED measured','vehiclespeed'],['Investigation presets','','investigation'],['Investigation calls','44c6e00','investigation'],['Vehicle tasks','','vehicletask'],['Disputed task pairs','paired 44bd890','vehicletask'],['Vehicle inputs','','vehicleinput'],['Input flag','3826ae0','vehicleinput'],['Route choices','','routechoice'],['Additional recordings','additional recording','routechoice'],['Interaction checks','','interactioncheck'],['Additional path matches','nonzero additional','interactioncheck'],['Stage records','','stagefield'],['Unnamed stage links','Unnamed script','stagefield'],['Persistent characters','','persistent'],['Script lookups','','lookup'],['Models across layouts','model variants','lookup'],['Unnamed lookups','Unnamed script','lookup'],['Native call patterns','','callpattern'],['Event removal pairs','removal','callpattern'],['Waypoint inputs','','waypointinput'],['Route alternatives','branch alternatives','waypointinput'],['Layout identifiers','','layoutpair'],['Numbered locations','candidate suffix','layoutpair'],['Interaction callbacks','','callback'],['Callback field checks','callback field check','callback'],['Recovered layouts','recovered layout','layout'],['Enumerations','','enumeration'],['Multiple versions','versions','enumeration'],['Player actions','','interaction'],['Interaction verbs','player verb','interaction'],['Goal context inputs','','contextkey'],['Waypoint recordings','','waypoint'],['Unnamed route script','3696363d','waypoint'],['Archive names','','archivename'],['Kerosene additions','','kerosene'],['Kerosene full snapshot','','kerosene-source']);
presets.unshift(['UI picture links','','picturelink'],['Armour parts','body armour','globalpart'],['New archive names','','assetname'],['Inventory items','','inventoryitem'],['Storage unit puzzle','utilitymarkingspuzzlestorageunit','script']);
presets.unshift(['Seat recovery','IS_PED_EXITING_TRANSPORT SET_PED_INTO_VEHICLE','patroltrace'],['Map markers','','mapcheck'],['HUD elements','','hudnode']);
presets.unshift(['Police agencies','','agency'],['Troopers','highwaypatrol','officer'],['Motorcycle units','','motorunit'],['Vest lettering','','vestart'],['Tackle transitions','','handoff'],['Commercial businesses','','business'],['Venue references','','venue']);
function choose(q,k){el('query').value=q;el('kind').value=k;start=0;show()}
for(const [label,q,k] of presets){const b=document.createElement('button');b.textContent=label;b.onclick=()=>choose(q,k);el('topics').append(b)}
el('search').oninput=()=>{start=0;show()};el('search').onsubmit=e=>e.preventDefault();el('search').onreset=()=>{start=0;setTimeout(show,0)};
for(const [id,step] of [['prev',-40],['next',40]])el(id).onclick=()=>{start+=step;show();window.scrollTo(0,0)};show();
</script></html>`;
new Function(html.split('<script>')[1].split('</script>')[0]);
// Keep the last verified meters visible until the next batch passes its checks.
const meters=/<!--progress-start-->[\s\S]*?<!--progress-end-->/;
const prior=fs.existsSync('Library.html')?fs.readFileSync('Library.html','utf8').match(meters)?.[0]:null;
const nextHtml=prior&&prior.includes('<!--overall-start-->')?html.replace(meters,()=>prior):html;
fs.writeFileSync('Library.html.pending',nextHtml);
fs.renameSync('Library.html.pending','Library.html');
console.log('Indexed',rows.length,'search entries.');
