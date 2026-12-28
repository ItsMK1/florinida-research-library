const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
function verify(db){
 const root=__dirname,base=path.resolve(root,'../Lab/bench/scenario-chain'),read=file=>fs.readFileSync(path.join(root,file),'utf8'),report=JSON.parse(read('Scenario-links-report.json')),sources=JSON.parse(read('Scenario-source-manifest.json'));
 const digest=b=>createHash('sha256').update(b).digest('hex'),parsedBytes=fs.readFileSync(path.join(base,'records.json')),records=JSON.parse(parsedBytes);
 assert.equal(digest(parsedBytes),report.parsed_records_sha256);assert.equal(sources.records.length,50);
 const game=process.env.FLORINIDA_GAME_DIR||fs.readFileSync(path.resolve(root,'../../Florinida FR Pursuit Test/out/Series X/game-dir.txt'),'utf8').trim(),exe=fs.openSync(path.join(game,'game_scarlett_master.exe'),'r'),dos=Buffer.alloc(64),pe=Buffer.alloc(12);fs.readSync(exe,dos,0,64,0);fs.readSync(exe,pe,0,12,dos.readUInt32LE(60));fs.closeSync(exe);assert.equal(pe.readUInt32LE(0),0x4550);assert.equal(pe.readUInt32LE(8),sources.pe_timestamp);
 const j32=s=>{let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return(h>>>0).toString(16).padStart(8,'0')};
 const norm=s=>/^0x[0-9a-f]{1,8}$/i.test(s)?s.slice(2).toLowerCase().padStart(8,'0'):j32(s);
 const byKey=new Map(records.map(r=>[r.source+'#'+r.ordinal,r])),scalar=(q,...a)=>Object.values(db.prepare(q).get(...a))[0];
 for(const s of sources.records){assert.equal(digest(fs.readFileSync(path.join(base,s.xml))),s.xml_sha256,s.path);const row=db.prepare('SELECT * FROM scenario_sources WHERE source=?').get(s.path);assert.equal(row.raw_sha256,s.raw_sha256);assert.equal(row.records,records.filter(r=>r.source===s.path).length)}
 const words=new Set();for(const r of records)for(const s of [r.id,...r.references,r.scalar_fields._0x53EEC045,r.scalar_fields._0xCACFB128].filter(Boolean))if(!/^0x[0-9a-f]{1,8}$/i.test(s))words.add(s);
 const symbolic=[...words],vice=path.resolve(root,'../Lab/0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe');
 for(let i=0;i<symbolic.length;i+=60){const batch=symbolic.slice(i,i+60),actual=execFileSync(vice,['hash','joaat',...batch],{windowsHide:true,encoding:'utf8'}).trim().toLowerCase().split(/\s+/).map(s=>s.replace(/^0x/,''));assert.equal(actual.length,batch.length);batch.forEach((s,j)=>assert.equal(norm(s),actual[j].padStart(8,'0'),s))}
 for(const r of db.prepare('SELECT * FROM scenario_definitions').all()){const s=byKey.get(r.source+'#'+r.ordinal);assert(s&&s.kind==='info');assert.equal(r.id,norm(s.id));assert.equal(r.type,s.type);assert.equal(r.family,s.family);assert.deepEqual(JSON.parse(r.fields),s.scalar_fields);assert.equal(r.metadata_xml,s.xml)}
 for(const r of db.prepare('SELECT * FROM scenario_conditionals').all()){const s=byKey.get(r.source+'#'+r.ordinal);assert(s&&s.kind==='conditional');assert.equal(r.id,norm(s.id));assert.equal(r.set_id,norm(s.scalar_fields._0x53EEC045));assert.equal(r.reference_label,s.scalar_fields._0xCACFB128||'');assert.deepEqual(JSON.parse(r.ancillary_refs),s.references);assert.equal(r.metadata_xml,s.xml)}
 for(const r of db.prepare('SELECT * FROM scenario_group_refs').all())assert.equal(r.group_id,norm(byKey.get(r.info_source+'#'+r.info_ordinal).references[r.reference_ordinal]));
 assert.equal(scalar('SELECT count(*) FROM scenario_definitions'),2309);assert.equal(scalar('SELECT count(DISTINCT id) FROM scenario_definitions'),2309);
 assert.equal(scalar('SELECT count(*) FROM scenario_conditionals'),2611);assert.equal(scalar('SELECT count(*) FROM scenario_group_refs'),2935);
 assert.equal(scalar("SELECT count(*) FROM menu_entries m LEFT JOIN scenario_definitions d ON d.id=m.key WHERE m.kind='scenario' AND d.id IS NULL"),0);
 assert.equal(scalar('SELECT count(*) FROM scenario_families f LEFT JOIN scenario_definitions d ON d.id=f.id WHERE d.id IS NULL OR d.family<>f.family'),0);
 assert.equal(scalar('SELECT count(*) FROM scenario_group_refs r LEFT JOIN scenario_conditionals c ON c.id=r.group_id WHERE c.id IS NULL'),0);
 assert.equal(scalar('SELECT count(*) FROM scenario_dictionary_routes r LEFT JOIN scenario_group_refs f ON f.info_source=r.info_source AND f.info_ordinal=r.info_ordinal AND f.reference_ordinal=r.reference_ordinal LEFT JOIN scenario_conditionals c ON c.source=r.conditional_source AND c.ordinal=r.conditional_ordinal WHERE f.group_id IS NULL OR f.group_id<>r.group_id OR c.id<>r.group_id OR c.set_id<>r.set_id'),0);
 assert.equal(scalar("SELECT count(*) FROM scenario_dictionary_routes r LEFT JOIN dictionaries d ON d.id=r.dictionary LEFT JOIN scenario_story_dictionaries s ON s.id=r.dictionary WHERE r.status='dictionary resolved' AND (coalesce(d.source,s.source) IS NULL OR coalesce(d.source,s.source)<>r.dict_source OR coalesce(d.name,s.name)<>r.dict_name)"),0);
 assert.equal(scalar('SELECT count(*) FROM scenario_dictionary_routes'),2935);assert.equal(scalar("SELECT count(*) FROM scenario_dictionary_routes WHERE status='dictionary resolved'"),2887);
 const findMain=db.prepare('SELECT * FROM clip_inventory WHERE source=? AND id=? AND variant=?'),findStory=db.prepare('SELECT * FROM scenario_story_clips WHERE source=? AND id=? AND variant=?');
 for(const c of db.prepare('SELECT * FROM scenario_clip_candidates').all()){
  assert(['clip_inventory','scenario_story_clips'].includes(c.inventory_table));assert.equal(norm(c.reference_label),c.reference_clip_id);assert.equal(c.reference_clip_id,c.clip_id);
  const clip=(c.inventory_table==='clip_inventory'?findMain:findStory).get(c.dict_source,c.clip_id,c.clip_variant);assert(clip);assert.equal(clip.name,c.clip_name);assert.equal(clip.seconds,c.seconds);if(c.inventory_table==='scenario_story_clips')assert.equal(clip.verified,1);
 }
 assert.equal(scalar('SELECT count(*) FROM scenario_clip_candidates'),2884);
 const story=JSON.parse(read('Scenario-story-report.json'));assert.equal(story.dictionaries,255);assert.equal(story.verified_clips,256);assert.equal(story.flagged_clips,0);
 for(const s of story.sources){const bytes=fs.readFileSync(path.join(base,'story-clips',s.id+'.json'));assert.equal(digest(bytes),s.cache_sha256);const record=JSON.parse(bytes),r=db.prepare('SELECT * FROM scenario_story_dictionaries WHERE id=?').get(s.id);assert.equal(r.source,s.source);assert.equal(r.hash,s.hash);assert.equal(r.raw_sha256,s.raw_sha256);assert.equal(r.name,record.result.dictionary);assert.equal(j32(r.name),r.id);assert.equal(r.clip_count,record.result.clips.length);
  for(const c of db.prepare('SELECT * FROM scenario_story_clips WHERE source=? ORDER BY ordinal').all(r.source)){const actual=record.result.clips[c.ordinal];assert.deepEqual(JSON.parse(c.metadata),actual);assert.equal(j32(c.name),c.id);assert.equal(c.seconds,actual.duration);assert.equal(c.missing_windows,0);assert.equal(c.verified,1)}
 }
 const html=read('Scenario-links.html'),ui={},element=()=>({value:'',children:[],replaceChildren(){this.children=[]},append(...x){this.children.push(...x)}});
 new Function('document',html.split('<script>')[1].split('</script>')[0])({createElement:element,getElementById:k=>ui[k]??=element()});
 assert.equal(ui.results.children.length,30);ui.next.onclick();assert(!ui.prev.disabled);ui.prev.onclick();assert(ui.prev.disabled);
 for(const [mode,query,term] of [['clips','9bd450a8','fishing'],['routes','1071af42','cormorant'],['clips','tyrone','watchtv']]){ui.mode.value=mode;ui.q.value=query;ui.q.oninput();assert(JSON.stringify(ui.results.children).toLowerCase().includes(term),query)}
 ui.mode.value='';ui.q.value='__no_scenario_reference__';ui.q.oninput();assert.equal(ui.results.children.length,0);
 for(const m of html.matchAll(/href="([^"]+)"/g))assert(fs.existsSync(path.join(root,m[1])),m[1]);
 console.log('Scenario checks passed: 50 source hashes, typed definitions, all group references, story dictionaries, clip IDs/timings, symbolic hashes and offline searches.');
}
module.exports=verify;
if(require.main===module){const {DatabaseSync}=require('node:sqlite'),db=new DatabaseSync(path.join(__dirname,'events.sqlite'),{readOnly:true});try{verify(db)}finally{db.close()}}
