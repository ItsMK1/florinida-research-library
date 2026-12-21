const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const fmt=n=>n.toLocaleString('en-US');
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const bar=(label,n,total,remainder)=>'<div><b>'+escape(label)+'</b><br>'+fmt(n)+' / '+fmt(total)+' · '+(n===total?100:Math.min(99.99,100*n/total)).toFixed(2)+'%<br><progress max="'+total+'" value="'+n+'"></progress><br>'+escape(remainder??(fmt(total-n)+' unresolved'))+'</div>';
const write=(name,body)=>{fs.writeFileSync(name+'.pending',body);fs.renameSync(name+'.pending',name)};
module.exports=function record(db,html,tests,summary){
 const n=t=>db.prepare('select count(*) n from '+t).get().n;
 const rows=db.prepare('select dataset,records from coverage order by dataset').all();
 const snapshot=Object.fromEntries(rows.map(r=>[r.dataset,r.records]));
 const title=(summary||'Verified library refresh').trim().replace(/[\r\n|]+/g,' ');
 const metrics={
  archiveMatches:n('archive_name_matches'),searches:n('catalog'),archives:n('archives'),scripts:n('programs'),names:n('program_names'),layouts:n('layouts'),
  linked:n('(select distinct layout from layout_refs)'),natives:n('natives'),unnamed:n("natives where confidence='unnamed'")-n("native_label_review where status='provisional'"),
  provisional:n("native_label_review where status='provisional'"),review:n("native_label_review where status='review'"),estimates:n("native_label_review where status='estimate'"),
  vehicleNames:n('vehicle_names'),matched:n('vehicle_names where asset in(select asset from vehicle_roots)'),
  scenes:n('scenes'),pairs:n('scenes where peds=2'),sounds:n('sound_objects'),profiles:n('presets'),graphs:n('motion_graphs'),
  dictionaries:n('dictionaries'),sampled:n('(select distinct source from clip_inventory)'),tests
 };
 const logFile='Progress.json';
 const history=fs.existsSync(logFile)?JSON.parse(fs.readFileSync(logFile,'utf8')):[];
 const previous=history.at(-1);
 const digest=createHash('sha256').update(html.replace(/<!--progress-start-->[\s\S]*?<!--progress-end-->/,'')).update(JSON.stringify([metrics,snapshot])).digest('hex');
 if(!previous||previous.digest!==digest||(summary&&previous.title!==title)){
  const when=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Riyadh',dateStyle:'short',timeStyle:'medium'}).format(new Date());
  history.push({when,title,digest,metrics,snapshot});
 }
 const last=history.at(-1),m=last.metrics;
 // Additional names are disjoint by archive and ordinal in audit.cjs.
 const fileMatches=m.archiveMatches+n('refresh_files')+n("audio_name_evidence where origin='recovered'")+n("conversation_files where origin='recovered'")+n('conversation_table_names')+n('motion_name_evidence')+n("embedded_names where origin='recovered'")+n("world_motion_files where original_name=''")+n('language_name_matches')+n('waypoint_names')+n('file_name_evidence')+n("story_motion_files where original_name='' and file_hash not in (select hash from file_name_evidence)");
 const flags=Object.keys(JSON.parse(fs.readFileSync('Clip-review.json','utf8'))).length;
 const pendingDictionaries=m.dictionaries-m.sampled-flags;
 assert(pendingDictionaries>=0);
 const changelog=history.map((x,i)=>{
  const delta=x.metrics.searches-(history[i-1]?.metrics.searches??x.metrics.searches);
  return [x.when,x.title,fmt(x.metrics.searches),i?(delta>0?'+':'')+fmt(delta):'Baseline',x.metrics.tests+' + no-match'];
 }).reverse();
 const block='<section class="progress"><b>Verified '+escape(last.when)+' · Riyadh</b> &nbsp; '+fmt(m.searches)+' searchable entries · <a href="Progress.md">All updates</a><p>'+escape(last.title)+'</p><div class="meters">'+
 bar('Primary dictionaries with clip details',m.sampled,m.dictionaries,fmt(flags)+' excluded after validation · '+fmt(pendingDictionaries)+' pending')+
 bar('Script names',m.names,m.scripts,fmt(m.scripts-m.names)+' unnamed')+bar('Layout references',m.linked,m.layouts,fmt(m.layouts-m.linked)+' without candidate references')+bar('Native labels incl. provisional',m.natives-m.unnamed,m.natives,fmt(m.unnamed)+' unresolved')+bar('Project vehicles',m.matched,m.vehicleNames,fmt(m.vehicleNames-m.matched)+' unmatched')+
 '</div><p>Archive file names including candidates · '+fmt(643935+fileMatches)+' of 1,255,039 · '+fmt(611104-fileMatches)+' still unnamed · <a href="Archive-names.md">Evidence levels</a></p><details><summary>What these numbers mean · recent additions</summary><p>'+fmt(m.archives)+' archives inspected · '+fmt(m.scenes)+' scenes · '+fmt(m.pairs)+' two-person scenes · '+fmt(m.sounds)+' sound objects · '+fmt(m.graphs)+' motion graphs · '+fmt(m.dictionaries)+' named dictionaries · '+fmt(m.profiles)+' vehicle presets</p><p>Native labels include '+fmt(m.provisional)+' provisional OpenRage additions. The '+fmt(m.unnamed)+' unresolved IDs consist of '+fmt(m.review)+' review cases and '+fmt(m.estimates)+' estimates. No original NativeDB names were replaced. Layout links are candidate references. Gameplay confirmation is tracked separately in Findings. No overall completion percentage is known.</p><ol>'+changelog.slice(0,6).map(item=>'<li>'+item.slice(0,4).map(escape).join(' · ')+'</li>').join('')+'</ol></details></section>';
 const result=html.replace(/<!--progress-start-->[\s\S]*?<!--progress-end-->/,()=>'<!--progress-start-->'+block+'<!--progress-end-->');
 assert(result.includes(block));assert.equal((result.match(/<progress /g)||[]).length,5);
 const docs=['# Florinida research progress','', 'Series X 1.0.2.1 · Times in Riyadh · [Search the library](Library.html) · [Evidence and caveats](Findings.md)','',
 'December 13 · [Fleet and uniforms](Fleet-and-uniforms.html) · 373 models, 3,879 configurations, 2,555 livery groups and 22 wardrobe kits with 429 clothing and accessory variants. [Coverage and sources](Service-notes.md).','',
 '| Measure | Covered | Scope | Unresolved or excluded |','| --- | ---: | ---: | --- |',
 ...[['Archive file names including candidates',643935+fileMatches,1255039,fmt(611104-fileMatches)+' unnamed'],['Primary dictionaries with clip details',m.sampled,m.dictionaries,fmt(flags)+' excluded after validation; '+fmt(pendingDictionaries)+' pending'],['Script names',m.names,m.scripts,fmt(m.scripts-m.names)+' unnamed'],['Layouts with candidate references',m.linked,m.layouts,fmt(m.layouts-m.linked)+' without candidate references'],['Native labels including provisional',m.natives-m.unnamed,m.natives,fmt(m.unnamed)+' unresolved ('+fmt(m.review)+' review, '+fmt(m.estimates)+' estimates)'],['Project vehicle names linked to models',m.matched,m.vehicleNames,fmt(m.vehicleNames-m.matched)+' unmatched']].map(([s,a,b,note])=>'| '+s+' | '+fmt(a)+' | '+fmt(b)+' | '+note+' |'),
 '','The native total includes '+fmt(m.provisional)+' additional provisional OpenRage labels. [Name checks and limitations](Name-review.md).','','The inventory covers '+m.archives+' local archives. Search entries include selected summaries and references. Dataset rows can overlap. A label, argument or layout match does not confirm the behavior in game. No overall percentage or completion date has been established.','','## Verified updates','','| Time | Addition | Search entries | Change | Search checks |','| --- | --- | ---: | ---: | --- |',...changelog.map(r=>'| '+r.join(' | ')+' |'),'','## Current dataset counts','','| Dataset | Rows |','| --- | ---: |',...rows.map(r=>'| '+r.dataset+' | '+fmt(r.records)+' |'),''].join('\r\n');
 const page=result;
 const report=docs;
 write(logFile,JSON.stringify(history,null,2)+'\n');
 require('./overall.cjs').save(last,flags,page,report,write);
 console.log('Verified progress #'+history.length+' · '+last.when+' · '+fmt(m.searches)+' entries');
}
