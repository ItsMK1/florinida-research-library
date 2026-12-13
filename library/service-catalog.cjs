process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:true}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;
const assert=require('node:assert/strict');
let q=s=>db.prepare(s).all().map(e=>Object.values(e));let key="('TASK_HANDS_UP','TASK_ARREST_PED','CUFF_PED','UNCUFF_PED','SET_ENABLE_HANDCUFFS','IS_PED_CUFFED')";let vr='../../../TKFR-work/out/vehicle-research/',vdb=json(vr+'data/vehicles/vehicles.json'),vs=vdb.vehicles,low=vs.find(v=>v.model_hash==='57a536c6'),samples=obj=>Object.keys(obj).map(k=>[k,Array.isArray(obj[k])?obj[k].length+' rows':typeof obj[k]==='object'?Object.keys(obj[k]||{}).slice(0,2):obj[k]]);let a=json(vr+'data/vehicles/liveries.json'),ls=a.vehicles;const jo=str=>{let h=0;for(let c of str.toLowerCase()){h=(h+c.charCodeAt(0))>>>0;h=(h+(h<<10))>>>0;h^=h>>>6}h=(h+(h<<3))>>>0;h^=h>>>11;return ((h+(h<<15))>>>0).toString(16).padStart(8,'0')};
const words='front rear bumper bumpers hood bonnet roof light lights lightbar light_bar lightbars emergency police police_lights police_lightbar led grille grill skirts bullbar pushbar brushguard side sideskirt mirror mirrors door doors fender fenders arch sunroof glass splitters trim spoiler spoiler2 tint window_tint windowtint livery liveries wrap wraps exhaust exhausts alarm engine transmission brake brakes suspension turbo tires tyres tyre tire wheels wheel rims rim chassis interior exterior steeringwheel dashboard seats doors windows weight siren ladder cage aerial antenna antennas armor armour radio radar lidar camera spotlight roofrack rack racks roof_rack horns horn propset propset_exterior propset_interior truckbed truck_bed truck_box bed equipment extras extra fairing fairings side_skirt front_bumper rear_bumper bumper_front bumper_rear frontbumper rearbumper grille_guard sidestep badge badges skirt splitter drift spoiler_front spoiler_rear coastguard ambulance medic emergency sheriff fire firetruck hwp rescue security tow towtruck utility taxi highway patrol vigilante paramedic ems lspd swat patrol cop marked unmarked park_ranger lifeguard police_car ambulance firedept paint paint_primary paint_secondary primary secondary prop decals decal tint windscreen windows wheels_front wheels_rear sidesteps chassis chassis2 front_grille headlight headlight_cover headlights taillights neon boost tracker cargo panel roof_lights bodykit bullbar bull_bar push_bar rollcage roll_cage seatbelts light_bar_roof bars cab tint windscreen body bodywork air_filter rooflight skirt_left skirt_right'.split(' ');
const labels=new Map(words.map(w=>[jo(w),w]));
const set=new Set(vs.flatMap(v=>v.mods?.map(m=>m.slot)||[])),tags=new Set(Object.values(ls).flat().flatMap(b=>b.tags?.required||[]));
labels.set('3b15e7e2','roof equipment');
const names={'4e51be6b':'Key Lento Lowline','95751f71':'Police Montagne','86cffc62':'Stanier patrol','888559ca':'Buffalo patrol','b7ec0dd7':'patrol roof bar','cdd37f04':'FR fire markings','c93c64b8':'FR air markings','f2ab3402':'FR ambulance markings'};
const byId=new Map(q('select model,group_concat(distinct asset) from vehicle_roots group by model'));
const roles={'45d56ada':'EMS · FR ambulance','d09e6bcd':'EMS · ambulance','65bca221':'Fire · FR Pumper','1517d4d9':'Police · air support','9d45fc69':'Police · factory Montagne','e1b7c320':'Police · FR Montagne base','57a536c6':'Police · FR Lowline','b822a1aa':'Police · Riot','b12314e0':'Utility · FR tow truck','8e08ec82':'Utility · FR flatbed','6e7590fc':'Utility · Reclaimer Tow','33f2dea5':'Police · reserve Stanier','36f2d2cf':'Police · reserve Buffalo'};
const roleWords={parkranger:'Park ranger',emt:'EMS',medicalstaff:'Medical staff',coastguard:'Coast Guard',securityguard:'Security',prison_guard:'Corrections',fire_marshal:'Fire marshal',parole_officer:'Parole officer'};
const duty=json('emergency-candidates.json').map(e=>{
 const kit=json(e.file);assert(kit.complete&&kit.model===e.name&&e.asset);
 const key=Object.keys(roleWords).find(w=>e.name.includes(w));
 const label=key?roleWords[key]+(e.name.startsWith('s_m_')?' (M)':e.name.startsWith('s_f_')?' (F)':''):e.label;
 const parts=kit.parts.filter(t=>['clothing','accessory'].includes(t.kind)).map(t=>{
  for(let variant of t.variants)for(let j of variant.outfits)assert(kit.outfits[j]);
  return {kind:t.kind,slot:t.slot,drawable:t.drawable,variants:t.variants}
 });
 return {id:e.id,label,asset:e.asset,name:e.name,fit:kit.fit,outfits:kit.outfits.map(({id,label,listed,body_shape})=>({id,label,listed,body_shape})),parts};
});
const presets=new Map();for(let [id,model,ord] of q("select id,model,ordinals from presets"))for(let i of ord.split(' ')){
 const key=model+'@'+i;if(!presets.has(key))presets.set(key,[]);presets.get(key).push(id);
}
const mappings=new Map(),put=(part,slot)=>{
 if(!mappings.has(part))mappings.set(part,new Set());mappings.get(part).add(slot)
};
for(let v of vs)for(let m of v.mods||[])put(m.name,m.slot);
for(let b of Object.values(ls).flat())for(let s of b.stickers)put(s.part,s.slot);
const fleet=vs.map(v=>{
 const id=v.model_hash,brandList=ls[id]||[],parts=new Map();
 const required=[...new Set(brandList.flatMap(b=>b.tags?.required||[]).map(t=>labels.get(t)).filter(Boolean))];
 const display=v.display_name||'Unnamed model';
 const utility=/trailer|wastelander|ripley|pumper|rental bus|phantom|packer|mule|train|airport bus|hauler|brigade|stockade|bulldozer|benson|dump|boxville|rubble|yankee|tractor|caddy|dhandler|forklift|taxi|dock|\bbus\b|youga|burrito|bison|biff|trash|reclaimer|crane|pounder|mixer|scrap|flatbed|coach|handler|lifter|freight/i.test(display);
 const role=roles[id]||required.join(' / ')||(utility?'Utility candidate':(v.mods||[]).some(m=>m.name==='b7ec0dd7')?'Patrol bar option':'Other');
 function add(part,slot,method,config){
  if(!part)return;
  if(!slot&&mappings.get(part)?.size===1)slot=[...mappings.get(part)][0];
  const k=part+'@'+(slot||'');
  if(!parts.has(k))parts.set(k,{part,slot:slot||'',label:labels.get(slot)||'',desc:names[part]||'',via:[],cfg:[]});
  const p=parts.get(k);if(!p.via.includes(method))p.via.push(method);
  if(config!=null&&!p.cfg.includes(config))p.cfg.push(config);
 }
 for(let m of v.mods||[])add(m.name,m.slot,m.shared?'Shared part':'Model part');
 const brands=brandList.map(b=>{
  const choices=new Map();
  for(let s of b.stickers){
   add(s.part,s.slot,'Decal records');
   const k=[s.part,s.slot,s.option].join('/');
   if(!choices.has(k))choices.set(k,{part:s.part,slot:s.slot,option:s.option,options:s.options,probability:s.probability,stickers:[]});
   choices.get(k).stickers.push([s.sticker,s.texture,s.layer,s.usage,s.layout_name,s.entry_location]);
  }
  const terms=tag=>(b.tags?.[tag]||[]).map(t=>[t,labels.get(t)].filter(Boolean).join(' '));
  return {brand:b.brand,required:terms('required'),blocked:terms('blocked'),choices:[...choices.values()]};
 });
 const configs=v.configurations.map((c,i)=>{
  for(let item of c.parts)add(item,null,'Factory',i);
  return {i,colour:c.colour.rgb,lights:c.light_patterns,partsKey:c.parts_key,parts:c.parts,presets:presets.get(id+'@'+i)||[]};
 });
 return {id,display,make:v.make||'',role,asset:byId.get(id)||'',configs,brands,parts:[...parts.values()].filter(p=>p.slot||p.desc),colors:[...new Set((v.palettes||[]).flat().map(t=>t.rgb).filter(Boolean))],tags:required};
});
const all=(items,f)=>items.flatMap(f),qty=(items,f)=>items.reduce((n,row)=>n+f(row).length,0);
const summary={models:fleet.length,service:fleet.filter(v=>v.role!=='Other').length,configurations:qty(fleet,v=>v.configs),brands:qty(fleet,v=>v.brands),stickers:qty(all(all(fleet,v=>v.brands),b=>b.choices),s=>s.stickers),mods:qty(vs,v=>v.mods||[]),crew:duty.length,outfits:qty(duty,d=>d.outfits),listed:qty(duty,d=>d.outfits.filter(o=>o.listed)),pieces:qty(duty,d=>d.parts),variants:qty(all(duty,d=>d.parts),p=>p.variants)};
out(summary);assert.equal(new Set(fleet.map(v=>v.id)).size,373);
assert.equal(summary.configurations,3879);assert.equal(summary.brands,a.stats.brands);assert.equal(summary.stickers,a.stats.stickers);assert.equal(duty.length,22);
assert(fleet.find(v=>v.id==='9d45fc69').configs[2].parts.includes('95751f71'));
assert(duty.find(v=>v.id==='04db886a').parts.some(p=>p.slot==='badgepolicegeneric'));
function csv(file,list){
 const quote=s=>'"'+String(s??'').replaceAll('"','""')+'"';
 fs.writeFileSync(__dirname+'/'+file,list.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n');
}
csv('Vehicle-options.csv',[['model','make','vehicle','service','slot','slot_label','part','project_reference','sources','factory_configurations'],...fleet.flatMap(v=>v.parts.map(p=>[v.id,v.make,v.display,v.role,p.slot,p.label,p.part,p.desc,p.via.join(' / '),p.cfg.join(' ')]))]);
csv('Uniform-items.csv',[['role','kit_asset','model','fit','category','slot','drawable','item','guid','palette','outfit_ids'],...duty.flatMap(d=>d.parts.flatMap(p=>p.variants.map(v=>[d.label,d.asset,d.id,d.fit,p.kind,p.slot,p.drawable,v.item,v.guid,v.tint?.palette,v.outfits.map(i=>d.outfits[i].id).join(' ')])))]);
csv('Livery-options.csv',[['model','vehicle','brand','required','blocked','part','slot','option','options','probability','sticker','texture','layer','usage','layout','location'],...fleet.flatMap(v=>v.brands.flatMap(b=>b.choices.flatMap(s=>s.stickers.map(t=>[v.id,v.display,b.brand,b.required.join(' / '),b.blocked.join(' / '),s.part,s.slot,s.option,s.options,s.probability,...t]))))]);
const catalog={summary,duty,fleet};
fs.writeFileSync(__dirname+'/Service-data.js','const serviceData='+JSON.stringify(catalog).replace(/</g,'\\u003c')+';\n');
db.close();
