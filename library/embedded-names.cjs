// Cross-check every ZPM and ZAD name against both archive keys.
// Local builds replay the private extraction. Portable checks use the pinned evidence.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {joaat,name64}=require('./archive-names.cjs'),file=s=>path.join(__dirname,s);
const read=s=>fs.readFileSync(file(s),'utf8').replaceAll('\r',''),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const header='archive,ordinal,kind,file_hash,joaat,name,origin,name_offset,bytes,sha256';
const pin='577895e94ed4a93a3fd88b1ffb31ed5999351f5963dfcace92ca27f293f32e61';
function scanner(){
 const base=file('../Lab/bench/motion-key116');
 const files=new Map();
for(const folder of ['anim','story','storypose','extra']){
 const root=path.join(base,folder);
 for(const fn of fs.readdirSync(root,{recursive:true}).filter(x=>/\.(zpm|zad)$/i.test(x))){
  const basename=path.basename(fn),key=folder+'.'+basename;assert(!files.has(key),key);files.set(key,path.join(root,fn));
 }
}
function lookup(x){
 const f=x.archive==='anim.rpf'?'anim':x.archive.endsWith('restofworld.rpf')?'extra':x.kind==='zad'?'story':'storypose',key=f+'.'+x.hash+'.'+x.kind;
 return files.get(key);
}

 assert.equal(files.size,34051);
 return x=>fs.readFileSync(lookup(x));
}
function derive(db,r,local){
 const q=s=>db.prepare(s).all();
 const inputs=r.prepare("select archive,ordinal,kind,hash,joaat,name,bytes from files where kind in ('zpm','zad') order by archive,ordinal").all();
const seen=new Map(q("select archive,ordinal,name from archive_name_matches union all select archive,ordinal,name from file_name_evidence").map(x=>[x.archive+'@'+x.ordinal,x.name]));
 const raw=read('Embedded-names.csv');assert.equal(sha(raw),pin);
 const lines=raw.trimEnd().split('\n');assert.equal(lines.shift(),header);
 assert.equal(inputs.length,34051);assert.equal(lines.length,inputs.length);
 const rows=lines.map(s=>s.split(',')),source=local&&scanner(),groups=new Map(),keys=new Set();
 const primary=new Map(q("select lower(name) n,id from dictionaries").map(x=>[x.n,x.id]));
 const dict=new Map(q("select lower(name) n,dictionary id,'Story' src,animations from story_motion_files union all select lower(name),dictionary,'World',animations from world_motion_files").map(x=>[x.n,x]));
 const counts={},checks=[0,0,0,0];
 for(let i=0;i<rows.length;i++){
  const x=inputs[i],row=rows[i], [archive,ordinal,kind,h,j,name,origin,offset,bytes,digest]=row;
  const prior=seen.get(x.archive+'@'+x.ordinal);
  assert.equal(row.length,10);assert.match(name,/^[a-z0-9_.@+\/-]+$/);assert.match(digest,/^[a-f0-9]{64}$/);
  assert.deepEqual(row.slice(0,5),[x.archive,String(x.ordinal),x.kind,x.hash,x.joaat]);
  assert.equal(bytes,String(x.bytes));assert.equal(joaat(name),j);assert.equal(name64(name),h);
  assert(!keys.has(h));keys.add(h);
  assert.equal(origin,x.name?'original':prior?'prior':'recovered');
  if(x.name||prior)assert.equal(name,(x.name||prior).toLowerCase());
  const k=kind+'_'+origin;counts[k]=(counts[k]||0)+1;
  const pos=Number(offset);assert(pos>=0&&pos%16===0&&pos+name.length<x.bytes);
  if(local){
   const b=source(x);assert.equal(b.length,x.bytes);assert.equal(sha(b),digest);
   assert.equal(b.toString('latin1',pos,pos+name.length).toLowerCase(),name);assert.equal(b[pos+name.length],0);
  }
  const stem=kind==='zad'?name.replace(/-\d+$/,''):name;
  const d=dict.get(stem),p=primary.get(stem);
  if(kind==='zad'){
   assert.notEqual(stem,name);if(d){checks[0]++;if(Number(name.slice(stem.length+1))>=Number(d.animations))checks[1]++}
  }else{if(p)checks[2]++;if(d)checks[3]++}
  const group=kind+':'+stem;
  if(!groups.has(group))groups.set(group,[stem,kind,d?.src||'',d?.id||'',p||'',[]]);
  groups.get(group)[5].push(row);
 }
 assert.deepEqual(counts,{zad_recovered:25607,zad_prior:1,zpm_recovered:5256,zpm_prior:488,zpm_original:2699});
 assert.deepEqual(checks,[25602,22872,727,2]);assert.equal(groups.size,11041);
 const data=[...groups.values()],catalog=data.map(([stem,kind,src,id,p,files])=>{
  const origins=[...new Set(files.map(row=>row[6]))].join(' ');
  return [files[0][3],[stem,kind,origins,id||p||'unlinked',files.length===1?'':files.length+' files'].join(' ').trim()];
 });
 return {rows,catalog,js:'window.embeddedNames='+JSON.stringify(data)+';\n'};
}
function check(db,out){
 assert.deepEqual(db.prepare('select * from embedded_names order by rowid').all().map(Object.values),out.rows);
 assert.deepEqual(db.prepare("select ref,title from catalog where kind='embeddedname' order by rowid").all().map(Object.values),out.catalog);
 assert.equal(read('Embedded-names-data.js'),out.js);
 const ui=read('Embedded-names.html');assert(ui.includes('src="Embedded-names-data.js"'));new Function(ui.split('<script>')[1].split('</script>')[0]);
 console.log('Verified 34,051 embedded names in 11,041 groups, including 30,863 new archive matches.');
}
exports.verify=(db,r,local=false)=>check(db,derive(db,r,local));
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite')),r=new DatabaseSync(file('Resources.sqlite'),{readOnly:true});
 const out=derive(db,r,true),cols=header.split(',');
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec('CREATE TABLE IF NOT EXISTS embedded_names('+cols.map(c=>c+' TEXT NOT NULL').join(',')+',UNIQUE(archive,ordinal),UNIQUE(file_hash));DELETE FROM embedded_names');
  const add=db.prepare('INSERT INTO embedded_names VALUES('+cols.map(()=>'?').join(',')+')');
  for(const row of out.rows)add.run(...row);
  db.exec("DELETE FROM coverage WHERE dataset='embedded_names';DELETE FROM catalog WHERE kind='embeddedname'");
  db.prepare('INSERT INTO coverage VALUES(?,?,?)').run('embedded_names',out.rows.length,'Dual-hash ZPM and ZAD names. See Embedded-names.md.');
  const cat=db.prepare("INSERT INTO catalog VALUES('embeddedname',?,?)");for(const row of out.catalog)cat.run(...row);
  fs.writeFileSync(file('Embedded-names-data.js'),out.js);
  check(db,out);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close();r.close()}
}
