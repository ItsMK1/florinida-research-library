// Regenerate both evidence tables using the local SixNG listings.
process.chdir(__dirname);
const fs=require('node:fs'),{DatabaseSync}=require('node:sqlite'),assert=require('node:assert/strict');
const db=new DatabaseSync('events.sqlite',{readOnly:true});
const values=['4503000','4502ee0','45013e0','4503310','450a950','4502530','44ff740','4502e80','45025d0'];
const list=values.map(v=>"'"+v+"'").join(',');
const rows=['program,routine,site,rva,producer,source_site,transfer'];
const calls=db.prepare('SELECT routine,site,rva,argc,results FROM routine_calls WHERE program=?');
const filter=new RegExp('native 0x('+values.join('|')+') ');
for(const {program:id} of db.prepare('SELECT DISTINCT program FROM routine_calls WHERE rva IN ('+list+') ORDER BY program').all()){
 const index=new Map(calls.all(id).map(x=>[x.site,x]));
 const body=fs.readFileSync('../Lab/bench/all-routines/script_code/'+id+'.txt','utf8');
 for(const fn of body.split(/^function 0x/m).slice(1)){
  if(!filter.test(fn))continue;
  const routine=fn.match(/^\w+/)[0],code=[],jumps=new Set();
  for(const m of fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)){
   const site=m[1],op=m[3].slice(32).trim(),c=index.get(site);
   if(c){assert.equal(c.routine,routine);assert.equal(op,'native 0x'+c.rva+' args='+c.argc+' results='+c.results)}
   const branch=op.match(/^(?:br\.|jmp)\S* 0x([0-9a-f]+)$/);
   if(branch)jumps.add(parseInt(branch[1],16));
   code.push({site,op,...c});
  }
  for(let i=0;i<code.length;i++){
   const {site,rva,argc}=code[i];if(!values.includes(rva))continue;
   assert.equal(argc,1);
   let k=i-1,kind='adjacent';
   if(/^stloc\.peek \d+$/.test(code[k]?.op)){k--;kind='peek'}
   const src=code[k];
   if(src?.results!==1||code.slice(k+1,i+1).some(x=>jumps.has(parseInt(x.site,16))))rows.push([id,routine,site,rva,'','',''].join(','));
   else rows.push([id,routine,site,rva,src.rva,src.site,kind].join(','));
  }
 }
}
fs.writeFileSync('Native-input-sites.csv',rows.join('\r\n')+'\r\n');

const unknown=fs.readFileSync('Script-clues.csv','utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(',')[0]);
const names=new Set(db.prepare("select id from programs order by id").all().map(r=>r.id).filter(id=>!unknown.includes(id))),base='../Lab/bench/all-routines/script_code/';
const vals=new Map(),sites=new Map();
for(let p of [...unknown,...names.keys()]){
 let text=fs.readFileSync(base+p+'.txt','utf8'),routine;
 for(let m of text.matchAll(/^function 0x(\w+)|^ +([0-9a-f]+) +[0-9a-f]{3} +[a-f0-9]+ +const.u32 0x([a-f0-9]+)\r?$/gm)){
  if(m[1]){routine=m[1];continue}
  const key=m[3].padStart(8,'0');
  if(!vals.has(key)){if(names.has(p))continue;vals.set(key,new Set())}
  vals.get(key).add(p);let k=p+'@'+key;if(!sites.has(k))sites.set(k,[routine,m[2]]);
 }
}
let rare=[...vals].filter(([key,ps])=>ps.size>=2&&ps.size<=6&&parseInt(key,16)>65535&&parseInt(key,16)<0xffff0000).map(([key,ps])=>[key,...[...ps].map(p=>[p,...sites.get(p+'@'+key)])]);
const occurrences=['literal,program,routine,first_site,program_count'];
for(const [key,...records] of rare.sort(([x],[y])=>x<y?-1:x>y?1:0)){
 for(const [id,r,s] of records.sort(([x],[y])=>x<y?-1:x>y?1:0))occurrences.push([key,id,r,s,records.length].join(','));
}
assert.equal(occurrences.length,1334);assert.equal(rows.length,11226);
fs.writeFileSync('Script-shared-constants.csv',occurrences.join('\r\n')+'\r\n');
db.close();
