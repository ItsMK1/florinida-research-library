// Verify local site relationships in the portable library without private listings.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
function rows(file,digest){
 const text=fs.readFileSync(path.join(__dirname,file),'utf8').trim().replaceAll('\r','');
 if(digest)assert.equal(crypto.createHash('sha256').update(text).digest('hex'),digest);
 return text.split('\n').slice(1).map(l=>l.split(','));
}
exports.verify=db=>{
 const inputs=rows('Native-input-sites.csv','0556cf09459bdd3a92bfef6206f26cdb096abacae9a33dabc5bc42e5fbe13d70');
 const samples=rows('Script-shared-constants.csv','dbd88d12e84a6b8f11e12ba2d6a6cbd9b983b69889929008e7d124ef53117a1a');
 const at=db.prepare('SELECT rva,argc,results FROM routine_calls WHERE program=? AND routine=? AND site=?');
 const seen=new Set(),byTarget=new Map(),scope=new Set();
 const counts={};
 for(const [id,r,s,v,p,ps,kind] of inputs){
  const key=id+'@'+s;assert(!seen.has(key));seen.add(key);
  const target=at.get(id,r,s);assert.equal(target.rva,v);assert.equal(target.argc,1);
  byTarget.set(v,1+(byTarget.get(v)||0));
  if(!p){assert(!ps&&!kind);continue}
  assert(['adjacent','peek'].includes(kind));assert(parseInt(ps,16)<parseInt(s,16));
  const producer=at.get(id,r,ps);assert.equal(producer.rva,p);assert.equal(producer.results,1);
  counts[v]??={};counts[v][p]=(counts[v][p]||0)+1;
  if(v==='4503000')scope.add(id);
 }
 assert.equal(seen.size,11225);assert.equal(scope.size,12);
 for(const [v,n] of byTarget)assert.equal(db.prepare('SELECT count(*) n FROM routine_calls WHERE rva=?').get(v).n,n);
 assert.deepEqual(counts,{
  '4503000':{'4500f10':31,'4500eb0':14,'44fbfc0':2},
  '45013e0':{'4501320':85},'4503310':{'4501320':5},'4502ee0':{'4504dd0':2},
  '45025d0':{'4500f10':284,'4500eb0':26},'450a950':{'4500f70':7,'4500eb0':2},
  '4502530':{'4500f10':35,'4500eb0':2,'4500f70':2},'44ff740':{'4500f10':95,'4500eb0':11},'4502e80':{'4500eb0':4}
 });
 const other=new Set(),groups=new Map(),clues=new Map(rows('Script-clues.csv').map(([id])=>[id,[]]));
 const fn=db.prepare("SELECT json_extract(metadata,'$.code_bytes') n FROM programs JOIN procedures ON programs.id=procedures.program WHERE id=? AND routine=?");
 for(const [literal,id,r,s,n] of samples){
  assert(parseInt(r,16)<=parseInt(s,16)&&parseInt(s,16)<fn.get(id,r).n);
  if(!groups.has(literal))groups.set(literal,new Set());
  const ids=groups.get(literal);assert(!ids.has(id));ids.add(id);
  if(clues.has(id))clues.get(id).push(literal);else other.add(id);
 }
 for(const [key,ids] of groups){
  assert(ids.size>=2&&ids.size<=6&&[...ids].some(id=>clues.has(id))&&[...ids].some(id=>!clues.has(id)));
 }
 for(const [k,,,,n] of samples)assert.equal(groups.get(k).size,+n);
 assert.equal(groups.size,420);assert.equal(samples.length,1333);assert.equal(other.size,268);
 assert.deepEqual([...clues.values()].map(x=>x.length),[19,50,11,4,2,42,25,7,5,6,239,12]);
 return {clues,detail:'At 47 sites in 12 programs an interaction option lookup or addition supplies the input. All 90 matches for two player functions use GET_PLAYER_INDEX. '+require('./interactions.cjs').note};
};
