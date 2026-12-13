process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:false}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;const {execFileSync}=require('child_process');function metaOnly(path){let d=execFileSync(process.env.VICE,['cat',process.env.GAME+'/'+path,'--names',process.env.VOC],{windowsHide:true,maxBuffer:8000000,stdio:['ignore','pipe','pipe']});return {signature:d.subarray(0,4).toString('hex'),version:d.readUInt32LE(4),length:d.length}}
const assert=require('node:assert/strict');
let q=s=>db.prepare(s).all().map(e=>Object.values(e));let key="('TASK_HANDS_UP','TASK_ARREST_PED','CUFF_PED','UNCUFF_PED','SET_ENABLE_HANDCUFFS','IS_PED_CUFFED')";let ns=new Map(q("select rva,name from natives"));let sources=new Map();function following(p,s,n=17){if(!sources.has(p))sources.set(p,loadFile('all-routines/script_code/'+p+'.txt').split(/\r?\n/));let l=sources.get(p),i=l.findIndex(e=>e.trim().startsWith(s.padStart(6,"0")+' '));return l.slice(i+1,i+n).map(e=>e.trim().slice(45).replace(/native 0x([a-f0-9]+).*/,(_,r)=>ns.get(r))).filter(e=>/^(_?[A-Z]|call|br|ret|const)/.test(e)).slice(0,5)};function visitCustody(predicate,cb){let list=q("select program,routine,site,name from routine_calls join natives using(rva) where "+predicate+" order by program,site");for(let[p,r,s,n] of list){if(!sources.has(p))sources.clear();following(p,s);let lines=sources.get(p),i=lines.findIndex(e=>e.trim().startsWith(s+' '));let b=[];for(let j=i-1;j>=i-48;j--){let v=lines[j]?.trim().slice(45);if(!v||/^(?:br|function|call|switch|ret|jmp)/.test(v))break;b.unshift(v.replace(/native 0x([a-f0-9]+).*/,(_,r)=>ns.get(r)||r))}cb(p,r,s,n,b)}};

const names=new Map(q('select id,name from program_names'));
const guards=new Map(q('select program||action_site as k,task from task_guards where task in(12,97)'));
const data=[];
const literal=op=>{
 if(!op)return null;
 const m=op.match(/^const\.(?:u(?:8|16|32) 0x([a-f0-9]+)|(\d+))$/);
 return !m?null:m[1]?parseInt(m[1],16)|0:+m[2];
};
visitCustody("name in ('TASK_HANDS_UP','TASK_ARREST_PED','TASK_FOLLOW_TO_OFFSET_OF_ENTITY')",(p,r,s,n,b)=>{
 const guard=guards.get(p+s)||null;
 const person=i=>b.at(i)==='VI_GET_SCRIPT_ENTITY_BY_NAME'&&b.at(i-1)?.startsWith('const.u32 ')?b.at(i-1).slice(12).padStart(8,'0'):b.at(i)==='PLAYER_PED_ID'?'player':null;
 const clear=Number(b.includes('CLEAR_PED_TASKS')||b.includes('CLEAR_PED_TASKS_IMMEDIATELY'));
 let first=null,second=null,duration=null,tail=null,flags=null,vec=null,speed=null,dist=null;
 if(n==='TASK_HANDS_UP'){
   second=person(-3);tail=literal(b.at(-2));flags=String(literal(b.at(-1)));
   if(second){const k=second==='player'?-4:-5;duration=literal(b.at(k));if(duration!=null)first=person(k-1)}
   assert.equal(tail,-1);assert(['0','1'].includes(flags));
 }else if(n==='TASK_ARREST_PED'){
   second=person(-1);if(second)first=person(second==='player'?-2:-3);
 }else{
   assert.deepEqual(b.slice(-2),['const.u32x4','const.u8x4']);
   const lines=sources.get(p),i=lines.findIndex(l=>l.trim().startsWith(s+' '));
   const raw=j=>Buffer.from(lines[i+j].trim().split(/\s+/)[2],'hex');
   const x=raw(-2),y=raw(-1);assert.equal(x.length,16);assert.equal(y.length,4);
   const bits=[x.readUInt32LE(12),...y];assert(bits.every(v=>v===0||v===1));
   flags=bits.join('');duration=x.readInt32LE(4);speed=+x.readFloatLE(0).toFixed(4);dist=+x.readFloatLE(8).toFixed(4);
   vec=b.at(-3)?.match(/^const.vec3 \(([^)]+)\)$/)?.[1]?.replaceAll(',','')||null;
 }
 data.push([p,r,s,n,guard,first,second,duration,tail,flags,vec,speed,dist,clear]);
});
db.exec("begin;drop table if exists custody_roles;create table custody_roles(program text,routine text,site text,action text,guard integer,actor text,target text,duration integer,penultimate integer,flags text,offset_xyz text,speed real,distance real,clear_near integer,primary key(program,site));delete from catalog where kind='custody';delete from coverage where dataset='custody_roles'");
try{
 const save=db.prepare("insert into custody_roles values(?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
 const idx=db.prepare("insert into catalog values('custody',?,?)");
 for(const row of data){
   save.run(...row);
   const [p,r,s,n,guard,a,t,d,y,f,v,speed,dist,clear]=row;
   idx.run(p+'@'+s,[names.get(p)||p,n,'routine '+r,guard?'status '+guard+' skips repeat':'',a?'first '+a:'',t?'second '+t:'',d!=null?'duration '+d:'',y!=null?'fourth '+y:'',f?'flags '+f:'',speed!=null?'speed '+speed+' · distance '+dist+' · offset '+(v||'shared value'):'',clear?'task clear nearby':''].filter(Boolean).join(' · '));
 }
 assert.equal(data.length,66);
 assert.equal(q("select * from custody_roles where action='TASK_HANDS_UP' and flags='0' and target='player' and duration=-1").length,12);
 assert.equal(q("select * from custody_roles where action='TASK_FOLLOW_TO_OFFSET_OF_ENTITY' and substr(flags,2,1)='1'").length,9);
 db.prepare('insert into coverage values(?,?,?)').run('custody_roles',data.length,'Direct targets and packed follow arguments. Unknowns preserved. Flags shown in call order.');
 db.exec('commit');
 fs.writeFileSync(__dirname+'/Custody-roles.csv',['program,routine,site,action,guard,first_reference,second_reference,duration,fourth_hand_argument,flags_in_call_order,offset_xyz,speed,distance,clear_near',...data.map(r=>r.join(','))].join('\r\n')+'\r\n');
 out(q("select action,flags,count(*) n,sum(clear_near) clears from custody_roles group by 1,2"));
}catch(e){db.exec('rollback');throw e}finally{db.close()}
