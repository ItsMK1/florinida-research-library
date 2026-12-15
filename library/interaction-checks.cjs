// Read-only script evidence. Private SixNG listings are needed only for local replay.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const addr=x=>parseInt(x,16),hex=n=>n.toString(16).padStart(8,'0');
const focus='4503000',roles={'45058c0':'modifier','4505870':'group_modifier','4502490':'action','4505820':'action','44fd040':'action','44ffd20':'action','4505f60':'action'};
const selected=[focus,...Object.keys(roles)],follow=new RegExp('native 0x('+selected.join('|')+') ');
const group=Object.groupBy,unique=x=>[...new Set(x)].sort();
function checkNative(x){
 const b=Buffer.from(x.raw,'hex');
 assert.equal(x.op,'08b');assert.equal(b.length,6);
 assert.equal(x.t,'native 0x'+b.readUInt32LE().toString(16)+' args='+b[4]+' results='+b[5]);
}
function scalar(x){
 if(x?.op!=='02e')return '';
 const b=Buffer.from(x.raw,'hex');assert.equal(b.length,4);
 const n=b.readUInt32LE();assert.equal(x.t,'const.u32 0x'+n.toString(16));return hex(n);
}
const variable=t=>/^ld(?:loc|arg)(?:\.s |\.)(\d+)$/.test(t);
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x.op===b[i].op&&x.raw===b[i].raw&&x.t===b[i].t);
function shape(a,b){
 const t=a.map(x=>x.t),root=t[0],n=t.length;
 if(n===1&&/^stloc\.peek \d+$/.test(root)&&b[0]?.t.match(/^ldloc(?:\.s |\.)(\d+)$/)?.[1]===root.split(' ')[1])return 'saved';
 if(!same(a,b)||!(variable(root)||/^(ldloca\.|ldsfld\.|ldfld\.this\.)/.test(root)))return '';
 if(n===1)return 'load';
 if(t.slice(1).every(x=>/^(ldfld\.|ldptr\.|ldind\.)/.test(x)))return 'field';
 if(n>=3&&t.at(-1)==='ldelem.u32'&&/^(ldarg\.|ldloc\.|const\.)/.test(t.at(-2))&&t.slice(1,-2).every(x=>x.startsWith('ldfld.')))return 'index';
 return '';
}
function secondArg(steps,n){
 if(n===1&&steps.length===0)return ['none','',''];
 if(n!==2)return;
 const t=steps.map(x=>x.t);
 if(t.length===1){
  const key=scalar(steps[0]);if(key)return ['literal',key,''];
  if(/^const\.(?:u8 0x\w+|\d+)$/.test(t[0]))return ['small_constant',t[0].slice(6).replace('u8 ',''),''];
  if(variable(t[0]))return ['variable','',''];
 }
 if(t.length===2&&variable(t[0])&&/^ldfld\.u32/.test(t[1]))return ['field','',''];
 if(t.length===3&&variable(t[0])&&t[2]==='newobj.eng'){
  const fn=t[1].match(/^ldftn 0x(\w+)$/);
  if(fn)return ['callback',fn[1],steps[1].s];
  const virtual=t[1].match(/^ldvirtftn type=0x(\w+) slot=(\d+)$/);
  if(virtual)return ['virtual',addr(virtual[1])+'.'+virtual[2],steps[1].s];
 }
}
function arm(a,i,k,side,partial,other){
 // Try both sides with the same limit. Never skip a branch or a call.
 const tail=a.slice(k,k+15),end=tail.findIndex(x=>x.rva);
 if(end<1)return;
 const call=tail[end];checkNative(call);
 for(let n=Math.min(i,8,end);n>0;n--){
  const before=a.slice(i-n,i),after=tail.slice(0,n),mode=shape(before,after);
  if(!mode)continue;
  const second=secondArg(tail.slice(n,end),call.argc);if(!second)continue;
  let removal='',reset='',last=end;
  // Look for a third read and a standalone removal immediately after a two-argument call.
  if(call.argc===2&&same(after,a.slice(k+end+1,k+end+1+n))&&a[k+end+n+1]?.rva==='450a950'){
   last=end+n+1;checkNative(a[k+last]);removal=a[k+last].s;
  }
  if(removal||call.rva==='450a950'){
   const root=after[0].t,offset=after.at(-1).t.match(/^ldfld\.(?:this\.)?u32(?:\.w)? \+0x(\w+)$/)?.[1];
   const [v,z,store]=a.slice(k+last+1,k+last+4);
   if(offset&&z?.t==='const.0'&&store?.t.match(/^stfld\.u32(?:\.w)? \+0x(\w+)$/)?.[1]===offset&&
    ((n===1&&root.startsWith('ldfld.this.')&&v.t==='ldarg.0')||(n===2&&variable(root)&&v.t===root))){
    reset=store.s;last+=3;
   }
  }
  const join=a.slice(i-n+1,i+2).some(x=>x.enter)||a.slice(k+1,k+last+1).some(x=>x.enter);
  const pattern=after.map(x=>x.t.split(' ')[0]).join(' '),offset=after.at(-1).t.match(/\+0x(\w+)$/)?.[1]||'';
  // The opposite successor can fall directly through to this one.
  const shared=other<k&&!a.slice(other,k).some(x=>/^(?:jmp|br\.|ret|throw|leave|switch)/.test(x.t));
  return [side,before[0].s,a[k].s,mode,pattern,offset,call.s,call.rva,String(call.argc),String(call.results),...second,removal,reset,shared?'yes':'no',join?'join':partial?'partial':'listed'];
 }
}
function scan(db){
 const checks=[],edges=[],inputs=[];
 const programs=db.prepare("SELECT DISTINCT program FROM routine_calls WHERE rva IN ("+selected.map(x=>"'"+x+"'").join(',')+") ORDER BY program").all();
 for(const {program:p} of programs){
  const text=read('../Lab/bench/all-routines/script_code/'+p+'.txt');
  for(const body of text.split(/^function 0x/m).slice(1)){
   if(!follow.test(body))continue;
   const fn=body.match(/^\w+/)[0],targets=new Set(),partial=body.includes('...]');
   for(const m of body.matchAll(/(?:br\.\S+|jmp(?:\.s)?) 0x([0-9a-f]+)|switch count=\d+ table=data\+0x\w+ \[([^\]]*)\]/g)){
    if(m[1])targets.add(addr(m[1]));else for(const x of m[2].matchAll(/0x(\w+)/g))targets.add(addr(x[1]));
   }
   const a=[],indices=new Map();
   for(const m of body.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\n]*)/gm)){
    const s=m[1],t=m[3].slice(32).trim(),raw=m[3].slice(0,32).trim(),c=t.match(/^native 0x(\w+) args=(\d+) results=(\d+)$/);
    indices.set(addr(s),a.length);
    a.push({s,t,op:m[2],raw,rva:c?.[1],argc:+c?.[2],results:+c?.[3],enter:targets.has(addr(s))});
   }
   for(let i=0;i<a.length;i++){
    const x=a[i];if(!selected.includes(x.rva))continue;
    checkNative(x);
    const key=[p,fn,x.s];
    if(x.rva!==focus){
     const literal=scalar(a[i-1]);
     if(literal)assert.equal(addr(x.s),addr(a[i-1].s)+6);
     inputs.push([...key,x.rva,literal?a[i-1].s:'',literal,x.enter?'join':partial?'partial':'listed']);continue;
    }
    const op=a[i+1],br=op?.t.match(/^br\.(nz|z)32 0x(\w+)$/);
    if(!br){checks.push([...key,'none','','','',partial?'partial':'listed']);continue}
    const b=Buffer.from(op.raw,'hex'),jump=addr(br[2]),j=indices.get(jump);
    assert.equal(addr(op.s),addr(x.s)+8);
    assert.equal(addr(op.s)+2+b.readIntLE(0,b.length),jump);
    assert.equal(addr(a[i+2].s),addr(op.s)+2+b.length);
    assert.equal({'09f':'z','0a0':'z','0a2':'nz','0a3':'nz'}[op.op],br[1]);
    assert(Number.isInteger(j));
    const nz=br[1]==='nz'?j:i+2,z=br[1]==='z'?j:i+2;
    checks.push([...key,br[1],op.s,a[nz].s,a[z].s,op.enter?'join':partial?'partial':'listed']);
    for(const [side,k] of [['nonzero',nz],['zero',z]]){
     const row=arm(a,i,k,side,partial,k===nz?z:nz);if(row)edges.push([...key,...row]);
    }
   }
  }
 }
 return {checks,edges,inputs};
}

const tables={
 interaction_tests:['Interaction-tests.csv','program routine site branch branch_site nonzero_entry zero_entry flow'],
 interaction_paths:['Interaction-paths.csv','program routine site side load_site entry mode repeated_load offset next_site next_rva args results second value pointer_site removal_site reset_site shared flow earlier'],
 interaction_arguments:['Interaction-arguments.csv','program routine site rva literal_site input_id flow kind text_keys'],
 interaction_pairs:['Interaction-pairs.csv','program site unregister_site registration_site target offset producer_site action']
};
const csv=(t,v)=>[tables[t][1].split(' '),...v].map(r=>{
 assert.equal(r.length,tables[t][1].split(' ').length);assert(r.every(x=>typeof x==='string'&&!/[,"\r\n]/.test(x)));return r.join(',');
}).join('\n')+'\n';
const index=r=>r[0]+'.'+r[2];
function derive(db,{checks,edges,inputs}){
 const q=sql=>db.prepare(sql).all();
 const baseline=read('Native-branch-sites.csv').trim();
 assert.equal(sha(baseline),'c45e54929d2aec2ce4687cc44f46046746a795de6d82202f2b20ad564eb0f206');
 const prior=new Map(baseline.split('\n').slice(1).map(s=>s.split(',')).map(r=>[index(r),r]));
 const keys=q('SELECT kind,input_id FROM interaction_keys'),types=Object.fromEntries(keys.map(r=>[r.input_id,r.kind]));
 assert.equal(Object.keys(types).length,keys.length);
 const texts=group(q("SELECT from_id,to_id FROM interaction_edges WHERE from_kind='action' AND to_kind='text_key' ORDER BY to_id"),x=>x.from_id);
 const cb=q('SELECT * FROM callback_sites ORDER BY program,site'),bindings=new Map(cb.map(x=>[x.program+'.'+x.site,x]));
 const registration=group(cb.filter(x=>x.rva==='4504ea0'&&x.target),x=>x.program+'.'+x.target);
 const mods=new Map(q("SELECT program,site,input_id FROM interaction_calls WHERE rva='44fbf70'").map(r=>[r.program+'.'+r.site,r.input_id]));
 const names=Object.fromEntries(q("SELECT id,name FROM program_names").map(r=>[r.id,r.name]));
 const handlers=unique([...selected,...edges.map(r=>r[10]),'450a950','4504ea0']);assert(handlers.every(x=>/^[a-f0-9]{7}$/.test(x)));
 const list=handlers.map(x=>"'"+x+"'").join(',');
 const labels=Object.fromEntries(q('SELECT n.rva,n.hash,r.label,r.status,n.name FROM natives n LEFT JOIN native_label_review r USING(rva) WHERE n.rva IN ('+list+')').map(x=>[x.rva,[x.hash,x.label||x.name,x.status||'source']]));
 assert.deepEqual(labels[focus],['bf3072e0cffae89e','PLAYER::IS_PLAYER_CONTROL_ON','review']);
 const calls=new Map(q('SELECT * FROM routine_calls WHERE rva IN ('+list+')').map(r=>[r.program+'.'+r.site,r]));
 const native=(p,fn,s,v,args,ret)=>{
  const x=calls.get(p+'.'+s);assert(x&&x.routine===fn&&x.rva===v&&x.argc===+args&&x.results===+ret,p+'.'+s);
 };
 const tests=new Map(checks.map(x=>[index(x),x])),paths=[],pairs=[],args=[],sites={},catalog=[];
 assert.equal(tests.size,1923);assert.equal(checks.length,tests.size);
 for(const r of checks){
  const [p,fn,s,b,at,nz,z,flow]=r;native(p,fn,s,focus,1,1);
  assert.deepEqual(prior.get(index(r)).slice(0,4),r.slice(0,4));
  if(b==='none')assert(!at&&!nz&&!z);else assert(addr(at)===addr(s)+8&&nz&&z);
 }
 assert.equal(checks.filter(r=>r[3]==='none').length,9);
 const recorded=new Set();
 for(const r of edges){
  const [p,fn,s,side,load,entry,mode,pattern,offset,ns,v,n,ret,second,val,ptr,rem,reset,shared,flow]=r;
  const ref=index(r),test=tests.get(ref);assert(test&&test[1]===fn);
  assert(side==='nonzero'||side==='zero');assert(!recorded.has(ref+'.'+side));recorded.add(ref+'.'+side);
  assert.equal(entry,test[side==='nonzero'?5:6]);assert(addr(load)<addr(s)&&addr(entry)<addr(ns));
  assert(['join','partial','listed'].includes(flow));assert.equal(second==='none',n==='1');
  native(p,fn,ns,v,n,ret);
  if(rem){assert(addr(rem)>addr(ns));native(p,fn,rem,'450a950',1,0)}
  if(reset)assert((rem||v==='450a950')&&addr(reset)>addr(rem||ns)&&offset);
  if(second==='callback'){
   const b=bindings.get(p+'.'+ns);assert(b&&b.binding==='inline');
   assert.deepEqual([b.routine,b.rva,b.pointer_site,b.target],[fn,v,ptr,val]);
   if(v==='450a7d0'&&b.field_offset){
    assert.equal(offset,b.field_offset);
    for(const other of registration[p+'.'+val]||[]){
     if(other.field_offset!==offset)continue;
     if(other.input_id)assert.equal(types[other.input_id],'action');
     pairs.push([p,s,ns,other.site,val,offset,other.producer_site,other.input_id]);
    }
   }
  }
  if(second==='literal'){
   assert.equal(types[val],'modifier');
   if(v==='44fbf70')assert.equal(mods.get(p+'.'+ns),val);
   if(v==='45058c0')assert(inputs.some(x=>x[0]===p&&x[2]===ns&&x[5]===val));
  }
  const k=side==='nonzero'?4:7,old=prior.get(ref);
  if(old[k])assert.deepEqual(old.slice(k+1,k+3),[ns,v]);
  paths.push([...r,old[k]||'']);
 }
 for(const [ref,r] of prior)for(const [k,side] of [[4,'nonzero'],[7,'zero']])if(r[k])assert(recorded.has(ref+'.'+side));
 for(const r of inputs){
  const [p,fn,s,v,at,id,flow]=r;
  native(p,fn,s,v,['45058c0','4505870','4505820'].includes(v)?2:1,v==='44ffd20'?1:0);
  if(id){assert.equal(addr(s),addr(at)+6);assert.equal(types[id],roles[v]);assert.notEqual(flow,'join')}
  args.push([...r,types[id]||'',(texts[id]||[]).map(x=>x.to_id).join(' ')]);
 }
 const all=[...calls.values()].filter(x=>selected.includes(x.rva)).map(x=>x.program+'.'+x.site).sort();
 assert.deepEqual([...checks,...inputs].map(index).sort(),all);
 const bySite=group(paths,index),byTest=group(pairs,x=>x[0]+'.'+x[1]);
 const downstream=Object.fromEntries(paths.filter(x=>x[10]==='45058c0').map(x=>[x[0]+'.'+x[9],index(x)]));
 for(const r of checks){
  const [p,fn,s,b]=r,ref=index(r),program=names[p]||'Unnamed script',rows=bySite[ref]||[],linked=byTest[ref]||[];
  const desc=[program,fn,'interaction check',b==='none'?'no immediate test':rows.length?'':'no repeated load'];
  for(const x of rows)desc.push(x[3]+(x[20]?' prior ':' additional ')+x[10],x[13]==='none'?'':x[13],x[14],x[16]?'removal':'',x[17]?'reset':'',x[19]==='join'?'join':'');
  if(linked.length)desc.push('paired callback',...unique(linked.map(x=>x[7])));
  catalog.push([ref,desc.filter(Boolean).join(' / ')]);
  sites[ref]=[program,r,rows,linked,''];
 }
 for(const r of args){
  const [p,fn,s,v,at,id,flow,kind,text]=r,ref=index(r),program=names[p]||'Unnamed script',source=downstream[ref]||'';
  const desc=[program,fn,v,id?kind+' '+id:'no direct key',text,source?'after disputed check':''].filter(Boolean).join(' / ');
  catalog.push([ref,desc]);sites[ref]=[program,r,[],[],source];
 }
 const fresh=paths.filter(x=>!x[20]&&x[3]==='nonzero');
 assert.equal(paths.length,1378);assert.equal(paths.filter(x=>x[3]==='zero').length,7);
 assert.deepEqual([fresh.length,fresh.filter(x=>x[11]==='2').length,...['listed','partial','join'].map(k=>fresh.filter(x=>x[19]===k).length)],[187,171,180,3,4]);
 assert.equal(paths.filter(x=>x[16]).length,88);assert.equal(paths.filter(x=>x[17]).length,113);
 assert.equal(paths.filter(x=>x[13]==='callback').length,92);
 assert.equal(pairs.length,29);assert.equal(unique(pairs.map(r=>r[0]+'.'+r[1])).length,27);
 assert.equal(unique(pairs.filter(r=>r[7]).map(r=>r[0]+'.'+r[1])).length,17);
 assert.equal(args.length,425);assert.equal(args.filter(x=>x[5]).length,419);
 assert.equal(unique(args.filter(x=>x[5]).map(x=>x[5])).length,72);
 assert.equal(Object.keys(sites).length,2348);
 return {tables:{interaction_tests:checks,interaction_paths:paths,interaction_arguments:args,interaction_pairs:pairs},catalog,
  js:'const interactionEvidence='+JSON.stringify({sites,labels}).replace(/</g,'\\u003c')+';\n'};
}

function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#074c5c69.10170b'},window={};
 new Function('window','location','document',js+'\n'+read('Interaction-checks.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('storyhubs')&&details().includes('101737')&&details().includes('101743'));
 els.pair.onclick();assert(details().includes('fa7cd27f')&&details().includes('22de90'));
 els.shared.onclick();assert(details().includes('Shared continuation')&&details().includes('0c74df'));
 els.mod.onclick();assert(els.total.textContent.endsWith(' of 264'));els.anonymous.onclick();assert(els.total.textContent.endsWith(' of 2')&&details().includes('4aa41c5d'));
 els.extra.onclick();assert(els.total.textContent.endsWith(' of 187'));els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 els.clear.onclick();assert(els.total.textContent.endsWith(' of 2,348'));
 els.filter.value='unnamed';els.filter.onchange();assert.equal(els.total.textContent,'No results');assert.equal(els.info.children.length,0);
 for(const [f,n] of [['checks','1,923'],['zero',7],['both',5],['reset',113],['callback',92],['paired',27],['join',12],['none',550],['args',425],['missing',6]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.q.value='nothing_matches_this_record';els.q.oninput();assert.equal(els.info.children.length,0);
 location.hash='#0e8e47d1.08edf6';window.onhashchange();assert(details().includes('#0e8e47d1.08ee0f'));
 location.hash='#0e8e47d1.08ee0f';window.onhashchange();assert(details().includes('#0e8e47d1.08edf6')&&details().includes('22bf81f1'));
}
const pins={interaction_tests:'8ddb75eeed0eaa34a611f46389bc8e7bcb386417d64a95e7d1211fa46d446d79',
 interaction_paths:'b65db99d06ba5dc12d18835dcfa7c07b2d007aef1e7d653266f8518ea37c5477',
 interaction_arguments:'521d94121cd862098af34b17092aa5b3b1f9751ffbef54ed24cd0c7fd6edc047',
 interaction_pairs:'fd2262a2567fb39e0b9408426d8a88ae11211efb5973713e28d927e7725e1fe7'};
function verify(db,privateScan=false){
 const data=Object.fromEntries(Object.keys(tables).map(t=>[t,db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values)]));
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 const raw={checks:data.interaction_tests,edges:data.interaction_paths.map(r=>r.slice(0,20)),inputs:data.interaction_arguments.map(r=>r.slice(0,7))};
 if(privateScan)assert.deepEqual(scan(db),raw);
 const out=derive(db,raw);assert.deepEqual(data,out.tables);
 for(const [t,rows] of Object.entries(data))assert(read(tables[t][0])===csv(t,rows),t);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='interactioncheck' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Interaction-evidence.js')===out.js);browser(out.js);
 console.log('Verified 1923 interaction checks, 1378 branch matches, 425 related calls and 29 callback pairs.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,scan(db));
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,out.tables[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='interactioncheck'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of out.tables[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,out.tables[t].length,'Interaction check research. See Interaction-checks.md.');
   fs.writeFileSync(file(name),csv(t,out.tables[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS interaction_test_key ON interaction_tests(program,site);CREATE UNIQUE INDEX IF NOT EXISTS interaction_path_key ON interaction_paths(program,site,side);CREATE UNIQUE INDEX IF NOT EXISTS interaction_arg_key ON interaction_arguments(program,site)');
  const add=db.prepare("INSERT INTO catalog VALUES('interactioncheck',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Interaction-evidence.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
