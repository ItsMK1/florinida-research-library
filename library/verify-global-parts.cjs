const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
function verify(db){
 const root=__dirname,report=JSON.parse(fs.readFileSync(path.join(root,'Global-parts-report.json'),'utf8')),source=report.source;
 const file=path.resolve(root,'../Lab/bench/global-parts',source.sixng_dump),bytes=fs.readFileSync(file),decoded=JSON.parse(bytes),parts=decoded.instances['0caef606'],labels=decoded.instances['000639e9'];
 assert.equal(createHash('sha256').update(bytes).digest('hex'),source.metadata_sha256);
 assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,'Vehicle-options.csv'))).digest('hex'),source.visual_options_sha256);
 assert.equal(source.pe_timestamp,1794606036);assert.equal(source.decoded_entry_bytes,14876672);
 const hex=n=>(n>>>0).toString(16).padStart(8,'0'),count=(q,...a)=>db.prepare(q).get(...a).n;
 assert.equal(count('SELECT count(*) n FROM global_vehicle_parts'),32804);assert.equal(count('SELECT count(DISTINCT part) n FROM global_vehicle_parts'),32801);
 assert.equal(count('SELECT count(*) n FROM global_part_slots'),699);assert.equal(count("SELECT count(*) n FROM global_part_slots WHERE label<>''"),651);
 for(const r of db.prepare('SELECT * FROM global_vehicle_parts').all()){
  const p=parts[r.ordinal];assert.equal(r.part,hex(p.name));assert.equal(r.slot,hex(p.slot));assert.equal(r.catalog_item_id,hex(p.itemId));assert.equal(r.brand,hex(p.brand));assert.deepEqual(JSON.parse(r.features),p.features.map(hex));assert.deepEqual(JSON.parse(r.metadata),p);
 }
 for(const r of db.prepare('SELECT * FROM global_part_labels').all()){const s=labels[r.ordinal];assert.equal(r.id,hex(s.name));assert.equal(r.label,s.string);assert.equal(r.label_group,hex(s.group));assert.deepEqual(JSON.parse(r.metadata),s)}
 assert.equal(count('SELECT count(*) n FROM performance_part_evidence'),115);
 assert.equal(count('SELECT count(*) n FROM performance_part_evidence p LEFT JOIN global_vehicle_parts g ON g.ordinal=p.global_ordinal WHERE g.ordinal IS NULL OR p.part<>g.part OR p.slot<>g.slot'),0);
 assert.equal(count('SELECT count(*) n FROM global_part_model_links l LEFT JOIN global_vehicle_parts g ON g.ordinal=l.global_ordinal WHERE g.ordinal IS NULL OR l.part<>g.part OR l.slot<>g.slot'),0);
 assert.equal(count("SELECT count(*) n FROM global_part_model_links l LEFT JOIN global_part_comparisons c ON c.ordinal=l.option_ordinal WHERE c.ordinal IS NULL OR l.part<>c.part OR l.slot<>c.slot OR l.model<>c.model OR c.status<>'exact part and slot'"),0);
 assert.equal(count('SELECT count(*) n FROM global_part_model_links'),7376);assert.equal(count('SELECT count(*) n FROM global_part_comparisons'),21278);
 assert.equal(count("SELECT count(*) n FROM global_part_comparisons WHERE status='part ID exists under other slot'"),3);
 assert.equal(count("SELECT count(*) n FROM global_vehicle_parts WHERE part='9a3e147d'"),2);
 for(const [slot,n] of [['1324c9da',44],['03bc4fb4',3],['3a25339a',8],['e6de018f',60]])assert.equal(count('SELECT count(*) n FROM performance_part_evidence WHERE slot=?',slot),n);
 for(const name of ['Global-parts-notes.md','Global-vehicle-parts.csv','Global-part-slots.csv','Global-part-model-links.csv','Global-part-comparisons.csv','Performance-part-evidence.csv'])assert(fs.existsSync(path.join(root,name)),name);
 console.log('Global parts: source hash, 32,804 exact metadata records, 115 performance references, 7,376 model links and preserved slot discrepancies passed.');
}
module.exports=verify;
if(require.main===module){const {DatabaseSync}=require('node:sqlite'),db=new DatabaseSync(path.join(__dirname,'events.sqlite'),{readOnly:true});try{verify(db)}finally{db.close()}}
