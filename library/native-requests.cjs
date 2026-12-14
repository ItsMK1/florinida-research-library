// Verify local site relationships in the portable library without private listings.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
function rows(file,digest){
 const text=fs.readFileSync(path.join(__dirname,file),'utf8').trim().replaceAll('\r','');
 if(digest)assert.equal(crypto.createHash('sha256').update(text).digest('hex'),digest);
 return text.split('\n').slice(1).map(l=>l.split(','));
}
exports.verify=db=>{
 const data=rows('Native-request-sites.csv','aabd44897199c89ddef116d470c82c83c1dd69d8a535a439f74124b259f0e895');
 const notes=new Map(rows('Native-request-notes.csv'));
 const at=db.prepare('SELECT rva,argc,results FROM routine_calls WHERE program=? AND routine=? AND site=?');
 const seen=new Set();
 for(const [v,n,out,peer,matched,same,programs] of [['44fd680',689,0,'4507d60',306,61,49],['4bc6130',529,1,'4bc9180',456,248,124],['4466ee0',238,1,'4467430',2,1,2]]){
  const subset=data.filter(r=>r[3]===v),links=subset.filter(r=>r[8]);
  assert.equal(subset.length,n);assert.equal(db.prepare('SELECT count(*) n FROM routine_calls WHERE rva=?').get(v).n,n);
  const hash=db.prepare('SELECT hash FROM natives WHERE rva=?').get(v).hash;
  assert(notes.has(hash)&&!notes.get(hash).startsWith('Keep open'));
  assert.equal(links.length,matched);assert.equal(links.filter(r=>r[1]===r[8]).length,same);
  assert.equal(new Set(links.map(r=>r[0])).size,programs);
  for(const [id,r,s,,pattern,key,slot,f,rr,ss,p,cs,cv] of subset){
   assert(!seen.has(id+'@'+s));seen.add(id+'@'+s);
   assert.deepEqual({...at.get(id,r,s)},{rva:v,argc:3,results:out});
   if(!rr){assert(!ss&&!p&&!cs&&!cv);continue}
   const partner=at.get(id,rr,ss);assert.equal(p,peer);assert.equal(partner.rva,peer);
   if(v==='44fd680'){assert.equal(pattern,'slot_reason');assert(key&&/^[0-7]$/.test(slot));assert.equal(partner.argc,3)}
   if(v==='4bc6130'){assert(f);assert.equal(partner.argc,1)}
   if(v==='4466ee0'){
    assert.equal(pattern,'tag_scope');assert(key&&slot);assert.equal(partner.results,2);
    assert.equal(at.get(id,rr,cs).rva,cv);assert(['4bd0500','4bf8da0'].includes(cv));
    assert.equal(db.prepare('SELECT confidence FROM natives WHERE rva=?').get(cv).confidence,'corroborated');
   }
  }
 }
 assert.equal(notes.size,3);assert.equal(seen.size,1456);assert.equal(data.length,seen.size);
 assert.equal(data.filter(r=>r[4]==='field_zeroed').length,137);
 assert.equal(data.filter(r=>r[4]==='slot_reason').length,425);
 assert.equal(data.filter(r=>r[4]==='tag_scope').length,31);
 assert.equal(data.filter(r=>r[4]==='preset').length,434);
 return notes;
};
exports.checkKeys=joaat=>{
 const data=rows('Native-request-sites.csv').filter(r=>r[4]==='preset');
 const keys=rows('Native-control-keys.csv');assert.equal(new Set(keys.map(r=>r[0])).size,9);
 let total=0;
 for(const [key,name,sites,scripts] of keys){
  assert.equal(joaat(name),key);
  const matches=data.filter(r=>r[5].padStart(8,'0')===key);
  assert.equal(matches.length,+sites);assert.equal(new Set(matches.map(r=>r[0])).size,+scripts);total+=matches.length;
 }
 assert.equal(total,51);assert.equal(joaat('ped'),'34d90761');
};
