// Recheck six scenario handlers against private SixNG listings and local switch tables.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 scenario_call_sites:['Scenario-call-sites.csv','program routine site rva form literal_site scenario x y z'],
 scenario_call_switches:['Scenario-call-switches.csv','program site switch_site case_index target component_offset join_site'],
 scenario_call_matches:['Scenario-call-matches.csv','program site family world_rows layout_rows route_rows clip_candidates earlier_literal']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
const targets=['445d190','445d0d0','44c8540','44c85f0','445fcb0','445d790'];
const sql="select * from routine_calls where rva in ("+targets.map(x=>"'"+x+"'").join(',')+") order by program,site";
function replay(calls){
 const root=file('../Lab/bench/label-audit');
 const paths=new Map(fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.zscript')).map(f=>[path.basename(f,'.zscript'),f]));
 const src=new Map(read('Native-program-checks.csv').trim().split('\n').slice(1).map(l=>l.split(',')).map(([id,k,sum])=>[id,[k,sum]]));
 const sites=[],arms=[];
 const helper=read('../Lab/bench/all-routines/script_code/48391b87.txt').split('function 0x1d733\n')[1].split('function ')[0];
 assert(helper.includes('enter.align args=4 ')&&helper.trim().endsWith('ret.1'));
 const pc=x=>parseInt(x.s,16);
 for(const [id,cd] of Object.entries(Object.groupBy(calls,x=>x.program))){
  const raw=read('../Lab/bench/all-routines/script_code/'+id+'.txt');
  const idx=new Map(cd.map(x=>[x.site,x]));let a=[],routine;
  for(const x of raw.matchAll(/^function 0x([0-9a-f]+)|^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)){
   if(x[1]){a=[];routine=x[1];continue}
   const c=idx.get(x[2]),t=x[4].slice(32).trim(),op=t.split(' ')[0];
   if(c){
    assert.equal(c.routine,routine);assert.equal(t,'native 0x'+c.rva+' args='+c.argc+' results='+c.results);
    const rev=a.slice(-30).reverse(),end=rev[0],v=c.rva;
    const seq=n=>rev.slice(0,n).reverse().map(y=>y.op.replace(/^ldloc\.[0-9]$/,'ldloc.s')).join(' ');
    let mode='untraced',pos=-1;
    if(v==='445fcb0'&&end.op==='const.u32'){mode='scalar';pos=0}
    if(v==='445d790'&&end.op==='const.u32x4'){mode='packed';pos=0}
    if(v==='44c85f0'){
     if(/^const\.u32x4 const\.(u32|0|1|1f) const\.[01]$/.test(seq(3))){mode='packed';pos=2}
     if(/^const\.u32 const\.u32x4 const\.[01]$/.test(seq(3))){mode='scalar';pos=2}
    }
    if(v==='445d190'||v==='445d0d0'){
     if(seq(3)==='const.u32 const.vec3 const.u32x4'){mode='vector';pos=2}
     if(seq(3)==='const.u32 ldloc.v4 const.u32x4'){mode='local_vector';pos=2}
     if(/^const\.u32 ldloc\.n ldval\.v4 ldloc\.n ldval\.v4 ldval\.u32 const\.(0|u32|bit) const\.(0|u32) const\.[01]$/.test(seq(9))){mode='fields';pos=8}
     if(/^const\.u32 ldloc\.v4 ldloc\.v4 ldloc\.v4 call const\.(0|u32) const\.0 const\.1$/.test(seq(8))&&rev[3].t==='call 48391b87:0x1d733'){mode='helper';pos=7}
     if(/^const\.u32 ldloc\.v4 ldloc\.s const\.0 const\.0 const\.[01]$/.test(seq(6))){mode='local_vector';pos=5}
    }
    if(v==='44c8540'){
     const suffix=/^ldloca\.s initblk ldloc\.s const\.(0|u32|1f) const\.[01]$/.test(seq(5));
     if(suffix){
      const pre=n=>seq(n).split(' ').slice(0,-5).join(' ');
      if(pre(8)==='const.u32 const.vec3 const.u32x4'){mode='vector';pos=7}
      if(/^const\.u32 ldloc\.n ldval\.v4 ldloc\.n ldval\.v4 ldval\.u32 const\.(0|u32|bit) const\.[01] const\.[01]$/.test(pre(14))){mode='fields';pos=13}
      if(/^const\.u32 ldloc\.v4 ldloc\.s const\.(0|u32) const\.[01] const\.[01]$/.test(pre(11))){mode='local_vector';pos=10}
      if(/^const\.u32 ldloc\.n ldval\.v4 ldloca\.s ldptr\.u32 stloc\.peek switch jmp\.s (ldloca\.s rep\.ptr\.mark addptr\.u8 ldptr\.u32 jmp\.s ){2}ldloca\.s rep\.ptr\.mark addptr\.u8 ldptr\.u32 const\.(0|u32) const\.[01] (const\.[01]|ldarg\.2)$/.test(pre(30))){
       const [k,sum]=src.get(id),body=fs.readFileSync(path.join(root,paths.get(k)));assert.equal(sha(body),sum);
       const start=Number(body.readBigUInt64LE(240)-0x50000000n),addr=pc(rev[23]);
       const m=rev[23].t.match(/switch count=6 table=data\+0x(\w+) \[(.+)\]/);assert(m);
       const table=start+parseInt(m[1],16),listed=m[2].split(', ').map(s=>parseInt(s,16));
       const jump=i=>parseInt(rev[i].t.split(' ')[1],16);
       assert.equal(jump(17),pc(rev[7]));assert.equal(jump(12),pc(rev[7]));assert.equal(jump(22),pc(rev[11]));
       for(let j=0;j<=6;j++){
        const target=j===6?jump(22):addr+2+body.readInt32LE(table+4*j);
        if(j<6)assert.equal(target,listed[j]);
        const arm=[21,16,11].find(i=>pc(rev[i])===target);assert(arm);
        const offset=rev[arm-3].t.split('+0x')[1];assert.equal(offset,['8','4','8','4','0','0','8'][j]);
        arms.push([id,c.site,rev[23].s,j===6?'default':String(j),rev[arm].s,offset,rev[7].s]);
       }
       mode='switch';pos=29;
      }
     }
    }
    const literal=rev[pos],key=literal?literal.buf.readUInt32LE().toString(16).padStart(8,'0'):'';
    const xyz=mode==='vector'?[0,4,8].map(off=>String(rev[pos-1].buf.readFloatLE(off))):['','',''];
    sites.push([id,routine,c.site,v,mode,literal?.s||'',key,...xyz]);
    idx.delete(c.site);
   }
   if(a.length>=30)a.shift();
   const buf=['const.u32','const.u32x4','const.vec3'].includes(op)?Buffer.from(x[4].slice(0,32).trim(),'hex'):null;
   a.push({op,t,s:x[2],buf});
  }
  assert.equal(idx.size,0);
 }
 const order=(x,y)=>x[0]===y[0]?parseInt(x[2],16)-parseInt(y[2],16):x[0]<y[0]?-1:1;
 return [sites.sort(order),arms];
}
function derive(db,privateScan=false){
 const q=s=>db.prepare(s).all(),load=t=>read(tables[t][0]).trim().split('\n').slice(1).map(l=>l.split(','));
 const calls=q(sql),[sites,arms]=privateScan?replay(calls):[load('scenario_call_sites'),load('scenario_call_switches')];
 assert.deepEqual([calls.length,sites.length,arms.length],[2307,2307,175]);
 const branches=Object.groupBy(arms,x=>x[0]+'.'+x[1]);
 const names=new Map(q("SELECT id,name FROM program_names").map(x=>[x.id,x.name]));
 const defs=new Map(q("SELECT id,family,menu_label FROM scenario_definitions").map(x=>[x.id,x]));
 const refs=new Set(q("SELECT * FROM ambient_refs").map(x=>[x.program,parseInt(x.site,16),x.id].join('.')));
 const labels=new Map(q("SELECT name,rva,hash FROM natives").map(x=>[x.rva,x]));
 const tally=(t,c)=>new Map(q("SELECT "+c+" code,count(*) n FROM "+t+" GROUP BY "+c).map(x=>[x.code,x.n]));
 const world=tally('ambient_points','type'),layouts=tally('scenario_layout_points','scenario'),routes=tally('scenario_dictionary_routes','scenario'),clips=tally('scenario_clip_candidates','scenario');
 const matches=[],cards=[],catalog=[];
 for(const [i,row] of sites.entries()){
  const [p,u,s,v,form,lit,key,x,y,z]=row,c=calls[i],ref=p+'.'+s;
  assert.deepEqual([p,u,s,v],[c.program,c.routine,c.site,c.rva]);
  const name=names.get(p)||'',n=labels.get(v),d=defs.get(key),tags=[form];
  const list=branches[ref]||[];
  assert.equal(list.length,form==='switch'?7:0);
  if(list.length){
   assert.equal(new Set(list.map(r=>r[2]+'.'+r[6])).size,1);
   assert.equal(new Set(list.map(r=>r[4])).size,3);
   for(const [j,[,,sw,ix,to,offset,join]] of list.entries()){
    assert.equal(ix,j===6?'default':String(j));assert.equal(offset,'8484008'[j]);
    assert(lit<sw&&sw<to&&to<join&&join<s);
   }
  }
  assert.equal(form==='untraced',!key);
  if(!name)tags.push('unnamed');
  const counts=[world,layouts,routes,clips].map(m=>String(m.get(key)||0));
  const earlier=key&&refs.has([p,parseInt(lit,16),key].join('.'))?'yes':'no';
  if(key){
   assert(/^[0-9a-f]{8}$/.test(key)&&lit&&lit<s);
   tags.push(d?'defined':'missing');
   if(earlier==='yes')tags.push('indexed');else tags.push('additional');
   if(+counts[0])tags.push('world');
   if(+counts[1])tags.push('layout');
  }else assert(!lit);
  if(form==='vector')assert([x,y,z].every(t=>t&&Number.isFinite(+t)));else assert(!x&&!y&&!z);
  matches.push([p,s,d?.family||'',...counts,key?earlier:'']);
  const label=d?.menu_label||'';
  cards.push([ref,name||p,row,[n.name,n.hash,c.argc,c.results],tags,list,d?.family||'',label,counts]);
  catalog.push([ref,[name,n.name,v,u,...tags,lit,key,d?.family,label].filter(Boolean).join(' ')]);
 }
 const data={scenario_call_sites:sites,scenario_call_switches:arms,scenario_call_matches:matches};
 return {data,cards,catalog,js:'window.scenarioCalls='+JSON.stringify(cards)+';\n'};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#eb70469c.01d27f'},window={};
 new Function('window','location','document',js+'\n'+read('Scenario-calls.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('01d228')&&details().includes('default')&&details().includes('01d268')&&details().includes('Scenario-links.html#240964f6'));
 els.second.onclick();assert(details().includes('1343.4421')&&details().includes('a98783f1'));
 els.third.onclick();assert(details().includes('0c3f505a')&&details().includes('NO LOCAL SCENARIO DEFINITION'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',2307],['unnamed',0],['switch',25],['packed',1031],['fields',188],['vector',192],['missing',2],['untraced',685],['defined',1620],['additional',66],['helper',26]]){
  els.filter.value=f;els.filter.onchange();assert(n?els.total.textContent.endsWith(' of '+n):els.total.textContent==='No matching sites',f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='eb70469c 0e726ecf';els.q.oninput();assert(details().includes('035d09'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 scenario_call_sites:'2fce7113ac6297314c560a00c636852bde473961273d4c4a9304ab9a337e8f33',
 scenario_call_switches:'1d951aff15a5ec05b4b3990945f2cd55ed385f82b44623b29b0f35151e51b924',
 scenario_call_matches:'e0509bf2854b5db50e11babb13ec3c372871f971c24afcb490af9a97dd5387ad'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='scenariocall' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Scenario-call-data.js')===out.js);browser(out.js);
 console.log('Verified 2,307 scenario calls and 175 paths at 25 switches, including default branches.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='scenariocall'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Scenario calls. See Scenario-calls.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  for(const [t,cols] of Object.entries({scenario_call_sites:'program,site',scenario_call_switches:'program,site,case_index',scenario_call_matches:'program,site'}))db.exec('CREATE UNIQUE INDEX IF NOT EXISTS '+t+'_key ON '+t+'('+cols+')');
  const add=db.prepare("INSERT INTO catalog VALUES('scenariocall',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Scenario-call-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
