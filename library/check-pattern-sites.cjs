// Recheck precise listing patterns using local SixNG output. Export matching site identifiers only.
const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true});
function joaat(s){
 let h=0;for(const n of Buffer.from(s)){h=Math.imul(h+n,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;return (Math.imul(h,32769)>>>0).toString(16);
}
const chapters=Array.from({length:5},(_,i)=>'const.u32 0x'+joaat('chapter'+(i+1)));
const rules={
 '44caed0':(pre,post)=>pre.slice(-8).some(op=>chapters.includes(op)),
 '3e86da0':(pre,post)=>post.slice(0,8).some(op=>/^native 0x(3e90e90|3e8f8b0) /.test(op)),
 '4c17990':pre=>pre.at(-2)?.startsWith('native 0x4504480 ')&&/^const\.[012]$/.test(pre.at(-1)),
 '3e83ed0':pre=>pre.at(-7)?.startsWith('native 0x3c191b0 '),
 '3cd5360':(pre,post)=>post[1]?.startsWith('ldloc.v4 ')&&post[2]==='ret.n 2',
 '3cd5300':(pre,post)=>/^ldloc\.\d$/.test(post[1])&&post[2]==='ret.1',
 '45068d0':pre=>pre.at(-11)==='const.u32 0x3b808081'&&pre.at(-9)==='vec.scale',
 '45000f0':(pre,post)=>post.slice(0,12).filter(x=>x==='const.u32 0x437f0000').length===3&&post[12]==='vec3.make',
 '445e1c0':(pre,post)=>pre.at(-1)?.startsWith('native 0x3c09d00 ')&&post[5]?.startsWith('native 0x4469a90 '),
 '3e85420':(pre,post)=>post.slice(0,25).some(op=>/^ldelem|^ldlen/.test(op)),
 '4465800':(pre,post)=>{
  const local=pre.at(-1)?.match(/^ldloca\.s (\d+)$/);
  return local&&post.slice(0,8).includes('ldloc.vec '+local[1]+' count=2');
 },
 '4468ec0':(pre,post)=>post.slice(0,16).some(x=>/^br\.[a-z]+\.i32/.test(x)),
 '44fdef0':pre=>pre.at(-1)?.startsWith('ldloc.v4 '),
 '4467da0':pre=>pre.at(-1)?.startsWith('const.u32 ')
};
const sites=db.prepare('SELECT program,routine,site FROM routine_calls WHERE rva=? ORDER BY program,length(site),site');
const todo=new Map(),stats=new Map(),logs=[];
for(const [rva,rule] of Object.entries(rules)){
 const calls=sites.all(rva);stats.set(rva,[0,calls.length]);
 for(const c of calls){
  if(!todo.has(c.program))todo.set(c.program,[]);
  todo.get(c.program).push({...c,rva,rule});
 }
}
for(const [id,calls] of todo){
 const s=fs.readFileSync('../Lab/bench/all-routines/script_code/'+id+'.txt','utf8');
 for(const c of calls){
  const pos=s.indexOf(' '+c.site+'  08b');
  assert(pos>=0&&s.slice(pos,pos+100).includes('native 0x'+c.rva+' '),id+' '+c.site);
  const instruction=l=>l.trim().slice(44).trim();
  const pre=s.slice(Math.max(0,pos-2200),pos).trimEnd().split(/\r?\n\r?\n/).at(-1).split(/\r?\n/).slice(-16).map(instruction);
  const post=s.slice(pos,pos+3500).split(/\r?\n\r?\n/)[0].split(/\r?\n/).slice(1,26).map(instruction);
  if(c.rule(pre,post)){
   stats.get(c.rva)[0]++;
   logs.push([c.rva,id,c.routine,c.site].join(','));
  }
 }
}
assert.equal(logs.length,230);
fs.writeFileSync('Native-pattern-sites.csv',['rva,program,routine,site',...logs.sort()].join('\r\n')+'\r\n');
console.log([...stats].map(([v,a])=>v+' '+a.join('/')).join('\n'));
db.close();
