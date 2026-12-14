const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').trim().replaceAll('\r','');
const rows=f=>read(f).split('\n').slice(1).map(l=>l.split(','));
const digests={
 'Native-operand-checks.csv':'e8fb1cdab64e5f872ad170331a8b302fb47e0f5d94b2ec3d7afa26764bd4da89',
 'Native-operand-sites.csv':'866a280f018c9d05ed3e7f1d57fd7c12b4ad05971bb7ad608a907052f70fe5fa',
 'Script-clue-sites.csv':'fc9cd068300035d000797fdec7085cac412ed72f7a583a27b2c1fc96ffd4f9b0'
};
exports.verify=db=>{
 for(const [f,digest] of Object.entries(digests))assert.equal(crypto.createHash('sha256').update(read(f)).digest('hex'),digest);
 const prior=new Set(rows('Native-window-notes.csv').map(r=>r[0]));
 const scope=rows('Native-window-checks.csv').filter(r=>!prior.has(r[0]));
 const stats=rows('Native-operand-checks.csv');
 assert.equal(stats.length,123);
 assert.deepEqual(stats.map(r=>r.slice(0,3)),scope.map(r=>r.slice(0,3)));
 const values=new Map(db.prepare('SELECT hash,rva FROM natives').all().map(r=>[r.hash,r.rva]));
 const totals=db.prepare('SELECT count(*) n FROM routine_calls WHERE rva=?');
 let calls=0;
 for(const [h,v,n,br,pop,store,literal,next,hits] of stats){
  assert.equal(values.get(h),v);assert.equal(totals.get(v).n,+n);
  for(const c of [br,pop,store,literal,hits])assert(+c>=0&&+c<=+n);
  assert(+br+ +pop+ +store<=+n);assert(Boolean(next)===Boolean(+hits));calls+=+n;
 }
 assert.equal(calls,15709);
 const site=db.prepare('SELECT rva FROM routine_calls WHERE program=? AND routine=? AND site=?');
 const seen=new Set(),counts=new Map(),accepted=new Map(),held=new Map();
 for(const [h,id,r,s,tags] of rows('Native-operand-sites.csv')){
  const key=id+'@'+s;assert(!seen.has(key));seen.add(key);
  assert.equal(site.get(id,r,s).rva,values.get(h));
  for(const t of tags.split(' '))counts.set(h+t,1+(counts.get(h+t)||0));
 }
 assert.equal(seen.size,10041);
 for(const [h,status,tag,n,note] of rows('Native-operand-notes.csv')){
  assert.equal(counts.get(h+tag),+n);assert(!accepted.has(h)&&!held.has(h));
  assert.equal(status,note.startsWith('Keep open')?'review':'provisional');
  (status==='review'?held:accepted).set(h,note);
 }
 assert.equal(accepted.size,9);assert.equal(held.size,2);
 return {accepted,held};
};
exports.checkClues=(db,joaat)=>{
 const earlier=new Set(rows('Script-name-references.csv').map(r=>r[0]));
 const expected=rows('Script-call-checks.csv').map(r=>r[0]).filter(id=>!earlier.has(id));
 const clues=rows('Script-clues.csv');
 assert.equal(clues.length,12);assert.deepEqual(clues.map(r=>r[0]),expected);
 const wanted=new Set(),seen=new Set();
 for(const [id,terms,note] of clues){
  assert(note);for(const word of terms.split(' '))wanted.add(id+'@'+word);
 }
 const programs=new Map(db.prepare("SELECT id,json_extract(metadata,'$.code_bytes') n FROM programs").all().map(x=>[x.id,x.n]));
 for(const [id,word,k,r,s] of rows('Script-clue-sites.csv')){
  assert.equal(joaat(word),k);assert(parseInt(r,16)<=parseInt(s,16)&&parseInt(s,16)<programs.get(id));
  assert(!seen.has(id+'@'+s));seen.add(id+'@'+s);wanted.delete(id+'@'+word);
 }
 assert.equal(seen.size,116);assert.equal(wanted.size,0);
};
