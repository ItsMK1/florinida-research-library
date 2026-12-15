// Script-level evidence. Read only local instruction listings and the research index.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const local=f=>path.join(__dirname,f),num=s=>parseInt(s,16);
const event='3c04ef0',remove='3c11630',sphere='3c0ef50',light='4a944e0',stuck='4a7e600',lead='44c7070',speeds='44cbf10',data='44cbe70';
const expected={
 [event]:[156,76,17,1],[remove]:[344,115,1,1],[sphere]:[120,42,4,1],
 [light]:[111,29,5,0],'4a8a6c0':[3,2,2,1],'4a80d50':[1,1,2,1],
 [stuck]:[45,26,8,0],'4a80fb0':[6,4,2,1],
 [lead]:[89,44,26,0],[speeds]:[54,5,7,0],[data]:[32,2,19,0]
};
const fields='program routine site rva pattern values input_rva input_site entity_key event_code receiver result field removal_site control_site shared_type placement_layouts';
const output=local('Native-call-patterns.csv'),sql='SELECT * FROM routine_calls WHERE rva IN ('+Object.keys(expected).map(x=>"'"+x+"'").join(',')+') ORDER BY program,site';
const csv=rows=>[fields.replaceAll(' ',','),...rows.map(x=>fields.split(' ').map(k=>x[k]??'').join(','))].join('\n')+'\n';
function block(x){
 assert.equal(x[1],'const.u32x4');assert.equal(x[2].length,32);
 const bytes=Buffer.from(x[2],'hex');
 return Array.from({length:4},(_,i)=>bytes.readInt32LE(i*4));
}
function number(t){
 if(/^const\.\d+$/.test(t))return Number(t.slice(6));
 if(/^const\.u(?:32|8) 0x\w+$/.test(t))return Number(t.split(' ')[1])|0;
 if(/^const\.bit 1<<\d+$/.test(t))return 1<<Number(t.split('<<')[1]);
 if(t==='const.1f')return 0x3f800000;
 return '?';
}
function float(n){if(n==='?')return n;const b=Buffer.alloc(4);b.writeInt32LE(n);const f=b.readFloatLE();assert(Number.isFinite(f));return String(+f.toPrecision(7))}
function ops(fn){return [...fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)].map(m=>[m[1],m[3].slice(32).trim(),m[3].slice(0,32).trim()])}
function receiver(t){return t==='ldarg.0'?'this':/^ldloc\.(?:s )?\d+$/.test(t)?'local_'+t.split(/[. ]/).at(-1):''}
function classify(x,a,i){
 const t=n=>a[i+n]?.[1]||'',s=n=>a[i+n]?.[0]||'';
 const rv=n=>t(n).match(/^native 0x(\w+) /)?.[1];
 const input=n=>{if(rv(n)){x.input_rva=rv(n);x.input_site=s(n);if(/^const\.u32 /.test(t(n-1))&&['4467430','44674f0','4467b80'].includes(rv(n)))x.entity_key=(number(t(n-1))>>>0).toString(16).padStart(8,'0')}};
 const fld=t=>t.match(/^(?:stfld|ldfld(?:\.this)?)\.u32(?:\.w)? \+0x(\w+)$/)?.[1]||'';
 if(x.rva===event){
  assert.equal(t(-1),'const.u32 0xffffffff');block(a[i-2]);
  assert.equal(t(-4),'initblk size=0x10');assert(t(-5).startsWith('ldloca.s '));assert.equal(t(-3),'ldloc.v4 '+t(-5).split(' ')[1]);
  let k=-10;
  if(t(-9)==='const.u32x4'){
   assert([-8,-7,-6].every(n=>number(t(n))!=='?'));block(a[i-9]);
  }
  else if(t(-7).endsWith('count=2')&&t(-6)==='const.u32x4'&&t(-8)==='const.0')k=-9;
  else{
   assert.equal(t(-6),'const.u32x4');assert.equal(t(-7),'add.f32');assert.equal(t(-13),'add.f32');assert.equal(t(-19),'const.0');k=-20;
  }
  if(t(k)==='stptr.blk +0x0 size=0x10'){
   assert.equal(t(k-1),'initobj.stk slots=2 args=3');assert.equal(t(k-2),'ldptr.blk +0x0 size=0x10');
   assert.equal(t(k-4),'stloc.n '+t(k-3).split(' ')[1]+' count=2');assert(t(k-3).startsWith('ldloca.s '));
   x.pattern='two_cell_copy';k-=5;
  }else if(/^call 48391b87:0x228(?:a2|b7)$/.test(t(k))){x.pattern='two_cell_helper';k--}
  else{x.pattern='block';assert(t(k).endsWith('size=0x10'))}
  input(k);
  let c=k-1;
  if(x.entity_key||t(k).startsWith('ldfld.blk'))c--;
  if(x.input_rva==='4504480'&&t(c).startsWith('stloc.')&&t(c-1).startsWith('ldfld.this.u64 '))c-=2;
  if(!t(k).startsWith('call')&&number(t(c))!=='?'){
   x.event_code=String(number(t(c)));x.receiver=receiver(t(c-1));
  }
  x.result=t(1)==='pop'?'discard':t(1).startsWith('stloc.')?'local':'field';
  if(x.result==='field'){x.field=fld(t(1));assert(x.field)}else delete x.receiver;
  if(rv(-20)===sphere){
   assert.equal(rv(-22),'3c09d00');assert.equal(t(-26),t(-17));assert.equal(t(-25),t(-16));assert.equal(t(-24),t(-15));
   assert.equal(t(-23),'const.0');assert.equal(t(-21),'const.u32 0x40400000');assert(t(-19).startsWith('br.nz32 '));
   x.control_site=s(-20);
  }
 }else if(x.rva===remove){
  x.pattern='remove';x.field=fld(t(-1));if(x.field)x.receiver=t(-1).startsWith('ldfld.this.')?'this':receiver(t(-2));
 }else if(x.rva===light||x.rva===stuck){
  let k=-4;
  if(x.rva===light){
   const flags=[-3,-2,-1].map(n=>number(t(n)));assert(flags.every(v=>[0,1,'?'].includes(v)));
   if(flags[0]==='?'){if(t(-3)==='and.32')k=-6;else assert.equal(t(-3),'ldarg.4')}
   x.values=flags.join('|');x.pattern=flags.includes('?')?'computed_flag':'literal_flags';
  }else{
   const [f,n,b,c]=block(a[i-3]);assert([b,c,number(t(-2))].every(v=>v===0||v===1));
   x.pattern='stuck_check';x.values=[float(f),n,b,c,number(t(-2)),number(t(-1))].join('|');
  }
  if(rv(k)==='4467b80')input(k);
  if(['4a8a6c0','4a80fb0'].includes(rv(k-2))&&t(k-3)===t(k)&&/^ldloc\.vec \d+ count=2$/.test(t(k))){
   assert(/^br\.n?z32 /.test(t(k-1)));assert(num(t(k-1).split(' ')[1])>num(x.site));x.control_site=s(k-2);x.receiver='local_'+t(k).split(' ')[1];
  }else if(rv(k-3)==='4a80d50'){
   assert(t(k-2).startsWith('br.z32 '));assert.equal(t(k-4),t(k));assert.equal(t(k-5),t(k-1));assert(x.entity_key);x.control_site=s(k-3);
  }
 }else if(x.rva===lead||x.rva===data){
  let k=-1;while(k>=-20&&!/^ld(?:loc\.n(?:\.w)? \d+ count=(?:16|20)|fld\.blk(?:\.w)? \+0x\w+ size=0x80)$/.test(t(k)))k--;
  assert(k>=-20);
  x.pattern=t(k).endsWith('=20')?'packed_20':t(k).endsWith('=16')?'local_16':'field_128';
  if(x.pattern==='packed_20'){
   const slot=Number(t(k).split(' ')[1])+4;
   assert(a.slice(Math.max(0,i+k-12),i+k).some(y=>y[1]==='stloc.n '+slot+' count=16'));
  }
  if(x.rva===data){assert.equal(k,-2);x.values=String(number(t(-1)))}
  else if(t(k+1)==='const.u32x4'){
   const [b,...v]=block(a[i+k+1]);assert(b===1||b===0);
   x.values=[b,...v.map(float),float(number(t(k+2))),k===-4?float(number(t(-1))):'?'].join('|');
  }else x.values=[number(t(k+1)),'?','?','?','?','?'].join('|');
 }else if(x.rva===speeds){
  x.pattern='speed_update';x.values=[...block(a[i-2]),number(t(-1))].map(float).join('|');
 }else x.pattern='comparison';
}
function scan(db){
 const root=local('../Lab/bench/all-routines/script_code'),read=p=>fs.readFileSync(path.join(root,p+'.txt'),'utf8').split(/^function 0x/m).slice(1);
 const helper=read('48391b87');
 for(const id of ['228a2','228b7'])assert.deepEqual(ops(helper.find(fn=>fn.startsWith(id))).map(x=>x[1]),['enter args=2 locals=0','ldarga.s 0','ldptr.blk +0x0 size=0x10','initobj.stk slots=2 args=3','stptr.blk +0x0 size=0x10','ret.n 2']);
 const rows=db.prepare(sql).all().map(({program,routine,site,rva})=>({program,routine,site,rva}));
 for(const [p,items] of Object.entries(Object.groupBy(rows,x=>x.program))){
  const raw=new Map(read(p).map(fn=>[fn.match(/^\w+/)[0],fn]));
  for(const [fn,group] of Object.entries(Object.groupBy(items,x=>x.routine))){
   const a=ops(raw.get(fn)),idx=new Map(a.map(([s],i)=>[s,i]));
   for(const x of group){
    const i=idx.get(x.site),bytes=Buffer.from(a[i][2],'hex'),[,,args,out]=expected[x.rva];
    assert.deepEqual([bytes.readUInt32LE().toString(16),bytes[4],bytes[5]],[x.rva,args,out]);
    assert.equal(a[i][1],'native 0x'+x.rva+' args='+args+' results='+out);
    try{classify(x,a,i)}catch(e){console.error(x.program,x.site,x.rva);throw e}
   }
  }
 }
 return rows;
}

const target=new Map([
 [event,['89076bdd80270c41','EVENT::ADD_SHOCKING_EVENT_FOR_ENTITY']],
 [light,['656f4e4d7bf52db0','VEHICLE::SET_VEHICLE_SEARCHLIGHT','h,b,b,b->']],
 [stuck,['f68c07bb40b1a8e9','VEHICLE::ADD_VEHICLE_STUCK_CHECK_WITH_WARP','h,f32,i32,b,b,b,i32->']],
 [lead,['cc398f7355e68ee2','TASK::TASK_LEAD_AND_CONVERSE','h,h,s128B,b,f32,f32,f32,f32,f32->']]
]);
function vise(){
 const raw=fs.readFileSync(local('../Lab/bench/vise73/ragetools-pr-patches.json'));
 assert.equal(require('node:crypto').createHash('sha256').update(raw).digest('hex'),'abf58743859729889a333eb7f3b1b078494e2d09a1067878b7564ad3f05d38e7');
 const patches=JSON.parse(raw).patches;
 for(const [rva,[hash,name,shape]] of target){
  const p=patches.filter(x=>x.hash.toLowerCase()==='0x'+hash);
  if(!shape){assert.equal(p.length,0);continue}
  assert.equal(p.length,1);assert.deepEqual([num(p[0].rva),p[0].namespace+'::'+p[0].name,p[0].verified_x64_sig],[num(rva),name,shape]);
 }
}
function enrich(db,rows){
 const set=rows.filter(x=>[event,remove].includes(x.rva)&&x.field),types=new Map();
 for(const {program,local_index,slots} of db.prepare('SELECT * FROM script_slots').iterate()){
  for(const s of slots.split(' ')){
   if(!/^[a-f0-9]+$/.test(s))continue;
   const k=program+'.'+s;if(!types.has(k))types.set(k,new Set());
   types.get(k).add(String(local_index));
  }
 }
 const of=x=>types.get(x.program+'.'+x.routine)||new Set();
 for(const x of set.filter(x=>x.rva===event)){
  const others=set.filter(y=>y.rva===remove&&y.program===x.program&&x.field===y.field);
  const strong=others.filter(y=>x.receiver==='this'&&y.receiver==='this'&&of(x).intersection(of(y)).size);
  const same=others.filter(y=>x.receiver&&x.receiver===y.receiver&&x.routine===y.routine);
  const y=strong[0]||same[0];
  x.shared_type=strong.length?[...of(x).intersection(of(y))][0]:'';
  x.removal_site=y?.site||'';
 }
 const placements=new Map();
 for(const {program,entity,n} of db.prepare('SELECT l.program,p.entity,count(DISTINCT l.layout) n FROM layout_pairs l JOIN placements p USING(layout) GROUP BY l.program,p.entity').iterate())placements.set(program+'.'+entity,String(n));
 for(const x of rows)if(x.entity_key)x.placement_layouts=placements.get(x.program+'.'+x.entity_key)||'0';
 return rows;
}

const notes=new Map([
 ['89076bdd80270c41','Entity event label supported by 118 two-cell entity lookups, two matching sphere checks and 23 removal field pairs including nine shared virtual types. Static role only. Full parameter meanings remain unverified'],
 ['656f4e4d7bf52db0','Searchlight setting favored. 109 literal flag triples and four guarded calls agree with the VISE v0.6.0 three-flag signature. Both local readers count 111 calls versus 110 in OpenRage. Flag meanings unverified'],
 ['f68c07bb40b1a8e9','Stuck check registration favored. All 45 scalar tails match the VISE v0.6.0 interpretation. Three calls follow a check on the same vehicle slot. Warp behavior unverified'],
 ['cc398f7355e68ee2','Lead and converse task favored. All 89 sites have a 16-cell block consistent with VISE v0.6.0 and 32 data updates. 54 speed updates have five float values. Field meanings unverified']
]);
function check(db,rows){
 const group=Object.groupBy(rows,x=>x.rva),sites=new Map(rows.map(x=>[x.program+'.'+x.site,x]));
 const names=new Map(db.prepare('SELECT id,name FROM program_names').all().map(x=>[x.id,x.name]));
 const raw=db.prepare(sql).all(),read=db.prepare('SELECT routine,rva,results FROM routine_calls WHERE program=? AND site=?');
 assert.equal(sites.size,961);assert.equal(raw.length,rows.length);
 for(const [rva,[n,p]] of Object.entries(expected)){
  assert.equal(group[rva].length,n);assert.equal(new Set(group[rva].map(x=>x.program)).size,p);
 }
 const titles=[];
 for(const [i,x] of rows.entries()){
  const {program:p,site:s,rva,routine:r}=x;
  assert.deepEqual(Object.values(raw[i]),[p,r,s,rva,...expected[rva].slice(2)]);
  if(x.input_site)assert.deepEqual(Object.values(read.get(p,x.input_site)),[r,x.input_rva,2]);
  if(x.control_site){
   const y=sites.get(p+'.'+x.control_site);
   assert(y.routine===r&&num(y.site)<num(s));
   assert((rva===event?[sphere]:rva===light?['4a8a6c0','4a80d50']:['4a80fb0']).includes(y.rva));
  }
  if(x.removal_site){
   const y=sites.get(p+'.'+x.removal_site);assert(y.rva===remove&&y.field===x.field&&y.receiver===x.receiver);
   assert(x.shared_type!==''||y.routine===r);
  }
  if(!target.has(rva))continue;
  const [hash,label]=target.get(rva);
  const model=p==='28497506'&&s==='00e529'?'model 7c95dc8f':'';
  if(model){
   assert.deepEqual([x.entity_key,x.placement_layouts,x.event_code,x.receiver,x.field,x.removal_site],['32782ce0','12','223','local_3','278','00e4b3']);
   assert.deepEqual(db.prepare("SELECT kind,model,count(*),count(distinct layout) FROM placements JOIN layout_pairs USING(layout) WHERE program=? AND entity=? GROUP BY kind,model").all(p,x.entity_key).map(Object.values),[['peds','7c95dc8f',60,12]]);
  }
  const title=[label+' '+hash+' provisional', (names.get(p)||'Unnamed script')+' '+p,'routine '+r+' / site '+s,
   x.pattern.replaceAll('_',' '),x.values?'values '+x.values:'',x.event_code?'event code '+x.event_code:'',
   x.input_site?'input '+x.input_rva+' at '+x.input_site:'',x.entity_key?'entity '+x.entity_key+' / '+x.placement_layouts+' linked layouts':'',model,
   x.control_site?'guard '+x.control_site:'',x.result?'result '+x.result+' '+(x.field||''):'',
   x.removal_site?'removal '+x.removal_site+' / '+(x.shared_type!==''?'shared type '+x.shared_type:'same routine'):'',
   'static evidence'].filter(Boolean).join(' / ');
  titles.push([p+'.'+s,title]);
 }
 const count=(r,f)=>group[r].filter(f).length;
 assert.deepEqual([count(event,x=>x.input_rva),count(event,x=>x.field),count(event,x=>x.removal_site),count(event,x=>x.shared_type),count(event,x=>x.control_site),count(event,x=>+x.placement_layouts)],[118,75,23,9,2,75]);
 assert.deepEqual([count(light,x=>x.pattern==='literal_flags'),count(light,x=>x.control_site),count(light,x=>x.entity_key)],[109,4,24]);
 assert.deepEqual([count(stuck,x=>x.control_site),count(stuck,x=>x.entity_key)],[3,12]);
 assert.deepEqual(['local_16','field_128','packed_20'].map(k=>count(lead,x=>x.pattern===k)),[75,12,2]);
 assert.equal(count(lead,x=>!x.values.includes('?')),64);
 for(const x of group[stuck])assert(/^[0-9.]+\|\d+\|[01]\|[01]\|[01]\|(?:0|1|-1)$/.test(x.values));
 for(const x of group[speeds])assert(x.values.split('|').length===5&&x.values.split('|').every(v=>v&&Number.isFinite(+v)));
 assert.equal(titles.length,401);
 return titles;
}
const hash=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
function verify(db,privateScan=false){
 const text=fs.readFileSync(output,'utf8').replaceAll('\r','');
 assert.equal(hash(text),'8b6cc429bb621d9d6e386ff83e82b5f3ebbc28e9e422f97e75a4aaba161dedce');
 const keys=fields.split(' '),rows=text.trimEnd().split('\n').slice(1).map(line=>Object.fromEntries(line.split(',').map((v,i)=>[keys[i],v])));
 assert.equal(csv(enrich(db,rows)),text);
 if(privateScan){vise();assert.equal(csv(enrich(db,scan(db)))===text,true)}
 const titles=check(db,rows);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='callpattern' ORDER BY ref").all().map(Object.values),titles);
 console.log('Verified 401 native call patterns and 560 comparison sites.');
 return notes;
}
if(require.main===module){
 const db=new DatabaseSync(local('events.sqlite'));
 vise();
 const rows=enrich(db,scan(db)),text=csv(rows),titles=check(db,rows);
 assert.equal(hash(text),'8b6cc429bb621d9d6e386ff83e82b5f3ebbc28e9e422f97e75a4aaba161dedce');
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='callpattern'");
 try{
  fs.writeFileSync(output,text.replaceAll('\n','\r\n'));
  const add=db.prepare("INSERT INTO catalog VALUES('callpattern',?,?)");for(const row of titles)add.run(...row);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
