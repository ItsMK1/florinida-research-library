// The portable checks validate the pinned classifications against both local databases.
// Running scan-native-signatures.cjs with private listings reproduces the opcode evidence.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
exports.verify=function(db,resources){
 const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8').replaceAll('\r','');
 const raw=read('Native-signature-sites.csv');
 assert.equal(require('node:crypto').createHash('sha256').update(raw).digest('hex'),'4599da3bc5b6e128a823478149a3561df64eb2bd46ff977f3073cb9a65061431');
 const rows=raw.trimEnd().split('\n').slice(1).map(l=>l.split(','));
 const goal='3c04220',off='3c06ea0',text='44cb470',take='4bf9c50',reg='4bf79f0';
 const select=rva=>rows.filter(r=>r[3]===rva),key=r=>r[0]+'@'+r[2];
 const stored=new Set(select(goal).filter(r=>r[6]).map(r=>r[0]+'@'+r[6])),used=new Set();
 const regs=new Set(select(reg).map(r=>r[4]).filter(Boolean));
 const tables=new Set(resources.prepare("SELECT joaat FROM files WHERE kind='zldbmt' AND path LIKE '%/american_%'").all().map(r=>r.joaat));
 assert.equal(tables.size,2347);
 const original=new Map(read('Native-goal-results.csv').trim().split('\n').slice(1).map(l=>l.split(',')).map(r=>[key(r),r[3]]));
 const calls=new Map(db.prepare('SELECT * FROM routine_calls WHERE rva IN (?,?,?,?,?)').all(goal,off,text,take,reg).map(r=>[r.program+'@'+r.site,r]));
 for(const r of rows){
  const [program,routine,site,rva,id,kind,slot,match]=r,c=calls.get(key(r));
  assert(c&&calls.delete(key(r)));
  assert.deepEqual([routine,rva,rva===reg?2:1,rva===reg||rva===off?0:1],[c.routine,c.rva,c.argc,c.results]);
  assert.equal(match,id&&rva===text&&tables.has(id)?'text_table':id&&rva===take&&regs.has(id)?'registration_key':'');
  if(rva===goal)assert.equal(original.get(key(r)),({field32:'instance_field',static_store:'static_field'})[kind]||kind);
  if(rva===off){assert.equal(kind,'static_read32');used.add(program+'@'+slot)}
 }
 for(const c of calls.values())assert.equal(c.rva,off);
 assert.equal(stored.size,4);assert.deepEqual(stored,used);
 assert.deepEqual([goal,text,take,reg,off].map(x=>select(x).length),[3973,227,167,178,8]);
 const counts=k=>rows.filter(r=>r[5]===k).length;
 assert.deepEqual(['field32','static_store','test32','test64','array_ref','field_ref'].map(counts),[234,6,1,102,39,21]);
 for(const [rva,n,m,distinct] of [[text,171,165,50],[take,101,83,76],[reg,138,0,0]]){
  const keys=select(rva).filter(r=>r[4]),matched=keys.filter(r=>r[7]);
  assert.deepEqual([keys.length,matched.length,new Set(matched.map(r=>r[4])).size],[n,m,distinct]);
 }
 const notes=new Map([
  ['a2bd4f18e965537b','Goal context activation favored. VISE v0.6.0 reports a 32-bit result. 234 results enter 32-bit fields. Six stores share four program-specific static slots with eight deactivation reads. Shared type slot 8 before 2886 calls and slot 9 before 2884 deactivations. Both local readers count 3973 sites versus 3969 in OpenRage. Exact handle semantics unverified'],
  ['0aefbbf666eba88c','Text block request favored. 165 constructed inputs match 50 local text tables. One direct 32-bit test agrees with the Boolean result reported by VISE v0.6.0. Most results are discarded'],
  ['873f10c9063a3585','Animation scene ownership label favored. 102 results face 64-bit tests and 60 enter reference storage. 83 inputs recur near scene registration. VISE v0.6.0 reports a 64-bit result. Ownership transfer unverified']
 ]);
 for(const [rva,hash] of [[goal,'a2bd4f18e965537b'],[text,'0aefbbf666eba88c'],[take,'873f10c9063a3585']]){
  assert.equal(db.prepare('SELECT hash FROM natives WHERE rva=?').get(rva).hash,hash);
 }
 return notes;
};
