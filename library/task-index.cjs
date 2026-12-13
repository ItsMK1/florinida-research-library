process.chdir(require("node:path").resolve(__dirname,"../Lab/bench"));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:true}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;const {execFileSync}=require('child_process');
let q=s=>db.prepare(s).all().map(e=>Object.values(e));
const tasks=new Map(q("select rva,name from natives where name like 'TASK_%' or name='GET_SCRIPT_TASK_STATUS' or name like '%DRIVE_TASK%' or name='GET_ACTIVE_VEHICLE_MISSION_TYPE'"));
const status=[];
const known=(s)=>{
 if(!s)return null;
 let m=s.match(/^const\.(\d+)$/);if(m)return +m[1];
 m=s.match(/^const\.(?:u8|u16|u32) 0x([a-f0-9]+)$/);if(m)return parseInt(m[1],16);
 m=s.match(/^const.bit 1<<(\d+)/);return m?1<<+m[1]:null;
};
for(let [program] of q("select distinct program from routine_calls where rva='44bf470'")){
 const text=loadFile('all-routines/script_code/'+program+'.txt');let routine='',list=[];
 function save(){
  for(let [i,e] of list.entries()){
   if(e.name!=='GET_SCRIPT_TASK_STATUS')continue;
   let prev=list[i-1],next=list[i+1];
   status.push({program,routine,site:e.site,key:e.key,flag:e.flag,prior:prev?.name||null,priorGap:prev?e.at-prev.at:null,next:next?.name||null,nextGap:next?next.at-e.at:null});
  }
  list=[];
 }
 for(const m of text.matchAll(/^function 0x([a-f0-9]+)|^[ \t]*([a-f0-9]+)[ \t]+08b [a-f0-9]+[ \t]+native 0x([a-f0-9]+)/gm)){
  if(m[1]){save();routine=m[1];continue}
  const name=tasks.get(m[3]);if(!name)continue;
  let key=null,flag=null;
  if(name==='GET_SCRIPT_TASK_STATUS'){
   const lines=text.slice(Math.max(0,m.index-280),m.index).trimEnd().split(/\r?\n/).map(s=>s.trim().slice(45));
   key=known(lines.at(-2));flag=known(lines.at(-1));
  }
  list.push({name,site:m[2],at:parseInt(m[2],16),key,flag});
 }
 save();
}
out(status.length,status.filter(e=>e.key!=null).length);
fs.writeFileSync('task-status.json',JSON.stringify(status));
for(let name of ['TASK_HANDS_UP','TASK_ARREST_PED','TASK_VEHICLE_PARK','TASK_CARRIABLE','TASK_FLEE_PED','TASK_VEHICLE_MISSION']){
 out(name,status.filter(e=>e.next===name&&e.nextGap<250).map(e=>e.key).slice(0,20));
}
db.close();
