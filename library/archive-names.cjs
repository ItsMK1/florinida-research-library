// Reconstruct candidate file names against the immutable archive listing.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n);
function joaat(s){
 let h=0;
 for(const ch of Buffer.from(s.toLowerCase())){h=Math.imul(h+ch,1025);h^=h>>>6}
 h=Math.imul(h,9);h^=h>>>11;
 return (Math.imul(h,32769)>>>0).toString(16).padStart(8,'0');
}
// MurmurHash3 x64_128, first 64 bits. Archive candidates use lower case.
function name64(name){
 const u=x=>BigInt.asUintN(64,x),rot=(x,n)=>u((x<<n)|(x>>(64n-n)));
 const mix=x=>{
  x=u((x^(x>>33n))*0xff51afd7ed558ccdn);
  x=u((x^(x>>33n))*0xc4ceb9fe1a85ec53n);
  return x^(x>>33n);
 };
 const data=Buffer.from(name),c=0x87c37b91114253d5n,d=0x4cf5ad432745937fn;
 let a=0n,b=0n;
 for(let i=0;i<data.length;i+=16){
  const chunk=Buffer.alloc(16);
  data.copy(chunk,0,i,i+16);
  a^=u(rot(u(chunk.readBigUInt64LE(0)*c),31n)*d);
  if(i+16<=data.length)a=u((rot(a,27n)+b)*5n+0x52dce729n);
  b^=u(rot(u(chunk.readBigUInt64LE(8)*d),33n)*c);
  if(i+16<=data.length)b=u((rot(b,31n)+a)*5n+0x38495ab5n);
 }
 a^=BigInt(data.length);b^=BigInt(data.length);
 a=u(a+b);b=u(a+b);
 return u(mix(a)+mix(b)).toString(16).padStart(16,'0');
}

function discover(db,res){
 const hits=new Map(),unknown=new Set();
 for(const {hash} of res.prepare('select hash from files where name is null').iterate())unknown.add(hash);
 const counts=new Map();
 function test(raw,source){
  if(!raw||typeof raw!=='string')return;
  const name=raw.toLowerCase();
  if(!/^[a-z0-9_@.\/-]+$/.test(name)||name.includes('..')||name.startsWith('/')||/^[a-f0-9]{16}$/.test(name))return;
  const hash=name64(name);if(!unknown.has(hash))return;
  if(hits.has(hash)){assert.equal(hits.get(hash).name,name);return}
  hits.set(hash,{name,source,short:joaat(name)});
  counts.set(source,(counts.get(source)||0)+1);
 }
 function scan(sql,origin){for(const {name} of db.prepare(sql).iterate())test(name,origin)}
 scan("select name from program_names where source like 'Kerosene Research %'",'Kerosene script');
 // Names already indexed by the community archive pass stay in that pass.
 scan('select name from program_names where name64 not in (select hash from refresh_names)','Script catalog');
 scan('select name from dictionaries','Animation dictionary');
 scan('select name from motion_inventory','Motion inventory');
 scan("select distinct name from script_types where name!=''",'Script type');
 scan("select distinct name from clip_inventory where name is not null",'Clip vocabulary');
 scan("select name from verified_names where kind!='script'",'Verified model or motion');
 scan("select label name from menu_entries where kind='spawner'",'ViceMenu model');
 scan("select json_extract(metadata,'$.name') name from menu_entries where kind in ('vehicle','ped')",'Kerosene menu model');
 scan("select json_extract(data,'$[0]') name from kerosene_research where topic in ('peds','objects','vehicles')",'Kerosene research model');
 scan("select 'scriptlayout/'||json_extract(data,'$[0]') name from kerosene_research where topic='scripts' and json_extract(data,'$[1]')='Script layout'",'Kerosene layout');
 scan("select json_extract(data,'$[0]') name from kerosene_research where topic='scripts' and json_extract(data,'$[1]')='Parsed script data'",'Kerosene parsed data');
 const story=fs.readFileSync(file('Story-name-matches.csv'),'utf8').replaceAll('\r','');
 assert.equal(require('node:crypto').createHash('sha256').update(story).digest('hex'),'37b9a13cad78fee3462a0d09873993e5db0d1d92a8c250dda64d36fc4dfe68e4');
 const local=new Map(db.prepare('SELECT layout,hash FROM layout_files').all().map(r=>[r.layout,r.hash]));
 const scripts=new Map(db.prepare('SELECT id,name FROM program_names').all().map(r=>[r.id,r.name]));
 const keys=new Map(res.prepare("SELECT hash,joaat FROM files WHERE kind='zmt' AND archive='pack/story000/story000_script.rpf'").all().map(r=>[r.hash,r.joaat]));
 for(const row of story.trimEnd().split('\n').slice(1)){
  const [layout,hash,short,base,source]=row.split(','),name='scriptlayout/'+base;
  assert.equal(local.get(layout),hash);assert.equal(keys.get(hash),short);
  assert.equal(joaat(base),layout);assert.equal(joaat(name),short);assert.equal(name64(name),hash);
  assert.equal(source,scripts.get(layout)===base?'Script catalog layout':'Layout family');
  assert(!hits.has(hash));test(name,source);assert(hits.has(hash));
 }
 const bases=new Set();
 for(const {n} of db.prepare("select label n from menu_entries where kind='spawner' union select json_extract(data,'$[0]') n from kerosene_research where topic in ('peds','vehicles','objects')").iterate())bases.add(n);
 for(const n of bases){
  for(const tail of ['_hi','_mid','_low','_lod','_slod','_lod1','_lod2','_lod3','_hi+hi','_p','_a','_b','_c','_01','_02','_03','_04','_05','_06','_07','_08','_09','_10'])test(n+tail,'Model suffix');
  if(/[0-9][0-9][a-z]?$/.test(n)){for(let i=0;i<28;i++)test(n.replace(/\d\d([a-z]?)$/,(_,a)=>('0'+i).slice(-2)+a),'Numbered model');}
  if(/[0-9][a-z]$/.test(n))for(const a of 'abcdefghijklmnop')test(n.slice(0,-1)+a,'Lettered model');
 }
 for(const {name} of res.prepare("select name from files where name is not null and kind in ('zmap','ztyp','zdd','zbn','zascd','zft','zdr','zcd','zas','zmt')").iterate()){
  if(/^\d+$/.test(name))continue;
  for(const tail of ['_lod','_slod','_mid','_hi','_low'])test(name+tail,'Archive suffix');
  const stem=name.replace(/_(?:hi|low|mid|lod|slod|slod_children\d+|lod_children\d+)$/,'');
  if(name!==stem)test(stem,'Archive stem');
 }
const groups=new Map();
for(const {name} of res.prepare("select name from files where name is not null and kind in ('zmap','zbdr','zdr','zft','zbn','zdd','ztyp')").iterate()){
 const m=name.match(/^(.*?)([0-9]{1,4})([a-z]?)$/);if(!m)continue;
 const key=m[1]+'#'+m[3];if(!groups.has(key))groups.set(key,new Set());groups.get(key).add(m[2]);
}

for(const [key,g] of groups){
 const [pre,post]=key.split('#');const nums=[...g].map(Number),max=Math.max(...nums);
 const w=[...g].some(n=>n.length>1&&n[0]==='0')?Math.min(...[...g].map(x=>x.length)):1;
 for(let i=0;i<Math.min(128,Math.max(8,max+4));i++){
 const n=String(i).padStart(w,'0');if(g.has(n))continue;test(pre+n+post,'Archive number');
 }
}
 const entries=[];
 for(const r of res.prepare("select archive,ordinal,kind,hash,joaat from files where name is null order by archive,ordinal").iterate()){
  const match=hits.get(r.hash);if(!match)continue;
  if(r.joaat!==null&&match.short!==r.joaat)continue;
  entries.push([r.archive,r.ordinal,r.kind,r.hash,r.joaat,match.name,match.source]);
 }
 return entries;
}
function titles(entries){
 const groups=new Map();
 for(const [archive,ordinal,kind,key,j,name,source] of entries){
  if(!groups.has(key))groups.set(key,{name,source,types:new Set(),n:0,dual:0});
  const item=groups.get(key);item.n++;if(j!==null)item.dual++;
  item.types.add(kind||'no extension');
 }
 return [...groups].map(([key,x])=>[key,x.name+' / '+[...x.types].sort().join(' ')+' / '+x.n+' file(s) / '+(x.dual?x.dual+' dual hash, '+(x.n-x.dual)+' single':'64-bit only')+' / '+x.source]);
}
const save=(n,text)=>{fs.writeFileSync(file(n+'.pending'),text);fs.renameSync(file(n+'.pending'),file(n))};
const csv=(head,rows)=>[head,...rows.map(r=>r.map(v=>v==null?'':'"'+String(v).replaceAll('"','""')+'"').join(','))].join('\r\n')+'\r\n';
const head='archive,ordinal,kind,hash,stored_joaat,name,source';
const callHead='program,routine,site,native_hash,rva,usage_rank,sites_all_programs,argument_cells,return_cells';
const review= `WITH ranked AS (SELECT hash,rva,sites,row_number() OVER(ORDER BY sites DESC,hash) AS position FROM native_label_review WHERE status='review')
 SELECT r.program,r.routine,r.site,v.hash,r.rva,v.position,v.sites,r.argc,r.results
 FROM routine_calls r JOIN ranked v USING(rva)
 WHERE r.program NOT IN (SELECT id FROM program_names)
 ORDER BY v.position,r.program,r.site`;
function build(){
 const db=new DatabaseSync(file('events.sqlite')),res=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const entries=discover(db,res),index=titles(entries),calls=db.prepare(review).all().map(Object.values);
 assert.equal(entries.length,72768);assert.equal(index.length,58346);assert.equal(calls.length,2);
 assert.equal(entries.filter(x=>x[4]!==null).length,44684);
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec(`CREATE TABLE IF NOT EXISTS archive_name_matches(archive TEXT,ordinal INTEGER,kind TEXT,hash TEXT,stored_joaat TEXT,name TEXT,source TEXT,PRIMARY KEY(archive,ordinal)) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS archive_name_key ON archive_name_matches(hash);
  DELETE FROM archive_name_matches;
  DELETE FROM coverage WHERE dataset='archive_name_matches';
  DELETE FROM catalog WHERE kind='archivename';`);
  const ins=db.prepare('INSERT INTO archive_name_matches VALUES(?,?,?,?,?,?,?)');
  for(const row of entries)ins.run(...row);
  const cat=db.prepare("INSERT INTO catalog VALUES('archivename',?,?)");
  for(const row of index)cat.run(...row);
  db.prepare('INSERT INTO coverage VALUES(?,?,?)').run('archive_name_matches',entries.length,'Read-only Resources.sqlite join. MurmurHash3 x64 with JOAAT required wherever stored. See Archive-names.md.');
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}
 save('Archive-name-matches.csv',csv(head,entries));save('Script-review-overlap.csv',csv(callHead,calls));
 console.log(db.prepare("select source,count(*) n,count(stored_joaat) dual,count(distinct hash) ids from archive_name_matches group by source order by n desc").all().map(Object.values));
 db.close();res.close();
}
exports.joaat=joaat;
exports.name64=name64;
exports.verify=function(db,res){
 const expected=discover(db,res);
 assert.equal(expected.length,72768);
 const rows=db.prepare('select * from archive_name_matches order by archive,ordinal').all().map(Object.values);
 assert.deepEqual(rows,expected);
 const ids=new Map(db.prepare("select ref,title from catalog where kind='archivename'").all().map(r=>[r.ref,r.title]));
 assert.equal(ids.size,58346);
 for(const [hash,title] of titles(expected)){assert.equal(ids.get(hash),title);ids.delete(hash)}
 assert.equal(ids.size,0);
 const read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
 assert.equal(read('Archive-name-matches.csv')===csv(head,rows).replaceAll('\r',''),true);
 const sites=db.prepare(review).all().map(Object.values);
 assert.equal(sites.length,2);assert.equal(sites.filter(r=>r[5]<=4).length,2);
 assert.equal(read('Script-review-overlap.csv')===csv(callHead,sites).replaceAll('\r',''),true);
 console.log('Verified archive name candidates, search entries, and disputed native sites in unnamed scripts.',rows.length,sites.length);
};
if(require.main===module){
 if(process.argv.includes('--review-only')){
  const db=new DatabaseSync(file('events.sqlite'),{readOnly:true});
  try{save('Script-review-overlap.csv',csv(callHead,db.prepare(review).all().map(Object.values)))}finally{db.close()}
 }else build();
}
