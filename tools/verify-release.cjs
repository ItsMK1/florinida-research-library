const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const root=path.resolve(__dirname,'..'),lib=path.join(root,'library'),credit=JSON.parse(fs.readFileSync(path.join(root,'attribution.json'),'utf8'));
for(const name of ['LICENSE','NOTICE.md','DATA-LICENSE.md','ATTRIBUTION.md','LICENSES/GPL-3.0.txt','LICENSES/ViceHook-MIT.txt','LICENSES/NativeDB-CC-BY-4.0.txt','LICENSES/Kerosene-MIT.txt','LICENSES/Kerosene-THIRD-PARTY.txt'])assert(fs.existsSync(path.join(root,name)),name);
const dbFile=path.join(lib,'events.sqlite');
if(!fs.existsSync(dbFile))throw Error('Use the full offline release pack for database verification. A Git clone includes browsers/exports but omits the large databases.');
const db=new DatabaseSync(dbFile,{readOnly:true}),count=(sql,...args)=>Object.values(db.prepare(sql).get(...args))[0];
assert.equal(count('PRAGMA quick_check'),'ok');
for(const r of db.prepare('SELECT * FROM coverage').all()){assert(/^[a-z_]+(?: WHERE peds=2)?$/.test(r.dataset));assert.equal(count('SELECT count(*) FROM '+r.dataset),r.records,r.dataset)}
assert.equal(count('SELECT count(*) FROM catalog'),credit.denominator);
const kinds=['upstream','upstreamapi','upstreammodel','upstreampart','upstreamplace','upstreammission','upstreamweapon'];
const vice=kinds.reduce((sum,k)=>sum+count('SELECT count(*) FROM catalog WHERE kind=?',k),0)+count("SELECT count(*) FROM menu_entries WHERE menu='ViceMenu'");
const native=count("SELECT count(*) FROM catalog WHERE kind='native'"),kerMenu=count("SELECT count(*) FROM menu_entries WHERE menu='Kerosene'"),kerAdded=count("SELECT count(*) FROM catalog WHERE kind='kerosene'"),ker=kerMenu+kerAdded;
assert.equal(kerMenu,credit.kerosene.menu_entries);assert.equal(kerAdded,credit.kerosene.research_entries);
assert.equal(count('SELECT count(*) FROM kerosene_research'),credit.kerosene.research.source_rows);
assert.equal(count("SELECT count(*) FROM kerosene_research WHERE relation='verified name'"),credit.kerosene.research.verified_script_names);
for(const file of ['Kerosene-0.12-README.md','Kerosene-0.12-THIRD-PARTY.txt'])assert(fs.existsSync(path.join(root,'LICENSES',file)));
assert.equal(vice,credit.vicehook.original_reference_entries);assert.equal(native,credit.vicehook.nativedb_via_vicehook_entries);assert.equal(vice+native,credit.vicehook.combined_entries);assert.equal(ker,credit.kerosene.entries);
assert.equal(+(100*(vice+native)/credit.denominator).toFixed(1),credit.vicehook.percentage);assert.equal(+(100*ker/credit.denominator).toFixed(1),credit.kerosene.percentage);
assert.equal(count('SELECT count(*) FROM performance_part_evidence p LEFT JOIN global_vehicle_parts g ON g.ordinal=p.global_ordinal WHERE g.ordinal IS NULL OR p.part<>g.part OR p.slot<>g.slot'),0);
assert.equal(count('SELECT count(*) FROM menu_identity_matches m LEFT JOIN verified_names v USING(kind,id,hash) WHERE v.name IS NULL OR v.name<>m.name'),0);
const resources=new DatabaseSync(path.join(lib,'Resources.sqlite'),{readOnly:true});assert.equal(resources.prepare('PRAGMA quick_check').get().quick_check,'ok');assert.equal(resources.prepare('SELECT count(*) n FROM files').get().n,1255039);require('../library/verify-name-review.cjs')(db,resources);require('../library/archive-names.cjs').verify(db,resources);require('../library/waypoints.cjs').verify(db,resources);require('../library/enumerations.cjs').verify(db,resources);require('../library/story-layouts.cjs').verify(db,resources);require('../library/layout-pairs.cjs').verify(db,resources);require('../library/waypoint-inputs.cjs').verify(db);require('../library/persistent-characters.cjs').verify(db,resources);require('../library/vehicle-tasks.cjs').verify(db);require('../library/vehicle-inputs.cjs').verify(db);require('../library/route-choices.cjs').verify(db);require('../library/interaction-checks.cjs').verify(db);require('../library/stage-records.cjs').verify(db,resources);require('../library/script-lookups.cjs').verify(db);resources.close();require('../library/contexts.cjs').verify(db);require('../library/interactions.cjs').verify(db);
assert.equal(credit.openrage.native_annotations,4776);
assert.equal(credit.openrage.script_type_names,1386);
require('../library/script-types.cjs').verify(db);require('../library/interaction-callbacks.cjs').verify(db);
assert.equal(count("SELECT count(*) FROM native_label_review WHERE status='provisional'"),2619);
assert.equal(count("SELECT count(*) FROM native_label_review WHERE status='review'"),102);
assert.equal(count("SELECT count(*) FROM natives WHERE confidence='unnamed'"),4776);
assert.equal(count("SELECT count(*) FROM programs p LEFT JOIN program_names n USING(id) WHERE n.id IS NULL"),10);
assert.equal(count("SELECT count(*) FROM native_label_review r JOIN natives n USING(hash) WHERE r.status='provisional' AND json_extract(n.metadata,'$.namespace')<>'_UNNAMED' AND json_extract(n.metadata,'$.namespace')<>substr(r.label,1,instr(r.label,':')-1) AND r.hash<>'89076bdd80270c41'"),303);
assert.equal(count("SELECT count(*) FROM native_label_review r JOIN natives n USING(hash) WHERE r.hash='89076bdd80270c41' AND r.status='provisional' AND json_extract(n.metadata,'$.namespace')='GRAPHICS' AND r.label='EVENT::ADD_SHOCKING_EVENT_FOR_ENTITY'"),1);
assert(fs.existsSync(path.join(root,'LICENSES/OpenRage-MIT.txt')));
if(count("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='scenario_definitions'")){
 assert.equal(count('SELECT count(*) FROM scenario_group_refs r LEFT JOIN scenario_conditionals c ON c.id=r.group_id WHERE c.id IS NULL'),0);
 assert.equal(count("SELECT count(*) FROM scenario_clip_candidates c LEFT JOIN clip_inventory p ON p.source=c.dict_source AND p.id=c.clip_id AND p.variant=c.clip_variant LEFT JOIN scenario_story_clips s ON s.source=c.dict_source AND s.id=c.clip_id AND s.variant=c.clip_variant WHERE (c.inventory_table='clip_inventory' AND (p.id IS NULL OR p.seconds<>c.seconds)) OR (c.inventory_table='scenario_story_clips' AND (s.id IS NULL OR s.verified<>1 OR s.seconds<>c.seconds))"),0);
 assert.equal(count('SELECT count(*) FROM scenario_story_clips WHERE verified<>1 OR seconds<0 OR missing_windows<>0'),0);
}
for(const name of fs.readdirSync(lib).filter(n=>n.endsWith('.html'))){const html=fs.readFileSync(path.join(lib,name),'utf8');for(const m of html.matchAll(/href="([^"]+)"/g)){const link=m[1];if(/^(https?:|#|mailto:)/.test(link))continue;assert(fs.existsSync(path.resolve(lib,link.split('#')[0])),name+': '+link)}for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);assert(html.includes(credit.kerosene.percentage+'% <a href="https://kerosene.gg/research/database/">Kerosene</a>'),name+' research credit');assert(html.includes('KLVS and Z-ROX'),name+' visible credits')}
const html=fs.readFileSync(path.join(lib,'Library.html'),'utf8'),ui={},element=()=>({children:[],value:'',replaceChildren(){this.children=[]},append(...x){this.children.push(...x)}});
if(count("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='weapon_builds'")){
 const catalog=JSON.parse(fs.readFileSync(path.join(lib,'Weapon-catalog.json'),'utf8'));let builds=0,choices=0;
 for(const [weapon,f]of Object.entries(catalog.families)){for(const [slot,models]of f.slots)for(const model of models){assert.equal(count('SELECT count(*) FROM weapon_slot_options WHERE weapon=? AND slot=? AND model=?',weapon,slot,model),1);choices++}for(const b of f.builds){assert.deepEqual(JSON.parse(db.prepare('SELECT metadata FROM weapon_builds WHERE weapon=? AND preset=?').get(weapon,b.preset).metadata),b);assert.deepEqual(db.prepare('SELECT slot,model,finish FROM weapon_build_parts WHERE weapon=? AND preset=? ORDER BY ordinal').all(weapon,b.preset).map(p=>[p.slot,p.model,p.finish]),b.parts);builds++}}
 assert.equal(builds,count('SELECT count(*) FROM weapon_builds'));assert.equal(choices,count('SELECT count(*) FROM weapon_slot_options'));
 assert.equal(count('SELECT count(*) FROM weapon_build_parts p LEFT JOIN weapon_builds b ON b.weapon=p.weapon AND b.preset=p.preset WHERE b.preset IS NULL'),0);
 assert.equal(count("SELECT count(*) FROM walking_style_links l LEFT JOIN loco_records r ON r.rowid=cast(l.target_record AS INTEGER)+1 WHERE l.status='exact tuple candidate' AND (r.rowid IS NULL OR l.collection<>r.collection OR l.record_id<>r.id)"),0);
 for(const name of ['Walking-styles.html','Weapon-options.html','Walk-weapon-notes.md','walk-weapon-decoder.rs'])assert(fs.existsSync(path.join(lib,name)));
 assert(fs.readFileSync(path.join(lib,'walk-weapon-data.cjs'),'utf8').includes('GPL-3.0-only'));
 for(const r of db.prepare('SELECT * FROM walk_weapon_documents').all()){const b=require('node:zlib').inflateRawSync(r.data);assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),r.sha256);const j=JSON.parse(b);assert.equal(j.source,r.source);assert.equal(j.root._struct,r.root_type)}
}
if(count("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='ambient_model_sets'")){
 assert.equal(count('SELECT count(*) FROM ambient_model_members m LEFT JOIN ambient_model_sets s ON s.source=m.source AND s.ordinal=m.set_ordinal WHERE s.id IS NULL OR s.id<>m.set_id OR s.kind<>m.kind'),0);
 assert.equal(count('SELECT count(*) FROM ambient_model_sets s WHERE s.members<>(SELECT count(*) FROM ambient_model_members m WHERE m.source=s.source AND m.set_ordinal=s.ordinal)'),0);
 assert.equal(count('SELECT sum(points) FROM ambient_set_usage'),count('SELECT count(*) FROM ambient_points p JOIN ambient_model_sets s ON s.id=p.model_set'));
 assert.equal(count('SELECT count(*) FROM ambient_model_members m LEFT JOIN verified_names v ON v.hash=m.asset_u64_le WHERE m.asset_name IS NOT NULL AND (v.name IS NULL OR v.name<>m.asset_name)'),0);
}
new Function('window','document',html.split('<script>')[1].split('</script>')[0])({scrollTo(){}},{createElement:element,getElementById:id=>ui[id]??=element()});
for(const s of ['736 / 746','10 unnamed','4,672 / 6,829','2,157 unresolved','99.99%','6 excluded after validation','Primary scan audit passed'])assert(html.includes(s),s);
assert(ui.status.textContent.endsWith('of '+credit.denominator));for(const [kind,q,expected] of [['investigation','6605a5c2 39df4c','c6b2d84f'],['investigation','f89ffa6f root','context'],['vehicletask','dd945a8c 013d54','Airgator'],['vehicletask','0028ce bf72e980','shared copy'],['vehicleinput','pitch 026244','veh_brake_wheel'],['vehicleinput','flag 044728','field hint'],['routechoice','82e4f764 5c318812','moneycardealership'],['routechoice','007437 0bbe8f9e','additional recording'],['interactioncheck','eb70469c e7298c29','4aa41c5d'],['interactioncheck','03bf51 fa7cd27f','paired callback'],['stagefield','eb70469c 96d0ef1f','keysgroceriesdeliver'],['stagefield','5b777bb5 2aa27345','prop_am_con_crate_pallet_01a'],['persistent','player_lucia','d058819f'],['lookup','4bdc9720 eb70469c','player_jason'],['lookup','3cc9ea0d 28497506','Pegassi Tempesta'],['lookup','da8c78d3 hopoutambush','Gallivanter Baller'],['lookup','2ce757b1','same base vehicle'],['lookup','eb70469c 8d74347d','outside caller layouts'],['callpattern','32782ce0','7c95dc8f'],['callpattern','0008cb','shared type 4'],['native','89076bdd80270c41','23 removal field pairs'],['native','656f4e4d7bf52db0','109 literal flag triples'],['native','cc398f7355e68ee2','16-cell block'],['native','f68c07bb40b1a8e9','45 scalar tails'],['waypointinput','02c89d','06688319'],['waypointinput','005daa','separate field choices'],['waypointinput','001ffc','470b0c0b'],['layoutpair','57612abc','Fleeca Ocean Beach'],['layoutpair','28497506','candidate suffix _location11'],['archivename','brokendowncarwanted_vicecityexit14','a7aef7a4ab9b7b21'],['layout','brokendowncarwanted_vicecityexit14','Layout family'],['callback','e15a8196','argument equality 003be9'],['callback','virtual type 0x991 slot 6','declared target 3d614e'],['native','bf3072e0cffae89e','34 distinct checks'],['layout','recovered layout clubheli','21734ac6'],['enumeration','54095694','ce566a0f.1c7c64a8'],['enumeration','700 player action matches','e04a1d44'],['interaction','prompt match talk','e546133a'],['interaction','offset lead eb70469c','86466347'],['native','bf3072e0cffae89e','64 adjacent pairs'],['contextkey','PhoneUnavailable','d96f2b85'],['contextkey','eb70469c','5c082c27'],['waypoint','3696363d','51d8e65c'],['waypoint','28497506','69e06f3d'],['native','24e30812cedc0559','358 route literals'],['archivename','carbonrs_hi','163c6ce0fa7cd9b0'],['archivename','71b02bcb59ceff0a','pickup_body_sml'],['script','atvspeedersstunt4x4','303574b3'],['script','iecarcrashtrappedinfire','ab797626'],['script','multilevelmarketingwarehouse','9e0594ca'],['native','6377bda09140ef83','Prompt label favored'],['native','0aefbbf666eba88c','165 constructed inputs'],['native','873f10c9063a3585','102 results face 64-bit tests'],['script','banklombankoceanbeachnorth','0165a6d2'],['native','abadde9e489fcd2a','Robbery flags favored'],['native','a2bd4f18e965537b','slot 9 before 2884'],['native','bf3072e0cffae89e','Keep open'],['native','bf3072e0cffae89e','At 47 sites in 12 programs'],['script','d8c2c581','6d980871'],['script','5da34baa','57612abc'],['script','f018c8ea','e15a8196'],['native','27af2b2cb362ac7b','Fuel label supported'],['script','clubgetevidence','8035bc3a'],['native','SET_HELI_WAYPOINT_SPEED_MULTIPLIER','004eea922f2370bd'],['menuanimation','9bd450a8','Fishing'],['globalpart','13910c13','Engine'],['native','TASK_HANDS_UP','TASK_HANDS_UP']]){ui.kind.value=kind;ui.query.value=q;ui.search.oninput();assert(JSON.stringify(ui.results.children).includes(expected),kind)}
for(const [file,kind] of [['Script-name-families.csv','script'],['Native-neighbor-notes.csv','native'],['Script-name-prefixes.csv','script'],['Native-routine-notes.csv','native'],['Script-name-layouts.csv','script'],['Native-parent-notes.csv','native'],['Script-name-references.csv','script'],['Native-window-notes.csv','native'],['Script-clues.csv','script'],['Native-request-notes.csv','native']]){
 for(const line of fs.readFileSync(path.join(lib,file),'utf8').trim().split(/\r?\n/).slice(1)){
  const fields=line.split(','),id=fields[0],text=kind==='script'?fields[1]:fields.at(-1);
  ui.kind.value=kind;ui.query.value=kind==='script'?text:id;ui.search.oninput();
  const result=JSON.stringify(ui.results.children);assert(result.includes(id)&&result.includes(text),id);
 }
}
// Branch notes record the earlier decision. The signature review supersedes the activation entry.
for(const line of fs.readFileSync(path.join(lib,'Native-branch-notes.csv'),'utf8').trim().split(/\r?\n/).slice(1)){
 const [id,note]=line.split(',');
 ui.kind.value='native';ui.query.value=id;ui.search.oninput();
 assert(JSON.stringify(ui.results.children).includes(id==='a2bd4f18e965537b'?'four program-specific static slots':note),id);
}
for(const line of fs.readFileSync(path.join(lib,'Native-operand-notes.csv'),'utf8').trim().split(/\r?\n/).slice(1)){
 const [id,status,,,text]=line.split(',');
 if(status!=='provisional')continue;
 ui.kind.value='native';ui.query.value=id;ui.search.oninput();assert(JSON.stringify(ui.results.children).includes(text),id);
}
ui.kind.value='';ui.query.value='__no_public_library_result__';ui.search.oninput();assert.equal(ui.results.children.length,0);
require('../library/verify-kerosene.cjs')(db,ui);
db.close();console.log('Portable release passed: SQLite checks, dataset counts, source percentages, critical joins, HTML scripts/links, visible credits and offline search.');
