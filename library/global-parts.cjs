const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const base=path.resolve('../Lab/bench/global-parts'),provenance=JSON.parse(fs.readFileSync(path.join(base,'source.json'),'utf8')),file=path.join(base,provenance.sixng_dump),bytes=fs.readFileSync(file),decoded=JSON.parse(bytes),data=decoded.instances;
assert.equal(provenance.pe_timestamp,1794606036);assert.equal(provenance.decoded_entry_bytes,14876672);assert.equal(decoded.id,'data.rpf@1c396010');
const source={...provenance,decoder:'SixNG 0.38.1 meta --dump --instances',metadata_sha256:createHash('sha256').update(bytes).digest('hex'),metadata_bytes:bytes.length,record_struct:'0caef606',label_struct:'000639e9'};
const parts=data['0caef606'],labels=data['000639e9'];assert.equal(parts.length,32804);assert.equal(labels.length,971);
const hex=n=>(n>>>0).toString(16).padStart(8,'0'),labelMap=new Map(),byPair=new Map(),byPart=new Map();
for(const r of labels){assert(Number.isInteger(r.name)&&(r.string===null||typeof r.string==='string'));if(!r.string)continue;const id=hex(r.name);if(!labelMap.has(id))labelMap.set(id,new Set());labelMap.get(id).add(r.string)}
const slotLabel=id=>[...(labelMap.get(id)||[])].join(' / '),slots=new Map();
for(const [i,r] of parts.entries()){
 assert(Number.isInteger(r.name)&&Number.isInteger(r.slot)&&Number.isInteger(r.itemId)&&Array.isArray(r.features));
 const p=hex(r.name),s=hex(r.slot),key=s+':'+p;
 if(!byPair.has(key))byPair.set(key,[]);byPair.get(key).push(i);
 if(!byPart.has(p))byPart.set(p,[]);byPart.get(p).push(i);
 if(!slots.has(s))slots.set(s,[]);slots.get(s).push(i);
}
assert.equal(byPart.size,32801);assert.equal(slots.size,699);
const db=new DatabaseSync('events.sqlite'),all=(q,...a)=>db.prepare(q).all(...a);
const performance=all("SELECT * FROM upstream_records WHERE kind='performance'").map(r=>{const m=JSON.parse(r.metadata),ordinals=byPair.get(m.slot+':'+m.part)||[];assert.equal(ordinals.length,1,r.key);return {slot:m.slot,part:m.part,label:r.label,ordinal:ordinals[0],slot_label:slotLabel(m.slot),source:r.source}});
assert.equal(performance.length,115);
const optionText=fs.readFileSync('Vehicle-options.csv','utf8'),optionLines=optionText.split(/\r?\n/).slice(1).filter(Boolean),options=optionLines.map((line,i)=>{const f=[...line.matchAll(/"((?:""|[^"])*)"/g)].map(m=>m[1].replaceAll('""','"'));assert.equal(f.length,10);const matches=byPair.get(f[4]+':'+f[6])||[];return {ordinal:i,model:f[0],make:f[1],vehicle:f[2],slot:f[4],part:f[6],matches,status:matches.length?'exact part and slot':byPart.has(f[6])?'part ID exists under other slot':'not in this base resource',sources:f[8],configurations:f[9]}});
const visualLinks=options.flatMap(o=>o.matches.map(i=>({...o,global_ordinal:i})));
source.visual_options_sha256=createHash('sha256').update(optionText).digest('hex');
db.exec('BEGIN IMMEDIATE');
try{
 for(const t of ['global_vehicle_parts','global_part_labels','global_part_slots','global_part_model_links','global_part_comparisons','performance_part_evidence']){db.exec('DROP TABLE IF EXISTS '+t);db.prepare('DELETE FROM coverage WHERE dataset=?').run(t)}
 db.exec(`CREATE TABLE global_vehicle_parts(ordinal INTEGER PRIMARY KEY,part TEXT,slot TEXT,slot_label TEXT,catalog_item_id TEXT,brand TEXT,features TEXT,metadata TEXT);
 CREATE INDEX global_part_id ON global_vehicle_parts(part,slot);CREATE INDEX global_part_slot ON global_vehicle_parts(slot);
 CREATE TABLE global_part_labels(ordinal INTEGER PRIMARY KEY,id TEXT,label TEXT,label_group TEXT,metadata TEXT);
 CREATE TABLE global_part_slots(slot TEXT PRIMARY KEY,label TEXT,record_count INTEGER,distinct_parts INTEGER);
 CREATE TABLE global_part_comparisons(ordinal INTEGER PRIMARY KEY,model TEXT,make TEXT,vehicle TEXT,part TEXT,slot TEXT,status TEXT,global_ordinals TEXT,sources TEXT,configurations TEXT);
 CREATE TABLE global_part_model_links(option_ordinal INTEGER,global_ordinal INTEGER,model TEXT,make TEXT,vehicle TEXT,part TEXT,slot TEXT,PRIMARY KEY(option_ordinal,global_ordinal));
 CREATE TABLE performance_part_evidence(slot TEXT,part TEXT,label TEXT,global_ordinal INTEGER,slot_label TEXT,upstream_source TEXT,PRIMARY KEY(slot,part));
 DELETE FROM catalog WHERE kind IN ('globalpart','globalslot','partmodel','performancecheck');`);
 const save=db.prepare('INSERT INTO global_vehicle_parts VALUES(?,?,?,?,?,?,?,?)'),lab=db.prepare('INSERT INTO global_part_labels VALUES(?,?,?,?,?)'),slt=db.prepare('INSERT INTO global_part_slots VALUES(?,?,?,?)'),cmp=db.prepare('INSERT INTO global_part_comparisons VALUES(?,?,?,?,?,?,?,?,?,?)'),lnk=db.prepare('INSERT INTO global_part_model_links VALUES(?,?,?,?,?,?,?)'),perf=db.prepare('INSERT INTO performance_part_evidence VALUES(?,?,?,?,?,?)'),cat=db.prepare('INSERT INTO catalog VALUES(?,?,?)');
 for(const [i,r] of parts.entries()){
  const p=hex(r.name),s=hex(r.slot);save.run(i,p,s,slotLabel(s),hex(r.itemId),hex(r.brand),JSON.stringify(r.features.map(hex)),JSON.stringify(r));
  cat.run('globalpart',s+':'+p+'#'+i,(slotLabel(s)||'Unlabelled slot')+' / part '+p+' / slot '+s+' / catalog itemId '+hex(r.itemId)+' / feature IDs '+r.features.map(hex).join(' ')+' / local base resource metadata; effects and model acceptance untested');
 }
 for(const [i,r] of labels.entries())lab.run(i,hex(r.name),r.string,hex(r.group),JSON.stringify(r));
 for(const [s,ids] of slots){const n=new Set(ids.map(i=>parts[i].name)).size;slt.run(s,slotLabel(s),ids.length,n);cat.run('globalslot',s,(slotLabel(s)||'Unlabelled slot')+' / '+ids.length+' local base catalog records / '+n+' distinct part IDs')}
 for(const o of options)cmp.run(o.ordinal,o.model,o.make,o.vehicle,o.part,o.slot,o.status,JSON.stringify(o.matches),o.sources,o.configurations);
 for(const o of visualLinks){lnk.run(o.ordinal,o.global_ordinal,o.model,o.make,o.vehicle,o.part,o.slot);cat.run('partmodel',o.model+'@'+o.slot+':'+o.part,o.make+' '+o.vehicle+' / part '+o.part+' / '+(slotLabel(o.slot)||o.slot)+' / exact part and slot match in model options and base catalog / static metadata; not cross-model compatibility evidence')}
 for(const p of performance){perf.run(p.slot,p.part,p.label,p.ordinal,p.slot_label,p.source);cat.run('performancecheck',p.slot+':'+p.part,p.label+' / '+p.slot_label+' / global record '+p.ordinal+' / independently corroborated part and slot / no performance effect measured')}
 for(const t of ['global_vehicle_parts','global_part_labels','global_part_slots','global_part_model_links','global_part_comparisons','performance_part_evidence'])db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,all('SELECT count(*) n FROM '+t)[0].n,'Local data.rpf/4709429e5ea758d5.zmt / '+source.decoded_entry_sha256+' / SixNG 0.38.1');
 db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
function csv(name,rows,fields){const esc=v=>'"'+String(v??'').replaceAll('"','""')+'"';fs.writeFileSync(name,[fields.join(','),...rows.map(r=>fields.map(k=>esc(r[k])).join(','))].join('\r\n')+'\r\n')}
csv('Global-vehicle-parts.csv',all('SELECT * FROM global_vehicle_parts'),['ordinal','part','slot','slot_label','catalog_item_id','brand','features']);
csv('Global-part-slots.csv',all('SELECT * FROM global_part_slots'),['slot','label','record_count','distinct_parts']);
csv('Global-part-model-links.csv',all('SELECT * FROM global_part_model_links'),['option_ordinal','global_ordinal','model','make','vehicle','part','slot']);
csv('Global-part-comparisons.csv',all('SELECT * FROM global_part_comparisons'),['ordinal','model','make','vehicle','part','slot','status','global_ordinals','sources','configurations']);
csv('Performance-part-evidence.csv',all('SELECT * FROM performance_part_evidence'),['slot','part','label','global_ordinal','slot_label','upstream_source']);
const report={source,partRecords:parts.length,distinctPartIds:byPart.size,slots:slots.size,labelledSlots:[...slots.keys()].filter(s=>slotLabel(s)).length,labelRecords:labels.length,corroboratedPerformanceParts:performance.length,visualOptionRows:options.length,visualExactLinks:visualLinks.length,visualComparison:all('SELECT status,count(*) rows FROM global_part_comparisons GROUP BY status'),repeatedPartIds:[...byPart].filter(([p,ids])=>ids.length>1).map(([part,ids])=>({part,records:ids.map(i=>({ordinal:i,slot:hex(parts[i].slot),slot_label:slotLabel(hex(parts[i].slot))}))}))};
fs.writeFileSync('Global-parts-source.json',JSON.stringify(source,null,2)+'\n');fs.writeFileSync('Global-parts-report.json',JSON.stringify(report,null,2)+'\n');
db.close();console.log(JSON.stringify({...report,source:source.decoded_entry_sha256},null,2));
