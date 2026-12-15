// One record per declared type. The compact slot list uses the same order as the local type index.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const local=f=>path.join(__dirname,f),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const js=data=>'const scriptSlots='+JSON.stringify(data)+';\n';
function scan(db){
 const root=local('../Lab/bench/label-audit'),paths=new Map(fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.zscript')).map(f=>[path.basename(f,'.zscript'),f]));
 const files=new Map(fs.readFileSync(local('Native-program-checks.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(',')).map(([id,key,sum])=>[id,[key,sum]]));
 const data={};
 for(const id of [...files.keys()].sort()){
  const [key,sum]=files.get(id),b=fs.readFileSync(path.join(root,paths.get(key)));
  assert.equal(sha(b),sum);assert.equal(b.readUInt32LE(16).toString(16).padStart(8,'0'),id);
  const at=x=>Number(b.readBigUInt64LE(x)-0x50000000n);
  const base=at(48),types=data[id]=[];
  for(let i=0;i<b.readUInt32LE(40);i++){
   const r=base+i*136,n=b.readUInt16LE(r+126),p=at(r+88),list=[];
   assert.equal(b.readUInt32LE(r+28),i);
   if(n)assert(p>0&&p+8*n<=b.length);
   for(let j=0;j<n;j++){
    const off=p+j*8,v=b.readUInt32LE(off),w=b.readUInt32LE(off+4);
    if(w===0xffffffff){assert.equal(v,w);list.push('-')}
    else if(w===255)list.push('x'+v.toString(16));
    else{
     assert(w<=256);
     list.push((w===0?'':w===256?'*':w+':')+v.toString(16));
    }
   }
   types.push(list.join(' '));
  }
 }
 return data;
}
function audit(db,data){
 const programs=new Map(db.prepare('SELECT id,metadata FROM programs ORDER BY id').all().map(r=>[r.id,JSON.parse(r.metadata)]));
 const fn=new Map([...programs.keys()].map(id=>[id,new Set()]));
 for(const r of db.prepare('SELECT program,routine FROM procedures').iterate())fn.get(r.program).add(r.routine);
 const used=new Set(),codes=new Set();
 let total=0,types=0,direct=0,foreign=0,flags=0,special=0,empty=0,none=0;
 assert.equal(Object.keys(data).length,746);
 for(const [id,{modules,types:n}] of programs){
  assert.equal(data[id].length,n);assert.equal(modules[0],id);types+=n;
  for(const line of data[id]){
   if(!line){none++;continue}
   for(const s of line.split(' ')){
    total++;
    if(s==='-'){empty++;continue}
    if(s[0]==='x'){special++;codes.add(s);continue}
    const m=s.match(/^(?:(\d+):|(\*))?([0-9a-f]+)$/);
    assert(m);const target=modules[+(m[1]||0)],routine=m[3];
    assert(fn.get(target)?.has(routine),id+' '+s);
    if(m[1])foreign++;else if(m[2])flags++;else direct++;
    used.add(target+':'+routine);
   }
  }
 }
 assert.deepEqual([types,none,total,direct,foreign,flags,special,codes.size,empty,used.size],
 [167026,970,1284365,461778,64205,62424,554204,11,141754,385251]);
 const sum=sha(js(data));assert.equal(sum,'cc5739c416f047ac500262de946b28cbdd928c24c68d213db65e63d5ebb45f7a');console.log('Script slots',total,'procedure references',direct+foreign+flags,'distinct targets',used.size,sum);
 return data;
}
function verify(db,privateScan=false){
 const data=Object.fromEntries(db.prepare('SELECT id FROM programs ORDER BY id').all().map(r=>[r.id,[]]));
 for(const {program,local_index,slots} of db.prepare('SELECT program,local_index,slots FROM script_slots ORDER BY program,local_index').iterate()){
  const rows=data[program];assert.equal(rows.length,local_index);rows.push(slots);
 }
 const saved=fs.readFileSync(local('Script-slots.js'),'utf8').replaceAll('\r','');
 assert.equal(saved===js(data),true);
 if(privateScan)assert.equal(js(scan(db))===saved,true);
 return audit(db,data);
}
module.exports={verify};
if(require.main===module){
 const db=new DatabaseSync(local('events.sqlite'));
 const data=audit(db,scan(db));
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec('CREATE TABLE IF NOT EXISTS script_slots(program TEXT,local_index INTEGER,slots TEXT NOT NULL,PRIMARY KEY(program,local_index)) WITHOUT ROWID;DELETE FROM script_slots;');
  const insert=db.prepare('INSERT INTO script_slots VALUES(?,?,?)');
  for(const [id,types] of Object.entries(data))types.forEach((line,i)=>insert.run(id,i,line));
  db.exec("DELETE FROM coverage WHERE dataset='script_slots';INSERT INTO coverage VALUES('script_slots',167026,'1,284,365 virtual slots on local types. See Script-types.md.');COMMIT");
 }catch(e){db.exec('ROLLBACK');throw e}
 fs.writeFileSync(local('Script-slots.js'),js(data));
 verify(db);db.close();
}
