// Local listing analysis. The public files contain counts and site IDs only.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true});
const rows=name=>fs.readFileSync(name,'utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(','));
const write=(file,lines)=>fs.writeFileSync(file,lines.join('\r\n')+'\r\n');
const prior=new Set(rows('Native-window-notes.csv').map(x=>x[0]));
const scope=rows('Native-window-checks.csv').filter(x=>!prior.has(x[0]));
assert.equal(scope.length,123);
const extras=['3c06ea0','3c18ac0','4bd31f0','4a7e310','44c2720'];
const probes=new Map([...scope.map(x=>x[1]),...extras].map(v=>[v,[]]));
const get=db.prepare('SELECT routine,rva FROM routine_calls WHERE program=? AND site=?');
const terms=rows('Script-clues.csv');
const occurrences=['id,candidate,joaat,routine,site'];
function hash(s){
 let h=0;for(const b of Buffer.from(s.toLowerCase())){h=Math.imul(h+b,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;return (Math.imul(h,32769)>>>0).toString(16).padStart(8,'0');
}
for(const {id} of db.prepare('SELECT id FROM programs ORDER BY id').all()){
 const src=fs.readFileSync('../Lab/bench/all-routines/script_code/'+id+'.txt','utf8');
 const candidates=new Map();
 for(const [p,names] of terms)if(p===id)for(const term of names.split(' '))candidates.set(hash(term),term);
 for(const body of src.split(/^function 0x/m).slice(1)){
  const routine=body.match(/^\w+/)[0];
  if(candidates.size)for(const m of body.matchAll(/^ +(\w+) +02e ([a-f0-9]{8}) +const\.u32 0x(\w+)/gm)){
   const h=m[3].padStart(8,'0');
   if(!candidates.has(h))continue;
   assert.equal(Buffer.from(m[2],'hex').readUInt32LE(),parseInt(h,16));
   occurrences.push([id,candidates.get(h),h,routine,m[1]].join(','));
  }
  for(const m of body.matchAll(/^ +(\w+) +08b +([a-f0-9]{12}) +native 0x(\w+) /gm)){
   const [,site,bytes,v]=m;if(!probes.has(v))continue;
   const row=get.get(id,site);assert(row&&row.routine===routine&&row.rva===v);
   assert.equal(Buffer.from(bytes,'hex').readUInt32LE(),parseInt(v,16));
   const decode=l=>l.trim().slice(44).trim();
   const a=body.slice(Math.max(m.index-2200,0),m.index).trimEnd().split(/\r?\n/).slice(-22).map(decode).filter(Boolean);
   const b=body.slice(m.index,m.index+2200).split(/\r?\n/).slice(1,23).map(decode).filter(Boolean);
   probes.get(v).push({id,routine,site,a,b});
  }
 }
}
const found=new Set(occurrences.slice(1).map(r=>r.split(',').slice(0,2).join(',')));
for(const [id,words] of terms)for(const word of words.split(' '))assert(found.has(id+','+word),id+' '+word);
write('Script-clue-sites.csv',occurrences);
for(const [v,calls] of probes)assert.equal(calls.length,db.prepare('SELECT count(*) n FROM routine_calls WHERE rva=?').get(v).n);
const literal=a=>{
 const j=a.findLastIndex(l=>/^const\.u32 0x/.test(l));
 if(j<0||!a.slice(j+1).every(l=>/^(initobj\.stk slots=1 args=2|stloc|ldloc|stptr\.u32 \+0x0)/.test(l)))return '';
 return a[j].slice(12);
};
const sameProgram=v=>new Set(probes.get(v).filter(p=>literal(p.a)).map(p=>p.id+'@'+literal(p.a)));
const off=sameProgram('3c06ea0'),clear=sameProgram('3c18ac0');
const next=b=>b.find(l=>l.startsWith('native '))?.split(' ')[1].slice(2);
const has=(b,v)=>b.some(l=>l.startsWith('native 0x'+v+' '));
const interaction=new Set(['450a950','44ff740','45025d0','4502530','4502e80']);
const memory=new Set(probes.get('4bd31f0').map(x=>x.a.at(-1)));
const fog=new Set(probes.get('44c2720').map(x=>x.a.at(-1)));
const fishing=new Set(probes.get('4a7e310').map(x=>x.id+'@'+x.b[0]?.replace('stfld','ldfld.this')));
const tests={
 '3c04220':{
  literal:({a})=>literal(a),
  same_program_deactivation:({id,a})=>off.has(id+'@'+literal(a)),
  discarded_result:({b})=>b[0]==='pop'},
 '3cd5ff0':{
  three_fields:({a})=>a.at(-5)==='ldfld.u32 +0x0'&&a.at(-3)==='ldfld.u32 +0x4'&&a.at(-1)==='ldfld.u32 +0x8',
  repeated_load:({a})=>a.at(-6)===a.at(-4)&&a.at(-4)===a.at(-2),
  prior_door_lookup:({a})=>has(a,'3cd1b00')},
 '3c1a810':{
  literal:({a})=>literal(a),
  same_program_clear:({id,a})=>clear.has(id+'@'+literal(a)),
  repeated_before_registration:({a,b})=>literal(a)&&b.some((l,j)=>l.startsWith('native 0x3c1a2c0 ')&&b.slice(0,j).includes('const.u32 0x'+literal(a)))},
 '4503000':{
  branch:({b})=>/^br\.(z|nz)32 /.test(b[0]),
  next_interaction:({b})=>interaction.has(next(b)),
  same_load:({a,b})=>/^ld(sfld|fld\.this|loc\.|arg\.)/.test(a.at(-1))&&b[0]?.startsWith('br.')&&b[1]===a.at(-1)&&b[2]?.startsWith('native ')&&interaction.has(next(b))},
 '3c0d770':{guarded_activation:({a,b})=>literal(a)&&b[0]?.startsWith('br.nz32 ')&&next(b)==='3c04220'&&b.slice(0,b.findIndex(l=>l.startsWith('native '))).includes('const.u32 0x'+literal(a))},
 '4a8f360':{state_mode_time:({a})=>/^const\.[0-5]$/.test(a.at(-3))&&/^const\.[0-2]$/.test(a.at(-2))&&/^const\.(0|u32 0x(7d0|1f4))$/.test(a.at(-1)),siren_mute:({a,b})=>has([...a,...b],'4a93600'),special_lights:({a,b})=>has([...a,...b],'4a94780')},
 '4bd2ec0':{byte_index:({a})=>/^const\.u8 0x/.test(a.at(-1)),also_set:({a})=>memory.has(a.at(-1))},
 '4a97c70':{wing_check:({b})=>has(b,'4a7ecc0'),propeller_check:({b})=>has(b,'4a88820')},
 '4a8cef0':{hotspot_field:({id,a})=>fishing.has(id+'@'+a.at(-1))},
 '4a915b0':{separate_attachment:({a,b})=>has(b,'4a7f030')&&a.at(-1)===b[0]},
 '44c00c0':{reveal_argument:({a})=>fog.has(a.at(-1))&&a.at(-1)==='const.u32 0x36548962'}
};
const summary=['hash,rva,sites,immediate_branches,immediate_pops,immediate_stores,prior_literals,top_next_rva,top_next_sites'];
const hits=['hash,program,routine,site,observations'];
for(const [hash,v,n] of scope){
 const sites=probes.get(v),counts=new Map();
 assert.equal(sites.length,+n);
 for(const p of sites){
  const w=next(p.b);if(w)counts.set(w,1+(counts.get(w)||0));
  const tags=Object.entries(tests[v]||{}).filter(([,f])=>f(p)).map(([t])=>t);
  if(tags.length)hits.push([hash,p.id,p.routine,p.site,tags.join(' ')].join(','));
 }
 const count=f=>sites.filter(f).length;
 const best=[...counts].sort(([a,x],[b,y])=>y-x||(a<b?-1:1))[0]||['',0];
 summary.push([hash,v,n,count(p=>/^br\./.test(p.b[0])),count(p=>p.b[0]==='pop'),count(p=>/^st/.test(p.b[0])),count(p=>literal(p.a)),...best].join(','));
}
write('Native-operand-checks.csv',summary);write('Native-operand-sites.csv',hits);
console.log(summary.length-1,'IDs,',hits.length-1,'tagged sites,',occurrences.length-1,'script clues');
db.close();
