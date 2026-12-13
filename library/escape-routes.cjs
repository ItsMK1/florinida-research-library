process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:false}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;
const assert=require('node:assert/strict');
const q=s=>db.prepare(s).all().map(e=>Object.values(e));
const known=s=>{
 if(!s)return null;
 let m=s.match(/^const\.(\d+)$/);if(m)return m[1];
 m=s.match(/^const\.(?:u8|u16|u32|u64) 0x([a-f0-9]+)$/);if(m)return BigInt('0x'+m[1]).toString();
 m=s.match(/^const\.bit 1<<(\d+)$/);return m?(1n<<BigInt(m[1])).toString():null;
};
const paths=q("select program,caller,site,target from module_links where (target='48391b87' and callee='261bf') or (target='bab1b2fb' and callee='347a9') order by program,site"),callsOut=[];
let p0='',src='';
for(let [p,r,s,d] of paths){
 if(p!==p0){p0=p;src=loadFile('all-routines/script_code/'+p+'.txt')}
 let k=src.indexOf('  '+s+' ');
 let tag=d==='48391b87'?'261bf':'347a9';
 if(k<0||!src.slice(k,k+100).includes('call '+d+':0x'+tag))throw Error(p+' '+s);
 let b=src.slice(Math.max(0,k-900),k).trimEnd().split(/\r?\n/).map(s=>s.trim().slice(45));
 let pass=d==='48391b87',a=pass?known(b.at(-2)):null,c=pass?known(b.at(-1)):null;
 callsOut.push([p,r,s,d,tag,a,c,b.at(-1)?.split(' ')[0]]);
}
const routine=(p,r)=>loadFile('all-routines/script_code/'+p+'.txt').replace(/\r/g,'').split('function 0x'+r+'\n')[1].split('function ')[0].trim().split(/\r?\n/).map(l=>l.trim().slice(45));
assert.deepEqual(routine('48391b87','261bf'),['enter args=6 locals=0','ldarg.n 0 count=6','native 0x44c5260 args=6 results=0','ret']);
const event=routine('bab1b2fb','347a9').join(' ');
assert(event.includes('const.4 stloc.s 20 ldarg.0 ldloc.vec 16 count=2 call 0x1c996 br.z32 0x34910 ldarg.1 const.8 br.eq32 0x34910 ldarg.1 const.u8 0xf br.eq32 0x34910 ldarg.1 const.6 br.eq32 0x34910 const.0 stloc.s 20 ldloc.n 16 count=5 const.0 native 0x44c5260 args=6 results=0'));
const names=new Map(q('select id,name from program_names'));
const csv=['Program,Name,Caller,Site,Module,Destination,Route,Literal3,Literal4'];
db.exec('begin immediate');
try{
 db.exec("drop table if exists escape_routes;create table escape_routes(program text,caller text,site text,target text,callee text,arg3 text,arg4 text,primary key(program,site)); delete from catalog where kind='escape';delete from coverage where dataset='escape_routes'");
 const put=db.prepare('insert into escape_routes values(?,?,?,?,?,?,?)');
 const cat=db.prepare("insert into catalog values('escape',?,?)");
 for(const [p,r,s,d,f,a,b] of callsOut){
  const name=names.get(p)||'',route=d==='48391b87'?'forwarded':'conditional';
  put.run(p,r,s,d,f,a,b);
  csv.push([p,name,r,s,d,f,route,a,b].join(','));
  if(route==='forwarded')cat.run(p+'@'+s,name+' · '+r+' · TASK_FLEE_PED via native · '+(a??'unknown')+', '+(b??'unknown')+' · '+d+'@'+f);
 }
 cat.run('bab1b2fb@347a9','worldevents · TASK_FLEE_PED conditional · 156 references · 4, 0 or 0, 0 if reached · see Escape-routes.csv');
 assert.equal(callsOut.length,364);
 assert.equal(q("select count(*) from escape_routes where arg3 is not null and arg4 is not null")[0][0],204);
 assert.equal(q("select count(*) from escape_routes where arg3='18' and arg4='0'")[0][0],3);
 db.prepare("insert into coverage values('escape_routes',?,'Caller literals from verified pass-through and conditional routes')").run(callsOut.length);
 db.exec('commit');
}catch(e){db.exec('rollback');throw e}finally{db.close()}
fs.writeFileSync(__dirname+'/Escape-routes.csv',csv.join('\r\n')+'\r\n');
out(callsOut.length);
