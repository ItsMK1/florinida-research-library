// Verify the archived observations without the local instruction listings.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const read=(f,digest)=>{
 const text=fs.readFileSync(path.join(__dirname,f),'utf8').trim().replaceAll('\r','');
 if(digest)assert.equal(crypto.createHash('sha256').update(text).digest('hex'),digest);
 return text.split('\n').slice(1).map(l=>l.split(','));
};
exports.verify=db=>{
 const br=read('Native-branch-sites.csv','c45e54929d2aec2ce4687cc44f46046746a795de6d82202f2b20ad564eb0f206');
 const goal=read('Native-goal-results.csv','f953fd484f4310f01c1e0553de1efc411b305a1afc58f6d4102ff247eeccc72c');
 const notes=new Map(read('Native-branch-notes.csv'));
 const query=db.prepare('SELECT rva,argc FROM routine_calls WHERE program=? AND routine=? AND site=?');
 for(const [v,data] of [['4503000',br],['3c04220',goal]]){
  const hash=db.prepare('SELECT hash FROM natives WHERE rva=?').get(v).hash;
  assert(notes.get(hash).startsWith('Keep open'));
  const seen=new Set();
  for(const [id,r,s] of data){
   const key=id+'@'+s;assert(!seen.has(key));seen.add(key);
   assert.equal(query.get(id,r,s).rva,v);
  }
  assert.equal(seen.size,db.prepare('SELECT count(*) n FROM routine_calls WHERE rva=?').get(v).n);
 }
 const peers=['450a950','44ff740','4502e80','45025d0','4502530'];
 const programs=new Set(),modes={};
 for(const row of br){
  const [id,r,s,branch]=row;
  assert(['nz','z','none'].includes(branch));
  for(const k of [4,7]){
   const [mode,site,v]=row.slice(k,k+3);
   if(!mode){assert(!site&&!v);continue}
   assert(branch!=='none'&&site!==s);
   const call=query.get(id,r,site);
   assert.equal(call.rva,v);assert.equal(call.argc,1);
   if(peers.includes(v)){
    assert.equal(k,4);programs.add(id);modes[mode]=(modes[mode]||0)+1;
   }
  }
 }
 assert.equal(programs.size,104);
 assert.deepEqual(modes,{single_load:217,indexed:191,saved_local:416,field_chain:264});
 assert.deepEqual(peers.map(v=>br.filter(r=>r[6]===v).length),[456,267,142,124,99]);
 const fields=goal.filter(r=>r[3].endsWith('_field'));
 const same=fields.filter(r=>+r[4]>0);
 assert.equal(fields.length,240);assert.equal(same.length,225);
 assert.equal(new Set(same.map(x=>x[0])).size,71);
 assert.equal(goal.filter(r=>r[3]==='discard').length,3721);
 assert.equal(notes.size,2);return notes;
};
if(require.main===module){
 const db=new (require('node:sqlite').DatabaseSync)(path.join(__dirname,'events.sqlite'),{readOnly:true});
 exports.verify(db);db.close();console.log('Verified 5896 disputed calls and their follow-up evidence.');
}
