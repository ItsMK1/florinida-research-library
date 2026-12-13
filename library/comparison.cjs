const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite');
const q=(s,...x)=>db.prepare(s).all(...x);
const file='../Lab/bench/livery-check-050e08d1/';
const pack=JSON.parse(fs.readFileSync(file+'comparison.json','utf8').replace(/^\uFEFF/,''));
assert(pack.originalsUntouched);
assert.deepEqual(pack.colors,['ffff00ff','ff00ff00']);
assert.equal(pack.checks.length,11);
assert(pack.checks.every(x=>x.same===(x.slot!==1394)&&x.mips===x.afterMips));
const lines=f=>fs.readFileSync(f,'utf8').split(/\r?\n/).filter(t=>/^\s*\d+ hash_/.test(t));
const a=lines(file+'check-table.txt');assert.equal(a.length,5112);assert.deepEqual(a,lines('../Lab/bench/vehicle-0.txt'));
const signal=['4a93160','4a93600','4bf9430','4a944e0','3c14580','4a93c10','4a91a20','4a94780'];
const sites=q("select program,routine,site from routine_calls where program='73e0c081' and rva='4a94780'");
const samples=[];
const source=fs.readFileSync('../Lab/bench/all-routines/script_code/73e0c081.txt','utf8');
for(const match of source.matchAll(/native 0x4a94780 args=3 results=0/g)){
 const prev=source.slice(Math.max(0,match.index-3400),match.index+30).split(/\r?\n/).map(l=>l.trim());
 const calls=[];
 for(let i=0;i<prev.length;i++){
  const m=prev[i].match(/native 0x([a-f0-9]+)/);if(!m)continue;
  const ix=signal.indexOf(m[1]);if(ix===-1)continue;
  const n=ix===0||ix===3?3:1;
  if(i<=n)continue;
  calls.push([ix,prev[i-1-n].slice(45),prev.slice(i-n,i).map(l=>l.slice(45)).join(',').replaceAll('const.',''),prev[i].split(/\s+/)[0]]);
 }
 const tail=calls.slice(-8);
 if(tail.map(x=>x[0]).join('')!=='01234567'||!/^ldloc.vec/.test(tail[0][1])||!tail.every(x=>x[1]===tail[0][1]))continue;
 assert.equal(tail.map(x=>x[2]).join('|'),'1,1,0|0|1|0,0,0|1|2|1|1');
 const site=sites.find(r=>r.site===tail[7][3]);assert(site);samples.push(site);
}
assert.equal(samples.length,16);
assert.equal(new Set(samples.map(e=>e.site)).size,16);
const records=[
 ['ca6d261c@23aca','Custody / criminalfail / TASK_HANDS_UP in 20997 targets actor 6007799c. TASK_ARREST_PED in 159f5 has target 6e8bef03. Both layouts have distinct actors. See 6019b9b1 and 9d43b476.'],
 ['5a4d41dc@25cde','Custody / TASK_ARREST_PED and IS_PED_CUFFED occur together. Linked helper 1f2c1 calls 1818e, which checks cuff state and task status. Timing unknown.'],
 ['f33e13f9@c102','Surrender / UPDATE_TASK_HANDS_UP_DURATION has one site, argument zero. No evidence of extending hands up.'],
 ['73e0c081','EMS lights / bankheistfinale / 16 sequences use the same vehicle local within each sequence. _SET_ENTITY_LIGHTS_ENABLED and SET_VEHICLE_LIGHTS precede the unnamed setter used by responders.inc. No ambulance identified by that sequence alone.'],
 ['42db13bbcd58acbc','Lowline / slot 1394 / separate BC7 pack tested with RageTools and Two-Play. Seven mips retained. Ten comparison slots unchanged.'],
 ['3dbf3026','Pursuit / dirtracermallrobbery / five mode 8 calls with speed 40, four mode 7 calls with speed 37. Both use style 00100014. See Driving-calls.csv.'],
 ['9715c8b1f0c1cb16','Parking / TASK_VEHICLE_PARK / game uses final float 0.174533 at eight sites. Test 10 uses 1.4. Angle hypothesis only.'],
 ['a0d176bf','Shop / alarm report on dispatch radio. Distinct from the alarm heard in a store. The current project generates its own two-tone sound.']
];
db.exec("begin;delete from catalog where kind='comparison';drop table if exists signal_sequences;create table signal_sequences(program text,routine text,site text primary key);delete from coverage where dataset='signal_sequences';");
for(const s of samples)db.prepare('insert into signal_sequences values(?,?,?)').run(s.program,s.routine,s.site);
for(const pair of records)db.prepare("insert into catalog values('comparison',?,?)").run(...pair);
db.exec("insert into coverage values('signal_sequences',16,'bankheistfinale / eight matching vehicle calls and constant arguments on one local');commit");
console.log('Verified sample and signal sites in',new Set(samples.map(e=>e.routine)).size,'routines');
db.close();
