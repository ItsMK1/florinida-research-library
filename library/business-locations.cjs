const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=name=>path.join(__dirname,'Business-locations.'+name);
const read=ext=>fs.readFileSync(file(ext),'utf8');
const fmt=x=>x.toFixed(3);
const notes=r=>r.flags|| (r.kind==='venue'?'Activity or property point':'Nearby script vector');
const title=r=>[r.name,r.category,'XYZ '+[r.x,r.y,r.z].map(fmt).join(', '),notes(r),r.script_name,/^247\b/.test(r.name)?'24/7':null].filter(Boolean).join(' / ');
const csv=v=>'"'+String(v??'').replaceAll('"','""')+'"';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function load(){
 const data=JSON.parse(read('json')),rows=data.records;
 assert.equal(data.build,'Series X 1.0.2.1');
 assert.equal(data.sha256,'a86514acb03313763725ef6a5621086bf0b0c21962d7f1d9a8528bb0eed837a9');
 assert.equal(rows.length,910);
 assert.equal(new Set(rows.map(r=>r.id)).size,910);
 assert.equal(new Set(rows.map(r=>r.record_offset)).size,910);
 const businesses=rows.filter(r=>r.kind==='business');
 assert.equal(businesses.length,863);assert.equal(rows.filter(r=>r.kind==='venue').length,47);
 assert.equal(new Set(businesses.map(r=>r.x+'/'+r.y)).size,770);
 for(const r of rows){
  assert.match(r.id,/^[0-9a-f]{8}$/);assert(r.name&&r.category&&Number.isInteger(r.record_offset));
  assert([r.x,r.y,r.z].every(Number.isFinite)&&Math.hypot(r.x,r.y)>10);
  if(r.script_x!==null)assert(Math.abs(Math.hypot(r.x-r.script_x,r.y-r.script_y)-r.xy_gap_m)<.002);
  if(r.kind==='venue')assert(r.record_offset<521928);
 }
 return rows;
}
function outputs(rows){
 const table=[Object.keys(rows[0]),...rows.map(Object.values)].map(line=>line.map(csv).join(',')).join('\n')+'\n';
 const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Business locations · Florinida</title>
<style>body{background:#102330;color:#eef7fa;font:15px/1.5 system-ui;margin:3%}a,b{color:#7be6d0}h1{margin:12px 0}p{max-width:85ch}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border-bottom:1px solid #34515b;padding:10px;text-align:left}th{position:sticky;top:0;background:#174352}td{scroll-margin-top:64px}tr{scroll-margin-top:64px}tr:target{background:#534126;outline:2px solid #ffb474}code,small{display:block;color:#c2d6dd}code{white-space:nowrap}input,select{font:inherit;padding:8px;border-radius:6px;border:0;max-width:95%}section{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:18px 0}</style>
<a href="Library.html">Library</a> · <a href="Business-locations.csv">CSV</a> · <a href="Business-locations.json">JSON</a> · <a href="Business-locations.md">Sources and limits</a>
<h1>Commercial businesses and venues</h1><p>Series X 1.0.2.1 · 863 business records at 770 distinct XY positions and 47 activity or property references. Coordinates can be shared, elevated or offset from entrances. Check access and ground height in game.</p>
<section><input id="filter" aria-label="Search" placeholder="Name, key or coordinates" type="search"><select id="group" aria-label="Record type"><option value="">All records</option><option value="business">Business</option><option value="venue">Venue reference</option></select><b id="count">910 records</b></section>
<table><thead><tr><th>Name and key</th><th>Category</th><th>World X, Y, Z</th><th>Evidence and cautions</th></tr></thead><tbody>
${rows.map(r=>'<tr id="'+r.id+'" data-kind="'+r.kind+'"><td><a href="#'+r.id+'">'+esc(r.name)+'</a><code>0x'+r.id+'</code></td><td>'+esc(r.category)+'</td><td><code>'+[r.x,r.y,r.z].map(fmt).join(', ')+'</code></td><td>'+esc(notes(r))+'<small>'+esc(r.script_name||'Record offset '+r.record_offset)+(r.xy_gap_m===null?'':' · '+r.xy_gap_m+' m XY gap')+'</small></td></tr>').join('\n')}
</tbody></table><script>
const q=document.getElementById('filter'),g=document.getElementById('group'),rows=Array.from(document.querySelectorAll('tbody tr'),r=>[r,Array.from(r.cells,c=>c.textContent).join(' ').toLowerCase()]);
function filter(){const terms=q.value.toLowerCase().replace(/24\\/7/g,'247').trim().split(/\\s+/);let n=0;for(const [r,s]of rows){r.hidden=!!(g.value&&g.value!==r.dataset.kind)||!terms.every(t=>s.includes(t));if(!r.hidden)n++}document.getElementById('count').textContent=n+' records'}
q.oninput=g.onchange=filter;
</script></html>\n`;
 return {csv:table,html:page};
}
function verify(db,ui){
 const rows=load(),expected=outputs(rows);
 for(const [ext,text] of Object.entries(expected))assert.equal(read(ext).replace(/\r\n/g,'\n').replace(/<footer [^>]*>[^\n]*?<\/footer>(?=<script>)/,'')===text,true,ext+' location export');
 const entries=new Map(db.prepare("SELECT ref,kind,title FROM catalog WHERE kind IN ('business','venue')").all().map(r=>[r.ref,r]));
 const points=new Map(db.prepare('SELECT * FROM business_locations').all().map(r=>[r.id,r]));
 assert.equal(points.size,910);assert.equal(entries.size,910);
 assert.equal(db.prepare("SELECT count(*) n FROM catalog WHERE kind IN ('business','venue')").get().n,910);
 for(const r of rows){
  assert.deepEqual({...entries.get(r.id)},{ref:r.id,kind:r.kind,title:title(r)});
  assert.deepEqual({...points.get(r.id)},r);
 }
 if(ui)for(const [kind,q,key] of [['business','24/7 key lento','aee411c4'],['business','flip flop house','e9197b4f'],['venue','moreau sawmill','00ad684e'],['business','-2804.754','5ff9fcd3']]){
  ui.kind.value=kind;ui.query.value=q;ui.search.oninput();assert(JSON.stringify(ui.results.children).includes('Business-locations.html#'+key),q);
 }
}
module.exports={verify};
if(require.main===module){
 assert.equal(process.argv[2],'import');
 const rows=load(),db=new (require('node:sqlite').DatabaseSync)(path.join(__dirname,'events.sqlite'));
 for(const [ext,body] of Object.entries(outputs(rows)))fs.writeFileSync(file(ext),body);
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec('CREATE TABLE IF NOT EXISTS business_locations (kind TEXT, id TEXT PRIMARY KEY, name TEXT, category TEXT, x REAL, y REAL, z REAL, flags TEXT, script_name TEXT, script_file_hash TEXT, script_x REAL, script_y REAL, script_z REAL, xy_gap_m REAL, script_vector_index INTEGER, category_source TEXT, record_offset INTEGER UNIQUE, shared_with TEXT, within_6m TEXT)');
  const cols=Object.keys(rows[0]),put=db.prepare('INSERT INTO business_locations ('+cols.join(',')+') VALUES ('+cols.map(()=>'?').join(',')+')'),add=db.prepare('INSERT INTO catalog(kind,ref,title) VALUES(?,?,?)');
  if(!db.prepare('SELECT 1 FROM business_locations LIMIT 1').get()){
   for(const r of rows){put.run(...cols.map(k=>r[k]));add.run(r.kind,r.id,title(r))}
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run('business_locations',rows.length,'Business-locations.json');
  }
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
