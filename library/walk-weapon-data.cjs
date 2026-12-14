// SPDX-License-Identifier: GPL-3.0-only
// Weapon schema interpretation and condition/preset resolution adapted from
// SixNG 0.38.1 weapon.rs, holdmysocks and contributors (GPL-3.0-only).
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const hex=n=>(n>>>0).toString(16).padStart(8,'0');
function hash(s,lower=true){let h=0;for(const c of Buffer.from(lower?s.toLowerCase():s)){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return h>>>0}
const get=(o,k)=>o?.[k]??o?.[hex(hash(k,false))],tag=o=>o?._struct?.slice(-8),id=o=>Number.isInteger(get(o,'Name'))?hex(get(o,'Name')):null;
function load(base){const manifest=JSON.parse(fs.readFileSync(path.join(base,'sources.json'))),documents=manifest.records.map(r=>({source:r,doc:JSON.parse(fs.readFileSync(path.join(base,'decoded',r.hash+'.json')))}));return{manifest,documents}}
function resolve(documents){
 const groups=new Map();for(const {source,doc}of documents.filter(d=>d.source.kind==='weapon_family'))for(const [t,objects]of Object.entries(doc.objects))for(const [ordinal,o]of objects.entries()){const type=t.slice(-8);if(id(o)){if(!groups.has(type))groups.set(type,[]);groups.get(type).push({source:source.path,ordinal,o})}}
 const map=t=>new Map((groups.get(t)||[]).map(r=>[id(r.o),r.o])),components=map('85492dc3'),partsets=map('5ad6772f'),types=map('454c2e3b'),specs=map('bc92474a'),mods=map('a5791c62'),bundles=map('349a32ad'),variants=map('6724161c'),rawPresets=map('8d690ccf'),families=new Map(),issues=[];
 const family=h=>{if(!families.has(h))families.set(h,{slots:new Map(),builds:[]});return families.get(h)};
 const model=c=>{const o=components.get(hex(c));return o&&o['873ef899']?hex(o['873ef899']):null};
 const entries=ps=>get(ps,'Entries')||[],options=e=>get(e,'Options')||[],slot=e=>get(e,'Slot')??e['5cceffc2'];
 function condition(c,fitted,expressions,depth=0){if(depth>16)throw Error('condition depth/cycle');if(c==null)return true;switch(tag(c)){
  case '38d9ad3a':return fitted.has((get(c,'Mod')??c['285cceca'])>>>0);
  case 'e6b9cf20':return(get(c,'Entries')||[]).every(x=>condition(x,fitted,expressions,depth+1));
  case 'fed5f24b':return(get(c,'Entries')||[]).some(x=>condition(x,fitted,expressions,depth+1));
  case '53eb52d6':return!condition(get(c,'Condition'),fitted,expressions,depth+1);
  case 'f91df340':{const x=expressions.get(get(c,'Expression'));if(!x)throw Error('missing expression '+hex(get(c,'Expression')));return condition(x,fitted,expressions,depth+1)}
  default:throw Error('unknown condition '+tag(c));
 }}
 for(const [psid,ps]of partsets){const root=entries(ps).find(e=>slot(e)===0xc090afad),base=root&&options(root).map(o=>model(get(o,'Element'))).find(Boolean);if(!base)continue;const f=family(base);for(const e of entries(ps)){const sh=hex(slot(e));if(sh==='c090afad')continue;const list=f.slots.get(sh)||[];for(const o of options(e)){const h=model(get(o,'Element'));if(h&&!list.includes(h))list.push(h)}if(list.length)f.slots.set(sh,list)}}
 for(const [preset,p]of rawPresets){try{const spec=specs.get(hex(get(p,'Spec')??p.ba466b50));if(!spec)throw Error('spec not found');const own=spec['20fa4150'],type=types.get(hex(get(spec,'WeaponType'))),psid=own||type?.['20fa4150'],ps=partsets.get(hex(psid));if(!ps)throw Error('part set not found');const fitted=new Set(),stack=[...(get(p,'Mods')||[])];while(stack.length){const m=stack.pop()>>>0;if(fitted.has(m))continue;fitted.add(m);for(const f of get(mods.get(hex(m)),'Features')||[])if(bundles.has(hex(f)))stack.push(...(get(bundles.get(hex(f)),'Mods')||[]))}
  const finishes=new Map();for(const m of fitted)for(const f of get(mods.get(hex(m)),'Features')||[]){const v=variants.get(hex(f));if(v&&get(v,'Surface')){const sh=hex(get(v,'ElementSlot')??v.c763edb4),surface=hex(get(v,'Surface'));if(finishes.has(sh)&&finishes.get(sh)!==surface)throw Error('conflicting finish choices '+sh);finishes.set(sh,surface)}}
  const exprs=new Map((get(ps,'Expressions')||[]).map(e=>[e.key,e.value])),parts=[];let rootModel=null;for(const e of entries(ps)){let chosen=null;for(const o of options(e))if(condition(get(o,'Condition'),fitted,exprs)){chosen=o;break}if(!chosen)continue;const mh=model(get(chosen,'Element'));if(!mh)continue;const sh=hex(slot(e));if(sh==='c090afad')rootModel=mh;else parts.push([sh,mh,finishes.get(sh)||null])}if(!rootModel)throw Error('root component not resolved');family(rootModel).builds.push({preset,spec:hex(get(p,'Spec')??p.ba466b50),weathering:Math.min(255,get(p['8dcda3b5'],'WeatheringLevel')||0),...(p.ab58157d?{pickup:hex(p.ab58157d)}:{}),parts});
 }catch(e){issues.push({preset,reason:e.message})}}
 const result={version:1,families:{}};for(const [h,f]of [...families].sort(([a],[b])=>a.localeCompare(b)))result.families[h]={slots:[...f.slots],builds:f.builds.sort((a,b)=>a.preset.localeCompare(b.preset))};return{catalog:result,issues,groups,components,partsets,specs,types,mods,variants,rawPresets};
}
module.exports={hex,hash,get,tag,id,load,resolve};
