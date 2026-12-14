// External routine references can suggest search vocabulary. They do not establish names.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').trim().replaceAll('\r','');
const ids=f=>read(f).split('\n').slice(1).map(row=>row.split(',')[0]);
const file='Script-call-checks.csv';
function build(db){
 const excluded=new Set(ids('Script-name-layouts.csv'));
 const targets=ids('Script-layout-checks.csv').filter(id=>!excluded.has(id));
 const names=new Map(db.prepare('SELECT id,name FROM program_names ORDER BY id').all().map(x=>[x.id,x.name]));
 for(const id of targets)names.delete(id);
 assert.equal(targets.length,14);assert.equal(names.size,732);
 const refs=new Map(),frequency=new Map();
 for(const {program,callee_program,callee} of db.prepare('SELECT DISTINCT program,callee_program,callee FROM direct_calls WHERE program<>callee_program ORDER BY program,callee_program,callee').iterate()){
  const key=callee_program+'@'+callee;
  if(!refs.has(program))refs.set(program,new Set());
  refs.get(program).add(key);
  frequency.set(key,1+(frequency.get(key)||0));
 }
 const lines=['id,external_targets,first_id,first_name,first_shared,first_weight,second_id,second_name,second_shared,second_weight,third_id,third_name,third_shared,third_weight'];
 for(const id of targets){
  const calls=refs.get(id)||new Set(),scores=[];
  for(const [other,name] of names){
   const peers=refs.get(other);if(!peers)continue;
   let shared=0,weight=0;
   for(const key of calls)if(peers.has(key)){shared++;weight+=1/frequency.get(key)}
   if(shared)scores.push({other,name,shared,weight});
  }
  scores.sort((a,b)=>b.weight-a.weight||b.shared-a.shared||(a.other<b.other?-1:1));
  const row=[id,calls.size,...scores.slice(0,3).flatMap(x=>[x.other,x.name,x.shared,x.weight.toFixed(6)])];
  while(row.length<14)row.push('');
  lines.push(row.join(','));
 }
 return lines.join('\n');
}
exports.verify=db=>assert.equal(read(file),build(db));
if(require.main===module){
 const db=new (require('node:sqlite').DatabaseSync)(path.join(__dirname,'events.sqlite'),{readOnly:true});
 fs.writeFileSync(path.join(__dirname,file),build(db).replaceAll('\n','\r\n')+'\r\n');db.close();
}
