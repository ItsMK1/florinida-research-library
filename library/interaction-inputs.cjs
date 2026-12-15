// Classify checks outside the earlier array and first-argument field sets.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 option_remaining_inputs:['Option-remaining-inputs.csv','program routine site form load_site operation offset owner_site owner local saved_copy input_rva'],
 option_input_branches:['Option-input-branches.csv','program site test_site selector value_site value_offset jump_site target lookup_site first_offset second_offset'],
 option_input_candidates:['Option-input-candidates.csv','program site field_offset setup_routine setup_site store_site action source_offset nearby_read']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
const sql="select a.* from interaction_tests a left join option_array_reads b using(program,site) left join option_field_reads c using(program,site) where b.site is null and c.site is null order by a.program,a.site";
function replay(calls){
 const sites=[],branches=[],near=new Map();
 for(const [id,cd] of Object.entries(Object.groupBy(calls,x=>x.program))){
  const raw=read('../Lab/bench/all-routines/script_code/'+id+'.txt');
  const idx=new Map(cd.map(x=>[x.site,x]));let a=[],routine;
  function flush(){
   if(!a.length)return;
   const byAddress=new Map(a.map((x,i)=>[parseInt(x.s,16),i]));
   const dst=x=>parseInt(x.t.split(' ')[1],16);
   for(const [i,y] of a.entries()){
    const c=idx.get(y.s);if(!c)continue;
    assert.equal(c.routine,routine);assert.equal(y.t,'native 0x4503000 args=1 results=1');
    const peek=a[i-1].op==='stloc.peek',j=i-(peek?2:1),z=a[j],prev=a[j-1];
    const off=x=>x?.t.match(/\+0x([0-9a-f]+)/)?.[1]||'';
    const slot=x=>x?.t.match(/^(?:ldloca?\.s |ldloc\.|stloc\.peek )(\d+)$/)?.[1]||'';
    const rva=z.t.match(/^native 0x(\w+) args=2 results=1$/)?.[1]||'';
    let form=z.op.startsWith('ldfld.u32')?'field':z.op==='ldptr.u32'?'pointer':z.op==='ldind.u32'?'indirect':rva?'lookup':z.op.startsWith('ldsfld')?'static':z.op.startsWith('ldarg')?'argument':z.op.startsWith('ldloc')?'local':'helper';
    if(form==='helper')assert.equal(z.op,'call');
    const owner=['field','pointer','indirect'].includes(form)?prev:null;
    const local=slot(owner||z);
    if(rva&&a[j-5]?.op.startsWith('jmp')&&dst(a[j-5])===parseInt(y.s,16)){
     assert.equal(a[j-8].op,'br.z32');assert.equal(byAddress.get(dst(a[j-8])),j-4);
     assert.equal(a[j-9].t,a[j-6].t);assert.equal(a[j-10].t,a[j-7].t);
     assert.equal(a[j-4].t,a[j-7].t);assert.equal(a[j-2].t,a[j-7].t);
     assert.deepEqual([j-6,j-3,j-1].map(k=>a[k].op),['ldptr.u32','ldptr.u32','ldptr.u32']);
     branches.push([id,y.s,a[j-8].s,slot(a[j-7]),a[j-6].s,off(a[j-6]),a[j-5].s,a[j-4].s,z.s,off(a[j-3]),off(a[j-1])]);
     form='alternate';
    }
    const text=x=>x?.t.replaceAll(',',' ')||'';
    sites.push([id,routine,y.s,form,z.s,text(z),off(z),owner?.s||'',text(owner),local,peek?a[i-1].s:'',rva]);
    if(form==='field'&&local!==''){
     const seen=[];
     for(let t=i+1;t<a.length&&t<=i+24;t++){
      const multi=a[t].t.match(/^stloc\.n (\d+) count=(\d+)/);
      if(multi&&+local>=+multi[1]&&+local<+multi[1]+(+multi[2]))break;
      if(/^stloc/.test(a[t].op)&&a[t].t.match(/(?: |\.)(\d+)$/)?.[1]===local)break;
      if(/^ldloc(?:\.s |\.)/.test(a[t].t)&&slot(a[t])===local&&a[t+1]?.op.startsWith('ldfld.u32'))seen.push([off(a[t+1]),a[t+1].s]);
     }
     near.set(id+'.'+y.s,seen);
    }
    idx.delete(y.s);
   }
  }
  for(const x of raw.matchAll(/^function 0x([0-9a-f]+)|^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)){
   if(x[1]){if(a.some(y=>idx.has(y.s)))flush();a=[];routine=x[1];continue}
   const t=x[4].slice(32).trim();a.push({s:x[2],t,op:t.split(' ')[0]});
  }
  if(idx.size)flush();assert.equal(idx.size,0);
 }
 return [sites,branches,near];
}
function derive(db,privateScan){
 const q=s=>db.prepare(s).all(),load=t=>read(tables[t][0]).trim().split('\n').slice(1).map(l=>l.split(','));
 const calls=q(sql);
 assert.equal(q("select count(*) n from interaction_tests t join routine_calls r using(program,site,routine) where r.rva='4503000' and r.argc=1 and r.results=1")[0].n,1923);
 assert.equal(q("select count(*) n from (select program,site from option_array_reads union select program,site from option_field_reads)")[0].n,1563);
 const [sites,branches,near]=privateScan?replay(calls):[load('option_remaining_inputs'),load('option_input_branches'),null];
 const cached=privateScan?null:new Map(load('option_input_candidates').map(x=>[x[0]+'.'+x[1]+'.'+x[4],x[8]]));
 assert.deepEqual([calls.length,sites.length,branches.length],[360,360,2]);
 const names=new Map(q("select id,name from program_names").map(x=>[x.id,x.name]));
 const prior=new Map(q("select * from interaction_calls").map(x=>[x.program+'.'+x.site,x]));
 const writes=Object.groupBy(q("select * from option_field_writes order by program,site"),x=>x.program+'.'+x.field_offset);
 const alternatives=new Map(branches.map(x=>[x[0]+'.'+x[1],x]));
 const links=[],cards=[],catalog=[];
 for(const [i,row] of sites.entries()){
  const [p,r,s,f,l,op,off,os,owner,local,peek,rva]=row,ref=p+'.'+s;
  const c=calls[i],name=names.get(p)||'',tags=[f],branch=alternatives.get(ref),pairs=[];
  assert(c.program===p&&c.site===s&&c.routine===r&&l<s);
  assert.equal(f==='alternate',!!branch);
  if(branch){
   const [,,test,slot,value,vo,jump,to,lookup,first,second]=branch;
   assert(test<value&&value<jump&&jump<to&&to<lookup&&lookup===l);
   assert.deepEqual([slot,vo,first,second,rva],['7','c','4','8','4500f10']);
  }
  if(peek){assert(l<peek&&peek<s);tags.push('copy')}
  if(!name)tags.push('unnamed');
  const existing=rva?prior.get(p+'.'+l):null;
  if(rva){
   assert(existing.rva===rva&&existing.routine===r);
   assert.equal(existing.query_site,branch?'':s);
  }
  if(f==='field'){
   assert(os<l&&off&&op.endsWith('+0x'+off));
   for(const w of writes[p+'.'+off]||[]){
    const nearRead=privateScan?near.get(ref)?.find(x=>x[0]===w.source_offset)?.[1]||'':cached.get(ref+'.'+w.site);
    if(nearRead)assert(local!==''&&nearRead>s);
    const link=[p,s,off,w.routine,w.site,w.store_site,w.action,w.source_offset,nearRead];
    links.push(link);pairs.push(link);
   }
  }
  if(pairs.length)tags.push('candidate');
  if(pairs.some(x=>x[8]))tags.push('nearby');
  cards.push([ref,name||p,row,branch||null,tags,pairs,existing?[existing.kind,existing.input_id]:null,[c.branch,c.nonzero_entry,c.zero_entry]]);
  catalog.push([ref,[name,r,'bf3072e0cffae89e',...tags,op,owner,existing?.input_id,...pairs.map(x=>x[6])].filter(Boolean).join(' ')]);
 }
 assert.equal(links.length,32);
 const data={option_remaining_inputs:sites,option_input_branches:branches,option_input_candidates:links};
 return {data,catalog,cards,js:'window.optionInputs='+JSON.stringify(cards)+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#eb70469c.03cfe4'},window={};
 new Function('window','location','document',js+'\n'+read('Interaction-inputs.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('86466347')&&details().includes('03d001')&&details().includes('Interaction-checks.html#eb70469c.03cfe4'));
 els.second.onclick();assert(details().includes('03133c')&&details().includes('03134e')&&details().includes('031356'));
 els.third.onclick();assert(details().includes('476efece')&&details().includes('3acd3e'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',360],['candidate',32],['nearby',18],['field',207],['pointer',39],['indirect',37],['helper',7],['local',8],['argument',6],['static',7],['alternate',2],['lookup',47],['copy',50]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='eb70469c 86466347';els.q.oninput();assert(details().includes('03cfe4'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 option_remaining_inputs:'55f03e4664863b22f151dc18f1c7460e7e375fcc1a5931431b77210f9d9078bf',
 option_input_branches:'96beac6bd5cbd3de43b7eb8f09196d9c7826a5623baec614e2b717195556953e',
 option_input_candidates:'738324f64208ebec57f6e640cf179839c49052bd3cd6fb299d459a9b2d2a04d3'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='optioninput' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Option-input-data.js')===out.js);browser(out.js);
 console.log('Verified 360 interaction inputs, two alternate paths and 32 matching writes.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='optioninput'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Interaction inputs. See Interaction-inputs.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({option_remaining_inputs:'program,site',option_input_branches:'program,site',option_input_candidates:'program,site,setup_site'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('optioninput',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Option-input-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
