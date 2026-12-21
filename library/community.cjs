'use strict';
const fs=require('fs'),{DatabaseSync}=require('node:sqlite'),assert=require('node:assert/strict');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true}),meta=JSON.parse(fs.readFileSync('Community-sources.json','utf8'));
const data=[],archives=[],index=new Map;
for(const r of db.prepare('select * from refresh_names order by hash').iterate()){
 index.set(r.hash,data.length);
 data.push(['assetname',r.hash,[r.source,r.also_matched].filter(Boolean).join(' + '),r.name+' · '+r.joaat,[],1])
}
for(const r of db.prepare('select * from refresh_files order by archive,ordinal').iterate()){
 let i=archives.indexOf(r.archive);
 if(i<0)i=archives.push(r.archive)-1;
 data[index.get(r.file_hash)][4].push([i,r.ordinal,r.kind,r.stored_joaat?1:0])
}
for(const r of db.prepare('select * from refresh_details order by topic,id').iterate())data.push([r.topic,r.id,r.source,r.label,JSON.parse(r.data),r.added]);
assert.equal(data.filter(x=>x[5]).length,meta.delta);db.close();
const topics={assetname:'Archive names',inventoryitem:'Inventory items',nativecompare:'Native label comparisons',viseflag:'Flags and enums',radiogenre:'Radio genres',gameanimaltunings:'Animal tuning',gamedoortunings:'Door tuning',gamepedcapsules:'Ped collision capsules',gamepednavcapabilities:'Ped navigation',gamepickups:'Pickups',gamevehiclecolors:'Vehicle colors',gamevehicleplates:'Plate styles',gameexplosions:'Explosion types',gameammo:'Ammunition',gameweaponaccuracies:'Weapon accuracy',gameweapondamagemodifiers:'Weapon damage',gamepeds:'Ped profiles',gamevehicles:'Vehicle profiles',gameweapons:'Weapon profiles',weapons:'Weapons and stats','weapon-parts':'Attachments','weapon-finishes':'Finishes','weapon-builds':'Weapon builds','weapon-variants':'Weapon variants'};
const literal=value=>JSON.stringify(value).replaceAll('<','\\u003c');
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Community update · Florinida</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:30px 5%;max-width:1220px;background:#0a1c28;color:#f4f2ea;font:16px/1.55 system-ui}h1{font-size:clamp(30px,4vw,48px);line-height:1.1;letter-spacing:-.04em;margin:22px 0 8px}a,summary{color:#72e4d0}header,small{letter-spacing:.08em;font-weight:700;font-size:12px;text-transform:uppercase;color:#93c7ce}header b{color:#ff7846}p{color:#bccece;margin:8px 0 16px}section{position:sticky;top:0;background:#0a1c28;padding:10px 0;display:flex;gap:8px;flex-wrap:wrap}input,select,button{font:inherit;border-radius:7px;border:1px solid #325364;background:#152e3d;color:#fff;padding:10px;min-width:0}input{flex:1 1 280px}button,summary{cursor:pointer}button{background:#75e2cc;color:#042d34;font-weight:650}button:disabled{opacity:.45}details{padding:11px 0;border-bottom:1px solid #254655}summary{overflow-wrap:anywhere}summary span{display:block;color:white;margin:.1em 0}code{color:#ffb497}pre{font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere;background:#112835;padding:14px;border-radius:8px}footer{display:flex;gap:12px;margin:24px 0}#status{color:#adccce}a:focus-visible,summary:focus-visible{outline:2px solid #ff7846}
</style>
<header><b>///</b> FLORINIDA RESEARCH LIBRARY &nbsp; / &nbsp; SERIES X 1.0.2.1</header>
<h1>Community update</h1><p>December 21, 2026 · ${meta.delta.toLocaleString('en-US')} new entries · ${meta.files.toLocaleString('en-US')} matched archive locations</p>
<a href="Library.html">Main library</a> &nbsp; <a href="Community-sources.json">Source versions and checksums</a> &nbsp; <a href="Community-credits.md">Credits and methods</a>
<p>Search by name or hash. Expand a result for its full record. Archive candidates match the local file key and any stored JOAAT. Related records enrich existing data and are excluded from the new-entry total. Native labels are community proposals.</p>
<section><input id="q" type="search" aria-label="Search update" placeholder="Try storageunit, Duke 1922, Granger or a hash"><select id="t" aria-label="Topic"><option value="">All topics</option></select><select id="mode" aria-label="Record type"><option value="">All records</option><option value="1">New entries</option><option value="0">Related records</option></select><button id="reset">Reset</button></section>
<div id="status" role="status"></div><main id="rows"></main><footer><button id="prev">Previous</button><button id="next">Next</button></footer>
<script>
const topics=${literal(topics)},archives=${literal(archives)},data=${literal(data)};
const el=k=>document.getElementById(k);
function put(parent,tag,text){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
for(const [key,name] of Object.entries(topics))put(el('t'),'option',name).value=key;
const hay=data.map(([k,id,src,label,d])=>(id+' '+src+' '+label+' '+(k==='assetname'?d.map(x=>x[2]).join(' '):'')).toLowerCase());
let offset=0,timer;
function show(){
 const terms=el('q').value.toLowerCase().split(/\\s+/).map(x=>x.replace(/^0x/,'')).filter(Boolean);
 const topic=el('t').value,mode=el('mode').value;
 const phrase=terms.join(' '),exact=[],loose=[];
 data.forEach((row,i)=>{
  if((topic&&topic!==row[0])||(mode&&String(row[5])!==mode))return;
  if(!phrase||hay[i].includes(phrase))exact.push(row);
  else if(terms.length>1&&terms.every(t=>hay[i].includes(t)))loose.push(row)
 });
 const found=exact.concat(loose);
 const out=el('rows');out.replaceChildren();
 el('status').textContent=found.length?(offset+1)+'–'+Math.min(offset+24,found.length)+' of '+found.length:'No results';
 for(const [k,id,src,label,info,added] of found.slice(offset,offset+24)){
  const row=put(out,'details',''),heading=put(row,'summary','');
  put(heading,'small',topics[k]+' · '+src+' · '+(added?'New':'Related'));put(heading,'span',label);put(heading,'code',id);
  put(row,'pre',k==='assetname'?info.map(([a,i,type,b])=>archives[a]+' #'+i+' · '+(type||'file')+' · '+(b?'64-bit key + stored JOAAT':'64-bit key only')).join('\\n'):JSON.stringify(info,null,2));
  row.open=found.length===1
 }
 el('prev').disabled=offset===0;el('next').disabled=offset+24>=found.length
}
function search(){offset=0;show()}
el('q').oninput=()=>{clearTimeout(timer);timer=setTimeout(search,160)};
el('t').onchange=el('mode').onchange=search;
el('reset').onclick=()=>{el('q').value=el('mode').value=el('t').value='';search()};
for(const [id,step] of [['prev',-24],['next',24]])el(id).onclick=()=>{offset+=step;show();window.scrollTo(0,0)};
el('q').value=location.hash.slice(1);show()
</script></html>`;
new Function(page.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync('Community.html.pending',page);fs.renameSync('Community.html.pending','Community.html');
console.log(data.length,'community rows');

