'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const fmt=n=>n.toLocaleString('en-US');
const section=/<!--overall-start-->[\s\S]*?<!--overall-end-->/;
const doc=section;
function calculate(last,flags,final=false) {
 const m=last.metrics,done=m.sampled+flags,total=m.dictionaries;
 assert(Number.isInteger(done)&&done>=0&&done<=total&&total>0);
 if(final)assert.equal(done,total);
 const pct=final?100:Math.floor(done*1000/(total+1))/10;
 return {scope:'Primary animation dictionary inventory',libraryCompletionKnown:false,verified:last.when,checked:done,withDetails:m.sampled,flagged:flags,total,pending:total-done,percent:pct,complete:final,clips:last.snapshot.clip_inventory,searches:m.searches};
}
function display(status){
 const {complete,checked,flagged,total,percent,pending}=status;
 const p=percent+'%',title=complete?'Primary scan audit passed':pending?'Indexing primary animations':'Checking primary animation inventory';
 const note=fmt(checked)+' of '+fmt(total)+' primary dictionaries processed. '+fmt(pending)+' pending. '+fmt(flagged)+' excluded after validation.';
 const rule='Research coverage remains incomplete. No whole-library completion percentage is known. This bar measures only the primary animation inventory; coverage and unresolved findings are tracked below.';

 return {html:'<!--overall-start--><section style="margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid #365263"><div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px 18px"><b style="font-size:1.2rem">Primary animation scan</b><span>'+title+'</span><strong style="margin-left:auto;color:#78edcc;font-size:1.2rem">'+fmt(checked)+' processed</strong></div><progress aria-label="Primary animation dictionaries processed" max="100" value="'+percent+'" style="display:block;width:100%;height:22px;accent-color:#65e4bb"></progress><p>'+note+'</p><small>'+rule+'</small></section><!--overall-end-->',
 text:'<!--overall-start-->\r\n**Primary animation inventory: '+p+' processed** — '+title+'\r\n\r\n'+note+' '+rule+'\r\n<!--overall-end-->'};
}
function save(last,flags,html,md,write,final=false){
 const s=calculate(last,flags,final),bar=display(s);
 const refresh='<script src="progress-live.js"></script>';
 const clean=html.replace(refresh,'');
 const base=section.test(clean)?clean.replace(section,bar.html):clean.replace('<section class="progress">','<section class="progress">'+bar.html);
 const page=final?base:base.replace('</html>',refresh+'</html>');
 const notes=doc.test(md)?md.replace(doc,bar.text):md.replace('# Florinida research progress','# Florinida research progress\r\n\r\n'+bar.text);
 assert(page.includes(bar.html)&&notes.includes(bar.text));
 assert.equal((page.match(/<progress /g)||[]).length,6);
 const panel=page.split('<!--progress-start-->')[1].split('<!--progress-end-->')[0];
 write('Progress.md',notes);write('Library.html',page);write('Overall.json',JSON.stringify(s,null,2)+'\n');
 write('progress-panel.js','window.showVerifiedProgress('+JSON.stringify(panel)+','+final+');\n');
 return s;
}
module.exports={calculate,display,save};
