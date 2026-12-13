const path=require('node:path');
process.chdir(path.resolve(__dirname,'../Lab/bench'));
process.env.FRLIB=__dirname;
process.env.GAME=process.env.GAME||require('node:fs').readFileSync('../../../Florinida FR Pursuit Test/out/Series X/game-dir.txt','utf8').replace(/^\uFEFF/,'').trim();
process.env.VICE=path.resolve('../0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe');
process.env.SIX=path.resolve('../../../TKFR-work/out/vehicle-research/sixng.exe');
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:true}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;const {execFileSync}=require('child_process');
{

const a=json('md-index/index/anim.clipdicts.json');
const chosen=a.filter(e=>/interaction_ped@(?:carry@(?:injured|loco|dead|dead_fem)@|surrender@|revive@buddy|restrain@)|grapple@unarmed@arrest|interaction_prop@pickup@sml_item_robbery@|locomotion@.*@arrest@handcuffs@|ai_getup@.*(?:cuffed|robbery_ground)/.test(e.name)&&!/aim|pistol|holster|gun|rifle|weapon|melee|throw_body/.test(e.name));
const clips=[];
for(const e of chosen){
 const data=JSON.parse(execFileSync(process.env.SIX,['clips',e.id,'--game',process.env.GAME,'--work','md-index','--limit','8000','--quiet'],{encoding:'utf8',maxBuffer:16777216,windowsHide:true}));
 if(data.clip_count!==data.clips.length)throw new Error(e.id);
 clips.push({...e,count:data.clip_count,clips:data.clips.map(c=>({id:c.hash,name:c.name,duration:c.duration,missing:c.missing_windows,tracks:c.tracks,bones:c.bones}))});
}
fs.writeFileSync('clip-analysis.json',JSON.stringify(clips));
out(clips.length,clips.reduce((s,e)=>s+e.count,0));

}
{
let q=s=>db.prepare(s).all().map(e=>Object.values(e));
const hash=s=>{let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return (h>>>0).toString(16).padStart(8,'0')};

let a=json("md-index/index/anim.clipdicts.json"),by=new Map(q("select payload,hash from archive_entries where payload like 'anim.rpf@%'"));
let matched=[],batch=[],length=0;
function flush(){
const raw=execFileSync(process.env.VICE,['hash','name64',...batch.map(e=>e.name)],{windowsHide:true,encoding:'utf8'});
const hashes=raw.trim().toLowerCase().split(/\s+/).map(s=>s.slice(2));
if(hashes.length!==batch.length)throw new Error('batch');
for(const [j,e] of batch.entries())if(by.get(e.id)===hashes[j])matched.push(e.id);
batch=[];length=0;
}
for(let e of a){
 if(length+e.name.length>23500)flush();
 batch.push(e);length+=e.name.length+3;
}
if(batch.length)flush();
fs.writeFileSync('verified-dictionaries.json',JSON.stringify(matched));
const chosen=json("clip-analysis.json");
const keys=[...new Set([...chosen.map(e=>hash(e.name)),...chosen.flatMap(e=>e.clips.map(c=>c.id))])];
fs.writeFileSync('clip-hashes.txt',keys.join(','));
out(matched.length,keys.length);
}
{
let q=s=>db.prepare(s).all().map(e=>Object.values(e));
const hash=s=>{let h=0;for(const c of Buffer.from(s.toLowerCase())){h=(h+c)|0;h+=h<<10;h^=h>>>6}h+=h<<3;h^=h>>>11;h+=h<<15;return (h>>>0).toString(16).padStart(8,'0')};

const names=new Map(json('md-index/index/anim.clipdicts.json').map(e=>[hash(e.name),e.name]));
const callnames=new Map(q('select rva,name from natives'));
const hit=[];
for(const [id] of q("select id from programs")){
 let s=loadFile('all-routines/script_code/'+id+'.txt');
 let routine='';
 for(const m of s.matchAll(/^function 0x([0-9a-f]+)|^[ \t]*([0-9a-f]+)[ \t]+02e [a-f0-9]+[ \t]+const.u32 0x([a-f0-9]+)/gm)){
  if(m[1]){routine=m[1];continue}
  const k=m[3].padStart(8,'0');if(!names.has(k))continue;
  const next=s.slice(m.index,m.index+1320).split('\n').slice(1,18);
  let native='',dist=null;
  for(let [i,l] of next.entries()){
   if(/function 0x|\b(?:ret|call|jmp|br)\b/.test(l))break;
   let entry=l.match(/native 0x([0-9a-f]+)/);
   if(entry){native=callnames.get(entry[1])||'';dist=i+1;break}
  }
  hit.push({program:id,routine,site:m[2],id:k,native,dist});
 }
}
fs.writeFileSync('animation-constant-refs.json',JSON.stringify(hit));
out(hit.length,new Set(hit.map(e=>e.id)).size,hit.filter(e=>e.native.includes('ANIM_DICT')).length);
out(hit.filter(e=>e.native.includes('ANIM_DICT')).map(e=>names.get(e.id)).filter(k=>/arrest|carry|surrender|robbery|revive|injured|drag|duffle/.test(k)).slice(0,12))

}
db.close();
