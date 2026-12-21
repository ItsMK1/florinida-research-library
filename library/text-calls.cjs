// Compare text table and row identifiers at selected native calls.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 text_call_inputs:['Text-call-inputs.csv','program routine site rva literal_site key form owner_slot prior_site'],
 text_call_matches:['Text-call-matches.csv','program site class_name table_matches row_matches'],
 text_call_links:['Text-call-links.csv','program file_hash table_calls row_calls key_count']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
const targets=['44cb470','44cb300','44cb350','44bdbe0','44cb410','44cb3b0','4507870','45074b0','45073a0','3e91340','44bc690'];
const sql="select * from routine_calls where rva in ("+targets.map(v=>"'"+v+"'").join(',')+") order by program,site";
const blockIds=new Set(targets.slice(0,6));
function local(op,kind){
 const m=op?.match(/^(ldloc|stloc)(?:\.s |\.)(\d+)$/);
 return m&&m[1]===kind?+m[2]:-1;
}
// Match a one-slot construction with no unrelated opcode between the literal and store.
function literal(pre,rva){
 const i=pre.lastIndexOf('initobj.stk slots=1 args=2');
 const key=pre[i-1]?.match(/^const\.u32 0x([a-f0-9]+)$/)?.[1];
 if(!key)return '';
 let form='direct';const tail=pre.slice(i+1);
 if(tail[0]!=='stptr.u32 +0x0'){
  const [a,b,c]=tail.splice(0,3),src=local(a,'stloc'),dst=local(b,'stloc');
  if(src<0)return '';
  if(/^stloc\.peek \d+$/.test(b)){
   form='peek';if(local(c,'ldloc')!==src||+b.split(' ')[1]===src)return '';
  }else if(dst<0||src!==dst+1||c!=='ldloc.vec '+dst+' count=2')return '';else form='vector';
 }
 if(tail.shift()!=='stptr.u32 +0x0')return '';
 if(rva==='44cb410'){
  if(tail.length!==2||!/^ldptr\.this\.u64 \+0x\w+$/.test(tail[0])||!tail[1].startsWith('const.f32 '))return '';
 }else if(tail.length)return '';
 return [key.padStart(8,'0'),form,i-1];
}
function replay(calls){
 const result=[];
 for(const [p,items] of Map.groupBy(calls,r=>r.program)){
  const want=new Map(items.map(x=>[x.site,x]));
  const raw=read('../Lab/bench/all-routines/script_code/'+p+'.txt');let a=[],routine,previous;
  for(const m of raw.matchAll(/^function 0x([0-9a-f]+)|^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)){
   if(m[1]){routine=m[1];a=[];continue}
   const site=m[2],t=m[4].slice(32).trim(),c=want.get(site);
   if(c){
    assert.equal(c.routine,routine);assert.equal(t,'native 0x'+c.rva+' args='+c.argc+' results='+c.results);
    const [key,form,index]=literal(a.map(x=>x.t),c.rva)||['','untraced',-1];
    const slot=c.argc===2&&index>=1?local(a[index-1].t,'ldloc'):-1;
    const paired=slot>=0&&previous&&previous.slot===slot&&previous.rva==='45074b0'&&c.rva==='45073a0'&&a[index-2]?.site===previous.site;
    result.push([p,routine,site,c.rva,a[index]?.site||'',key,form,slot>=0?String(slot):'',paired?previous.site:'']);
    previous={slot,rva:c.rva,site};
    want.delete(site);
   }
   if(a.length>=18)a.shift();
   a.push({site,t});
  }
  assert.equal(want.size,0);
 }
 return result;
}
function derive(db,privateScan=false){
 const q=s=>db.prepare(s).all(),load=t=>read(tables[t][0]).trim().split('\n').slice(1).map(l=>l.split(','));
 const calls=q(sql),inputs=privateScan?replay(calls):load('text_call_inputs');
 assert.equal(calls.length,6580);assert.equal(inputs.length,calls.length);
 const names=new Map(q("select id,name from program_names").map(x=>[x.id,x.name]));
 const handlers=new Map(q("select * from native_label_review").map(x=>[x.rva,x]));
 const old=new Map(read('Native-signature-sites.csv').trim().split('\n').slice(1).map(l=>l.split(',')).filter(x=>x[3]==='44cb470').map(x=>[x[0]+'.'+x[2],x[4]]));
 const sources=q("select file_hash,coalesce(nullif(name,''),candidate||' (candidate)','') name,table_id from text_key_sources left join (select file_hash,table_id,candidate from language_names union all select distinct hash,stored_joaat,name from file_name_evidence where kind='zldbmt') using(file_hash,table_id)"),byKey=new Map(sources.map(x=>[x.table_id,x])),byHash=new Map(sources.map(x=>[x.file_hash,x]));
 const files=Object.groupBy(q('select * from text_key_files order by label,file_hash'),x=>x.label);
 const sites=new Map(q('select * from text_key_sites').map(x=>[x.program+'.'+x.site,x]));
 const linked=new Map(),prior=new Map(),matches=[],catalog=[],cards=[];
 function link(p,h){
  const id=p+'.'+h;
  if(!linked.has(id))linked.set(id,{p,h,blocks:[],rows:[],keys:new Set()});
  return linked.get(id);
 }
 for(const [i,row] of inputs.entries()){
  const [p,r,s,v,l,k,form,slot,prev]=row,c=calls[i],n=handlers.get(v),ref=p+'.'+s,isBlock=blockIds.has(v);
  assert(c.program===p&&c.site===s&&c.routine===r&&c.rva===v&&n.args===c.argc&&n.results===c.results);
  if(v==='44cb470')assert.equal(k,old.get(ref));
  if(prev){
   const other=prior.get(p+'.'+prev);
   assert(v==='45073a0'&&slot&&other[1]===r&&other[3]==='45074b0'&&other[7]===slot&&prev<l&&other[5]===k);
  }
  prior.set(ref,row);
  const tab=byKey.get(k),refs=files[k]||[];
  assert.equal(!k,form==='untraced');assert.equal(!l,!k);
  if(k)assert(l<s&&/^[a-f0-9]{8}$/.test(k));
  if(refs.length){const x=sites.get(p+'.'+l);assert(x?.label===k&&x.routine===r&&x.next_op==='initobj.stk')}
  const type=!k?'untraced':tab&&refs.length?'both':tab?'table':refs.length?'row':'neither';
  matches.push([p,s,type,tab?'1':'0',String(refs.length)]);
  if(isBlock&&tab)link(p,tab.file_hash).blocks.push(s);
  if(!isBlock)for(const x of refs)link(p,x.file_hash).rows.push(s);
 }
 for(const x of sites.values())for(const f of files[x.label]||[])linked.get(x.program+'.'+f.file_hash)?.keys.add(x.label);
 const links=[...linked.values()].map(x=>[x.p,x.h,String(x.blocks.length),String(x.rows.length),String(x.keys.size)]).sort((a,b)=>a.join(' ')<b.join(' ')?-1:1);
 for(const [i,row] of inputs.entries()){
  const [p,r,s,v,l,k,form,slot,prev]=row,n=handlers.get(v),ref=p+'.'+s,isBlock=blockIds.has(v);
  const tags=[...new Set([isBlock?'block':'label',form,matches[i][2]])],name=names.get(p)||'';
  if(!name)tags.push('unnamed');
  if(prev)tags.push('paired');
  const refs=files[k]||[],tab=byKey.get(k);
  const sources=[];
  for(const [kind,x] of [...(tab?[['table',tab]]:[]),...refs.map(f=>['row',byHash.get(f.file_hash)])]){
   const t=linked.get(p+'.'+x.file_hash);
   const same=(kind==='table')===isBlock;
   if(same&&t.blocks.length&&t.keys.size&&!tags.includes('shared'))tags.push('shared');
   sources.push([kind,x.file_hash,x.table_id,x.name||'',t?.blocks.length||0,t?.rows.length||0,t?.keys.size||0,t?.blocks[0]||'',t?.rows[0]||'',t?.keys.values().next().value||'']);
  }
  cards.push([ref,name||p,row,[n.hash,n.label,n.status,n.args,n.results],tags,sources]);
  catalog.push([ref,[name,n.hash,n.label,v,...tags,l,k,prev,...sources.map(x=>x[3]||x[1])].filter(Boolean).join(' ')]);
 }
 assert.equal(new Set(inputs.map(r=>r[0])).size,490);
 assert.equal(links.length,697);
 assert.equal(links.filter(x=>+x[2]&&+x[4]).length,48);
 assert.equal(links.filter(x=>+x[2]&&+x[3]).length,13);
 assert.equal(cards.filter(c=>c[4].includes('paired')).length,21);
 const data={text_call_inputs:inputs,text_call_matches:matches,text_call_links:links};
 return {data,cards,catalog,js:'window.textCalls='+JSON.stringify(cards)+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#e15a8196.000342'},window={};
 new Function('window','location','document',js+'\n'+read('Text-calls.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('discoscs3')&&details().includes('Text-keys.html#e39c7f14')&&details().includes('#e15a8196.001a6e'));
 els.second.onclick();assert(details().includes('Same key and local 1')&&details().includes('#28497506.004922')&&details().includes('5524a1b5'));
 els.third.onclick();assert(details().includes('ban_final')&&details().includes('global')&&details().includes('MATCHES A TABLE ID AND A ROW KEY'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',6580],['unnamed',38],['paired',21],['block',668],['label',5912],['table',331],['both',33],['row',4003],['neither',42],['shared',147],['untraced',2171]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='97b68a88 0030a6';els.q.oninput();assert(details().includes('24e4b541'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 text_call_inputs:'c3b925fd5f4b0029be3887b0ad9a2b636f8d3b73d89b506221b64dddc9d88585',
 text_call_matches:'8fa835e5c41ea6390ca421be1d33923a7c475fd1ed47cc2aac6dd0e752896806',
 text_call_links:'928f774893dca37d07c26f80a1a9de0448e13e4ba64b49d85b5f4be794f12c09'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='textcall' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Text-call-data.js')===out.js);browser(out.js);
 console.log('Verified 6,580 text calls, 4,409 candidate inputs and 697 program and file associations.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='textcall'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Text calls. See Text-calls.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({text_call_inputs:'program,site',text_call_matches:'program,site',text_call_links:'program,file_hash'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('textcall',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Text-call-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
