process.chdir(require("node:path").resolve(__dirname,"../Lab/bench"));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:true}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;const {execFileSync}=require('child_process');
{
let q=s=>db.prepare(s).all().map(e=>Object.values(e));let key="('TASK_HANDS_UP','TASK_ARREST_PED','CUFF_PED','UNCUFF_PED','SET_ENABLE_HANDCUFFS','IS_PED_CUFFED')";const known=(s)=>{
 if(!s)return null;
 let m=s.match(/^const\.(\d+)$/);if(m)return String(m[1]);
 m=s.match(/^const\.(?:u8|u16|u32|u64) 0x([a-f0-9]+)$/);if(m)return BigInt('0x'+m[1]).toString();
 m=s.match(/^const.bit 1<<(\d+)/);return m?(1n<<BigInt(m[1])).toString():null;
};

let rowsOut=[];for(let [program] of q("select distinct program from routine_calls where rva='44c5260'")){
 const t=loadFile('all-routines/script_code/'+program+'.txt');
 for(const m of t.matchAll(/^[ \t]*([a-f0-9]+)[ \t]+08b [a-f0-9]+[ \t]+native 0x44c5260 args=6 results=0/gm)){
  const lines=t.slice(Math.max(0,m.index-700),m.index).trimEnd().split(/\r?\n/).map(s=>s.trim().slice(45));
  let a=known(lines.at(-2)),b=known(lines.at(-1));
  let target=lines.slice(-10).reverse().find(l=>l.startsWith('native '));
  rowsOut.push({program,site:m[1],a,b,unresolvedA:a===null?lines.at(-2)?.split(' ')[0]:null,unresolvedB:b===null?lines.at(-1)?.split(' ')[0]:null,nearPlayer:target?.includes('0x4504480')||false});
 }
}
fs.writeFileSync('foot-values.json',JSON.stringify(rowsOut));let hist={};for(const e of rowsOut){let k=e.a+','+e.b;hist[k]=(hist[k]||0)+1}
out(rowsOut.length,rowsOut.filter(e=>e.a!=null&&e.b!=null).length,Object.entries(hist).sort((a,b)=>b[1]-a[1]).slice(0,12),hist['0,-1'],hist['18,0']);
}
{
let q=s=>db.prepare(s).all().map(e=>Object.values(e));let key="('TASK_HANDS_UP','TASK_ARREST_PED','CUFF_PED','UNCUFF_PED','SET_ENABLE_HANDCUFFS','IS_PED_CUFFED')";
const ns=new Map(q("select rva,name from natives"));
const results=[];
for(let [program] of q("select distinct program from routine_calls where rva in ('44c5080','44c4e30','44c5120','44c4ed0')")){
 let text=loadFile('all-routines/script_code/'+program+'.txt'),routine='';
 for(const m of text.matchAll(/^function 0x([a-f0-9]+)|^[ \t]*([a-f0-9]+)[ \t]+08b [a-f0-9]+[ \t]+native 0x(44c5080|44c4e30|44c5120|44c4ed0)/gm)){
  if(m[1]){routine=m[1];continue}
  const lines=text.slice(Math.max(0,m.index-2600),m.index).trimEnd().split(/\r?\n/).map(s=>s.trim().slice(45));
  let near=[];
  for(let j=lines.length-1;j>=0&&near.length<30;j--){
    let s=lines[j];if(/^(?:ret|call|jmp|br\.|function |switch)/.test(s))break;
    near.unshift(s.replace(/native 0x([a-f0-9]+).*/,(_,r)=>ns.get(r)));
  }
  const vehicle=near.lastIndexOf('VI_GET_SCRIPT_VEHICLE_BY_NAME'),person=near.lastIndexOf('VI_GET_SCRIPT_ENTITY_BY_NAME');
  let key=idx=>idx>0&&near[idx-1].startsWith('const.u32 0x')?near[idx-1].slice(12).padStart(8,'0'):null;
  results.push({program,routine,site:m[2],rva:m[3],entity:key(person),vehicle:key(vehicle),player:near.includes('PLAYER_PED_ID'),empty:near.includes('initblk size=0x10'),wide:near.some(s=>s.startsWith('const.u64 0x')&&s.length>20)});
 }
}
fs.writeFileSync('extended-sites.json',JSON.stringify(results));
const main=results.filter(e=>e.rva==='44c5080');
out(results.length,main.length,main.filter(e=>e.vehicle).length,main.filter(e=>e.entity&&e.vehicle).length,main.filter(e=>e.empty).length,main.filter(e=>e.wide).length,main.filter(e=>e.program==='e27526d0')[0]);
}
db.close();
