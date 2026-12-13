const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('Resources.sqlite',{readOnly:true}),files=db.prepare("SELECT path,hash,joaat,bytes FROM files WHERE kind='zmt' AND (path LIKE 'data.rpf/data/scenario/info/%' OR path LIKE 'data.rpf/data/scenario/conditionalanims/%') ORDER BY path").all();db.close();assert.equal(files.length,50);
const base=path.resolve('../Lab/bench/scenario-chain'),game=fs.readFileSync('../../Florinida FR Pursuit Test/out/Series X/game-dir.txt','utf8').trim(),vice=path.resolve('../Lab/0x000NULL/vicerpf-v0.3.3-windows-x64/vicerpf.exe');
const exe=fs.openSync(path.join(game,'game_scarlett_master.exe'),'r'),dos=Buffer.alloc(64),pe=Buffer.alloc(12);fs.readSync(exe,dos,0,64,0);fs.readSync(exe,pe,0,12,dos.readUInt32LE(60));fs.closeSync(exe);assert.equal(pe.readUInt32LE(0),0x4550);const timestamp=pe.readUInt32LE(8);assert.equal(timestamp,1794606036);
fs.mkdirSync(base,{recursive:true});const records=[];
for(const file of files){
 const input=game+'/data.rpf/'+file.hash+'.zmt',buffer=execFileSync(vice,['cat',input],{windowsHide:true,maxBuffer:16777216});assert.equal(buffer.length,file.bytes,file.path);
 const out=path.join(base,'converted',file.hash),xml=path.join(out,'data.rpf',file.hash+'.zmt.xml');
 fs.mkdirSync(out,{recursive:true});const report=JSON.parse(execFileSync(vice,['convert',input,'--out',out,'--json'],{windowsHide:true,encoding:'utf8'}));assert.equal(report.failed,0,file.path);assert.equal(report.xml,1,file.path);
 const bytes=fs.readFileSync(xml);records.push({...file,kind:file.path.includes('/conditionalanims/')?'conditional':'info',family:path.basename(file.path,'.zmt'),raw_sha256:createHash('sha256').update(buffer).digest('hex'),xml:path.relative(base,xml).replaceAll('\\','/'),xml_sha256:createHash('sha256').update(bytes).digest('hex')});
}
fs.writeFileSync(path.join(base,'sources.json'),JSON.stringify({build:'1.0.2.1',pe_timestamp:timestamp,tool:'ViceRPF 0.3.3',records},null,2)+'\n');
console.log('Hashed and converted '+records.length+' local scenario resources: '+records.filter(r=>r.kind==='info').length+' info and '+records.filter(r=>r.kind==='conditional').length+' conditional.');
