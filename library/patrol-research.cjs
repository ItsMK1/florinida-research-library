const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
exports.verify=(db,ui)=>{
 const get=f=>fs.readFileSync(path.join(__dirname,'Patrol.'+f),'utf8')
 const data=JSON.parse(get('json')),rows=data.rows
 assert.equal(rows.length,889)
 assert.equal(data.newCount,rows.length)
 assert.equal(data.total,data.baseline+rows.length)
 const joined=db.prepare('select p.* from patrol_research p join catalog c using(kind,ref,title)').all()
 assert.equal(joined.length,rows.length)
 const byId=new Map(joined.map(r=>[r.kind+'-'+r.ref,r.body]))
 assert.equal(byId.size,rows.length)
 const sites=new Set(),programs=new Set(),lookup=db.prepare('select program,routine,site,argc,results from routine_calls where rva=?')
 const meta=db.prepare('select name,hash from natives where rva=?'),byRva=new Map()
 const records=get('csv').trim().split(/\r?\n/)
 assert.equal(records.length,rows.length+1)
 for(const [i,x] of rows.entries()){
  assert.equal(byId.get(x.kind+'-'+x.ref),JSON.stringify(x))
  assert.equal(records[i+1],[x.kind,x.ref,x.title,x.source,x.status,JSON.stringify(x.data)].map(s=>'"'+s.replaceAll('"','""')+'"').join(','))
  if(x.kind!=='patroltrace')continue
  const {program,routine,sites:calls}=x.data
  programs.add(program)
  assert.equal(x.ref,program+'-'+routine)
  assert.match(data.listingHashes[program],/^[a-f0-9]{64}$/)
  assert(calls.some(s=>data.anchors.includes(s.name)))
  assert(new Set(calls.map(s=>s.name)).size>=2)
  for(const s of calls){
   const id=program+'-'+s.site
   assert(!sites.has(id));sites.add(id)
   if(!byRva.has(s.rva))byRva.set(s.rva,{native:meta.get(s.rva),calls:new Map(lookup.all(s.rva).map(r=>[r.program+'-'+r.site,r]))})
   const m=byRva.get(s.rva),r=m.calls.get(id)
   assert.equal(m.native.name,s.name);assert.equal(m.native.hash,s.hash)
   assert.equal(r.routine,routine);assert.equal(r.argc,s.argc);assert.equal(r.results,s.results)
  }
 }
 assert.equal(sites.size,4058);assert.equal(programs.size,194)
 for(const [kind,n] of Object.entries(data.counts))assert.equal(rows.filter(x=>x.kind===kind).length,n)
 assert(get('html').includes(JSON.stringify(data).replaceAll('<','\\u003c')))
 for(const [kind,term,ref] of [['patroltrace','IS_PED_EXITING_TRANSPORT SET_PED_INTO_VEHICLE','08d17348-2bf88f'],['mapcheck','friendly','faab68a9'],['hudnode','minimap clock','116'],['hookkey','passHookKeys','passHookKeys'],['patrolguide','driver recovery','driver']]){
  ui.kind.value=kind;ui.query.value=term;ui.search.oninput()
  assert(JSON.stringify(ui.results.children).includes('Patrol.html#'+kind+'-'+ref),term)
 }
 console.log('Patrol verified',rows.length,'records,',sites.size,'call sites,',programs.size,'programs')
}
