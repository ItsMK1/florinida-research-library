const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),readline=require('node:readline');
process.chdir(path.resolve(__dirname,'../Lab/bench'));
const root=process.env.GAME||fs.readFileSync('../../../Florinida FR Pursuit Test/out/Series X/game-dir.txt','utf8').trim();
const exe=path.resolve('../0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe');
const names=path.resolve('observed-offline.txt');
const files=JSON.parse(fs.readFileSync('archive-inventory.json','utf8').trim());
const db=new DatabaseSync(path.join(__dirname,'Resources.sqlite'));
db.exec("create table if not exists files(archive text,ordinal integer,path text,kind text,hash text,joaat text,name text,bytes integer,primary key(archive,ordinal));create table if not exists checked(archive text primary key,qty integer)");
const add=db.prepare('insert into files values(?,?,?,?,?,?,?,?)');
async function build(){
 const local=fs.readdirSync(root,{recursive:true}).filter(f=>/\.rpf$/i.test(f)).map(f=>f.replaceAll('\\','/')).sort();
 assert.deepEqual(local,files.map(f=>f.file).sort());
 for(let f of files){
  if(db.prepare('select qty from checked where archive=?').get(f.file)?.qty===f.entries)continue;
  const proc=spawn(exe,['ls',path.join(root,f.file),'--names',names,'--recursive','--json'],{windowsHide:true,stdio:['ignore','pipe','inherit']});
  const done=new Promise((resolve,reject)=>{proc.once('error',reject);proc.once('close',resolve)});
  let i=0,ns=0,types={};
  db.exec('begin immediate');
  for await (let line of readline.createInterface({input:proc.stdout,crlfDelay:Infinity})){
   if(!line.trim())continue;
   const row=JSON.parse(line);if(row.name)ns++;
   const type=row.type||'?';
   types[type]=(types[type]||0)+1;
   add.run(f.file,++i,row.path,row.type??'',row.hash,row.joaat??null,row.name??null,row.size??null);
  }
  assert.equal(await done,0);
  assert.equal(i,f.entries,f.file);
  assert.equal(ns,f.named,f.file);
  assert.deepEqual(types,f.types);
  db.prepare('insert into checked values(?,?)').run(f.file,i);db.exec('commit');console.log(f.file,i,ns);
 }
 db.exec('create index if not exists file_hash on files(hash);create index if not exists file_name_id on files(joaat);create index if not exists file_type on files(kind)');
 assert.equal(db.prepare('select count(*) n from files').get().n,1255039);
 assert.equal(db.prepare('pragma integrity_check').get().integrity_check,'ok');
}
build().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.close());
