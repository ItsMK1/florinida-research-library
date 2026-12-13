process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:false}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;const {execFileSync}=require('child_process');function metaOnly(path){let d=execFileSync(process.env.VICE,['cat',process.env.GAME+'/'+path,'--names',process.env.VOC],{windowsHide:true,maxBuffer:8000000,stdio:['ignore','pipe','pipe']});return {signature:d.subarray(0,4).toString('hex'),version:d.readUInt32LE(4),length:d.length}}
const assert=require('node:assert/strict');
let q=s=>db.prepare(s).all().map(e=>Object.values(e));let key="('TASK_HANDS_UP','TASK_ARREST_PED','CUFF_PED','UNCUFF_PED','SET_ENABLE_HANDCUFFS','IS_PED_CUFFED')";let ns=new Map(q("select rva,name from natives"));let sources=new Map();function following(p,s,n=17){if(!sources.has(p))sources.set(p,loadFile('all-routines/script_code/'+p+'.txt').split(/\r?\n/));let l=sources.get(p),i=l.findIndex(e=>e.trim().startsWith(s.padStart(6,"0")+' '));return l.slice(i+1,i+n).map(e=>e.trim().slice(45).replace(/native 0x([a-f0-9]+).*/,(_,r)=>ns.get(r))).filter(e=>/^(_?[A-Z]|call|br|ret|const)/.test(e)).slice(0,5)};function visitDriving(predicate,cb){let list=q("select program,routine,site,name from routine_calls join natives using(rva) where "+predicate+" order by program,site");for(let[p,r,s,n] of list){if(!sources.has(p))sources.clear();following(p,s);let lines=sources.get(p),i=lines.findIndex(e=>e.trim().startsWith(s+' '));let b=[];for(let j=i-1;j>=i-48;j--){let v=lines[j]?.trim().slice(45);if(!v||/^(?:br|function|call|switch|ret|jmp)/.test(v))break;b.unshift(v.replace(/native 0x([a-f0-9]+).*/,(_,r)=>ns.get(r)||r))}cb(p,r,s,n,b)}};
const predicate="rva in ('44c2db0','44c8f40','4bd6800','44c2d50','4bd6770','4bd6890','4a93a90','44c3d40','44c2e30','44c3dc0','44c95c0')";

const programs=new Map(q("select id,name from program_names"));
const literal=op=>{
 if(!op)return null;
 let m=op.match(/^const\.(?:u(?:8|16|32) 0x([a-f0-9]+)|(\d+))$/);
 if(m)return m[1]?parseInt(m[1],16):+m[2];
 m=op.match(/^const.bit 1<<(\d+)$/);return m?2**+m[1]:null;
};
const asFloat=op=>{
 if(op==='const.1f')return 1;
 const x=literal(op);if(x===null||x>0xffffffff)return null;
 const data=Buffer.alloc(4);data.writeUInt32LE(x);
 const f=data.readFloatLE();assert(Number.isFinite(f));return +f.toFixed(6);
};
const data=[];
visitDriving(predicate,(p,r,s,n,b)=>{
 let raw=null,value=null,gap=null,enabled=null,packed=0;
 if(n==='TASK_VEHICLE_FOLLOW'){
  if(b.at(-1)==='const.u32x4'){
   const lines=sources.get(p),i=lines.findIndex(e=>e.trim().startsWith(s+' '));
   const buf=Buffer.from(lines[i-1].trim().split(/\s+/)[2],'hex');
   assert.equal(buf.length,16);packed=1;
   value=+buf.readFloatLE().toFixed(6);raw=buf.readUInt32LE(4);gap=buf.readInt32LE(8);enabled=buf.readUInt32LE(12);
  }else{
   value=asFloat(b.at(-4));raw=literal(b.at(-3));gap=literal(b.at(-2));enabled=literal(b.at(-1));
  }
 }else if(n==='SET_TASK_VEHICLE_CHASE_BEHAVIOR_FLAG'){
  raw=literal(b.at(-2));enabled=literal(b.at(-1));
 }else if(n==='SET_VEHICLE_IS_RACING')enabled=literal(b.at(-1));
 else if(n==='SET_DRIVE_TASK_DRIVING_STYLE'||n==='TASK_VEHICLE_CHASE')raw=literal(b.at(-1));
 else value=asFloat(b.at(-1));
 if(enabled!=null)assert(enabled===0||enabled===1);
 data.push([p,r,s,n,value,raw==null?null:raw.toString(16).padStart(8,'0'),gap,enabled,packed]);
});
db.exec("begin;drop table if exists driving_controls;create table driving_controls(program text,routine text,site text,action text,value real,code text,gap integer,enabled integer,packed integer,primary key(program,site));delete from catalog where kind='driver';delete from coverage where dataset='driving_controls'");
try{
 const save=db.prepare('insert into driving_controls values(?,?,?,?,?,?,?,?,?)'),idx=db.prepare("insert into catalog values('driver',?,?)");
 for(const row of data){
  save.run(...row);
  const [p,r,s,n,value,code,gap,enabled]=row;
  const tags=[value==null?'':'value '+value,code==null?'':'code '+code,gap==null?'':'gap argument '+gap,enabled==null?'':'switch '+enabled].filter(Boolean);
  idx.run(p+'@'+s,[programs.get(p)||p,n,'routine '+r,tags.join(' · ')||'variable arguments'].join(' · '));
 }
 assert.equal(data.length,q('select count(*) from routine_calls where '+predicate)[0][0]);
 assert.equal(q("select * from driving_controls where action='TASK_VEHICLE_FOLLOW' and gap=20").length,9);
 assert.equal(q("select * from driving_controls where action='TASK_VEHICLE_FOLLOW' and code='00100014' and value=90 and gap=4 and enabled=0").length,1);
 db.prepare('insert into coverage values(?,?,?)').run('driving_controls',data.length,'Direct vehicle chase, follow, racing and driver control calls. Empty cells denote an unknown or inapplicable argument.');
 db.exec('commit');
 fs.writeFileSync(__dirname+'/Driving-controls.csv',['program,routine,site,action,value,code_hex,gap_argument,switch,packed',...data.map(r=>r.join(','))].join('\r\n')+'\r\n');
 out(data.length,q("select action,count(*) n,count(distinct program) p from driving_controls group by action"));
}catch(e){db.exec('rollback');throw e}finally{db.close()}
