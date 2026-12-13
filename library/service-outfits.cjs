process.chdir(require('node:path').resolve(__dirname,'../Lab/bench'));process.env.FRLIB=__dirname;
const fs=require("fs"),{DatabaseSync}=require("node:sqlite"),db=new DatabaseSync(process.env.FRLIB+'/events.sqlite',{readOnly:true}),loadFile=p=>fs.readFileSync(p,"utf8").replace(/^\ufeff/,"").trim(),json=p=>JSON.parse(loadFile(p)),rows=p=>loadFile(p).split(/\r?\n/).map(s=>JSON.parse(s)),out=console.log;
const assert=require('node:assert/strict');
let q=s=>db.prepare(s).all().map(e=>Object.values(e));let key="('TASK_HANDS_UP','TASK_ARREST_PED','CUFF_PED','UNCUFF_PED','SET_ENABLE_HANDCUFFS','IS_PED_CUFFED')";
const {execFileSync}=require("node:child_process");
const stations=loadFile('../../../Florinida FR Pursuit Test/Florinida FR-station.ini').split('[PoliceModels]')[1].split('[')[0];
const aliases=new Map([...stations.matchAll(/^(.+)=(\w{16})/gm)].map(m=>[m[2],m[1]]));
aliases.set('a2102bf0222cbd53','Fire crew');aliases.set('e101f0c412d99452','Air support crew');
const kits=new Map(q("select joaat,hash from archive_entries where kind='zkit' and joaat is not null"));
const candidates=[];
for(let e of json('emergency-models.json').models){
 const id=kits.get(e.hash),label=aliases.get(id)||e.name;
 if(!aliases.has(id)&&!(/^(s_[fm]_(?:x_aa_(?:emt|parkranger|securityguard|medicalstaff|coastguard)|m_prison_guard)|cs_fire_marshal|cs_parole_officer)/.test(e.name)))continue;
 const file='service-wardrobe/'+e.name+'/parts.json';
 if(!fs.existsSync(file))execFileSync(process.env.SIX,['ped-parts',e.name,'--game',process.env.GAME,'--work','md-index','--out','service-wardrobe','--quiet'],{maxBuffer:18000000,windowsHide:true});
 const data=json(file);assert.equal(data.model,e.name);
 candidates.push({asset:id,id:e.hash,label,name:e.name,file});out(e.hash,label,data.outfits.length,data.complete)
}
assert.equal(candidates.filter(e=>aliases.has(e.asset)).length,aliases.size);
fs.writeFileSync('emergency-candidates.json',JSON.stringify(candidates));
db.close()
