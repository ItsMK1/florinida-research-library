const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
function verify(db){
 const root=__dirname,read=f=>fs.readFileSync(path.join(root,f),'utf8'),report=JSON.parse(read('Menu-import.json'));
 const count=(sql,...args)=>db.prepare(sql).get(...args).n;
 const km=JSON.parse(read('Kerosene-snapshot.json')),vm=JSON.parse(read('ViceHook-snapshot.json'));
 const sourceRoots={Kerosene:path.resolve(root,'../Lab/upstream/kerosene',km.commit),ViceMenu:path.resolve(root,'../Lab/upstream/vicehook',vm.commit)};
 for(const r of db.prepare('SELECT * FROM menu_sources').all()){const bytes=fs.readFileSync(path.join(sourceRoots[r.menu],r.path));assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256,r.path)}
 assert.equal(count('SELECT count(*) n FROM menu_entries e LEFT JOIN menu_sources s ON e.menu=s.menu AND e.source=s.path WHERE s.path IS NULL'),0);
 const lines=new Map();for(const e of db.prepare('SELECT menu,source,line FROM menu_entries').all()){const key=e.menu+':'+e.source;if(!lines.has(key))lines.set(key,fs.readFileSync(path.join(sourceRoots[e.menu],e.source),'utf8').split(/\r?\n/).length);assert(e.line>=1&&e.line<=lines.get(key),key+':'+e.line)}
 for(const r of report.counts)assert.equal(count('SELECT count(*) n FROM menu_entries WHERE menu=? AND kind=?',r.menu,r.kind),r.n);
 assert.equal(count("SELECT count(*) n FROM menu_entries WHERE kind='scenario'"),1424);
 assert.equal(count("SELECT count(*) n FROM menu_entries WHERE kind='scenario' AND json_extract(metadata,'$.local_family') IS NOT NULL"),1011);
 assert.equal(count("SELECT count(*) n FROM menu_entries WHERE kind='scenario' AND json_extract(metadata,'$.local_family') IS NULL"),413);
 assert.equal(count("SELECT count(*) n FROM menu_entries e JOIN scenario_families f ON f.id=e.key WHERE e.kind='scenario' AND f.family<>json_extract(e.metadata,'$.local_family')"),0);
 assert.equal(count("SELECT count(*) n FROM menu_entries WHERE kind='scenario' AND source='data/scenarios.txt'"),0);
 assert.equal(count("SELECT count(*) n FROM menu_entries WHERE kind='wardrobe'"),6311);
 assert.equal(count("SELECT count(*) n FROM menu_entries WHERE kind='appearance'"),568);
 assert.equal(count("SELECT count(*) n FROM menu_entries WHERE kind='control' AND source='src/npc.cpp' AND label='Play Animation' AND json_extract(metadata,'$.source_marks_unavailable')=1"),1);
 assert.equal(count('SELECT count(*) n FROM menu_identity_matches m LEFT JOIN verified_names v USING(kind,id,hash) WHERE v.name IS NULL OR v.name<>m.name'),0);
 assert.equal(count('SELECT count(*) n FROM menu_identity_matches'),822);
 const html=read('Menu-catalogs.html'),ui={},element=()=>({value:'',children:[],append(...items){this.children.push(...items)},replaceChildren(){this.children=[]}});
 new Function('document',html.split('<script>')[1].split('</script>')[0])({createElement:element,getElementById:k=>ui[k]??=element()});
 assert.equal(ui.results.children.length,40);ui.next.onclick();assert(!ui.prev.disabled);ui.prev.onclick();assert(ui.prev.disabled);
 const tests=[['Kerosene','scenario','9bd450a8','Fishing'],['Kerosene','ped','alligator','alligator'],['ViceMenu','spawner','ambulance','Ambulance'],['ViceMenu','appearance','Limo Tint','Limo Tint'],['Kerosene','wardrobe','T-Shirts','T-Shirts'],['Kerosene','location','Ambrosia','Ambrosia'],['Kerosene','tracker-preset','25a217e7','Tracker fitted'],['Kerosene','control','Play Animation','unavailable'],['Kerosene','body-control','chest_fat','Chest Fat']];
 for(const [menu,kind,query,expected] of tests){ui.menu.value=menu;ui.kind.value=kind;ui.q.value=query;ui.q.oninput();assert(JSON.stringify(ui.results.children).includes(expected),menu+' '+kind+' '+query)}
 ui.menu.value=ui.kind.value='';ui.q.value='__no_menu_catalog_result__';ui.q.oninput();assert.equal(ui.results.children.length,0);
 for(const m of html.matchAll(/href="([^"]+)"/g))assert(fs.existsSync(path.join(root,m[1])),m[1]);
 console.log('Menu source hashes, counts, identity joins, source locations, disabled control, 9 positive/1 negative searches and pagination passed.');
}
module.exports=verify;
if(require.main===module){const {DatabaseSync}=require('node:sqlite'),db=new DatabaseSync(path.join(__dirname,'events.sqlite'),{readOnly:true});try{verify(db)}finally{db.close()}}
