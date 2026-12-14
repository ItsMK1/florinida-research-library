// One layer up the static call graph. Never infer that a branch actually ran.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').trim().replaceAll('\r','');
const data=f=>read(f).split('\n').slice(1).map(s=>s.split(','));
const file='Native-parent-checks.csv';
function build(db){
 const prior=new Set(data('Native-routine-notes.csv').map(r=>r[0]));
 const scope=data('Native-routine-checks.csv').filter(r=>!prior.has(r[0]));
 const selected=new Map(data('Native-parent-notes.csv').map(([hash,peer,hits,patterns,decision])=>[hash,{peer,hits:+hits,patterns:+patterns,decision}]));
 assert.equal(scope.length,161);assert.equal(selected.size,19);
 const calls=db.prepare('SELECT program,routine,count(*) n FROM routine_calls WHERE rva=? GROUP BY program,routine');
 const parents=db.prepare('SELECT program,caller,sites FROM direct_calls WHERE callee_program=? AND callee=?');
 const peers=db.prepare('SELECT DISTINCT rva FROM routine_calls WHERE program=? AND routine=?');
 const site=db.prepare('SELECT rva FROM routine_calls WHERE program=? AND routine=? AND site=?');
 const id=db.prepare('SELECT hash FROM natives WHERE rva=?');
 const patterns=new Map(),positions=new Set();
 assert.equal(require('node:crypto').createHash('sha256').update(read('Native-pattern-sites.csv')).digest('hex'),'bfbb55e071e9f41db36376996f826813e1d0c0881067043d496ad4107e55495d');
 for(const [v,p,r,s] of data('Native-pattern-sites.csv')){
  const key=p+'@'+s;assert(!positions.has(key));positions.add(key);
  assert.equal(site.get(p,r,s).rva,v);
  patterns.set(v,1+(patterns.get(v)||0));
 }
 const lines=['hash,rva,sites,direct_routines,incoming_calls,parent_routines,parents_without_direct_call,parent_programs,top_peer_rva,top_peer_parents,selected_peer_rva,selected_peer_parents,pattern_sites'];
 const decisions=new Map();
 let total=0,empty=0,checked=0;
 for(const [hash,v,n,p,k] of scope){
  assert.equal(id.get(v).hash,hash);
  const direct=calls.all(v),same=new Set(),all=new Map(),counts=new Map(),programs=new Set();
  assert.equal(direct.length,+k);assert.equal(direct.reduce((t,x)=>t+x.n,0),+n);
  total+=+n;if(!+n)empty++;
  let incoming=0,other=0;
  for(const r of direct){
   same.add(r.program+'@'+r.routine);
   for(const a of parents.all(r.program,r.routine)){
    all.set(a.program+'@'+a.caller,a);incoming+=a.sites;
   }
  }
  // A parent that calls two target routines counts once. Omit parents
  // already containing the target when tallying other native IDs.
  for(const [key,a] of all){
   programs.add(a.program);if(same.has(key))continue;
   other++;
   for(const {rva:w} of peers.all(a.program,a.caller))counts.set(w,1+(counts.get(w)||0));
  }
  const top=[...counts].sort(([a,x],[b,y])=>y-x||(a<b?-1:1))[0]||['',0];
  const note=selected.get(hash),num=patterns.get(v)||0;
  if(note){
   assert(note.decision&&(note.hits||note.patterns));
   assert.equal(note.patterns,num);assert.equal(note.hits,counts.get(note.peer)||0);
   assert.equal(Boolean(note.peer),note.hits>0);
   decisions.set(hash,note.decision);checked+=num;
  }else assert.equal(num,0);
  lines.push([hash,v,n,k,incoming,all.size,other,programs.size,...top,note?.peer||'',note?.hits||0,num].join(','));
 }
 assert.equal(total,16664);assert.equal(empty,14);assert.equal(decisions.size,19);
 assert.equal(checked,positions.size);
 return {csv:lines.join('\n'),decisions};
}
exports.verify=db=>{
 const {csv,decisions}=build(db);assert.equal(read(file),csv);return decisions;
};
if(require.main===module){
 const db=new (require('node:sqlite').DatabaseSync)(path.join(__dirname,'events.sqlite'),{readOnly:true});
 fs.writeFileSync(path.join(__dirname,file),build(db).csv.replaceAll('\n','\r\n')+'\r\n');db.close();
 console.log('Checked 161 cases across 16664 sites');
}
