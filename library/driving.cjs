const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const sql="select r.*,n.name,p.name title from routine_calls r join natives n using(rva) left join program_names p on p.id=r.program where n.name in ('TASK_VEHICLE_MISSION_PED_TARGET','TASK_VEHICLE_MISSION','TASK_VEHICLE_PARK') order by r.program,r.site";
const sites=db.prepare(sql).all();assert.equal(sites.length,24);
db.exec("begin;drop table if exists driving_args;create table driving_args(program text,routine text,site text,native text,args text,primary key(program,site));delete from catalog where kind='driving';delete from coverage where dataset='driving_args';");
const add=db.prepare("insert into catalog values('driving',?,?)"),save=db.prepare("insert into driving_args values(?,?,?,?,?)");
const csv=['program,name,routine,site,native,mode,speed,style,first_float,final_float,flag'];
let last,lines;
const scalar=(s,type='int')=>{
 const m=s.match(/\bconst\.(\d+)f?$/);if(m)return +m[1];
 const b=s.match(/([a-f0-9]{8})\s+const\.u32 /);assert(b,s);
 return Buffer.from(b[1],'hex')[type==='int'?'readInt32LE':'readFloatLE']();
};
for(const r of sites){
 if(last!==r.program){last=r.program;lines=fs.readFileSync('../Lab/bench/all-routines/script_code/'+last+'.txt','utf8').split(/\r?\n/)}
 const at=lines.findIndex(s=>s.trimStart().startsWith(r.site+' '));assert(at>3&&lines[at].includes('native 0x'+r.rva));
 const [a,b,c]=lines.slice(at-3,at);
 const flag=scalar(c);assert(flag===0||flag===1);
 const lastFloat=scalar(b,'float');let args;
 if(r.name==='TASK_VEHICLE_PARK'){
  assert.equal(r.argc,10);args={mode:scalar(a),lastFloat,flag};
 }else{
  assert.equal(r.argc,12);
  const m=a.match(/([a-f0-9]+)\s+const\.u(32|8)x4/);assert(m);
  const v=Buffer.from(m[1],'hex');assert.equal(v.length,m[2]==='32'?16:4);
  if(v.length===4)assert(v.subarray(1).every(x=>x===0));
  args={mode:v.length===16?v.readInt32LE():v[0],speed:v.length===16?v.readFloatLE(4):0,style:v.length===16?v.readUInt32LE(8).toString(16).padStart(8,'0'):'00000000',firstFloat:v.length===16?v.readFloatLE(12):0,lastFloat,flag};
 }
 const {mode,speed,style,firstFloat}=args;
 save.run(r.program,r.routine,r.site,r.name,JSON.stringify(args));
 const title=[r.title||'Unnamed',r.name,'mode '+mode,speed==null?'':'speed '+speed,style?'style '+style:'',firstFloat==null?'':'first float '+firstFloat,'last float '+Number(lastFloat.toFixed(6)),'flag '+flag];
 add.run(r.program+'@'+r.routine+' / '+r.site,title.filter(Boolean).join(' · '));
 csv.push([r.program,r.title,r.routine,r.site,r.name,mode,speed,style,firstFloat,lastFloat,flag].join(','));
}
assert.equal(db.prepare("select count(*) n from driving_args where json_extract(args,'$.mode')=8 and json_extract(args,'$.speed')=40 and json_extract(args,'$.style')='00100014'").get().n,5);
db.exec("insert into coverage values('driving_args',24,'SixNG / trailing constants at direct vehicle-target, ped-target and parking task sites');commit");
db.close();
fs.writeFileSync('Driving-calls.csv',csv.join('\r\n')+'\r\n');
