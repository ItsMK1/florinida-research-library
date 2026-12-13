process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:true}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;
const assert=require('node:assert/strict');
const {execFileSync}=require('child_process');const existing=new Set(json('clip-analysis.json').map(e=>e.id));
const chosen=json("md-index/index/anim.clipdicts.json").filter(e=>/duff(le|el)|robber|shoplift|cashier|holdup|shopkeep|atm@|@loot@|store_clerk|@register@|@safe@|drag_body|@cuff|handcuff|patdown|frisk/.test(e.name)&&!/aim|pistol|holster|gun|rifle|weapon|melee|throw_body|combat|smg|longarm|shortarm|jason|lucia/.test(e.name)&&!existing.has(e.id));
fs.mkdirSync("service-clip-cache",{recursive:true});
out('Dictionaries selected',chosen.length);
for(let e of chosen){
 let file='service-clip-cache/'+e.id+'.json';
 if(fs.existsSync(file))continue;
 const data=JSON.parse(execFileSync(process.env.SIX,['clips',e.id,'--game',process.env.GAME,'--work','md-index','--limit','8000','--quiet'],{encoding:'utf8',maxBuffer:16777216,windowsHide:true}));
 assert.equal(data.clip_count,data.clips.length);
 const clips=data.clips.map(c=>({id:c.hash,name:c.name,duration:c.duration,missing:c.missing_windows,tracks:c.tracks,bones:c.bones}));
 fs.writeFileSync(file,JSON.stringify({id:e.id,name:e.name,clips}));
}
