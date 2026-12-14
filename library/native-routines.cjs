// Count each native once per program and routine. The previous 217 minus
// the previous 37 decisions give a stable scope even after rerunning the import.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
const file=path.join(__dirname,'Native-routine-checks.csv');
function build(db){
 const prior=new Set(read('Native-neighbor-notes.csv').map(r=>r[0]));
 const scope=read('Native-neighbors.csv').filter(r=>!prior.has(r[0]));
 assert.equal(scope.length,180);
 const notes=new Map(read('Native-routine-notes.csv').map(([hash,peer,count,reason])=>[hash,{peer,count:+count,reason}]));
 assert.equal(notes.size,19);
 const cases=new Map(scope.map(([hash,rva,n,p,k])=>[rva,{hash,n:+n,p:+p,k:+k,seen:0,routines:new Map()}]));
 const rows=db.prepare('SELECT n.rva,n.hash,coalesce(r.status,n.confidence) status FROM natives n LEFT JOIN native_label_review r USING(hash)').all();
 const eligible=new Set(rows.filter(r=>!cases.has(r.rva)&&!['review','estimate','unnamed'].includes(r.status)).map(r=>r.rva));
 for(const {rva,hash} of rows)if(cases.has(rva))assert.equal(cases.get(rva).hash,hash);
 const counts=new Map(),programs=new Map(),bump=(m,k)=>m.set(k,(m.get(k)||0)+1);
 const select=db.prepare('SELECT routine,rva FROM routine_calls WHERE program=?');
 for(const {id} of db.prepare('SELECT id FROM programs ORDER BY id').all()){
  const groups=new Map();
  for(const {routine,rva} of select.all(id)){
   if(!groups.has(routine))groups.set(routine,new Set());
   groups.get(routine).add(rva);
   if(!programs.has(rva))programs.set(rva,new Set());
   programs.get(rva).add(id);
   if(cases.has(rva))cases.get(rva).seen++;
  }
  for(const group of groups.values())for(const v of group){
   bump(counts,v);
   const row=cases.get(v);
   if(row)for(const w of group)if(eligible.has(w))bump(row.routines,w);
  }
 }
 const overlap=(v,w)=>[...(programs.get(v)||[])].filter(id=>programs.get(w)?.has(id)).length;
 assert.equal(overlap('3c1a050','3c1a920'),159);
 const lines=['hash,rva,sites,programs,routines,peer1_rva,shared1,peer1_routines,peer2_rva,shared2,peer2_routines,peer3_rva,shared3,peer3_routines,selected_peer_rva,shared_routines,selected_peer_routines,shared_programs'];
 const decisions=new Map();
 let total=0,empty=0;
 for(const [v,r] of cases){
  assert.equal(r.n,r.seen);assert.equal(r.p,programs.get(v)?.size||0);assert.equal(r.k,counts.get(v)||0);
  total+=r.seen;if(!r.seen)empty++;
  // For a fixed target, rank by squared cosine similarity of binary routine sets.
  const sorted=[...r.routines].sort(([a,x],[b,y])=>y*y*counts.get(a)-x*x*counts.get(b)||(a<b?-1:1));
  const top=Array.from({length:3},(_,i)=>sorted[i]?[...sorted[i],counts.get(sorted[i][0])]:['',0,0]).flat();
  const note=notes.get(r.hash);
  const chosen=['',0,0,0];
  if(note){
   const {peer,count,reason}=note;
   assert(eligible.has(peer)&&count>0&&reason);assert.equal(r.routines.get(peer),count);
   chosen.splice(0,4,peer,count,counts.get(peer),overlap(v,peer));
   decisions.set(r.hash,reason);
  }
  lines.push([r.hash,v,r.seen,r.p,r.k,...top,...chosen].join(','));
 }
 assert.equal(decisions.size,19);assert.equal(total,19766);assert.equal(empty,14);
 return {csv:lines.join('\n')+'\n',decisions};
}
exports.verify=db=>{
 const {csv,decisions}=build(db);
 assert.equal(fs.readFileSync(file,'utf8').replaceAll('\r',''),csv);
 return decisions;
};
if(require.main===module){
 const db=new (require('node:sqlite').DatabaseSync)(path.join(__dirname,'events.sqlite'),{readOnly:true});
 fs.writeFileSync(file,build(db).csv.replaceAll('\n','\r\n'));db.close();
 console.log('Checked 180 cases across 19766 sites');
}
