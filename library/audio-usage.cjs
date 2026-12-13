process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:false}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;const {execFileSync}=require('child_process');function metaOnly(path){let d=execFileSync(process.env.VICE,['cat',process.env.GAME+'/'+path,'--names',process.env.VOC],{windowsHide:true,maxBuffer:8000000,stdio:['ignore','pipe','pipe']});return {signature:d.subarray(0,4).toString('hex'),version:d.readUInt32LE(4),length:d.length}}
const assert=require('node:assert/strict');
let q=s=>db.prepare(s).all().map(e=>Object.values(e));
const sets=new Set(q("select distinct soundset from audio_events").flat());
const evs=new Set(q("select distinct event from audio_events").flat());
const byPair=new Map(q("select soundset||event as pair,child from audio_events"));
const defs=new Map(q("select rva,name from natives where json_extract(metadata,'$.namespace')='AUDIO'"));
const acts=[],pairs=[];
for(let f of fs.readdirSync('all-routines/script_code').filter(s=>s.endsWith('.txt'))){
 const program=f.slice(0,-4),text=loadFile('all-routines/script_code/'+f);
 let routine='',last=null;
 for(const m of text.matchAll(/^function 0x([a-f0-9]+)|^[ \t]*([a-f0-9]+)[ \t]+[a-f0-9]+ [a-f0-9]+[ \t]+(?:native 0x(4bf[0-9a-f]+)|call 48391b87:0x(1a3ce|1a4b9|1a5a0|1a66a))/gm)){
  if(m[1]){routine=m[1];last=null;continue}
  const [,_,site,rva,w]=m,action=w?'wrapper '+w:defs.get(rva);
  if(!action)continue;
  const vals=text.slice(Math.max(0,m.index-1750),m.index).trimEnd().split(/\r?\n/).slice(-24).reverse();
  let event=null,set=null,gap=0;
  for(let l of vals){
    gap++;const op=l.trim().slice(45);
    if(/^(?:ret|br|jmp|switch|call|native|function)/.test(op))break;
    let h=op.match(/^const\.u32 0x([a-f0-9]+)/)?.[1].padStart(8,'0');
    if(!h)continue;
    if(!event&&evs.has(h))event=h;
    if(!set&&sets.has(h))set=h;
  }
  if(set&&rva==='4bf1e60')last={site,set};
  if(last&&event&&byPair.has(last.set+event)&&parseInt(site,16)-parseInt(last.site,16)<2048){
   pairs.push([program,routine,last.site,site,last.set,event,byPair.get(last.set+event),action]);
  }
  if(set||event||w||['4bf1e60','4bf2140','4bf2340','4bf1fc0'].includes(rva))acts.push([program,routine,site,action,set,event]);
 }
}

const check=acts.filter(e=>e[0]==='41a9f97b'&&e[1]==='837e');
assert.deepEqual(check.map(r=>r[3]),['_0x75974C32670BA685',...Array(4).fill(['wrapper 1a66a','_0x8EC3AB43B3C128B2']).flat(),'_0x39C7B1995522E6E6']);
assert.equal(pairs.filter(r=>r[0]==='41a9f97b'&&r[1]==='837e'&&r[4]==='8d6c6b56'&&r[5]==='11de9f6c').length,4);
assert.deepEqual(q("select distinct stream from audio_routes where soundset='8d6c6b56' and event='11de9f6c'"),[['0f0e3d63']]);
const names=new Map(q('select id,name from program_names'));
db.exec("begin;delete from catalog where kind='soundusage'");
try{
 const statements=[
 ['audio_calls','program text,routine text,site text,action text,soundset text,event text',acts,'Selected AUDIO operations and four event wrappers. Up to 24 preceding instructions in the same block.'],
 ['event_candidates','program text,routine text,set_site text,event_site text,soundset text,event text,child text,action text',pairs,'Both keys observed within 2048 bytes in one routine and registered as a pair. Data flow not proven.']
 ];
 for(const [t,cols,data,desc] of statements){
   db.exec('drop table if exists '+t+';create table '+t+'('+cols+')');
   const stmt=db.prepare('insert into '+t+' values('+data[0].map(()=>'?').join(',')+')');
   for(const row of data)stmt.run(...row);
   db.prepare('delete from coverage where dataset=?').run(t);
   db.prepare('insert into coverage values(?,?,?)').run(t,data.length,desc);
 }
 const insert=db.prepare("insert into catalog values('soundusage',?,?)");
 for(const [program,routine,setAt,site,set,event,child,action] of pairs){
   const stream=q("select distinct stream from audio_routes where soundset='"+set+"' and event='"+event+"'").flat();
   insert.run(program+'@'+site,[names.get(program)||program,'routine '+routine,'candidate set '+set+' at '+setAt,'event '+event,'child '+child,action,stream.join(' '),set==='8d6c6b56'&&event==='11de9f6c'?'airport alarm · different recording':''].filter(Boolean).join(' · '));
 }
 db.exec('commit');
 fs.writeFileSync(__dirname+'/Audio-usage.csv',['program,routine,set_site,event_site,soundset,event,child,action',...pairs.map(r=>r.join(','))].join('\r\n')+'\r\n');
 out(acts.length,pairs.length,new Set(pairs.map(e=>e[0])).size);
}catch(e){db.exec('rollback');throw e}finally{db.close()}
