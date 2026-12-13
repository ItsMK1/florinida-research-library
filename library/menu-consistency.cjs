// Read-only field comparison: stored menu records, pinned source, and pre-existing library identities.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite'),{execFileSync}=require('node:child_process');
process.chdir(__dirname);const db=new DatabaseSync('events.sqlite',{readOnly:true}),all=(s,...a)=>db.prepare(s).all(...a);
const km=JSON.parse(fs.readFileSync('Kerosene-snapshot.json','utf8')),vm=JSON.parse(fs.readFileSync('ViceHook-snapshot.json','utf8'));
const roots={Kerosene:path.resolve('../Lab/upstream/kerosene',km.commit),ViceMenu:path.resolve('../Lab/upstream/vicehook',vm.commit)},cache=new Map();
const source=(menu,file)=>{const key=menu+':'+file;if(!cache.has(key))cache.set(key,fs.readFileSync(path.join(roots[menu],file),'utf8'));return cache.get(key)};
const line=r=>source(r.menu,r.source).split(/\r?\n/)[r.line-1],hex=(s,n=8)=>s.replace(/^0x/i,'').replace(/u$/i,'').toLowerCase().padStart(n,'0');
const strings=s=>[...s.matchAll(/"(?:[^"\\]|\\.)*"/g)].map(m=>JSON.parse(m[0]));
const rawBlock=(text,name)=>{const start=text.indexOf(name+'[]');assert(start>=0,name);const left=text.indexOf('{',start),right=text.indexOf('};',left);return text.slice(left+1,right)};
const j32=s=>{let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return(h>>>0).toString(16).padStart(8,'0')};
const checks={},bump=k=>checks[k]=(checks[k]||0)+1;
const families=new Map(all('SELECT * FROM scenario_families').map(r=>[r.id,r.family])),oldModels=new Map(all("SELECT key,label FROM upstream_records WHERE kind='model'").map(r=>[r.key,r.label]));
const groups=strings(rawBlock(source('Kerosene','src/animations_data.inc'),'kGroups'));
const clothing=source('Kerosene','src/wardrobe_catalog.inc'),words=strings(rawBlock(clothing,'kStr')),cats=[...rawBlock(clothing,'kCats').matchAll(/\{("(?:[^"\\]|\\.)*"), (\d+), ("(?:[^"\\]|\\.)*"), ("(?:[^"\\]|\\.)*")\}/g)].map(m=>JSON.parse(m[1]));
const spawn=source('ViceMenu','menu/spawnlist.h'),lookSlots=[...rawBlock(spawn,'kLooks').matchAll(/\{"([^"]+)", 0x([a-fA-F0-9]{8}), (\w+), (\d+), (\w+)\}/g)];
const nameKeys=new Map();
for(const r of all('SELECT * FROM menu_entries')){
 const m=JSON.parse(r.metadata),raw=line(r);
 if(r.kind==='scenario'){
  const match=raw.match(/\{0x([a-fA-F0-9]{8})u, (\d+), ("(?:[^"\\]|\\.)*")\}/);assert(match);assert.equal(r.key,hex(match[1]));assert.equal(r.label,JSON.parse(match[3]));assert.equal(r.category,groups[+match[2]]);assert.equal(m.local_family,families.get(r.key)||null);bump('scenario_id_label_group_and_existing_family');
 }else if(r.kind==='ped'||r.kind==='vehicle'){
  const f=raw.trim().split('|').map(x=>x.trim());assert.equal(m.name,f[1]);assert.equal(r.category,f[0]);assert.equal(m.override,f[2]?hex(f[2],16):null);assert.equal(m.setup,f[3]||'');assert.equal(m.model_key,m.override||m.computed_key);nameKeys.set(m.name,m.computed_key);if(oldModels.has(m.model_key)){assert.equal(m.name,oldModels.get(m.model_key));bump('shared_spawner_identity_agrees')}bump('kerosene_spawner_source_fields');
 }else if(r.kind==='spawner'){
  assert.equal(oldModels.get(r.key),r.label);assert(raw.includes('"'+r.label+'"'));assert(raw.toLowerCase().includes('0x'+r.key));bump('vice_menu_existing_model_agrees');
 }else if(r.kind==='body'){
  const match=raw.match(/\{0x([a-fA-F0-9]{8})u, '([mfMFbki])', (\d+)\},\s*\/\/\s*(\S+)/);assert(match);assert.equal(r.key,j32(match[4]));assert.equal(r.label,match[4]);assert.equal(m.body,match[2]);assert.equal(m.scale,+match[3]/1000);bump('body_id_name_class_scale');
 }else if(r.kind==='wardrobe'){
  const n=raw.match(/\{0x([a-fA-F0-9]{8})u, (\d+), (\d+), (\d+), (\d+), (\d+), (\d+)\}/);assert(n);assert.equal(r.key,hex(n[1]));assert.equal(r.category,cats[+n[2]]);assert.equal(r.label,words[+n[3]]+(words[+n[4]]?' ('+words[+n[4]]+')':''));assert.equal(m.gender,+n[5]);assert.equal(m.flags,+n[6]);assert.equal(m.parts_category_index,+n[7]);assert.equal(m.parts_category,cats[+n[7]]);bump('wardrobe_id_label_variant_gender_flags_categories');
 }else if(r.kind==='wardrobe-extra'){
  const n=raw.match(/\{0x([a-fA-F0-9]{8})u, 0x([a-fA-F0-9]{8})u, (-?\d+), (\d+), (\d+), (\d+), (\d+)\}/);assert(n);assert.equal(m.item,hex(n[1]));assert.equal(m.pack,hex(n[2]));assert.equal(r.key,m.item+':'+m.pack);assert.equal(r.category,cats[+n[3]]||'Unassigned extra');assert.equal(r.label,words[+n[4]]+(words[+n[5]]?' ('+words[+n[5]]+')':''));assert.equal(m.gender,+n[6]);assert.equal(m.kind,+n[7]);bump('wardrobe_extra_item_pack_label_gender_kind');
 }else if(r.kind==='appearance'){
  const slot=lookSlots.find(s=>s[1]===r.category);assert(slot);const ids=[...rawBlock(spawn,slot[3]).matchAll(/0x([a-fA-F0-9]{8})/g)].map(m=>hex(m[1]));assert.equal(m.slot,hex(slot[2]));assert.equal(r.key,ids[m.option-1]);const names=slot[5]==='nullptr'?ids.map(()=>null):[...rawBlock(spawn,slot[5]).matchAll(/"(?:[^"\\]|\\.)*"|nullptr/g)].map(x=>x[0]==='nullptr'?null:JSON.parse(x[0]));assert.equal(r.label,names[m.option-1]||r.category+' option '+m.option);bump('appearance_slot_option_part_and_label');
 }else if(r.kind==='weapon'){
  const [id,...rest]=raw.split('|');assert.equal(r.key,hex(id));assert.equal(r.label,rest.join('|').trim());bump('weapon_key_label');
 }else if(r.kind==='location'){
  const f=raw.split('|');assert.equal(r.key,f[0]);assert.equal(r.label,f[8]);assert.equal(r.category,f[6]);for(const [i,k] of [[1,'x'],[2,'y'],[3,'z']])assert.equal(m[k],+f[i]);for(const [i,k] of [[4,'region'],[5,'district'],[7,'flags'],[9,'area']])assert.equal(m[k],f[i]);bump('location_coordinates_labels_and_flags');
 }else if(r.kind==='tracker-preset'){
  assert(raw.toLowerCase().includes('0x'+r.key));const preset=all('SELECT model FROM presets WHERE id=?',r.key)[0];assert(preset);assert.equal(m.local_model,preset.model);const array=r.category==='Tracker fitted'?'kTrackerPresets':'kCleanPresets';assert(rawBlock(source(r.menu,r.source),array).toLowerCase().includes('0x'+r.key));bump('tracker_membership_and_existing_preset_model');
 }else if(r.kind==='weather'){
  const n=raw.match(/\{"([^"]+)", "([^"]+)", (\d+)\}/);assert(n);assert.equal(r.key,n[1]);assert.equal(r.label,n[2]);bump('weather_id_label');
 }
}
const names=[...nameKeys.keys()],vice=path.resolve('../Lab/0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe');
for(let i=0;i<names.length;i+=80){const batch=names.slice(i,i+80),results=execFileSync(vice,['hash','name64',...batch],{encoding:'utf8',windowsHide:true}).trim().split(/\s+/);assert.equal(results.length,batch.length);batch.forEach((name,j)=>{assert.equal(hex(results[j],16),nameKeys.get(name),name);bump('spawner_name64_recomputed')})}
const original=JSON.parse(fs.readFileSync('natives.json','utf8')).natives;
for(const [name,n] of Object.entries(original)){const current=all('SELECT name,hash,metadata FROM natives WHERE rva=?',hex(n.rva,1))[0];assert(current,name);assert.equal(current.name,name);assert.equal(current.hash,hex(n.id,16));assert.deepEqual(JSON.parse(current.metadata),n);bump('original_native_metadata_unchanged')}
const weaponDifferences=all("SELECT m.key,m.label AS menu_label,u.label AS existing_label FROM menu_entries m JOIN upstream_records u ON u.kind='weapon' AND u.key=m.key WHERE m.menu='Kerosene' AND m.kind='weapon' AND m.label<>u.label ORDER BY m.key");
const report={checked_utc:new Date().toISOString(),checks,field_mismatches:0,shared_weapon_label_differences:weaponDifferences,limits:['Source agreement checks imported fields; upstream gameplay interpretations are not independently proven.','Scenario labels/groups supplement original families; raw clip IDs are kept in another namespace.','Wardrobe inventory IDs and kit/drawable IDs are not merged.','Weapon labels can differ while the same key identifies the same record; both labels are retained.']};
fs.writeFileSync('Menu-consistency.json',JSON.stringify(report,null,2)+'\n');db.close();console.log(JSON.stringify({checks,field_mismatches:0,shared_weapon_label_differences:weaponDifferences.length},null,2));
