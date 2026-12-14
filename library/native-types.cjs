// Verify type numbers against module ranges, released program metadata and exact native sites.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
exports.verify=db=>{
 const text=fs.readFileSync(path.join(__dirname,'Native-type-sites.csv'),'utf8').trim().replaceAll('\r','');
 assert.equal(require('node:crypto').createHash('sha256').update(text).digest('hex'),'666869b46145737f48074ae41fdbb696edfbd789490ff9014faa463bf1cd0da2');
 const site=db.prepare('SELECT rva FROM routine_calls WHERE program=? AND routine=? AND site=?');
 const resolve=db.prepare('SELECT target,first_type FROM script_imports WHERE program=? AND first_type<=? AND end_type>?');
 const seen=new Set(),fields=new Set(),numbers=new Set(),scripts=new Set(),peers=new Set(),on=new Set(),off=new Set();
 const peer=db.prepare("SELECT 1 FROM routine_calls WHERE program=? AND routine=? AND rva IN ('4468f90','44690f0','44691c0','446a160','446a410','446a6e0','446a780','446a810','446a870') LIMIT 1");
 let active=0,inactive=0,flags=0,clean=0,related=0;
 for(const line of text.split('\n').slice(1)){
  const [id,r,s,v,t,raw,owner,idx,slot,bytes,other,pop]=line.split(',');
  assert(!seen.has(id+'@'+s));seen.add(id+'@'+s);
  assert.equal(site.get(id,r,s).rva,v);assert(parseInt(t,16)>=parseInt(r,16)&&parseInt(t,16)<parseInt(s,16));
  const n=parseInt(raw,16),m=resolve.get(id,n,n);
  assert.equal(m.target,owner);assert.equal(n-m.first_type,+idx);
  if(v==='446a360'){
   assert.equal(owner,'48391b87');assert.equal(+idx,624);assert(bytes&&!slot);
   flags++;if(!+other)clean++;
   numbers.add(raw);scripts.add(id);for(const b of bytes.split(' '))fields.add(b);
   if(peer.get(id,r)){related++;peers.add(id)}
  }else{
   assert.equal(owner,'08d17348');assert.equal(+idx,17426);assert(!bytes&&!+other);
   if(v==='3c04220'){assert.equal(slot,'8');assert.equal(pop,'1');active++;on.add(id+'@'+r)}
   else{assert.equal(v,'3c06ea0');assert.equal(slot,'9');inactive++;off.add(id+'@'+r)}
  }
 }
 assert.equal(flags,db.prepare("SELECT count(*) n FROM routine_calls WHERE rva='446a360'").get().n);
 assert.deepEqual([flags,clean,related,peers.size,fields.size,numbers.size,scripts.size],[129,128,27,19,36,45,50]);
 assert.deepEqual([active,inactive,[...on].filter(k=>off.has(k)).length],[2886,2884,961]);
 assert.equal(db.prepare("SELECT hash FROM natives WHERE rva='446a360'").get().hash,'abadde9e489fcd2a');
 return {hash:'abadde9e489fcd2a',note:'Robbery flags favored. At all 129 sites the nearest allocation resolves to native type 624 with byte field writes. At 27 sites the routine contains another proposed robbery operation. Type name and flag meanings remain unknown',
 goal:'The shared type at index 17426 uses slot 8 before 2886 calls and slot 9 before 2884 proposed deactivations with the same literal. The activation result is discarded throughout this subset. All eight distinct set-current inputs also appear at 3129 activation sites. The signature conflict remains open'};
};
