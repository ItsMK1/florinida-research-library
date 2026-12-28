const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
exports.verify=(db,ui)=>{
 const get=f=>fs.readFileSync(path.join(__dirname,'Research.'+f),'utf8'),data=JSON.parse(get('json')),rows=data.rows
 const sql=db.prepare('select * from research_notes').all()
 assert.equal(sql.length,rows.length)
 const map=new Map(sql.map(x=>[x.kind+'/'+x.ref,x]))
 for(const r of rows){
 const x=map.get(r.kind+'/'+r.ref);assert.equal(x.body,JSON.stringify(r));assert.equal(x.title,r.title);assert.equal(x.fresh,+r.fresh)
 }
 assert.equal(rows.filter(r=>r.fresh).length,data.newCount)
 assert.equal(data.newCount,550);assert.equal(data.annotations,2131)
 assert.equal(db.prepare('select count(*) n from catalog c join research_notes r using(kind,ref) where r.fresh=0 or c.title=r.title').get().n,rows.length)
 assert.equal(rows.filter(x=>x.kind==='motorunit'&&x.data.dedicated).length,4)
 assert.equal(rows.filter(x=>x.kind==='officer'&&x.data.agency==='lhp').length,4)
 assert.equal(rows.filter(x=>x.kind==='native'&&x.data.ViceHook).length,1977)
 for(const [k,n] of Object.entries(data.counts))assert.equal(rows.filter(x=>x.kind===k).length,n)
 const inventory=new Map(db.prepare("select source,id,variant,name,seconds from clip_inventory where name glob '*_att' or name glob '*_vic' or name glob '*_ally'").all().map(r=>[[r.source,r.id,r.variant].join('/'),r]))
 const story=db.prepare("select name,duration seconds from story_motion_clips where dictionary=? and clip_id=? and variant=?")
 for(const {data:d} of rows.filter(r=>r.kind==='arrestpair'))for(const role of [d.initiator,d.recipient,d.ally].filter(Boolean)){
 const match=d.Archive_entry.startsWith('pack/story')?story.get(d.Dictionary_ID,role.Clip_ID,d.Variant):inventory.get([d.Archive_entry,role.Clip_ID,d.Variant].join('/'))
 assert.equal(match?.name,role.Clip)
 assert(Math.abs(match.seconds-d.Seconds)<0.0001)
 }
 for(const x of rows.filter(r=>r.kind==='motorunit'))assert(rows.some(y=>y.kind==='fleet'&&y.data.agency===x.ref&&y.data.liveryPart===x.data.livery&&y.data.spawnKey===x.data.spawnKey))
 const html=get('html')
 assert(html.includes(JSON.stringify(data).replaceAll('<','\\u003c')))
 for(const [kind,term,ref] of [['native','VI_CLEAR_PED_MAX_MOVE_BLEND_RATIO','213b0a1d34b279b2'],['native','reported emergency siren toggle','1b9107b9a2ddff65'],['officer','s_m_x_highwaypatroldispatch_00','add74457'],['motorunit','F33B2997','lhp'],['fieldguide','snap gun','staff-doors'],['weaponrecord','guns aplenty',rows.find(r=>r.kind==='weaponrecord'&&r.title.includes('Guns Aplenty!')).ref]]){
 ui.kind.value=kind;ui.query.value=term;ui.search.oninput()
 assert(JSON.stringify(ui.results.children).includes('Research.html#'+encodeURIComponent(kind+'-'+ref)),term)
 }
 console.log('Research verified',data.newCount,'new records and',data.annotations,'annotations')
}
