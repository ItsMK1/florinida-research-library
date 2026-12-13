const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
function verify(db){
 const root=__dirname,manifest=JSON.parse(fs.readFileSync(path.join(root,'ViceHook-snapshot.json'),'utf8')),cache=path.resolve(root,'../Lab/upstream/vicehook',manifest.commit);
 const count=(sql,...args)=>db.prepare(sql).get(...args).n;
 assert.equal(count('SELECT count(*) n FROM upstream_sources'),manifest.files.length);
 for(const f of manifest.files){const file=path.resolve(cache,f.path);assert(file.startsWith(cache+path.sep));const bytes=fs.readFileSync(file);assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256,f.path);assert.equal(createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex'),f.blob,f.path)}
 for(const table of ['upstream_sections','upstream_records','upstream_identity_matches','upstream_call_evidence'])assert.equal(count('SELECT count(*) n FROM '+table+' u LEFT JOIN upstream_sources s ON s.path=u.source WHERE s.path IS NULL'),0,table);
 assert.equal(count('SELECT count(*) n FROM upstream_native_links l LEFT JOIN upstream_sections s ON s.key=l.section LEFT JOIN natives n USING(rva) WHERE s.key IS NULL OR n.hash<>l.hash OR n.hash IS NULL'),0);
 assert.equal(count('SELECT count(*) n FROM upstream_identity_matches u LEFT JOIN verified_names v USING(kind,id,hash) WHERE v.name IS NULL OR v.name<>u.name'),0);
 assert.equal(count("SELECT count(*) n FROM upstream_identity_matches u WHERE NOT EXISTS(SELECT 1 FROM placements p WHERE p.model=u.id AND p.asset=u.hash AND p.kind=CASE u.kind WHEN 'ped' THEN 'peds' ELSE 'objects' END)"),0);
 assert.equal(count('SELECT count(*) n FROM upstream_call_evidence u LEFT JOIN routine_calls r USING(program,routine,site) WHERE r.rva IS NULL OR r.rva<>u.handler_rva OR r.argc<>u.argc OR r.results<>u.results'),0);
 assert.equal(count("SELECT count(*) n FROM upstream_records WHERE kind='model'"),14863);
 assert.equal(count("SELECT count(*) n FROM upstream_records WHERE kind='sdk'"),37);
 assert.equal(count("SELECT count(*) n FROM upstream_records WHERE kind='performance'"),115);
 assert.equal(count("SELECT count(*) n FROM upstream_call_evidence WHERE label='CHANGE_PLAYER_PED'"),9);
 assert.equal(count("SELECT count(*) n FROM upstream_call_evidence WHERE label='vehicle add-part'"),83);
 assert.equal(count('SELECT count(*) n FROM upstream_identity_matches'),1461);
 const page=fs.readFileSync(path.join(root,'ViceHook.html'),'utf8'),ui={};
 const element=()=>({children:[],value:'',append(...items){this.children.push(...items)},replaceChildren(){this.children=[]}});
 new Function('document',page.split('<script>')[1].split('</script>')[0])({createElement:element,getElementById:k=>ui[k]??=element()});
 assert.equal(ui.results.children.length,40);ui.next.onclick();assert(!ui.prev.disabled);ui.prev.onclick();assert(ui.prev.disabled);
 for(const [kind,term,result] of [['documentation','CHANGE_PLAYER_PED','player-model.md'],['sdk','getVehicleParts','getVehicleParts'],['model','ambulance','ambulance'],['performance','1324c9da','Engine'],['landmark','Gone Fishing','Gone Fishing'],['mission','8584206e','Gone Fishing'],['weapon','63701876','Duke']]){ui.kind.value=kind;ui.q.value=term;ui.q.oninput();assert(JSON.stringify(ui.results.children).includes(result),kind+' '+term)}
 ui.kind.value='';ui.q.value='__not_a_real_vicehook_record__';ui.q.oninput();assert.equal(ui.results.children.length,0);
 for(const f of ['ViceHook-notes.md','ViceHook-records.csv','ViceHook-model-matches.csv','ViceHook-native-links.csv','ViceHook-call-evidence.csv'])assert(fs.existsSync(path.join(root,f)),f);
 console.log('ViceHook source hashes, evidence joins, 7 positive/1 negative offline searches and pagination passed.');
}
module.exports=verify;
if(require.main===module){const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync(path.join(__dirname,'events.sqlite'),{readOnly:true});try{verify(db)}finally{db.close()}}
