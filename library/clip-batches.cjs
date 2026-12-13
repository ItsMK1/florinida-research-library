process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:false}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;
const assert=require('node:assert/strict');
const priority=n=>/handcuff|arrest|restrain|surrender|police|custody|@cop[@_]|patdown|frisk|paramedic|@medic|firefighter|@ems|ambulance|treatment|firstaid|revive|coroner|@cpr|@injured|@drag|rescue|@unconscious|hospital|handsover|handsup|hands_up/.test(n)?0:/@traffic|pursuit|@driv|@chase|@flee|@panic|@escape|@arrest|@seat|@tow|@passenger|@sirens?|@pullover|@roadside/.test(n)?1:/@store|@shop|@bank|@cash|@customer|@clerk|@rob|@alarm|@atm|@steal|@burglar|@thief/.test(n)?2:/@enter|@exit|@vehicle|@search|@kneel|@aid|@carry|@follow|@scared|@radio/.test(n)?3:4;

const {execFileSync}=require('child_process'),path=require('path');
const six=process.env.SIX||path.resolve('../../../TKFR-work/out/vehicle-research/sixng.exe');
const game=process.env.GAME||loadFile('../../../Florinida FR Pursuit Test/out/Series X/game-dir.txt');
const hash=s=>{let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return(h>>>0).toString(16).padStart(8,'0')};
const n=t=>db.prepare('select count(*) n from '+t).get().n;
const step=Number(process.argv[2]||1000),loops=Number(process.argv[3]||1);
assert(Number.isInteger(step)&&step>0&&step<=5000&&Number.isInteger(loops)&&loops>0);
const issues=__dirname+'/Clip-review.json';
const review=fs.existsSync(issues)?json(issues):{};
const write=(p,s)=>{fs.writeFileSync(p+'.pending',s);fs.renameSync(p+'.pending',p)};
db.exec('pragma busy_timeout=5000; create table if not exists clip_inventory(source text,id text,name text,seconds real,bones integer,tracks integer,primary key(source,id));create index if not exists clip_inventory_id on clip_inventory(id)');
if(!db.prepare("pragma table_info(clip_inventory)").all().some(x=>x.name==='variant')){
 db.exec("begin immediate; alter table clip_inventory rename to original_inventory;create table clip_inventory(source text,id text,name text,seconds real,bones integer,tracks integer,variant integer not null default 1,primary key(source,id,variant)); insert into clip_inventory select *,1 from original_inventory;drop table original_inventory;create index clip_inventory_id on clip_inventory(id);commit");
}
for(let id of Object.keys(review))if(review[id].startsWith('duplicate ID'))delete review[id];
const add=db.prepare("insert into clip_inventory values(?,?,?,?,?,?,?)");
const mark=db.prepare("insert into catalog values('timings',?,?)");
const order=n=>/ai_combat|longarm|shortarm|@aim|rifle|pistol|holster|melee|@gun|@weapon/.test(n)?5:priority(n);
const all=db.prepare("select source,id,name from dictionaries where source not in (select source from clip_inventory union select source from clips) order by name").all().filter(e=>!review[e.source]).sort((a,b)=>order(a.name)-order(b.name));
function fetch(e){
 const data=JSON.parse(execFileSync(six,['clips',e.source,'--game',game,'--work','md-index','--limit','8000','--quiet'],{encoding:'utf8',maxBuffer:16777216,timeout:30000,windowsHide:true,stdio:['ignore','pipe','pipe']}));
 assert(data.ok&&data.id===e.source&&data.dictionary===e.name,'dictionary mismatch');
 assert.equal(hash(e.name),e.id);
 assert(data.clip_count>0&&data.clip_count===data.clips.length,'empty or incomplete');
 const occurrences=new Map();
 return data.clips.map(c=>{
  assert(c.name&&hash(c.name)===c.hash,'name mismatch');assert(c.missing_windows===0,'missing windows');
  assert(Number.isFinite(c.duration)&&c.duration>=0&&Number.isInteger(c.bones)&&Number.isInteger(c.tracks),'missing metrics');
  const variant=1+(occurrences.get(c.hash)||0);
  occurrences.set(c.hash,variant);
  return [e.source,c.hash,c.name,c.duration,c.bones,c.tracks,variant];
 });
}
function publish(label){
 const data=[];let current=null,qty=0;
 for(const r of db.prepare('select d.source,d.name,d.id,i.id as hash,i.name as clip,i.seconds,i.variant from dictionaries d join clip_inventory i using(source) order by d.name,i.name,i.variant').iterate()){
  if(current?.[0]!==r.source){current=[r.source,r.name,r.id,[]];data.push(current)}
  current[3].push([r.hash,r.clip,+r.seconds.toFixed(4),r.variant]);qty++;
 }
 assert.equal(qty,n('clip_inventory'));
 write(__dirname+'/Clip-data.js','const indexRows='+JSON.stringify(data).replace(/</g,'\\u003c')+';\n');
 for(let f of ['browse.cjs','verify.cjs'])execFileSync(process.execPath,['--no-warnings',__dirname+'/'+f,...(f==='verify.cjs'?[label]:[])],{stdio:'inherit',windowsHide:true});
}
if(process.argv.includes('--refresh'))publish('Refreshed full clip search and verified coverage');
else for(let j=0;j<loops&&all.length;j++){
 let batch=all.splice(0,step),found=[],count=0;
 for(let e of batch){
  if(fs.existsSync(__dirname+'/STOP-SCAN'))throw Error('Stopped by local request');
  try{
   let list;
   try{list=fetch(e)}catch(err){
    if(err.code==='ERR_ASSERTION')throw err;
    out('Retrying dictionary',e.source,e.name);
    list=fetch(e);
   }
   found.push([e,list]);count+=list.length;
  }
  catch(err){if(!/name mismatch|missing windows|empty or incomplete|duplicate ID|missing metrics/.test(err.message))throw err;review[e.source]=err.message}
 }
 write(issues,JSON.stringify(review,null,2));
 const initial=n('clip_inventory')===0;
 db.exec('begin immediate');
 try{
  db.exec('insert or ignore into clip_inventory select source,id,name,seconds,bones,tracks,1 from clips');
  for(const [e,list] of found){
   for(let row of list)add.run(...row);
   mark.run(e.id,e.name+' · '+list.length+(list.length===1?' clip':' clips')+' · see Clip index for timing and ID');
  }
  db.exec("update catalog set title=replace(title,' · 1 clips ·',' · 1 clip ·') where kind='timings' and title like '% · 1 clips ·%';delete from coverage where dataset='clip_inventory';insert into coverage select 'clip_inventory',count(*),'Verified SixNG clip IDs and timing by dictionary, includes the original selection' from clip_inventory");
  db.exec('commit');
 }catch(err){db.exec('rollback');throw err}
 out('batch',j+1,'unverified dictionaries',Object.keys(review).length,'queued',all.length);
 publish((initial?'Built searchable clip index. ':'')+'Added '+count+' timings from '+found.length+' dictionaries. Total '+n('clip_inventory')+' verified clips, '+Object.keys(review).length+' dictionaries flagged, '+all.length+' pending.');
}
db.close();
