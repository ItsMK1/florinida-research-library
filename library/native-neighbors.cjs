// Rebuild from the published database, without the game or any private listings.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
const top=(m,n=1)=>{
 const pairs=[...m].sort(([a,x],[b,y])=>y-x||(a<b?-1:1));
 return Array.from({length:n},(_,i)=>pairs[i]||['',0]).flat();
};
function build(db){
 const previous=new Set(read('Native-alias-notes.csv').map(r=>r[0]));
 const scope=read('Native-conflict-checks.csv').filter(r=>!previous.has(r[0]));
 assert.equal(scope.length,217);
 const cases=new Map(scope.map(([hash,rva,sites,callers])=>[rva,{hash,sites:+sites,callers:+callers,seen:0,programs:new Set(),routines:new Set(),before:new Map(),after:new Map(),adjIn:new Map(),adjOut:new Map(),near:new Map()}]));
 const count=(m,k)=>m.set(k,1+(m.get(k)||0));
 const ordered=db.prepare('SELECT routine,site,rva FROM routine_calls WHERE program=? ORDER BY length(site),site');
 for(const {id} of db.prepare('SELECT id FROM programs ORDER BY id').all()){
  const calls=ordered.all(id);
  for(const [i,x] of calls.entries()){
   const row=cases.get(x.rva);if(!row)continue;
   row.seen++;row.programs.add(id);row.routines.add(id+'@'+x.routine);
   const group=new Set();
   for(const dir of [-1,1]){
    for(let step=1;step<=3;step++){
     const y=calls[i+dir*step];if(!y||y.routine!==x.routine)break;
     if(step===1){
      count(dir<0?row.before:row.after,y.rva);
      if(parseInt(y.site,16)-parseInt(x.site,16)===dir*8)count(dir<0?row.adjIn:row.adjOut,y.rva);
     }
     if(y.rva!==x.rva)group.add(y.rva);
    }
   }
   for(const key of group)count(row.near,key);
  }
 }
 const lines=['hash,rva,sites,programs,routines,prior_rva,prior_count,next_rva,next_count,adjacent_before_rva,adjacent_before_count,adjacent_after_rva,adjacent_after_count,neighbor1_rva,sites1,neighbor2_rva,sites2,neighbor3_rva,sites3'];
 let total=0;
 for(const [rva,r] of cases){
  assert.equal(r.sites,r.seen);assert.equal(r.callers,r.programs.size);total+=r.seen;
  lines.push([r.hash,rva,r.seen,r.programs.size,r.routines.size,...top(r.before),...top(r.after),...top(r.adjIn),...top(r.adjOut),...top(r.near,3)].join(','));
 }
 assert.equal(total,26731);assert.equal(lines.length,218);
 return lines.join('\r\n')+'\r\n';
}
module.exports=build;
module.exports.verify=function verify(db){
 const actual=build(db).trim().split(/\r?\n/);
 const header=actual.shift().split(',');
 const rows=new Map(actual.map(s=>s.split(',')).map(r=>[r[0],r]));
 assert.deepEqual(read('Native-neighbors.csv'),[...rows.values()]);
 const decisions=new Map();
 for(const [hash,metric,peer,count,reason] of read('Native-neighbor-notes.csv')){
  const row=rows.get(hash),i=header.indexOf(metric);
  assert(row&&i>=5&&i%2===1&&+count>0&&reason&&!decisions.has(hash));
  assert.equal(row[i],peer);assert.equal(row[i+1],count);
  assert(reason.includes('('+count+'/'+row[2]+' for '));
  decisions.set(hash,reason);
 }
 assert.equal(decisions.size,37);
 return decisions;
};
if(require.main===module){
 const db=new (require('node:sqlite').DatabaseSync)(path.join(__dirname,'events.sqlite'),{readOnly:true});
 fs.writeFileSync(path.join(__dirname,'Native-neighbors.csv'),build(db));db.close();
 console.log('Checked 26,731 calls across 217 native IDs');
}
