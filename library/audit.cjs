process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:true}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;
const assert=require('node:assert/strict');

process.chdir(__dirname);
require('./verify-services.cjs');
require('./viewer.cjs').test();
const preview=process.argv.includes('--preview');
const fileDB=new DatabaseSync('Resources.sqlite',{readOnly:true});
const scalar=(sql,d=db)=>Object.values(d.prepare(sql).get())[0],n=table=>scalar('select count(*) from '+table);
const num=x=>x.toLocaleString('en-US');
const write=(file,body)=>{fs.writeFileSync(file+'.pending',body);fs.renameSync(file+'.pending',file)};
for(let d of [fileDB,db])assert.equal(scalar('pragma integrity_check',d),'ok');
for(let [table,count] of Object.entries({programs:746,natives:6829,procedures:572590,procedure_frames:572590,routine_calls:1310990,module_links:274782,layouts:2309,scenes:516183,ambient_points:478746,dictionaries:52928,motion_graphs:443,archives:22,layout_sites:255414}))assert.equal(n(table),count,table);
assert.equal(scalar('select count(*) from files',fileDB),1255039);
assert.equal(scalar('select count(*) from checked',fileDB),22);
assert.equal(scalar("select count(*) from files where kind='zscript'",fileDB),746);
assert.equal(n('scenes s left join scene_paths p using(source) where p.source is null'),0);
assert.equal(n('programs where not json_extract(metadata,\'$.decoded_to_end\')'),0);
assert.equal(n('routine_calls c left join natives n using(rva) where n.rva is null'),0);
assert.equal(n('procedure_frames f left join procedures p using(program,routine) where p.routine is null'),0);
assert.equal(n('direct_calls c left join procedures p on p.program=c.callee_program and p.routine=c.callee where p.routine is null'),0);
assert.equal(n('layout_refs where layout not in (select id from layouts)'),0);
assert.equal(n('clip_inventory where seconds<0 or variant<1'),0);
const reviewed=json('Clip-review.json'),known=n('(select distinct source from clip_inventory)'),missing=db.prepare("select source,name from dictionaries where source not in (select source from clip_inventory) order by name").all();
assert.equal(known+missing.length,52928);
const pending=missing.filter(d=>!Object.hasOwn(reviewed,d.source)),issues=Object.keys(reviewed).length;
assert.equal(missing.length,pending.length+issues);
const rawIDs=require('./clip-exceptions.cjs')(missing,reviewed,write);
const last=json('Progress.json').at(-1);
assert.equal(last.metrics.sampled,known);
assert.equal(last.metrics.searches,n('catalog'));
assert.equal(last.snapshot.clip_inventory,n('clip_inventory'));
assert(fs.readFileSync('Library.html','utf8').includes(last.when));
assert(fs.readFileSync('Progress.md','utf8').includes(last.when));
const files=['Library.html','Functions.html','Function-data.js','Native-reference.csv','Clip-index.html','Clip-data.js','Scenario-cross-check.csv','Findings.md','README.md','Progress.md'];
for(let file of files)assert(fs.statSync(file).size>100);
assert.equal(loadFile('Native-reference.csv').split(/\r?\n/).length,6830);
const scriptRows=db.prepare("select p.id,coalesce(s.name,'') as name,t.routines,t.calls,coalesce(d.n,0) as natives,coalesce(l.qty,0) as layouts,p.source from programs p join routine_totals t on t.program=p.id left join program_names s on s.id=p.id left join (select program,count(distinct rva) as n from routine_calls group by program)d on d.program=p.id left join (select program,count(distinct layout) as qty from layout_refs group by program)l on l.program=p.id order by p.id").all();
assert.equal(scriptRows.length,746);assert.equal(scriptRows.reduce((s,r)=>s+r.calls,0),1310990);
const lrows=db.prepare("select l.id,l.source,l.metadata,coalesce(r.scripts,'') as scripts from layouts l left join (select layout,group_concat(distinct program) as scripts from layout_refs group by layout) r on r.layout=l.id order by l.id").all();
assert.equal(lrows.length,2309);
const scenarios=['layout,source,programs,stages,peds,vehicles,objects,waypoints,volumes,spheres'];
for(let row of lrows){
 const m=JSON.parse(row.metadata);scenarios.push([row.id,row.source,row.scripts.replaceAll(',',' '),...['stage_hashes','peds','vehicles','objects','waypoints','volumes','spheres'].map(k=>m[k].length)].join(','));
}
write('Programs.csv',['id,name,routines,direct_native_sites,distinct_natives,layout_ids,source',...scriptRows.map(r=>Object.values(r).join(','))].join('\r\n')+'\r\n');
write('Layouts.csv',scenarios.join('\r\n')+'\r\n');
// Reconcile supplemental file names by archive and ordinal before reporting coverage.
const worldNames=scalar("select count(*) from world_motion_files where original_name=''");assert.equal(worldNames,266);
const embeddedNames=scalar("select count(*) from embedded_names where origin='recovered'");assert.equal(embeddedNames,30863);
const motionNames=n('motion_name_evidence');assert.equal(motionNames,3177);
const convNames=n("conversation_files where origin='recovered'")+n('conversation_table_names');assert.equal(convNames,1321);
const audioNames=n("audio_name_evidence where origin='recovered'");assert.equal(audioNames,44059);
const supplements=db.prepare("select archive,ordinal,file_hash from audio_name_evidence where origin='recovered' union all select archive,ordinal,file_hash from conversation_files where origin='recovered' union all select archive,ordinal,file_hash from conversation_table_names union all select archive,ordinal,file_hash from motion_name_evidence union all select archive,ordinal,file_hash from embedded_names where origin='recovered' union all select archive,ordinal,file_hash from world_motion_files where original_name='' union all select archive,ordinal,file_hash from language_name_matches union all select archive,ordinal,file_hash from waypoint_names join waypoint_routes using(route_id,file_hash) union all select archive,ordinal,hash from file_name_evidence union all select 'pack/story000/story000.rpf',ordinal,file_hash from story_motion_files where original_name='' and file_hash not in (select hash from file_name_evidence) union all select archive,ordinal,file_hash from refresh_files").all();
const seen=new Set(db.prepare("select archive,ordinal from archive_name_matches").all().map(x=>x.archive+':'+x.ordinal));
const candidates=new Map(supplements.map(x=>[x.archive+':'+x.ordinal,x.file_hash]));
const storyNames=scalar("select count(*) from story_motion_files where original_name='' and file_hash not in (select hash from file_name_evidence)");
assert.equal(storyNames,7437);
assert.equal(candidates.size,n('refresh_files')+n('waypoint_names')+n('language_name_matches')+n('file_name_evidence')+storyNames+worldNames+embeddedNames+motionNames+convNames+audioNames);
const stillUnknown=new Set();
let unnamedEntries=0;
for(const x of fileDB.prepare("select archive,ordinal,hash from files where name is null").iterate()){
 const key=x.archive+':'+x.ordinal;
 if(seen.delete(key))continue;
 if(candidates.has(key)){assert.equal(candidates.get(key),x.hash);candidates.delete(key);continue}
 unnamedEntries++;stillUnknown.add(x.hash);
}
assert.equal(seen.size+candidates.size,0);
assert.equal(unnamedEntries,611104-n('archive_name_matches')-supplements.length);
assert(fs.readFileSync('Library.html','utf8').includes(num(1255039-unnamedEntries)+' of 1,255,039 · '+num(unnamedEntries)+' still unnamed'));
assert(fs.readFileSync('Progress.md','utf8').includes('| Archive file names including candidates | '+num(1255039-unnamedEntries)+' | 1,255,039 | '+num(unnamedEntries)+' unnamed |'));
const progress=['# Florinida FR · Series X 1.0.2.1 research inventory','',preview||pending.length?'Interim audit. Scanning is incomplete. See Progress.md for the current batch.':'Offline inventory and consistency checks complete. Runtime behavior still needs testing.','',last.when+' · Riyadh · [Library](Library.html) · [Functions](Functions.html) · [Clip search](Clip-index.html) · [Findings](Findings.md) · [Usage](README.md)','',
'| Coverage | Indexed | Unresolved or qualified |','| --- | ---: | --- |',
'| Files in 22 archives | 1,255,039 | 643,935 original names and '+num(n('archive_name_matches'))+' [archive matches](Archive-names.md), '+num(n('refresh_files'))+' [community archive links](Community.html) plus '+num(n('language_name_matches'))+' [language file matches](Language-tables.md) from '+num(n('language_names'))+' candidate names, '+num(n('waypoint_names'))+' [route names](Waypoint-names.csv), '+num(n('file_name_evidence'))+' [additional file matches](File-names.md), '+num(storyNames)+' [story dictionary names](Story-motion.md), '+num(worldNames)+' [world dictionary names](World-motion.md), '+num(embeddedNames)+' [embedded names](Embedded-names.md), '+num(motionNames)+' [matches from animations](Motion-matches.md), '+num(convNames)+' [matches from conversation files](Conversation-files.md) and '+num(audioNames)+' [audio file matches](Audio-names.md). '+num(unnamedEntries)+' unnamed entries across '+num(stillUnknown.size)+' distinct hashes. |',
'| [Enumerations](Enumerations.html) | '+num(n('enum_members'))+' member rows | 1,884 IDs across 1,913 definitions. 11 IDs have conflicting member values. [Scope and exclusions](Enumerations.md). |',
'| [Player actions](Interactions.md) | '+num(n('interaction_keys'))+' records | 17,812 of 18,366 calls have literal matches. 554 remain unlinked. 19 verb prompts match, three candidates are unverified and nine verbs are unnamed. |',
'| [Goal context inputs](Contexts.html) | '+num(n('context_sites'))+' calls | 8,285 have a literal input. 1,824 remain unresolved. All 16 hash candidates are unverified. [Methods](Contexts.md). |',
'| [Waypoint recordings](Waypoints.html) | '+num(n('waypoint_routes'))+' routes | 270,335 primary nodes, 102 secondary records and 6,213 linked calls. [Methods](Waypoints.md). |',
'| [Speech streams](Speech-streams.html) | '+num(n('speech_streams'))+' streams | '+num(n('speech_intervals'))+' line references. 159,353 have one candidate and 20,993 remain unresolved. 3,709 measured intervals differ by at least 1 ms. [Evidence](Speech-streams.md). |',
'| [Audio file names](Audio-names.html) | '+num(n('audio_name_evidence'))+' files | 60,731 distinct names. 44,059 newly named entries include 44,000 in scripted speech banks. 3,270 player speech files remain unnamed. [Evidence](Audio-names.md). |',
'| [Conversation lines](Conversation-lines.html) | '+num(n('conversation_lines'))+' references | 153,095 distinct labels. 36 rows are missing from one locale, 347 from all locales and two have no table. [Evidence](Conversation-lines.md). |',
'| [Conversation keys](Conversation-keys.html) | '+num(n('conversation_keys'))+' keys | 741 lists and four indexes. 68,452 candidate labels and 243 unresolved keys. 684 keys match direct script inputs. [Evidence](Conversation-keys.md). |',
'| [Conversation files](Conversation-files.html) | '+num(n('conversation_files'))+' files | 738 named lists, seven unresolved files and 585 language files with new names. 684 of 687 direct keys match named lists. [Method](Conversation-files.md). |',
'| [Names from animations](Motion-matches.html) | '+num(motionNames)+' files | 1,778 candidate names from clip and dictionary text. 1,208 files have two stored identifiers. [Evidence](Motion-matches.md). |',
'| [Embedded animation names](Embedded-names.html) | '+num(n('embedded_names'))+' files | 8,443 ZPM and 25,608 ZAD files checked against both archive keys. 3,188 were already named. [Evidence](Embedded-names.md). |',
'| [World animation dictionaries](World-motion.html) | '+num(n('world_motion_files'))+' dictionaries | '+num(n('world_motion_clips'))+' clips in five archives. '+num(n("world_motion_clips where checked='false'"))+' have missing windows. [All seven archives](World-motion.md). |',
'| [Animation file coverage](World-motion.md) | 62,384 ZCD files | 479,287 clip occurrences. 442,233 passed metadata checks and 37,054 have timing withheld. The primary scan also encountered five files of other types. |',
'| [Story animation dictionaries](Story-motion.html) | '+num(n('story_motion_files'))+' dictionaries | '+num(n('story_motion_clips'))+' clips, including the 256 earlier scenario clips. '+num(n("story_motion_clips where checked='false'"))+' have missing windows. [Evidence](Story-motion.md). |',
'| [Programs](Programs.csv) | 746 | '+(746-n('program_names'))+' unnamed. All decoded to end. |',
'| Procedures | 572,590 | '+n('procedure_frames where inputs is null')+' without a readable frame declaration. |',
'| [Native functions](Native-reference.csv) | 6,829 | '+num(n("natives where confidence='unnamed'"))+' unnamed in NativeDB. Original confidence retained. 29 lack a direct call. |',
'| [Native label comparison](Name-review.md) | '+num(n("native_label_review where status='provisional'"))+' provisional additions | '+num(n("native_label_review where status='review'"))+' review cases and '+num(n("native_label_review where status='estimate'"))+' estimates remain unresolved. |',
'| Native call sites | 1,310,990 | Recorded slot counts and references. Static order does not prove execution. |',
'| [Story layouts](Story-layouts.md) | 2,309 | '+lrows.filter(r=>!r.scripts).length+' without a candidate layout ID in scripts. |',
'| Scenes | 516,183 | 48,082 two-person entries. The role of each person needs context. |',
'| Ambient points | 478,746 | Location and scenario IDs. Some positions are relative. |',
'| Motion graphs | 443 | 18,934 nodes. |',
'| [Fleet](Fleet-and-uniforms.html) | 373 models, 3,879 factory configurations | 81 service or utility candidates. Equipment and livery records require compatibility checks. |',
'| [Uniforms](Service-notes.md) | 22 kits, 493 outfit records | 429 kit-specific item variants. Includes additional outfit variations. |',
'| Primary animation scan inputs | '+num(known)+' with verified detail | '+num(pending.length)+' pending, '+num(issues)+' excluded after validation. Story and world dictionaries are reported separately. |',
'| [Unverified clip IDs](Unverified-clip-IDs.csv) | '+num(rawIDs)+' records | 3,898 records are from five non-ZCD files and seven are from the excluded ZCD. All remain outside timing and preview results. |',
'| Clip occurrences | '+num(n('clip_inventory'))+' | '+num(n('clip_inventory where variant>1'))+' repeat a clip ID within a dictionary. |','',
...(fs.existsSync('ViceHook-import.json')?['| [ViceHook reference](ViceHook.html) | '+num(n('upstream_sources'))+' source files | Commit-pinned upstream research, SDK and catalogs; runtime claims not repeated locally. |']:[]),
...(fs.existsSync('Menu-import.json')?['| [Menu catalogs](Menu-catalogs.html) | '+num(n('menu_entries'))+' records | Kerosene scenario animations, spawners and other catalogs plus ViceMenu hierarchy and appearance labels. Menu candidates are not runtime confirmations. |']:[]),
...(fs.existsSync('Global-parts-report.json')?['| [Global vehicle part metadata](Global-parts-notes.md) | '+num(n('global_vehicle_parts'))+' records | 115 performance part/slot pairs corroborated; duplicate IDs and three decal-slot discrepancies retained. Effects untested. |']:[]),
...(fs.existsSync('Scenario-links-report.json')?['| [Local scenario definitions](Scenario-links.html) | '+num(n('scenario_definitions'))+' | 50 info/conditional resources; all 1,424 menu IDs corroborated. Conditions and playback untested. |','| [Additional story clips](Scenario-story-clips.csv) | '+num(n('scenario_story_clips'))+' clips in '+num(n('scenario_story_dictionaries'))+' dictionaries | Dictionary identifiers, clip-name hashes, durations and missing-window checks passed. |']:[]),
...(fs.existsSync('Ambient-modelsets-report.json')?['| [Ambient character/weapon sets](Ambient-modelsets.html) | '+num(n('ambient_model_sets'))+' sets, '+num(n('ambient_model_members'))+' members | Exact model-set associations with 351,325 world-point records. Character direct asset fields are zero; other references and runtime selection remain unresolved. |']:[]),
...(fs.existsSync('Walk-weapon-report.json')?['| [Walking styles](Walking-styles.html) | '+num(n('walking_styles'))+' human/animal archetypes | 3,541 collections; unnamed IDs, zero references and opaque fields retained. Runtime selection untested. |','| [Weapon options and modifications](Weapon-options.html) | '+num(n('weapon_slot_options'))+' declared choices, '+num(n('weapon_builds'))+' unambiguous builds | All 141 identified base metadata files scanned. All 825 raw presets retained; 88 unresolved builds, including two conflicting finish cases, documented separately. |','| [Weapon finish variants](Weapon-finish-variants.csv) | '+num(n('weapon_finish_variants'))+' | 2,634 surface records; one referenced surface unresolved. Rendered appearance untested. |']:[]),
...(fs.existsSync('Named-placements.json')?['| [Named placements](Named-placements.csv) | '+num(n('named_placements'))+' | Names match both identifiers; script/layout links remain candidates. |','']:[]),
'The inventory describes the files available to these tools for this exact build. A hash is not a verified behavior. See Progress.md for the complete dataset list. No assets were bundled and no game session was started.','',
'## Dictionary exceptions','',...(issues?missing.filter(d=>reviewed[d.source]).map(d=>'- '+d.name+' · '+d.source+' · '+reviewed[d.source].split(/\r?\n/)[0]):['No excluded dictionaries.'])];
write('Inventory.md',progress.join('\r\n')+'\r\n');
out('Audit',preview?'preview':'final',known,'with clip details,',issues,'excluded,',pending.length,'pending');
db.close();fileDB.close();
if(!preview)assert.equal(pending.length,0,'Incomplete scan, no shutdown');
if(!preview){
 const s=require('./overall.cjs').save(last,issues,fs.readFileSync('Library.html','utf8'),fs.readFileSync('Progress.md','utf8'),write,true);
 out('Primary animation inventory',s.percent+'%',s.checked,'processed,',s.flagged,'excluded after validation. Whole-library completion is unknown.');
}
