// Compare all local native sites to the OpenRage 0.2.0 summary.
// Only private replay needs script bodies or the SixNG instruction listings.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r','');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tables={
 native_path_sites:['Native-path-sites.csv','program routine site rva block_start preceding_site preceding_op'],
 native_path_totals:['Native-path-totals.csv','hash rva status local_sites source_sites site_gap local_callers source_callers caller_gap outside_entry entry_sites entry_callers']
};
const csv=(t,rows)=>[tables[t][1].replaceAll(' ',','),...rows.map(r=>r.join(','))].join('\n')+'\n';
function replay(db){
 const root=file('../Lab/bench/label-audit'),paths=new Map(fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.zscript')).map(f=>[path.basename(f,'.zscript'),f]));
 const files=new Map(read('Native-program-checks.csv').trim().split('\n').slice(1).map(l=>l.split(',')).map(([id,key,sum])=>[id,[key,sum]]));
 const rows=[],lookup=db.prepare('select site,routine,rva from routine_calls where program=?');
 let switches=0,edges=0,short=0,routines=0,checked=0;
 const hex=x=>x.toString(16).padStart(6,'0');
 assert.equal(files.size,746);
 for(const id of [...files.keys()].sort()){
  const [key,sum]=files.get(id),body=fs.readFileSync(path.join(root,paths.get(key)));
  assert.equal(sha(body),sum);
  const data=Number(body.readBigUInt64LE(240)-0x50000000n);
  const indexed=new Map(lookup.all(id).map(r=>[parseInt(r.site,16),r]));
  const raw=read('../Lab/bench/all-routines/script_code/'+id+'.txt');
  for(const fn of raw.split(/^function 0x/m).slice(1)){
   if(!fn.includes('native 0x'))continue;
   const entry=parseInt(fn,16),a=[],addresses=[],at=new Map(),calls=[];
   for(const m of fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)){
    const s=parseInt(m[1],16),t=m[3].slice(32).trim();
    at.set(s,a.length);
    if(t.startsWith('native 0x')){
     const r=indexed.get(s);
     assert(r&&parseInt(r.routine,16)===entry&&r.rva===t.split(' ')[1].slice(2),id+' '+s);
     calls.push([a.length,r]);indexed.delete(s);
    }
    addresses.push(s);a.push(t);
   }
   routines++;checked+=calls.length;
   const seen=new Set(),stack=[at.get(entry)];
   while(stack.length){
    const j=stack.pop();if(seen.has(j))continue;seen.add(j);
    const t=a[j];assert(t);
    const branch=d=>{assert(at.has(d));stack.push(at.get(d))};
    if(t.startsWith('ret'))continue;
    if(/^(br\.|jmp)/.test(t)){branch(parseInt(t.split(' ')[1],16));if(t.startsWith('jmp'))continue}
    if(t.startsWith('switch ')){
     const n=Number(t.match(/count=(\d+)/)[1]),list=t.split('[')[1]?.match(/0x[a-f0-9]+/g)||[];
     const start=data+parseInt(t.match(/table=data\+0x([0-9a-f]+)/)[1],16);
     switches++;edges+=n;if(list.length<n)short++;
     // Text listings abbreviate long tables. Check every displayed target and read all cases.
     for(let p=0;p<n;p++){
      const d=addresses[j]+2+body.readInt32LE(start+4*p);
      if(p<list.length)assert.equal(parseInt(list[p],16),d);
      branch(d);
     }
    }
    if(j+1<a.length)stack.push(j+1);
   }
   for(const [i,r] of calls)if(!seen.has(i)){
    let k=i;while(k>0&&!seen.has(k-1))k--;
    assert(k>0&&/^(ret|jmp)/.test(a[k-1]));
    rows.push([id,r.routine,r.site,r.rva,hex(addresses[k]),hex(addresses[k-1]),a[k-1].split(' ')[0]]);
   }
  }
  assert.equal(indexed.size,0,id);
 }
 assert.deepEqual([routines,checked,switches,edges,short],[124407,1310990,28847,178629,4378]);
 return rows;
}
function derive(db,privateScan){
 const q=s=>db.prepare(s).all(),byId=new Map(),byProgram=new Map(),outById=new Map();
 const outside=privateScan?replay(db):read(tables.native_path_sites[0]).trim().split('\n').slice(1).map(s=>s.split(','));
 const raw=privateScan?fs.readFileSync(file('../Lab/ragetools/openrage-0.2.0-windows-x64/gta6_script_names/handlers.tsv')):null;
 if(raw)assert.equal(sha(raw),'32db4c4e7f801fb5a896c4b8bc511646dc48bdb75b4b41f72715e3f9786d9f6c');
 const source=new Map((raw?raw.toString():read(tables.native_path_totals[0])).trim().split(/\r?\n/).slice(1).map(l=>{
  const t=l.split(raw?'\t':',');
  return raw?[parseInt(t[1],16).toString(16),[t[0].slice(2).toLowerCase(),+t[8],+t[7]]]:[t[1],[t[0],+t[4],+t[7]]];
 }));
 assert.equal(source.size,6829);
 const group=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
 const pairs=q('SELECT program,rva,count(*) n FROM routine_calls GROUP BY program,rva');
 for(const r of pairs){group(byId,r.rva,r);group(byProgram,r.program,r)}
 // If the only omissions were entire programs, every native in an omitted program
 // would lose at least that many sites and one distinct caller.
 assert.equal(byProgram.size,740);
 for(const [id,items] of byProgram){
  assert(items.some(({rva,n})=>{
   const [,s,c]=source.get(rva),p=byId.get(rva);
   return p.length<=c||p.reduce((v,x)=>v+x.n,0)-s<n;
  }),id);
 }
 const fetch=db.prepare('SELECT rva FROM routine_calls WHERE program=? AND routine=? AND site=?');
 const unique=new Set();
 for(const [id,routine,site,rva,start,prev,op] of outside){
  assert.equal(fetch.get(id,routine,site)?.rva,rva);
  assert(parseInt(prev,16)<parseInt(start,16)&&parseInt(start,16)<=parseInt(site,16)&&/^(jmp|ret)/.test(op));
  unique.add(id+'.'+site);group(outById,rva,[id,routine,site,start,prev,op]);
 }
 assert.equal(unique.size,351);
 const totals=[],cards=[],catalog=[];
 for(const r of q('SELECT n.hash,n.rva,coalesce(l.label,n.name) label,coalesce(l.status,\'named\') status,l.source_sites,l.source_callers FROM natives n LEFT JOIN native_label_review l USING(hash) ORDER BY n.hash')){
  const {hash,rva,status,label}=r,[h,s,c]=source.get(rva);assert.equal(h,hash);
  if(status!=='named'){assert.equal(r.source_sites,s);assert.equal(r.source_callers,c)}
  const ps=byId.get(rva)||[],miss=outById.get(rva)||[],n=ps.reduce((v,x)=>v+x.n,0),f=ps.length;
  const groups=Object.groupBy(miss,x=>x[0]);
  const m=miss.length,cf=ps.filter(x=>x.n>(groups[x.program]?.length||0)).length;
  assert(n>=s&&f>=c);
  totals.push([hash,rva,status,n,s,n-s,f,c,f-c,m,n-m,cf].map(String));
  const tags=[];
  if(status==='review')tags.push('review');
  if(n>s)tags.push('gap');
  if(c<f)tags.push('callers');
  if(m)tags.push('outside');
  if(m&&n-m===s&&cf===c)tags.push('aligned');
  if(status==='review'&&n>s)tags.push('priority');
  cards.push([hash,label,rva,status,tags,n,s,f,c,cf,miss]);
  if(tags.length)catalog.push([hash,[label,rva,status,n+' calls',n-s+' extra',f-c+' extra callers',m+' outside entry',...tags.filter(x=>x!=='review')].join(' ')]);
 }
 cards.sort((a,b)=>Number(b[4].includes('priority'))-Number(a[4].includes('priority'))||b[5]-a[5]);
 const js='window.nativePaths='+JSON.stringify(cards)+';\n';
 return {data:{native_path_sites:outside,native_path_totals:totals},catalog,js,cards};
}
function browser(js){
 const els={},element=()=>({value:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
 const document={createElement:element,getElementById:k=>els[k]??=element()},location={hash:'#bf3072e0cffae89e'},window={};
 new Function('window','location','document',js+'\n'+read('Native-paths.html').split('<script>')[1].split('</script>')[0])(window,location,document);
 const details=()=>JSON.stringify(els.info.children);




 assert(details().includes('1923')&&details().includes('1919'));
 els.map.onclick();assert(details().includes('0b51b5')&&details().includes('0b51b3'));
 els.clear.onclick();els.next.onclick();assert(els.total.textContent.startsWith('11'));els.prev.onclick();
 for(const [f,n] of [['',6829],['priority',4],['review',102],['gap',483],['callers',195],['outside',54],['aligned',34]]){
  els.filter.value=f;els.filter.onchange();assert(els.total.textContent.endsWith(' of '+n),f+' '+els.total.textContent);
 }
 els.clear.onclick();els.q.value='e435bf6c 0b51b5';els.q.oninput();assert(els.total.textContent.endsWith(' of 1'));
 els.q.value='nowhere-invalid';els.q.oninput();assert.equal(els.info.children.length,0);
}
const pins={
 native_path_sites:'d7e2b5862bd7b4e9a8e45fbba62f6aa7fa2355db45b65dfe29edaac8060fbc64',
 native_path_totals:'c3d501abd69a8dc9e4df2084b1697ef4b0959d72ad8c97fd5f077e70b932f122'};
function verify(db,privateScan=false){
 const out=derive(db,privateScan);
 for(const [t,rows] of Object.entries(out.data)){
  const text=csv(t,rows);assert.equal(sha(text),pins[t]);assert(read(tables[t][0])===text,t);
  assert.deepEqual(db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all().map(Object.values),rows);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='nativepath' ORDER BY rowid").all().map(Object.values),out.catalog);
 assert(read('Native-path-data.js')===out.js);browser(out.js);
 console.log('Verified 6,829 native counts and 351 sites outside normal entry paths.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'));
 const out=derive(db,true),data=out.data;
 for(const [t,hash] of Object.entries(pins))assert.equal(sha(csv(t,data[t])),hash);
 browser(out.js);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='nativepath'");
 try{
  for(const [t,[name,head]] of Object.entries(tables)){
   const fields=head.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+fields.map(f=>f+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+fields.map(()=>'?').join(',')+')');
   for(const row of data[t])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,data[t].length,'Native call paths. See Native-paths.md.');
   fs.writeFileSync(file(name),csv(t,data[t]).replaceAll('\n','\r\n'));
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS native_path_sites_key ON native_path_sites(program,site);CREATE UNIQUE INDEX IF NOT EXISTS native_path_totals_key ON native_path_totals(hash)');
  const add=db.prepare("INSERT INTO catalog VALUES('nativepath',?,?)");for(const row of out.catalog)add.run(...row);
  fs.writeFileSync(file('Native-path-data.js'),out.js);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify};
