// Derived records for the Series X research index. The game inputs remain read-only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {unpack}=require('./scan-story-layouts.cjs');
const file=n=>path.join(__dirname,n),bench=n=>file('../Lab/bench/'+n);
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const source={path:'data.rpf/data/ai/persistentcharacters.zmt',hash:'2ecbb68a25ad2b5a',joaat:'60f89028',bytes:1887520,build:'1.0.2.1',
 raw_sha256:'1ed615099f84b2ff15d26959cd6b133d33a7f99dbe2a67be455275222c32c693',xml_sha256:'5109042d5689a4c6822af930a1a73032918b7ada54716dcc5ac4b71753441bca'};
const hex=n=>(n>>>0).toString(16).padStart(8,'0');
function joaat(s){
 let h=0;for(const c of Buffer.from(s.toLowerCase())){h=Math.imul(h+c,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;return hex(Math.imul(h,32769));
}
function key(s){assert(s);return /^0x[a-f0-9]{8}$/i.test(s)?s.slice(2).toLowerCase():joaat(s)}
const scalar={0:'ACEC22BE',16:'456205F8',20:'AC7773E7',24:'2236C815',28:'8C72BFD5',40:'8824C526',44:'C0EF2FF3',48:'404F0B7B',52:'38D9BEFD',56:'F50FA27C',60:'F249CB70',92:'C5EDBB79',116:'F97E5093',120:'4F552AD2',124:'CA05DDF9',160:'DC3DFE39',168:'7B0A1933'};
const wide={8:'792614CD',32:'234004D7',176:'5F77C887',184:'47864130'};
function characters(){
 const raw=fs.readFileSync(bench('persistent79/'+source.hash+'.bin')),xml=fs.readFileSync(bench('persistent79/data.rpf/'+source.hash+'.zmt.xml'));
 assert.equal(raw.length,source.bytes);assert.equal(sha(raw),source.raw_sha256);assert.equal(sha(xml),source.xml_sha256);
 const {a,b,s,root,u,from,hx}=unpack(raw),n=u(s+184),base=from(s+192,n*408);
 assert.deepEqual([a[root].id,n,u(s+188),a[5].id,a[5].at,a[5].n],['3400dcdd',3689,3689,'691f01d2',base,408*n]);
 const text=xml.toString('utf8').replaceAll('\r','');
 assert(text.includes('<_0x900ED08F n="3689">'));
 const items=[...text.matchAll(/^    <Item type="_0x691F01D2">([\s\S]*?)^    <\/Item>/gm)];
 assert.equal(items.length,n);
 return items.map((item,i)=>{
  const pos=base+408*i,body=item[1],values=new Map([...body.matchAll(/^      <_0x(\w+)(?: hex="1")?>([^<\n]+)</gm)].map(m=>[m[1],m[2]]));
  const codes=Object.entries(scalar).map(([offset,name])=>{
   const v=key(values.get(name));assert.equal(hx(pos+Number(offset)),v,i+' '+name);return v;
  });
  const longs=Object.entries(wide).map(([offset,name])=>{
   const at=pos+Number(offset);assert.equal(b.subarray(at,at+8).toString('hex'),values.get(name));
   return b.readBigUInt64LE(at).toString(16).padStart(16,'0');
  });
  const list=body.match(/<_0x66E8D0A0 n="(\d+)"(?: \/>|>([\s\S]*?)<\/_0x66E8D0A0>)/);
  assert.equal(b.readUInt16LE(pos+80),+list[1]);
  const refs=[...(list[2]||'').matchAll(/<Item>(\w+)<\/Item>/g)].map(m=>key(m[1]));
  assert.equal(refs.length,+list[1]);for(const [j,id] of refs.entries())assert.equal(hx(from(pos+72,4*refs.length)+4*j),id);
  const label=values.get('ACEC22BE');
  return [String(i),...codes,...longs,refs.join(' '),label.startsWith('0x')?'':label];
 });
}
function placements(db){
 const rows=[];
 for(const {layout,hash,raw_sha256,xml_sha256} of db.prepare('SELECT * FROM layout_files ORDER BY layout').iterate()){
  const suffix='/story000_script.rpf/0f31641f422ecb7c.rpf/'+hash+'.zmt';
  const buf=fs.readFileSync(bench('metadata71'+suffix)),xml=fs.readFileSync(bench('layouts72'+suffix+'.xml'));
  assert.equal(sha(buf),raw_sha256);assert.equal(sha(xml),xml_sha256);
  const {b,s,from,hx}=unpack(buf),n=b.readUInt16LE(s+240),base=n?from(s+232,n*32):0;
  assert.equal(hx(s+8),layout);
  const section=xml.toString('utf8').replaceAll('\r','').match(/^  <_0x4FA0F5EB n="(\d+)"(?: \/>|>([\s\S]*?)^  <\/_0x4FA0F5EB>)/m);
  assert.equal(+section[1],n);
  const stages=[...(section[2]||'').matchAll(/^    <Item type="\w+">([\s\S]*?)^    <\/Item>/gm)];
  assert.equal(stages.length,n);
  for(const [i,record] of stages.entries()){
   const sr=base+i*32,k=b.readUInt16LE(sr+24),at=k?from(sr+16,64*k):0;
   const stage=hx(sr),part=record[1],stageHex=part.match(/<_0x6098A50E hex="1">(\w+)</)[1];
   assert.equal(stage,hex(Buffer.from(stageHex,'hex').readUInt32LE()));
   assert.equal(+part.match(/<_0x063FA3F2 n="(\d+)"/)[1],k);
   const entities=[...part.matchAll(/^        <Item type="\w+">([\s\S]*?)^        <\/Item>/gm)];
   assert.equal(entities.length,k);
   for(const [j,sub] of entities.entries()){
    const addr=at+64*j,t=sub[1],entity=hx(addr),id=hx(addr+52),variant=hx(addr+56);
    assert.equal(entity,hx(addr+48));
    assert.equal(b.subarray(addr,addr+16).toString('hex'),t.match(/<_0x6098A50E hex="1">(\w+)</)[1]);
    assert.equal(b.subarray(addr+48,addr+52).toString('hex'),t.match(/<_0xACEC22BE hex="1">(\w+)</)[1]);
    assert.equal(id,key(t.match(/<_0xE0DEF2BC>(\w+)</)[1]));assert.equal(variant,key(t.match(/<_0x3B325F58>(\w+)</)[1]));
    const xyz=(offset,field)=>{
     const vector=t.match(new RegExp('<_0x'+field+'>([^<]+)<'))[1].split(',').map(x=>Math.fround(Number(x)));
     const values=[0,4,8,12].map(d=>b.readFloatLE(addr+offset+d));assert.deepEqual(values,vector);
     return values.slice(0,3).map(String);
    };
    rows.push([layout,String(i),stage,String(j),entity,id,variant,...xyz(16,'0C928991'),...xyz(32,'8D559FAF')]);
   }
  }
 }
 return rows;
}

const tables={
 persistent_characters:['Persistent-characters.csv',['ordinal','character_id','ped_set',...Object.values(scalar).slice(2).map(x=>'field_'+x.toLowerCase()),...Object.values(wide).map(x=>'field_'+x.toLowerCase()),'linked_66e8d0a0','xml_symbol']],
 persistent_placements:['Persistent-placements.csv','layout stage_index stage item_index entity character_id field_3b325f58 x y z rx ry rz'.split(' ')],
 persistent_candidates:['Persistent-candidates.csv','candidate hash source_kind source_record'.split(' ')],
 persistent_links:['Persistent-links.csv','program rva entity layout character_id ped_set placement_count'.split(' ')]
};
const csv=(t,rows)=>[tables[t][1],...rows].map(r=>{
 assert(r.length===tables[t][1].length&&r.every(v=>typeof v==='string'&&!/[,"\r\n]/.test(v)));return r.join(',');
}).join('\n')+'\n';
function candidates(db,pcs){
 const terms=new Map(),targets=new Set(pcs.flatMap(x=>[x[1],x[2]]));
 for(const r of db.prepare("SELECT field_cad4fad7 h FROM ambient_model_members WHERE kind='ped'").iterate())targets.add(r.h);
 function add(t,kind,source){
  if(!/^[a-z][a-z0-9_]+$/.test(t))return;
  const hash=joaat(t);if(!targets.has(hash))return;
  if(terms.has(t))return;
  terms.set(t,[t,hash,kind,source]);
 }
 for(const record of pcs){const s=record.at(-1);if(s)add(s.toLowerCase(),'converter',s)}
 for(const {data} of db.prepare("SELECT data FROM kerosene_research WHERE topic='peds' ORDER BY row_no").iterate()){
  const [s,label]=JSON.parse(data);
  if(s.startsWith('player_story000_')&&label?.endsWith(' (Player Model)')){
   const t=label.split(' ')[0].toLowerCase();for(const v of [t,'player_'+t])add(v,'kerosene_player',s);
  }
  if(!s.startsWith('cs_'))continue;
  const v=s.slice(3);
  for(const t of [v,v.replaceAll('_',''),v.split('_')[0]])if(t.length>=3)add(t,'kerosene_stem',s);
 }
 const rows=[...terms.values()].sort((a,b)=>a[1].localeCompare(b[1]));
 assert.equal(new Set(rows.map(x=>x[1])).size,rows.length);
 return rows;
}
function derive(db,pcs,places){
 const labels=candidates(db,pcs),names=new Map(labels.map(x=>[x[1],x[0]]));
 const sets=new Map(db.prepare("SELECT id,members FROM ambient_model_sets WHERE kind='ped'").all().map(x=>[x.id,[]]));
 for(const {id,h} of db.prepare("SELECT set_id id,field_cad4fad7 h FROM ambient_model_members WHERE kind='ped' ORDER BY set_id,ordinal").iterate())sets.get(id).push(h);
 const setTotals=db.prepare("SELECT id,members FROM ambient_model_sets WHERE kind='ped'").all();
 assert.equal(setTotals.length,5392);for(const r of setTotals)assert.equal(sets.get(r.id).length,r.members);
 const mapping=new Map(pcs.map(x=>[x[1],x[2]])),links=[],titles=[],data={};
 const programs=new Map(db.prepare('SELECT id,name FROM program_names').all().map(x=>[x.id,x.name]));
 const metas=new Map(db.prepare('SELECT DISTINCT layout,layout_name FROM layout_pairs').all().map(x=>[x.layout,x.layout_name]));
 const loc=Object.groupBy(places,x=>x[5]),byKey=Object.groupBy(places,x=>x[0]+'.'+x[4]);
 const keys=db.prepare('SELECT k.program,k.rva,k.key_id,k.lookup,k.calls,k.branch_joins,l.layout FROM lookup_keys k JOIN layout_pairs l USING(program) ORDER BY k.program,k.rva,k.key_id,l.layout').all();
 const refByID={},affected=new Map();
 for(const x of keys){
  const rows=byKey[x.layout+'.'+x.key_id];if(!rows)continue;
  const id=rows[0][5];assert(rows.every(r=>r[5]===id));
  const ref=[x.program,x.rva,x.key_id].join('.');
  links.push([x.program,x.rva,x.key_id,x.layout,id,mapping.get(id),String(rows.length)]);
  affected.set(ref,x);
  const refs=refByID[id]??={};refs[ref]=[programs.get(x.program)||'Unnamed script',x.lookup,x.calls,x.branch_joins];
 }
 const byId=new Set(places.map(x=>x[5]));assert.equal(byId.size,211);
 for(const [i,row] of pcs.entries()){
  const [ordinal,id,set]=row;assert.equal(+ordinal,i);
  if(row[22])assert(mapping.has(row[22]));
  if(row[23])assert.equal(joaat(row[23]),id);
  const hits=loc[id]||[],refs=refByID[id]||{},members=sets.get(set)||[];
  const count=new Set(hits.map(x=>x[0])).size;
  const state=set==='00000000'?'zero reference':!sets.has(set)?'unmatched set':'matched';
  const fields=[names.get(id)?'candidate '+names.get(id):'persistent character',id,state==='matched'?'ped set '+set:state+' '+set,
   members.length?'members '+members.join(' '):'',row[22]?'linked ID '+row[22]:'',hits.length?hits.length+' records in '+count+' layouts':'no indexed placement',Object.keys(refs).length+' lookup groups'];
  titles.push([id,fields.filter(Boolean).join(' / ')]);
  data[id]=[names.get(id)||'',set,names.get(set)||'',state,members.map(h=>[h,names.get(h)||'']),row[22],hits.map(r=>[...r,metas.get(r[0])||'']),refs,ordinal];
 }
 assert.equal(mapping.size,3689);assert.equal(places.length,6861);
 assert.equal(places.filter(x=>sets.has(mapping.get(x[5]))).length,6861);
 assert.equal(pcs.filter(x=>sets.has(x[2])).length,3649);assert.equal(pcs.filter(x=>x[2]==='00000000').length,37);
 assert.equal(new Set(places.map(x=>x[0])).size,462);assert.equal(new Set(places.map(x=>x[4])).size,904);
 assert.equal(links.length,1095);assert.equal(affected.size,999);
 for(const [k,n,calls] of [['PERSCHAR',521,21694],['ENTITY',475,19332],['VEHICLE',3,3]]){
  const group=[...affected.values()].filter(x=>x.lookup===k);
  assert.equal(group.length,n);assert.equal(group.reduce((s,x)=>s+Number(x.calls),0),calls);
 }
 assert.equal(data['072b3ff4'][0],'player_jason');assert.equal(data.d058819f[0],'player_lucia');
 assert.equal(data['072b3ff4'][5],'d058819f');assert.equal(data.d058819f[5],'072b3ff4');
 assert.equal(data['072b3ff4'][7]['eb70469c.44674f0.4bdc9720'][2],'2');
 return {tables:{persistent_characters:pcs,persistent_placements:places,persistent_candidates:labels,persistent_links:links},titles,js:'const persistent='+JSON.stringify(data).replace(/</g,'\\u003c')+';\n'};
}

const read=name=>fs.readFileSync(file(name),'utf8').replaceAll('\r','');
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#072b3ff4'},window={};
 new Function('window','location','document',js+'\n'+read('Persistent-characters.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);
 assert(details().includes('player_jason')&&details().includes('1,329 placements')&&details().includes('Script-lookups.html#eb70469c.44674f0.4bdc9720'));
 const filter=els.info.children.find(x=>x.oninput);filter.value='4bdc9720';filter.oninput();assert(details().includes('4928d7aa'));
 for(const [k,n] of [['players',2],['variant',5],['unnamed',1]]){els[k].onclick();assert(els.total.textContent.endsWith(' of '+n),k+' '+els.total.textContent)}
 assert(details().includes('player_jason'));
 els.clear.onclick();assert(els.total.textContent.endsWith(' of 3,689'));els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['named',160],['placed',211],['linked',162],['missing',3],['zero',37],['unplaced','3,478']]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.q.value='nothing_matches_this_character';els.q.oninput();assert.equal(els.info.children.length,0);
 location.hash='#d058819f';window.onhashchange();assert(details().includes('player_lucia')&&details().includes('1,267 placements'));
}
function verify(db,res,privateScan=false){
 const r=res.prepare('SELECT path,hash,joaat,bytes FROM files WHERE path=?').get(source.path);
 for(const [k,v] of Object.entries(r))assert.equal(v,source[k]);
 const data=Object.fromEntries(Object.keys(tables).map(t=>[t,db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values)]));
 assert.equal(sha(csv('persistent_characters',data.persistent_characters)),'d5ccfd2c2f02f7ce8c874adb842e368142348ba643a3244a49cf4a3689866cbf');
 assert.equal(sha(csv('persistent_placements',data.persistent_placements)),'3bd7150f60730a6589984c2911b41fb92cc942e577bc1b6489760eadceb7887a');
 if(privateScan){assert.deepEqual(characters(),data.persistent_characters);assert.deepEqual(placements(db),data.persistent_placements)}
 const out=derive(db,data.persistent_characters,data.persistent_placements);
 assert.deepEqual(data,out.tables);
 for(const [t,rows] of Object.entries(data))assert(read(tables[t][0])===csv(t,rows),t);
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='persistent' ORDER BY rowid").all().map(Object.values),out.titles);
 assert(read('Persistent-data.js')===out.js);browser(out.js);
 console.log('Verified 3689 profiles, 6861 placements, 261 candidate spellings and 1095 script links.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),res=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const out=derive(db,characters(),placements(db));
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='persistent'");
 try{
  for(const [t,[name,fields]] of Object.entries(tables)){
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of out.tables[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,out.tables[t].length,'Persistent character research. See Persistent-characters.md.');
   fs.writeFileSync(file(name),csv(t,out.tables[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS persistent_ids ON persistent_characters(character_id);CREATE INDEX IF NOT EXISTS persistent_keys ON persistent_placements(layout,entity)');
  const add=db.prepare("INSERT INTO catalog VALUES('persistent',?,?)");for(const row of out.titles)add.run(...row);
  fs.writeFileSync(file('Persistent-data.js'),out.js);
  verify(db,res);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();res.close()}
}
module.exports={verify};
