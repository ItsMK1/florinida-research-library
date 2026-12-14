// Compare native calls within 128 bytes on either side in the same routine.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').trim().replaceAll('\r','');
const rows=f=>read(f).split('\n').slice(1).map(s=>s.split(','));
const output='Native-window-checks.csv';
function compare(db){
 const previous=new Set(rows('Native-parent-notes.csv').map(r=>r[0]));
 const scope=rows('Native-parent-checks.csv').filter(r=>!previous.has(r[0]));
 const stats=new Map(scope.map(([hash,v,n])=>[v,{hash,v,n:+n,total:0,before:new Map(),after:new Map(),programs:new Map(),sites:[]}]));
 assert.equal(stats.size,142);
 const count=(map,key)=>map.set(key,(map.get(key)||0)+1);
 const calls=db.prepare('SELECT routine,site,rva FROM routine_calls WHERE program=? ORDER BY site');
 for(const {id} of db.prepare('SELECT id FROM programs ORDER BY id').all()){
  const all=calls.all(id);
  for(let j=0;j<all.length;j++){
   const {routine,site,rva}=all[j],s=stats.get(rva);if(!s)continue;
   const pos=parseInt(site,16);
   s.total++;count(s.programs,id);
   const context={id,routine,site,before:new Map(),after:new Map()};
   for(const step of [-1,1]){
    const side=step<0?'before':'after';
    for(let k=j+step;k>=0&&k<all.length;k+=step){
     const c=all[k],delta=(parseInt(c.site,16)-pos)*step;
     if(delta>128||c.routine!==routine)break;
     if(c.rva===rva||context[side].has(c.rva))continue;
     context[side].set(c.rva,c.site);count(s[side],c.rva);
    }
   }
   s.sites.push(context);
  }
 }
 let total=0,empty=0;
 for(const s of stats.values()){assert.equal(s.total,s.n);total+=s.total;if(!s.total)empty++}
 assert.equal(total,16096);assert.equal(empty,14);
 return stats;
}
const pairsFile='Native-window-sites.csv';
function build(db){
 const notes=rows('Native-window-notes.csv');
 const selected=new Map(notes.map(([hash,peer,b,a,note])=>[hash,{peer,b:+b,a:+a,note}]));
 assert.equal(notes.length,19);assert.equal(selected.size,19);
 const identities=new Map(db.prepare('SELECT rva,hash FROM natives').all().map(r=>[r.rva,r.hash]));
 const lines=['hash,rva,sites,programs,sites_with_prior_peer,sites_with_later_peer,top_prior_rva,top_prior_sites,top_later_rva,top_later_sites,selected_peer_rva,selected_prior_sites,selected_later_sites'];
 const pairs=['hash,program,routine,target_site,peer_rva,peer_site,direction'];
 const decisions=new Map();
 const top=map=>[...map].sort(([a,x],[b,y])=>y-x||(a<b?-1:1))[0]||['',0];
 for(const s of compare(db).values()){
  assert.equal(identities.get(s.v),s.hash);
  const note=selected.get(s.hash);
  if(note){
   assert(identities.has(note.peer)&&note.note&&note.b+note.a>0);
   assert.equal(s.before.get(note.peer)||0,note.b);
   assert.equal(s.after.get(note.peer)||0,note.a);
   for(const p of s.sites)for(const side of ['before','after']){
    const match=p[side].get(note.peer);
    if(match)pairs.push([s.hash,p.id,p.routine,p.site,note.peer,match,side].join(','));
   }
   decisions.set(s.hash,note.note);
  }
  lines.push([s.hash,s.v,s.n,s.programs.size,s.sites.filter(p=>p.before.size).length,
   s.sites.filter(p=>p.after.size).length,...top(s.before),...top(s.after),note?.peer||'',note?.b||0,note?.a||0].join(','));
 }
 assert.equal(decisions.size,19);
 return {tables:[[output,lines.join('\n')],[pairsFile,pairs.join('\n')]],decisions};
}
exports.verify=db=>{
 const {tables,decisions}=build(db);
 for(const [f,csv] of tables)assert.equal(read(f),csv);
 return decisions;
};
if(require.main===module){
 const db=new (require('node:sqlite').DatabaseSync)(path.join(__dirname,'events.sqlite'),{readOnly:true});
 for(const [f,csv] of build(db).tables){
  fs.writeFileSync(path.join(__dirname,f),csv.replaceAll('\n','\r\n')+'\r\n');
  console.log(f,csv.split('\n').length-1);
 }
 db.close();
}
