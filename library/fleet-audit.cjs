const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(path.resolve(__dirname,'../Lab/bench'));
const db=new DatabaseSync(path.join(__dirname,'events.sqlite'));
const loadFile=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').trim(),json=p=>JSON.parse(loadFile(p));
const all=(s,...a)=>db.prepare(s).all(...a);
const patrol='../../../Florinida FR Pursuit Test/patrol/';
const names=new Map([...loadFile(patrol+'vehicle-names.inc').matchAll(/\{0x([a-f0-9]+)ull,\s*L"([^"]*)",\s*L"([^"]*)"/ig)].map(m=>[m[1],[m[2],m[3]]]));
assert.equal(names.size,268);
const vehicles=json('../../../TKFR-work/out/vehicle-research/data/vehicles/vehicles.json').vehicles;
const ambulance=vehicles.find(v=>v.model_hash==='45d56ada');
const r=loadFile(patrol+'responders.inc');
const equipment=[...r.split('equipment[][2]=')[1].split(';')[0].matchAll(/,0x([0-9a-f]{8})/g)].map(m=>m[1]);
assert.equal(equipment.length,7);
const candidates=ambulance.configurations.map((c,i)=>[i,c]).filter(([i,c])=>equipment.every(e=>c.parts.includes(e)));
assert.equal(candidates.length,1);
assert.equal(candidates[0][0],3);
assert(candidates[0][1].light_patterns.includes('cd8cb25b'));
assert(!candidates[0][1].parts.includes('f2ab3402'));
assert(candidates[0][1].parts.includes('02ac36d3'));
assert.equal(all("select id from presets where model='45d56ada' and ordinals='3'")[0].id,'d23ac207');
db.exec('BEGIN IMMEDIATE');
try {
db.exec("DROP TABLE IF EXISTS vehicle_names; DELETE FROM coverage WHERE dataset='vehicle_names'; DELETE FROM catalog WHERE kind='fleet'; CREATE TABLE vehicle_names(asset TEXT PRIMARY KEY,make TEXT,label TEXT,model TEXT)");
const add=db.prepare('insert into vehicle_names values(?,?,?,?)'),cat=db.prepare("insert into catalog values('fleet',?,?)");
for(const [asset,[make,name]] of names){
 const models=all("select distinct s.set_id from vehicle_sets s join vehicle_configs v on s.set_id=v.model where s.pack='scenario' and s.asset=?",asset);
 const model=models.length===1?models[0].set_id:null;
 add.run(asset,make,name,model);
 cat.run(asset,[make,name,model||'unresolved model',asset==='3f0d910b190db6fc'?'towtruck':asset==='37bbc46694970469'?'Test 10 flatbed carrier':''].filter(Boolean).join(' / '));
}
assert.equal(all('select count(distinct model) n from vehicle_names')[0].n,250);
cat.run('d23ac207','Ambulance / configuration 3 / all seven project equipment items / light pattern cd8cb25b / stock 02ac36d3 / project f2ab3402');
cat.run('38332f67','Marked Montagne police factory configuration 2 / verify runtime acceptance on ab8a9425d879b1c4');
cat.run('b6213fb3','Test 10 Montagne base preset / lacks both police markings and roof bar by default');
db.exec("INSERT INTO coverage VALUES('vehicle_names',268,'Test 10 vehicle-names.inc / 250 unambiguous scenario model matches')");
db.exec('COMMIT');
}catch(e){db.exec('ROLLBACK');throw e}
db.close();
