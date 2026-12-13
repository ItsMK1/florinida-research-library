process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:false}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;const {execFileSync}=require('child_process');function metaOnly(path){let d=execFileSync(process.env.VICE,['cat',process.env.GAME+'/'+path,'--names',process.env.VOC],{windowsHide:true,maxBuffer:8000000,stdio:['ignore','pipe','pipe']});return {signature:d.subarray(0,4).toString('hex'),version:d.readUInt32LE(4),length:d.length}}
const q=s=>db.prepare(s).all().map(e=>Object.values(e));const assert=require('node:assert/strict');
const audio=new Map(q("select rva,name from natives where json_extract(metadata,'$.namespace')='AUDIO'"));
const sounds=new Set(q("select sound from sound_objects").flat()),focused=new Set(q("select sound from service_sounds union select stream from service_sounds union select container from sound_objects where bank in(select bank from service_sounds)").flat());
const data=[],selected=[],hist={};let programs=0;
for(let f of fs.readdirSync('all-routines/script_code').filter(s=>s.endsWith('.txt'))){
 programs++;let text=loadFile('all-routines/script_code/'+f),program=f.slice(0,-4),routine='';
 for(const m of text.matchAll(/^function 0x([a-f0-9]+)|^[ \t]*([a-f0-9]+)[ \t]+[a-f0-9]+ [a-f0-9]+[ \t]+const\.u32 0x([a-f0-9]+)/gm)){
   if(m[1]){routine=m[1];continue}
   let h=m[3].padStart(8,'0');if(!sounds.has(h)&&!focused.has(h))continue;
   let near=text.slice(m.index,m.index+1000).split(/\r?\n/).slice(1,14),name='',offset='',gap=0;
   for(let l of near){gap++;let op=l.trim().slice(45);if(/^(call|br|jmp|switch|ret|function)/.test(op))break;
     let r=op.match(/^native 0x([0-9a-f]+)/)?.[1];if(r){name=audio.get(r)||'';offset=l.trim().slice(0,6);break}
   }
   const row=[program,routine,m[2],h,name,offset,gap];data.push(row);
   if(focused.has(h))selected.push(row);if(name)hist[name]=(hist[name]||0)+1;
 }
}

assert.equal(programs,746);
assert.equal(selected.length,0);
db.exec("begin;drop table if exists sound_constants;create table sound_constants(program text,routine text,site text,sound text,nearby_audio text,first_native text,gap integer,primary key(program,site));delete from coverage where dataset='sound_constants';delete from catalog where kind='soundcheck'");
try{
 const insert=db.prepare('insert into sound_constants values(?,?,?,?,?,?,?)');
 for(const r of data)insert.run(...r);
 db.prepare('insert into coverage values(?,?,?)').run('sound_constants',data.length,'Direct 32-bit literal matches in 746 scripts. Nearby native is an observation only.');
 const idx=db.prepare("insert into catalog values('soundcheck',?,?)");
 for(const [bank,name] of q("select bank,name from audio_files where name in ('alarms.awc','cash_register.awc','handcuffs.awc','siren.awc','zip_ties.awc')")){
   const [[sounds,direct,streams]]=q("select count(distinct sound),coalesce(sum(direct),0),count(distinct stream) from service_sounds where bank='"+bank+"'");
   idx.run(bank,name+' · '+direct+' direct · '+sounds+' sound objects · '+streams+' streams linked through schema 166 · '+(sounds?'no exact script literal in selected references':'no mapped sound in this schema')+' · event unknown');
 }
 db.exec('commit');out(programs,data.length,selected.length,hist);
}catch(e){db.exec('rollback');throw e}finally{db.close()}
