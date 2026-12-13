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
const native=count("SELECT count(*) FROM catalog WHERE kind='native'"),ker=count("SELECT count(*) FROM menu_entries WHERE menu='Kerosene'");
assert.equal(vice,credit.vicehook.original_reference_entries);assert.equal(native,credit.vicehook.nativedb_via_vicehook_entries);assert.equal(vice+native,credit.vicehook.combined_entries);assert.equal(ker,credit.kerosene.entries);
assert.equal(+(100*(vice+native)/credit.denominator).toFixed(1),credit.vicehook.percentage);assert.equal(+(100*ker/credit.denominator).toFixed(1),credit.kerosene.percentage);
assert.equal(count('SELECT count(*) FROM performance_part_evidence p LEFT JOIN global_vehicle_parts g ON g.ordinal=p.global_ordinal WHERE g.ordinal IS NULL OR p.part<>g.part OR p.slot<>g.slot'),0);
assert.equal(count('SELECT count(*) FROM menu_identity_matches m LEFT JOIN verified_names v USING(kind,id,hash) WHERE v.name IS NULL OR v.name<>m.name'),0);
const resources=new DatabaseSync(path.join(lib,'Resources.sqlite'),{readOnly:true});assert.equal(resources.prepare('PRAGMA quick_check').get().quick_check,'ok');assert.equal(resources.prepare('SELECT count(*) n FROM files').get().n,1255039);resources.close();
if(count("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='scenario_definitions'")){
 assert.equal(count('SELECT count(*) FROM scenario_group_refs r LEFT JOIN scenario_conditionals c ON c.id=r.group_id WHERE c.id IS NULL'),0);
 assert.equal(count("SELECT count(*) FROM scenario_clip_candidates c LEFT JOIN clip_inventory p ON p.source=c.dict_source AND p.id=c.clip_id AND p.variant=c.clip_variant LEFT JOIN scenario_story_clips s ON s.source=c.dict_source AND s.id=c.clip_id AND s.variant=c.clip_variant WHERE (c.inventory_table='clip_inventory' AND (p.id IS NULL OR p.seconds<>c.seconds)) OR (c.inventory_table='scenario_story_clips' AND (s.id IS NULL OR s.verified<>1 OR s.seconds<>c.seconds))"),0);
 assert.equal(count('SELECT count(*) FROM scenario_story_clips WHERE verified<>1 OR seconds<0 OR missing_windows<>0'),0);
}
for(const name of fs.readdirSync(lib).filter(n=>n.endsWith('.html'))){const html=fs.readFileSync(path.join(lib,name),'utf8');for(const m of html.matchAll(/href="([^"]+)"/g)){const link=m[1];if(/^(https?:|#|mailto:)/.test(link))continue;assert(fs.existsSync(path.resolve(lib,link.split('#')[0])),name+': '+link)}for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);assert(html.includes('KLVS and Z-ROX'),name+' visible credits')}
const html=fs.readFileSync(path.join(lib,'Library.html'),'utf8'),ui={},element=()=>({children:[],value:'',replaceChildren(){this.children=[]},append(...x){this.children.push(...x)}});
if(count("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='ambient_model_sets'")){
 assert.equal(count('SELECT count(*) FROM ambient_model_members m LEFT JOIN ambient_model_sets s ON s.source=m.source AND s.ordinal=m.set_ordinal WHERE s.id IS NULL OR s.id<>m.set_id OR s.kind<>m.kind'),0);
 assert.equal(count('SELECT count(*) FROM ambient_model_sets s WHERE s.members<>(SELECT count(*) FROM ambient_model_members m WHERE m.source=s.source AND m.set_ordinal=s.ordinal)'),0);
 assert.equal(count('SELECT sum(points) FROM ambient_set_usage'),count('SELECT count(*) FROM ambient_points p JOIN ambient_model_sets s ON s.id=p.model_set'));
 assert.equal(count('SELECT count(*) FROM ambient_model_members m LEFT JOIN verified_names v ON v.hash=m.asset_u64_le WHERE m.asset_name IS NOT NULL AND (v.name IS NULL OR v.name<>m.asset_name)'),0);
}
new Function('document',html.split('<script>')[1].split('</script>')[0])({createElement:element,getElementById:id=>ui[id]??=element()});
assert(ui.status.textContent.endsWith('of '+credit.denominator));for(const [kind,q,expected] of [['menuanimation','9bd450a8','Fishing'],['globalpart','13910c13','Engine'],['native','TASK_HANDS_UP','TASK_HANDS_UP']]){ui.kind.value=kind;ui.query.value=q;ui.search.oninput();assert(JSON.stringify(ui.results.children).includes(expected),kind)}
ui.kind.value='';ui.query.value='__no_public_library_result__';ui.search.oninput();assert.equal(ui.results.children.length,0);
db.close();console.log('Portable release passed: SQLite checks, dataset counts, source percentages, critical joins, HTML scripts/links, visible credits and offline search.');
