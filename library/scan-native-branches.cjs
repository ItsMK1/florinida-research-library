// Static call-site evidence. Follow only the first branch after the query.
const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true});
const calls=db.prepare('SELECT program,routine,site,rva,argc,results FROM routine_calls WHERE program=?');
const write=(file,lines)=>fs.writeFileSync(file,lines.join('\r\n')+'\r\n');
const goal='3c04220',off='3c06ea0',query='4503000';
const branches=['program,routine,site,branch,nonzero_match,nonzero_site,nonzero_rva,zero_match,zero_site,zero_rva'];
const stored=['program,routine,site,result_use,same_offset_deactivation_sites'];
const release=new Map(),results=[];
const addr=s=>parseInt(s,16);
function loadType(pre,next){
 if(!next.length)return '';
 const tail=pre.at(-1)?.text||'';
 if(/^stloc\.peek \d+$/.test(tail)&&next.length===1){
  const n=next[0].text.match(/^ldloc(?:\.s |\.)(\d+)$/);
  if(n&&n[1]===tail.split(' ')[1])return 'saved_local';
 }
 if(!next.every((op,i)=>op.bytes===pre[pre.length-next.length+i]?.bytes))return '';
 const root=/^(ldarg\.|ldloc\.(?:s |\d)|ldsfld\.|ldfld\.this\.)/;
 if(!root.test(next[0].text))return '';
 const last=next.at(-1).text;
 if(last==='ldelem.u32'){
  if(next.length<3||!/^(ldarg\.|ldloc\.|const\.)/.test(next.at(-2).text))return '';
  if(!next.slice(1,-2).every(i=>i.text.startsWith('ldfld.')))return '';
  return 'indexed';
 }
 if(next.length===1)return 'single_load';
 if(next.slice(1).every(i=>i.text.startsWith('ldfld.')))return 'field_chain';
 return '';
}
function edge(code,k,pre){
 const loads=[];
 for(let j=k;j<code.length&&j<k+9;j++){
  const op=code[j];
  if(op.rva){
   const mode=op.argc===1&&loadType(pre,loads);
   if(mode)return [mode,op.site,op.rva];
   break;
  }
  if(!/^(ld|const\.)/.test(op.text))break;
  loads.push(op);
 }
 return ['','',''];
}
function field(op){
 const m=op?.match(/^(ld|st)(s?fld)(?:\.this)?\.(?:u32|blk)(?:\.w)? \+?0x([0-9a-f]+)$/);
 return m?m[2]+'@'+m[3]:'';
}
for(const {id} of db.prepare("SELECT DISTINCT program id FROM routine_calls WHERE rva IN ('4503000','3c04220','3c06ea0') ORDER BY program").all()){
 const body=fs.readFileSync('../Lab/bench/all-routines/script_code/'+id+'.txt','utf8');
 const index=new Map(calls.all(id).map(x=>[x.site,x]));
 for(const fn of body.split(/^function 0x/m).slice(1)){
  if(!/native 0x(4503000|3c04220|3c06ea0) /.test(fn))continue;
  const routine=fn.match(/^\w+/)[0],code=[],locations=new Map();
  for(const m of fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)){
   const site=m[1],text=m[3].slice(32).trim(),bytes=m[2]+m[3].slice(0,32).trim();
   const c=index.get(site);
   if(c){assert.equal(c.routine,routine);assert.equal(text,'native 0x'+c.rva+' args='+c.argc+' results='+c.results)}
   locations.set(addr(site),code.length);code.push({site,text,bytes,rva:c?.rva,argc:c?.argc});
  }
  for(let i=0;i<code.length;i++){
   const {site,rva}=code[i];
   if(rva===off){
    const prev=code[i-1]?.text;
    const indirect=prev==='ldptr.u32 +0x0'&&code[i-2]?.text.match(/^ld(s?fld)a(?:\.w)? \+?0x([0-9a-f]+)$/);
    const f=indirect?indirect[1]+'@'+indirect[2]:field(prev);
    if(f&&prev.startsWith('ld')){
     const key=id+'@'+f;
     release.set(key,(release.get(key)||0)+1);
    }
   }
   if(rva===goal){
    const op=code[i+1]?.text||'';
    const kind=op==='pop'?'discard':/^stfld\./.test(op)?'instance_field':/^stsfld\./.test(op)?'static_field':/^stloc\./.test(op)?'local':/^st(ptr|ind)\./.test(op)?'indirect':/^callvirt/.test(op)?'virtual_call':'other';
    results.push({id,routine,site,kind,key:op.startsWith('st')&&field(op)?id+'@'+field(op):null});
   }
   if(rva!==query)continue;
   const test=code[i+1]?.text.match(/^br\.(nz|z)32 0x([0-9a-f]+)$/);
   const row=[id,routine,site,test?.[1]||'none'];
   for(const side of ['nz','z']){
    if(!test){row.push('','','');continue}
    const k=test[1]===side?locations.get(addr(test[2])):i+2;
    assert(Number.isInteger(k),id+'@'+site);
    row.push(...edge(code,k,code.slice(Math.max(0,i-8),i)));
   }
   branches.push(row.join(','));
  }
 }
}
for(const {id,routine,site,kind,key} of results)stored.push([id,routine,site,kind,key?release.get(key)||0:''].join(','));
assert.equal(results.length,3973);assert.equal(branches.length,1924);
write('Native-branch-sites.csv',branches);write('Native-goal-results.csv',stored);
db.close();
