// Compare layout positions for the 20 programs under review in this pass.
// Proximity is a vocabulary hint only. It never assigns a program name.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=path.join(__dirname,'Script-layout-checks.csv');
function build(db){
 const named=new Map(db.prepare('SELECT id,name FROM program_names').all().map(x=>[x.id,x.name]));
 const scope=db.prepare('SELECT id FROM programs EXCEPT SELECT id FROM program_names').all().map(x=>x.id);
 for(const f of ['Script-name-layouts.csv','Script-name-references.csv','Script-name-kerosene.csv','Script-name-recordings.csv','Script-name-tasks.csv','Script-name-community.csv'])for(const line of fs.readFileSync(path.join(__dirname,f),'utf8').trim().split(/\r?\n/).slice(1)){
  const id=line.split(',')[0];assert(named.delete(id));scope.push(id);
 }
 assert.equal(scope.length,20);assert.equal(named.size,726);
 const groups=new Map();
 for(const {program,layout,metadata} of db.prepare('SELECT DISTINCT r.program,r.layout,l.metadata FROM layout_refs r JOIN layouts l ON l.id=r.layout').iterate()){
  const points=new Map();
  for(const entry of Object.values(JSON.parse(metadata)).flat()){
   if(!entry?.position)continue;
   const [x,y,z]=entry.position;
   if(![x,y,z].every(Number.isFinite)||Math.hypot(x,y)<=100)continue;
   points.set([x,y,z].join(','),{x,y,z,layout});
  }
  if(!groups.has(program))groups.set(program,[]);
  groups.get(program).push(...points.values());
 }
 for(const pts of groups.values())pts.sort((a,b)=>a.x-b.x);
 const lines=['id,layout_points,first_id,first_name,first_distance,second_id,second_name,second_distance,third_id,third_name,third_distance'];
 for(const id of scope.sort()){
  const pts=groups.get(id)||[],exclude=new Set(pts.map(p=>p.layout)),near=[];
  for(const [other,name] of named){
   const peers=groups.get(other);if(!peers?.length||!pts.length)continue;
   let best=Infinity,start=0;
   // Both lists are sorted. Skip points further away on X alone than the best 3D match.
   for(const p of pts){
    while(start<peers.length&&peers[start].x<p.x-best)start++;
    for(let i=start;i<peers.length&&peers[i].x<=p.x+best;i++){
     const q=peers[i];if(exclude.has(q.layout))continue;
     best=Math.min(best,Math.sqrt((p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2));
    }
   }
   if(Number.isFinite(best))near.push([other,name,best]);
  }
  near.sort(([a,,x],[b,,y])=>x-y||(a<b?-1:1));
  const row=[id,pts.length,...near.slice(0,3).flatMap(([o,name,d])=>[o,name,d.toFixed(2)])];
  while(row.length<11)row.push('');
  lines.push(row.join(','));
 }
 return lines.join('\n');
}
exports.verify=db=>assert.equal(fs.readFileSync(file,'utf8').trim().replaceAll('\r',''),build(db));
if(require.main===module){
 const db=new (require('node:sqlite').DatabaseSync)(path.join(__dirname,'events.sqlite'),{readOnly:true});
 fs.writeFileSync(file,build(db).replaceAll('\n','\r\n')+'\r\n');db.close();
}
