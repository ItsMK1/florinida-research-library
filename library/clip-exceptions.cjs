// Keep IDs from failed dictionaries out of the timing and playback indexes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../Lab/bench');
const six=process.env.FLORINIDA_SIXNG_CLI||path.resolve(__dirname,'../../TKFR-work/out/vehicle-research/sixng.exe');
const game=process.env.FLORINIDA_GAME_DIR||fs.readFileSync(path.resolve(__dirname,'../../Florinida FR Pursuit Test/out/Series X/game-dir.txt'),'utf8').replace(/^\ufeff/,'').trim();
const field=x=>'"'+String(x).replaceAll('"','""')+'"';
module.exports=function(missing,reviewed,write) {
 const data=['dictionary,source,clip_id,record,decoded_bindings,reason'];
 for(const row of missing){
  if(!Object.hasOwn(reviewed,row.source))continue;
  const d=JSON.parse(execFileSync(six,['clips',row.source,'--game',game,'--work','md-index','--limit','8000','--quiet'],{cwd:root,encoding:'utf8',maxBuffer:16777216,timeout:30000,windowsHide:true}));
  assert(d.ok&&d.id===row.source&&d.dictionary===row.name);
  assert.equal(d.clip_count,d.clips.length);
  for(const [i,c] of d.clips.entries()){
   assert.match(c.hash,/^[0-9a-f]{8}$/i);
   const reason=c.name==='clip_'+c.hash?'Placeholder name. Timing unverified.':reviewed[row.source];
   data.push([row.name,row.source,c.hash,i+1,c.bindings,reason].map(field).join(','));
  }
 }
 write('Unverified-clip-IDs.csv',data.join('\r\n')+'\r\n');
 return data.length-1;
};
