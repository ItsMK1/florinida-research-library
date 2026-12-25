const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
function build(read,out){
const html=read('library/Library.html');
const start=html.indexOf('const rows='),end=html.indexOf(', el=id=>',start);
assert(start>0&&end>start);
// Read the embedded data without evaluating code from a tagged release.
const source=html.slice(start+11,end);
function parseRows(text){
 if(text.startsWith('['))return JSON.parse(text);
 const split=text.indexOf('})([');
 assert(text.startsWith('(function expand([keys,links,body]){')&&split>0&&text.endsWith(')'), 'Unknown inline catalog format');
 const [kinds,links,body]=JSON.parse(text.slice(split+3,-1));
 assert(Array.isArray(kinds)&&Array.isArray(links)&&Array.isArray(body));
 if(html.includes('<script src="Catalog-tail.js"></script>')){
  const script=read('library/Catalog-tail.js').trim(),prefix='window.florinidaTail=';
  assert(script.startsWith(prefix)&&script.endsWith(';'));
  const tail=JSON.parse(script.slice(prefix.length,-1));
  assert(Array.isArray(tail));
  for(const row of tail)body.push(row);
 }
 return body.map(([i,r,t,rel=[]])=>[kinds[i],r,t,rel.map(j=>links[j])]);
}
const rows=parseRows(source);
const total=JSON.parse(read('attribution.json')).denominator;
assert.equal(rows.length,total);
assert(rows.every(r=>Array.isArray(r)&&r.length===4&&typeof r[0]==='string'&&typeof r[1]==='string'&&typeof r[2]==='string'&&Array.isArray(r[3])&&r[3].every(ref=>typeof ref==='string')),'Unexpected search record schema');
const groups=[
['scripts','Scripts','script'],
['natives','Natives','native'],
['vehicles','Vehicles','communitypart gamevehicleplates gamevehiclecolors fleet preset partmodel livery handling recovery performancecheck globalpart globalslot driving driver shop'],
['animation','Animations','animation clip clipset animroute animcandidate storyclip storydictionary storymotion worldmotion embeddedname motionname scenariodef conditionalanim menuanimation'],
['archives','Archives','assetname archivename archive asset filename assetlist langtable'],
['waypoints','Waypoints','waypoint'],
['wardrobe','Appearance & clothing','communitywardrobe menuwardrobe menuappearance menubody'],
['places','Locations & layouts','layout placement namedplacement menulocation upstreamplace identity business venue'],
['models','Models & spawners','gameanimaltunings gamepedcapsules gamepednavcapabilities gamedoortunings model menuspawner prop upstreammodel ambient ambientset ambientmember'],
['dispatch','Police & services','dispatch custody alarm role evidence service escape flight carry guard status race'],
['audio','Audio & radio','audio radio sound soundusage soundcheck conversationfile dialoguekey dialogueline audioname speechstream'],
['movement','Movement','walkingstyle motion locorecord lococollection lococlipref'],
['timing','Clip timings','timings'],
['dictionaries','Dictionaries','dictionary'],
['logic','Script references','routine event lead link module comparison connection scene pattern'],
['gear','Equipment','inventoryitem gamepickups gameexplosions weaponrecord weaponpreset weaponfinish weaponmaterial weaponsurface weaponfilepart weaponoption menuweapon upstreamweapon'],
['catalogs','Menus & tools','picturelink menucontrol menuweather menuresearch menupreset upstreamapi upstreammission upstreampart upstream upstreamcall'],
['kerosene','Kerosene additions','kerosene'],
['contexts','Goal contexts','contextkey']
];
const byKind=Object.groupBy(rows,r=>r[0]);
const known=new Set(groups.flatMap(g=>g[2].split(' ')));
const additions=Object.keys(byKind).filter(k=>!known.has(k));
assert(additions.every(k=>/^[a-z0-9_-]+$/i.test(k)));
if(additions.length)groups.push(['more','Other research',additions.join(' ')]);
const names=groups.flatMap(g=>g[2].split(' ')).filter(k=>byKind[k]);
assert.deepEqual(names.sort(),Object.keys(byKind).sort());
const programs=new Map(read('library/Programs.csv').trim().split(/\r?\n/).slice(1).map(s=>{let [id,name,routines,,natives]=s.split(',');return [id,{name,routines,natives}]}));
assert.equal(programs.size,byKind.script.length);
for(const row of byKind.script){
 const p=programs.get(row[1]);assert(p);
 row[2]=(p.name||'Unresolved name')+' · '+p.routines+' routines · '+p.natives+' distinct natives / '+row[2];
}
byKind.script.sort((a,b)=>a[2].localeCompare(b[2]));
fs.mkdirSync(out,{recursive:true});
const manifest=[];
for(const [id,label,kinds] of groups){
 const list=kinds.split(' ').flatMap(k=>byKind[k]||[]);
 if(!list.length)continue;
 const blob=zlib.gzipSync(JSON.stringify(list),{level:8});
 assert.equal(JSON.parse(zlib.gunzipSync(blob)).length,list.length);
 const hash=sha(blob);
 fs.writeFileSync(path.join(out,hash+'.bin'),blob);
 manifest.push({id,label,count:list.length,hash});
}
assert.equal(manifest.reduce((n,g)=>n+g.count,0),total);
assert(manifest.some(g=>g.id==='scripts')&&manifest.some(g=>g.id==='natives'));
return manifest;
}

const crypto=require('node:crypto'),exec=require('node:child_process').execFileSync;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const run=(prog,...args)=>exec(prog,args,{maxBuffer:256*1024*1024,windowsHide:true});
const repo='ItsMK1/florinida-research-library';
const latest=()=>JSON.parse(run('gh','api','repos/'+repo+'/releases/latest'));
function publish(){
 const r=latest(),tag=r.tag_name;
 assert(!r.draft&&!r.prerelease&&r.published_at);
 assert.match(tag,/^v[0-9]{4}\.[0-9]{2}\.[0-9]{2}(\.[0-9]+)?$/);
 const commit=run('git','rev-parse','--verify','refs/tags/'+tag+'^{commit}').toString().trim();
 assert.match(commit,/^[0-9a-f]{40}$/);
 run('git','merge-base','--is-ancestor',commit,'HEAD');
 const pack='florinida-research-library-'+tag+'.zip';
 function asset(name){
   const a=r.assets.find(x=>x.name===name);
   assert(a&&a.size>0&&a.state==='uploaded'&&Number.isSafeInteger(a.id),'Missing release asset: '+name);
   assert.match(a.digest,/^sha256:[a-f0-9]{64}$/);
   return a;
 }
 const archive=asset(pack),sums=asset(pack+'.sha256');
 const data=run('gh','api','repos/'+repo+'/releases/assets/'+sums.id,'-H','Accept: application/octet-stream');
 assert.equal('sha256:'+sha(data),sums.digest);
 assert.deepEqual(data.toString().trim().split(/\s+/),[archive.digest.slice(7),pack]);
 const source=file=>run('git','cat-file','blob',commit+':'+file);
 const report=JSON.parse(source('publication-manifest.json'));
 assert.equal(report.release,tag);
 assert.match(report.snapshot,/^\d{4}-\d\d-\d\d$/);
 const checked=file=>{
  const info=report.files.find(f=>f.path===file),bytes=source(file);
  assert.equal(sha(bytes),info.sha256,'Source verification failed: '+file);
  assert.equal(bytes.length,info.bytes);
  return bytes;
 };
 const out='_site';
 fs.mkdirSync(out);
 const topics=build(file=>checked(file).toString('utf8'),out);
 const entries=topics.reduce((n,item)=>n+item.count,0);
 assert.equal(entries,report.searchable_entries);
 const credits=['ATTRIBUTION.md','DATA-LICENSE.md','NOTICE.md','attribution.json',...report.files.map(x=>x.path).filter(f=>/^LICENSES\/[A-Za-z0-9_.-]+\.(txt|md)$/.test(f))];
 assert(credits.includes('LICENSES/GPL-3.0.txt'));
 fs.mkdirSync(out+'/LICENSES');
 for(const file of credits)fs.writeFileSync(out+'/'+file,checked(file));
 run('zip','-q','-j',out+'/credits.zip',...credits.map(f=>out+'/'+f));
 assert.equal(latest().tag_name,tag,'Latest release changed during build');
 const version={schema:1,tag,commit,date:report.snapshot,entries,topics};
 fs.writeFileSync(out+'/latest.json',JSON.stringify(version)+'\n');
 fs.writeFileSync(out+'/index.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>Florinida Library data</title><h1>Florinida Research Library</h1><p>'+tag+' · '+entries.toLocaleString('en-US')+' records</p><a href="https://florinida.web.app/library">Search the Library</a> · <a href="latest.json">Catalog</a> · <a href="credits.zip">Credits and licenses</a></html>');
 console.log('Verified '+tag+' at '+commit+', '+entries+' entries across '+topics.length+' topics.');
}
if(require.main===module)publish();
module.exports=build;
