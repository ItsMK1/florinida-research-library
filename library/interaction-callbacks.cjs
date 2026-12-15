const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {scan,scope}=require('./scan-interaction-callbacks.cjs');
const cols={sites:'program routine site rva binding pointer_site target type_index slot arg0_receiver field_offset producer_site input_id',
 checks:'program binding_site callback_routine query_site field_offset equality_site'};
const names={sites:'Interaction-callbacks.csv',checks:'Interaction-callback-checks.csv'};
const file=k=>path.join(__dirname,names[k]);
const csv=(k,rows)=>[cols[k].replaceAll(' ',','),...rows.map(x=>x.join(','))].join('\n')+'\n';
const hash=a=>crypto.createHash('sha256').update(JSON.stringify(a)).digest('hex');
const note='Callback field matches reach 34 distinct checks. In e15a8196 the callback compares its second argument with the action field before the check. The exact condition is unknown';
function audit(db,{sites,checks}){
 assert.equal(hash(sites),'645073259fe434f823e13b84deddba24bf8f48d1386f1c9bb12beb6534988e4d');
 assert.equal(hash(checks),'208e13e1d4f6d126e495b23054cb985b908802fcb7a000f0307938bc5bc9a912');
 const all=sql=>db.prepare(sql).all(),calls=all(scope);
 const labels=new Map(all('SELECT rva,label FROM native_label_review').map(r=>[r.rva,r.label]));
 const programs=new Map(all('SELECT id,name FROM program_names').map(r=>[r.id,r.name]));
 const actions=new Map(all('SELECT * FROM interaction_calls').map(r=>[r.program+'.'+r.site,r]));
 const queries=new Map(all("SELECT program,routine,site FROM routine_calls WHERE rva='4503000'").map(r=>[r.program+'.'+r.site,r.routine]));
 const slots=db.prepare('SELECT slots FROM script_slots WHERE program=? AND local_index=?');
 const proc=db.prepare('SELECT 1 FROM procedures WHERE program=? AND routine=?');
 const links=Object.groupBy(checks,x=>x[0]+'.'+x[1]),titles=[],seen=new Set(),hits=new Set(),targets=new Set();
 assert.equal(sites.length,3169);assert.equal(calls.length,sites.length);
 for(const [i,r] of sites.entries()){
  const [id,routine,site,rva,via,pointer,target,type,slot,self,field,source,input]=r,ref=id+'.'+site,c=calls[i];
  assert.deepEqual([id,routine,site,rva,2,0],[c.program,c.routine,c.site,c.rva,c.argc,c.results]);
  let title=labels.get(rva)+' / '+(programs.get(id)||'unnamed script')+' '+id+' / routine '+routine+' / site '+site;
  if(via==='untraced'){
   assert(r.slice(5).every(x=>x===''));title+=' / untraced callback';
  }else{
   assert(proc.get(id,target));targets.add(id+'.'+target);
   assert(parseInt(pointer,16)<parseInt(site,16));
   assert([0,1].includes(self));
   assert.equal(type==='',slot==='');
   if(type!==''){
    assert.equal(slots.get(id,type).slots.split(' ')[slot],target);
    title+=' / virtual type 0x'+type.toString(16)+' slot '+slot+' declared target '+target;
   }else title+=' / direct callback '+target;
   title+=' / '+via;
   if(field){assert(self&&via==='inline');title+=' / arg0 field +0x'+field}
   if(source){
    const producer=actions.get(id+'.'+source);
    assert(field&&producer.routine===routine&&parseInt(source,16)<parseInt(site,16));
    assert.equal(producer.input_id,input);assert(input);
    title+=' / '+producer.kind+' '+input+' at '+source;
   }else assert(!input);
  }
  const matches=links[ref]||[];
  for(const [,binding,fn,query,offset,eq] of matches){
   assert.equal(binding,site);assert.equal(fn,target);assert.equal(type,'');assert(field&&field===offset);
   assert.equal(queries.get(id+'.'+query),target);hits.add(id+'.'+query);
   if(eq){assert(parseInt(eq,16)<parseInt(query,16));title+=' / argument equality '+eq}
   const pair=ref+'.'+query;assert(!seen.has(pair));seen.add(pair);
  }
  if(matches.length)title+=' / callback field check bf3072e0cffae89e at '+matches.map(x=>x[3]).join(' ');
  titles.push([ref,title]);
 }
 assert.deepEqual([seen.size,hits.size,targets.size,Object.keys(links).length],[64,34,1889,54]);
 const n=f=>sites.filter(f).length;
 assert.deepEqual(['inline','saved','field','untraced'].map(k=>n(r=>r[4]===k)),[2403,186,122,458]);
 assert.deepEqual([n(r=>r[7]!==''),n(r=>r[10]),n(r=>r[11]),n(r=>!programs.has(r[0])),n(r=>!programs.has(r[0])&&r[6])],[59,831,382,17,14]);
 return titles.sort(([a],[b])=>a<b?-1:a>b?1:0);
}
function verify(db,local=false){
 const data={},fresh=local?scan(db):null;
 for(const k of Object.keys(cols)){
  const rows=db.prepare('SELECT * FROM callback_'+k+' ORDER BY rowid').all().map(Object.values);data[k]=rows;
  assert.equal(fs.readFileSync(file(k),'utf8').replaceAll('\r','')===csv(k,rows),true,k);
  if(local)assert.deepEqual(rows,fresh[k]);
 }
 assert.deepEqual(db.prepare("SELECT ref,title FROM catalog WHERE kind='callback' ORDER BY ref").all().map(Object.values),audit(db,data));
 console.log('Verified 3169 callback sites, 2711 bindings, 64 field matches and 34 distinct queries.');
}
if(require.main===module){
 const db=new (require('node:sqlite').DatabaseSync)(path.join(__dirname,'events.sqlite'));
 const data=scan(db),titles=audit(db,data);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='callback'");
 try{
  for(const [k,head] of Object.entries(cols)){
   const columns=head.split(' '),name='callback_'+k;
   db.exec('CREATE TABLE IF NOT EXISTS '+name+'('+columns.map(c=>c+' NOT NULL').join(',')+',PRIMARY KEY('+(k==='sites'?'program,site':'program,binding_site,query_site')+'));DELETE FROM '+name);
   const put=db.prepare('INSERT INTO '+name+' VALUES('+columns.map(()=>'?').join(',')+')');
   for(const row of data[k])put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(name);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(name,data[k].length,'Local script call and callback comparison. See Interaction-callbacks.md.');
   fs.writeFileSync(file(k),csv(k,data[k]).replaceAll('\n','\r\n'));
  }
  const put=db.prepare("INSERT INTO catalog VALUES('callback',?,?)");
  for(const row of titles)put.run(...row);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify,note};
