// Match the offline Kerosene reference rows to both the addition index and the full snapshot.
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=function(db,els){
 const lock=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'Kerosene-research-source.json'),'utf8'));
 const sql=s=>db.prepare(s).all();
 const meta=sql('select * from kerosene_sources');
 assert.equal(meta.length,17);
 let total=0,added=0;
 const entries=new Map(sql("select ref,title from catalog where kind='kerosene'").map(r=>[r.ref,r.title]));
 for(const spec of meta){
  const t=spec.topic,source=lock.tables[t],{columns,title}=JSON.parse(spec.schema_json);
  assert.equal(source.sha256,spec.sha256);assert.equal(source.url,spec.url);
  let count=0,delta=0;
  for(const r of db.prepare('select * from kerosene_research where topic=? order by row_no').iterate(t)){
   assert.equal(r.row_no,++count);
   const row=JSON.parse(r.data);assert.equal(row.length,columns.length);
   if(r.relation!=='added')continue;
   const key=t+'/'+r.identity,fields=row.flatMap((v,i)=>v==null?[]:[columns[i].label+' = '+v]);
   assert.equal(entries.get(key),title+' / '+fields.join(' / ')+' / Kerosene Research 0.12.0-alpha');
   entries.delete(key);delta++;
  }
  assert.equal(count,source.rows);assert.equal(delta,source.added);total+=count;added+=delta;
 }
 assert.deepEqual([total,added,entries.size],[80961,22023,0]);
 assert.equal(sql('select count(*) n from (select distinct topic,identity from kerosene_research)')[0].n,80957);
 function search(k,text,n){
  els.kind.value=k;els.query.value=text;els.search.oninput();
  if(n===0)assert.equal(els.results.children.length,0);
  else if(n)assert(els.status.textContent.endsWith(' of '+n),els.status.textContent);
  else assert(els.results.children.length>0);
 }
 search('kerosene','',22023);
 const first=JSON.stringify(els.results.children);els.next.onclick();
 assert.notEqual(JSON.stringify(els.results.children),first);els.prev.onclick();
 assert.equal(JSON.stringify(els.results.children),first);
 for(const r of sql("select topic,identity from kerosene_research where relation='added' group by topic"))search('kerosene',r.topic+'/'+r.identity);
 search('kerosene-source','',80961);
 for(const [term,count] of [['Pavo Canal L4463',1],['L1063',2],['atvspeedersstunt4x4 Script program',1],['0x5192505EB68D5FDD',1],['ZZZ__no_kerosene_match__',0]])search('kerosene-source',term,count);
 search('kerosene','L4463',0);
 console.log('Kerosene database, typed keys, addition titles, snapshot searches and pagination passed',total,added);
};
