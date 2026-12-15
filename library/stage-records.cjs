// Derived records for the Series X research index. The game inputs remain read-only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {unpack}=require('./scan-story-layouts.cjs');
const file=n=>path.join(__dirname,n),bench=n=>file('../Lab/bench/'+n);
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const hex=n=>(n>>>0).toString(16).padStart(8,'0');
function joaat(s){
 let h=0;for(const c of Buffer.from(s.toLowerCase())){h=Math.imul(h+c,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;return hex(Math.imul(h,32769));
}
function key(s){assert(s);return /^0x[a-f0-9]{8}$/i.test(s)?s.slice(2).toLowerCase():joaat(s)}

const slots={
 376:['AC540A7D','36B20BDF',208],400:['8D959746','B18DA719',64],424:['920043B6','C3D035F1',96],
 448:['67D3633B','A720F658',96],520:['766B7764','F9F53F2E',16],544:['9E77E524','153359ED',48],592:['FEFE4DED','959EA2B5',40]
};
const tag=(t,id)=>{const m=t.match(new RegExp('<_0x'+id+'(?: hex="1")?>([^<]+)<'));assert(m,id);return m[1]};
function scan(db){
 const rows=[],points=[];
 for(const {layout,hash,raw_sha256,xml_sha256} of db.prepare('SELECT * FROM layout_files ORDER BY layout').iterate()){
  const suffix='/story000_script.rpf/0f31641f422ecb7c.rpf/'+hash+'.zmt';
  const buf=fs.readFileSync(bench('metadata71'+suffix)),xml=fs.readFileSync(bench('layouts72'+suffix+'.xml'));
  assert.equal(sha(buf),raw_sha256);assert.equal(sha(xml),xml_sha256);
  const {a,b,s,from,hx,u}=unpack(buf),text=xml.toString('utf8').replaceAll('\r','');
  assert.equal(hx(s+8),layout);
  const raw=(addr,n)=>b.subarray(addr,addr+n).toString('hex');
  const vec=(addr,t,id)=>{
   const values=[0,4,8,12].map(d=>b.readFloatLE(addr+d));
   assert.deepEqual(values,tag(t,id).split(',').map(x=>Math.fround(Number(x))));
   return values.slice(0,3).map(String);
  };
  for(const [idx,[field,type,stride]] of Object.entries(slots)){
   const slot=Number(idx),n=b.readUInt16LE(s+slot+8),base=n?from(s+slot,32*n):0;
   const section=text.match(new RegExp('^  <_0x'+field+' n="(\\d+)"(?: />|>([\\s\\S]*?)^  </_0x'+field+'>)','m'));
   assert.equal(+section[1],n);
   const stages=[...(section[2]||'').matchAll(/^    <Item type="\w+">([\s\S]*?)^    <\/Item>/gm)];
   assert.equal(stages.length,n);
   for(const [i,record] of stages.entries()){
    const sr=base+i*32,k=b.readUInt16LE(sr+24),at=k?from(sr+16,k*stride):0,stage=hx(sr),part=record[1];
    assert.equal(raw(sr,8),tag(part,'6098A50E'));
    assert.equal(+part.match(/<_0x063FA3F2 n="(\d+)"/)[1],k);
    const entities=[...part.matchAll(/^        <Item type="\w+">([\s\S]*?)^        <\/Item>/gm)];
    assert.equal(entities.length,k);
    for(const [j,sub] of entities.entries()){
     const addr=at+stride*j,t=sub[1],entity=hx(addr),ref=[layout,idx,String(i),stage,String(j),entity];
     assert(t.includes('<_0x063FA3F2 type="_0x'+type+'">'));
     assert.equal(raw(addr,slot===520?4:slot===592?8:16),tag(t,'6098A50E'));
     const xyz=['','',''];let pos=xyz,rot=xyz,asset='',model='',second='',value='',flags='',count='';
     if(slot!==520&&slot!==592)pos=vec(addr+(slot===544?32:16),t,'0C928991');
     if([376,400,424,448,592].includes(slot)){
      const keyAt=addr+([424,448].includes(slot)?48:32);
      assert.equal(hx(keyAt),entity);
      if(slot===376)assert.equal(key(tag(t,'ACEC22BE')),entity);
      else assert.equal(raw(keyAt,slot===400?8:4),tag(t,'ACEC22BE'));
     }
     if(slot===376||slot===400){
      const val=b.readFloatLE(addr+(slot===376?36:48));assert.equal(val,Math.fround(Number(tag(t,'BB6AF9A2'))));value=String(val);
     }
     if(slot===400){
      assert.equal(raw(addr+40,8),tag(t,'FB90EB83'));
      asset=b.readBigUInt64LE(addr+40).toString(16).padStart(16,'0');
      flags=['43488777','188DA581','B420D9B3'].map((f,l)=>{const v=b[addr+52+l];assert.equal(tag(t,f),v?'true':'false');return String(v)}).join('');
     }else if(slot===424||slot===448){
      rot=vec(addr+32,t,'8D559FAF');model=hx(addr+52);assert.equal(key(tag(t,'0AEB2D86')),model);
      assert.equal(raw(addr+56,8),tag(t,'15B4F860'));second=b.readBigUInt64LE(addr+56).toString(16).padStart(16,'0');
     }else if(slot===544){
      assert.equal(raw(addr+16,16),tag(t,'D8CBE729'));model=raw(addr+16,16);
     }else if(slot===520){
      model=hx(addr+4);second=hx(addr+8);assert.equal(key(tag(t,'CA5CB60F')),model);assert.equal(key(tag(t,'B442A806')),second);
      flags=String(b[addr+12]);assert.equal(tag(t,'8AE1C993'),flags==='1'?'true':'false');
     }else if(slot===592){
      const m=u(addr+8),list=from(addr+16,8*m);count=String(m);
      assert.equal(u(addr+12),m);assert.equal(+t.match(/<_0x8E8BB28D n="(\d+)"/)[1],m);
      const parts=[...t.matchAll(/^              <Item type="_0x09F64FBC">([\s\S]*?)^              <\/Item>/gm)];
      assert.equal(parts.length,m);
      for(const [l,entry] of parts.entries()){
       const ptr=list+l*8,pt=from(ptr,48);assert.equal(a[u(ptr)&0xfffff].id,'09f64fbc');
       points.push([...ref,String(l),...vec(pt,entry[1],'0C928991'),...vec(pt+16,entry[1],'8D559FAF'),...vec(pt+32,entry[1],'3CBA3FE6')]);
      }
     }
     rows.push([...ref,...pos,...rot,asset,model,second,value,flags,count]);
    }
   }
  }
 }
 return {rows,points};
}


function literals(db,rows){
 const byLayout=Object.groupBy(rows,r=>r[0]),pairs=Object.groupBy(db.prepare('SELECT program,layout FROM layout_pairs ORDER BY program,layout').all(),r=>r.program),out=[];
 for(const [p,layouts] of Object.entries(pairs)){
  const lut=new Map();
  for(const {layout} of layouts)for(const [l,s,,, ,e] of byLayout[layout]||[]){
   if(!lut.has(e))lut.set(e,new Set());lut.get(e).add([l,s,e].join('.'));
  }
  if(!lut.size)continue;
  const body=fs.readFileSync(bench('all-routines/script_code/'+p+'.txt'),'utf8');

  for(const fn of body.split(/^function 0x/m).slice(1)){
   const routine=fn.match(/^\w+/)[0],jumps=new Set(),partial=fn.includes('...]');
   if(!/ (?:02e|032) /.test(fn))continue;
   for(const m of fn.matchAll(/(?:br\.\S+|jmp(?:\.s)?) 0x([0-9a-f]+)|switch count=\d+ table=data\+0x\w+ \[([^\]]*)\]/g)){
    if(m[1])jumps.add(parseInt(m[1],16));else for(const k of m[2].matchAll(/0x(\w+)/g))jumps.add(parseInt(k[1],16));
   }
   for(const m of fn.matchAll(/^ +([0-9a-f]+) +(02e|032) ([0-9a-f]+)[^\r\n]*\r?\n(?= +([0-9a-f]+) +(\w+) ([^\r\n]*))/gm)){
    const b=Buffer.from(m[3],'hex');
    assert.equal(b.length,m[2]==='02e'?4:16);
    for(let i=0;i<b.length;i+=4){
     const key=b.readUInt32LE(i).toString(16).padStart(8,'0');if(!lut.has(key))continue;
     const next=m[6].slice(32).trim(),op=next.split(/\s+/)[0],site=parseInt(m[4],16);
     assert.equal(site,parseInt(m[1],16)+2+b.length);
     const flow=jumps.has(site)?'join':partial?'partial':'listed';
     let target='',argc='',results='';
     if(m[5]==='08b'){
      const encoded=Buffer.from(m[6].slice(0,32).trim(),'hex');
      target=encoded.readUInt32LE().toString(16);argc=String(encoded[4]);results=String(encoded[5]);
      assert.equal(next,'native 0x'+target+' args='+argc+' results='+results);
     }
     for(const ref of lut.get(key))out.push([p,routine,m[1],m[2],String(i/4),m[4],m[5],op,target,argc,results,flow,...ref.split('.')]);
    }
   }
  }
 }
 return out.sort((a,b)=>a.join('.').localeCompare(b.join('.')));
}


const {name64}=require('./archive-names.cjs');
const tables={
 stage_records:['Stage-records.csv','layout slot stage_index stage item_index entity x y z rx ry rz asset tagged_value second_value field_bb6af9a2 flags point_count'],
 stage_points:['Stage-points.csv','layout slot stage_index stage item_index entity point_index x y z rx ry rz extra_x extra_y extra_z'],
 stage_literals:['Stage-literals.csv','program routine literal_site opcode lane next_site next_opcode operation rva argc results flow layout slot entity'],
 stage_assets:['Stage-assets.csv','asset archive_files kinds candidate records'],
 lookup_comparisons:['Lookup-comparisons.csv','program rva key_id comparison layout slot entity candidate records']
};
const csv=(t,rows)=>[tables[t][1].split(' '),...rows].map(row=>{
 assert(row.length===tables[t][1].split(' ').length&&row.every(v=>typeof v==='string'&&!/[,"\r\n]/.test(v)));return row.join(',');
}).join('\n')+'\n';
const unique=a=>[...new Set(a)].sort(),group=Object.groupBy;
const dataJS=(name,obj)=>'const '+name+'='+JSON.stringify(obj).replace(/</g,'\\u003c')+';\n';
function derive(db,res,rows,points,lits){
 const q=sql=>db.prepare(sql).all();
 const assets=[],byAsset=group(rows.filter(x=>x[12]),x=>x[12]),names={};
 const resource=res.prepare('SELECT kind FROM files WHERE hash=? ORDER BY kind');
 for(const {hash,name} of q('SELECT DISTINCT hash,name FROM archive_name_matches')){
  if(!byAsset[hash])continue;
  assert.equal(name64(name),hash);assert(name.startsWith('prop_'));assert(!names[hash]);names[hash]=name;
 }
 for(const hash of Object.keys(byAsset).sort()){
  const found=resource.all(hash);if(names[hash])assert(found.length>0);
  assets.push([hash,String(found.length),unique(found.map(x=>x.kind)).join(' '),names[hash]||'',String(byAsset[hash].length)]);
 }
 assert.equal(assets.length,969);assert.equal(assets.filter(x=>x[1]==='0').length,2);
 assert.equal(Object.keys(names).length,885);assert.equal(rows.filter(x=>names[x[12]]).length,5845);
 const stages=group(rows,r=>[r[0],r[1],r[5]].join('.')),byItem=group(points,x=>x.slice(0,6).join('.')),traces=group(lits,r=>r.slice(12).join('.'));
 const programs=Object.fromEntries(q('SELECT id,name FROM program_names').map(x=>[x.id,x.name]));
 const layouts=group(q('SELECT program,layout,layout_name,evidence FROM layout_pairs ORDER BY layout,program'),r=>r.layout);
 const lookups=q("SELECT program,rva,key_id,calls,lookup FROM lookup_keys WHERE status='unmatched' ORDER BY program,rva,key_id");
 const look=Object.fromEntries(lookups.map(r=>[[r.program,r.rva,r.key_id].join('.'),r]));
 const functions={},links=[],catalog=[],data={},extra={};
 const reviewed=q('SELECT n.rva,n.hash,r.status FROM natives n LEFT JOIN native_label_review r USING(rva)');
 const handlers=Object.fromEntries(reviewed.map(r=>[r.rva,[r.hash,r.status||'']]));
 const rvas=unique(lits.map(x=>x[8]).filter(Boolean));assert(rvas.every(x=>/^[a-f0-9]{7}$/.test(x)));
 const call=new Map(q("SELECT routine,rva,argc,results,program,site FROM routine_calls WHERE rva IN ("+rvas.map(x=>"'"+x+"'").join(',')+")").map(x=>[x.program+'.'+x.site,[x.routine,x.rva,x.argc,x.results]]));
 const distinct=new Map(),pairs=new Set();
 for(const [ref,list] of Object.entries(stages)){
  const [layout,slot,key]=ref.split('.'),matches=layouts[layout]||[],label=matches[0]?.layout_name||'';
  const callers=matches.map(x=>[x.program,programs[x.program]||'Unnamed script',x.evidence]);
  const asset=list[0][12],name=names[asset]||'',seen=traces[ref]||[];
  assert(list.every(x=>x[12]===asset));
  const raw=list.map(r=>{
   const pt=byItem[r.slice(0,6).join('.')]||[];assert.equal(pt.length,Number(r[17]));
   for(const [i,p] of pt.entries())assert.equal(+p[6],i);
   return [r[2],r[3],r[4],...r.slice(6,12),...r.slice(13,17),pt.map(p=>p.slice(7))];
  });
  const direct=new Set();
  for(const r of seen){
   const [p,fn,site,op,lane,next,code,mn,rva,args,returns,flow]=r;
   assert(callers.some(x=>x[0]===p));assert(['join','listed','partial'].includes(flow));
   assert.equal(parseInt(next,16)-parseInt(site,16),op==='02e'?6:18);
   const id=[p,fn,site,op,lane].join('.');
   if(distinct.has(id))assert.deepEqual(distinct.get(id).slice(0,12),r.slice(0,12));
   distinct.set(id,r);
   if(rva){
    assert.equal(code,'08b');assert.equal(mn,'native');
    assert.deepEqual(call.get(p+'.'+next),[fn,rva,Number(args),Number(returns)]);
    functions[rva]=handlers[rva];assert(functions[rva]);
    if(args==='1'&&op==='02e')direct.add(rva);
    const l=[p,rva,key].join('.');
    if(look[l]&&!pairs.has(l+'.'+ref)){
     pairs.add(l+'.'+ref);links.push([p,rva,key,'stage_key',layout,slot,key,'',String(list.length)]);
     (extra[l]??=[]).push([ref,slot,layout]);
    }
   }
  }
  const count=raw.reduce((n,x)=>n+x.at(-1).length,0);
  const title=[label,name||asset,asset&&!name?'asset without a name':'',list.length+' record'+(list.length>1?'s':''),count?count+' points':'',
   seen.length?seen.length+' literal match'+(seen.length===1?'':'es'):'',...direct,...callers.map(c=>c[1]+' '+c[0])].filter(Boolean).join(' / ');
  catalog.push([ref,title]);data[ref]=[label,asset,name,callers,raw,seen.map(r=>r.slice(0,12))];
 }
 const profiles=Object.fromEntries(q('SELECT c.character_id,n.candidate FROM persistent_characters c LEFT JOIN persistent_candidates n ON c.character_id=n.hash').map(r=>[r.character_id,r.candidate||'']));
 const placed=db.prepare('SELECT l.layout,p.entity,count(*) n FROM layout_pairs l JOIN persistent_placements p USING(layout) WHERE l.program=? AND p.character_id=? GROUP BY l.layout,p.entity ORDER BY l.layout,p.entity');
 for(const [ref,{program:p,rva,key_id:k}] of Object.entries(look)){
  if(!Object.hasOwn(profiles,k))continue;
  assert(!extra[ref]);
  const a=placed.all(p,k);
  extra[ref]=[[k,profiles[k],a.map(x=>[x.layout,x.entity,x.n])]];
  if(!a.length)links.push([p,rva,k,'profile_id','','','',profiles[k],'0']);
  for(const x of a){assert.notEqual(x.entity,k);links.push([p,rva,k,'profile_id',x.layout,'',x.entity,profiles[k],String(x.n)])}
 }
 const hits=[...distinct.values()],native=hits.filter(x=>x[8]),direct=native.filter(x=>x[9]==='1'&&x[3]==='02e');
 assert.deepEqual([rows.length,points.length,lits.length,hits.length,native.length,direct.length],[15487,7085,4580,3119,2124,2105]);
 assert.equal(new Set(rows.map(x=>x[0])).size,775);assert.equal(catalog.length,5254);assert.equal(Object.keys(traces).length,1593);
 assert.equal(hits.filter(x=>!programs[x[0]]).length,0);
 const top=direct.filter(x=>x[8]==='4467610');assert.equal(top.length,1687);assert(top.every(x=>x[13]==='544'));assert.equal(unique(top.map(x=>x[0])).length,175);
 assert.equal(hits.filter(x=>x[11]==='join').length,0);
 for(const [kind,n,total] of [['stage_key',19,30],['profile_id',24,36]]){
  const refs=unique(links.filter(x=>x[3]===kind).map(x=>x.slice(0,3).join('.')));
  assert.equal(refs.length,n);assert.equal(refs.reduce((s,r)=>s+Number(look[r].calls),0),total);
 }
 assert.equal(Object.keys(extra).length,43);assert.equal(links.filter(x=>x[3]==='stage_key').length,37);
 assert.equal(links.filter(x=>x[3]==='profile_id').reduce((s,r)=>s+Number(r[8]),0),94);
 return {tables:{stage_records:rows,stage_points:points,stage_literals:lits,stage_assets:assets,lookup_comparisons:links},catalog,
  js:dataJS('stageData',{data,functions,slots}),comparisons:dataJS('lookupComparisons',extra)};
}


const read=f=>fs.readFileSync(file(f),'utf8').replaceAll('\r','');
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#2aa27345.400.5b777bb5'},window={};
 new Function('window','location','document',js+'\n'+read('Stage-records.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('prop_am_con_crate_pallet_01a')&&details().includes('ambientobjectiveflowtasks (eb70469c)'));
 els.groceries.onclick();assert(details().includes('00bcc7')&&details().includes('3e87dbfd88373c07')&&details().includes('keysgroceriesdeliver'));
 els.route.onclick();assert(details().includes('77 points'));els.calls.onclick();assert(els.total.textContent.endsWith(' of 753'));
 els.unnamed.onclick();assert(els.total.textContent.endsWith(' of 21'));els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 els.clear.onclick();assert(els.total.textContent.endsWith(' of 5,254'));
 els.filter.value='unknown';els.filter.onchange();assert.equal(els.total.textContent,'No results');assert.equal(els.info.children.length,0);
 for(const [f,n] of [['named','1,552'],['missing',108],['literal','1,593'],['direct',987],['anonymous',1],['points',405]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.slot.value='400';els.slot.onchange();assert(els.total.textContent.endsWith(' of 1,660'));
 els.q.value='nothing_matches_this_record';els.q.oninput();assert.equal(els.info.children.length,0);
 location.hash='#0ee85592.544.313462c7';window.onhashchange();assert(details().includes('Script-lookups.html#4688e4a2.44676d0.313462c7'));
}
const pins={stage_records:'0d4af2c021b54fb4863c32c52fccadc18b2a14a4f0f8ea905a9c550854d6f7c4',
 stage_points:'12766befe25449fb52f507571b414a6cfc414b374969442c5e219e14d7366009',
 stage_literals:'08933e49cd650bbd80e3e21a577d464ddf4d863a5b73e2ca4139068212a12b73'};
function verify(db,res,privateScan=false){
 const data=Object.fromEntries(Object.keys(tables).map(t=>[t,db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values)]));
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 if(privateScan){
  const {rows,points}=scan(db);
  assert.deepEqual(rows,data.stage_records);assert.deepEqual(points,data.stage_points);
  assert.deepEqual(literals(db,rows),data.stage_literals);
 }
 const out=derive(db,res,data.stage_records,data.stage_points,data.stage_literals);
 assert.deepEqual(data,out.tables);
 for(const [t,rows] of Object.entries(data))assert(read(tables[t][0])===csv(t,rows),t);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='stagefield' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Stage-data.js')===out.js);assert(read('Lookup-comparisons.js')===out.comparisons);browser(out.js);
 console.log('Verified 15487 stage records, 7085 points, 3119 literal inputs, 969 assets and 43 lookup comparisons.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),res=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const {rows,points}=scan(db),out=derive(db,res,rows,points,literals(db,rows));
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,out.tables[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='stagefield'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of out.tables[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,out.tables[t].length,'Stage record research. See Stage-records.md.');
   fs.writeFileSync(file(name),csv(t,out.tables[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS stage_item ON stage_records(layout,slot,stage_index,item_index);CREATE INDEX IF NOT EXISTS stage_keys ON stage_literals(layout,slot,entity);CREATE INDEX IF NOT EXISTS stage_point_key ON stage_points(layout,slot,stage_index,item_index)');
  const add=db.prepare("INSERT INTO catalog VALUES('stagefield',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Stage-data.js'),out.js);fs.writeFileSync(file('Lookup-comparisons.js'),out.comparisons);
  verify(db,res);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();res.close()}
}
module.exports={verify};
