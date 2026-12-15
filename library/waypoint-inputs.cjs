// Derived route references only. No game data is written or included.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const local=f=>path.join(__dirname,f);
const get=(db,s)=>db.prepare(s).all();
const h=s=>Number.parseInt(s,16);
function parse(fn){
 const a=[...fn.matchAll(/^ +([0-9a-f]+) +([0-9a-f]{3}) ([^\r\n]*)/gm)].map(m=>[m[1],m[3].slice(32).trim(),m[2],m[3].slice(0,32).trim()]);
 const ix=new Map(a.map(([s],i)=>[h(s),i])),pred=a.map(()=>[]);
 let partial=false;
 a.forEach(([,t],i)=>{
  if(i+1<a.length&&!/^(jmp|ret)/.test(t))pred[i+1].push(i);
  const jump=t.match(/^(?:br\.|jmp)\S* 0x(\w+)$/);
  if(t.includes('...'))partial=true;
  for(const s of jump?[jump[1]]:t.startsWith('switch ')?[...t.split('[').at(-1).matchAll(/0x(\w+)/g)].map(m=>m[1]):[]){
   if(!ix.has(h(s)))partial=true;else pred[ix.get(h(s))].push(i);
  }
 });
 return {a,ix,pred,partial};
}
// Locate the cell below the last 19 arguments. Stop at an unrecognized effect or join.
function operand(f,pos,n){
 const {a,pred}=f;
 for(let i=pos-1;i>=0&&i>=pos-85;i--){
  if(n===0)return {join:i+1};
  if(pred[i+1].length!==1||pred[i+1][0]!==i){
   // One trailing argument selected by a boolean. Both arms contribute one cell.
   if(n===4&&pred[i+1].length===2&&pred[i+1].includes(i-1)&&pred[i+1].includes(i)&&
     a[i][1]==='const.1'&&a[i-1][1].startsWith('jmp.s ')&&a[i-2][1]==='ldfld.u32.w +0x330'&&
     a[i-3][1]==='ldarg.0'&&a[i-4][1].startsWith('br.nz32 ')&&a[i-5][1]==='ldarg.s 5'&&
     pred[i].length===1&&pred[i][0]===i-4&&[1,2,3,4].every(d=>pred[i-d].length===1&&pred[i-d][0]===i-d-1)){
    i-=5;n--;continue;
   }
   return;
  }
  const t=a[i][1],m=t.match(/^ld(loc|arg)\.(?:vec|n) (\d+) count=(\d+)$/);
  let size=1;
  if(m)size=Number(m[3]);
  else if(/^const\.(u32|u8)x4$/.test(t))size=4;
  else if(t==='stptr.u8 +0x14'&&n===14){
   const block=a.slice(i-32,i+1).map(x=>x[1]);
   if(block[0]!=='initobj.stk slots=3 args=2'||block.slice(1).map(t=>t.split(' ')[0].replace(/^(ldloc|stloc)\.(s|\d+)$/,'$1')).join(' ')!=='stloc stloc.peek addptr.u8 initblk ldloc addptr.u8 ldloc addptr.u8 ldptr.u32 const.1 ldloc const.u8 and.32 shl.32 or.32 rep.ptr stptr.u32 ldloc const.u8 stptr.u32 ldloc const.5 stptr.u32 ldloc const.5 stptr.u32 ldloc const.1 stptr.u32 ldloc const.0 stptr.u8')return;
   for(let l=i-31;l<=i;l++)if(pred[l].length!==1||pred[l][0]!==l-1)return;
   i-=32;n-=2;continue;
  }
  else if(/^stloc\.(?:s \d+|\d+)$/.test(t)||/^initblk size=0x/.test(t)||/^(?:or\.32|add\.i32|cne\.32)$/.test(t)){n++;continue}
  else if(/^(?:ldfld\.(?:u32|u8)|ldptr\.u32|select\.u32 |cnz\.32)/.test(t))continue;
  else if(!/^(?:const\.(?:\d+$|bit |u8 |u32 )|ld(?:loc|arg)a?\.(?:s \d+|\d+)$|ldfld\.this\.u32 )/.test(t))return;
  if(n<size)return [i,size-1-n];
  n-=size;
 }
}
function unwrap(f,i){
 const {a,pred}=f,t=k=>a[k]?.[1]||'';
 let j=i;
 if(t(i)==='call 48391b87:0x2b042')j--;
 else if(['stptr.u32 +0x0','call 48391b87:0x2b015'].includes(t(i))){
  if(t(i-1)==='initobj.stk slots=1 args=2')j-=2;
  else if(t(i-4)==='initobj.stk slots=1 args=2'){
   const n=Number(t(i-3).match(/^stloc\.(?:s )?(\d+)$/)?.[1]);
   if(!(Number.isInteger(n)&&((Number(t(i-2).match(/^stloc\.(?:s )?(\d+)$/)?.[1])===n-1&&t(i-1)==='ldloc.vec '+(n-1)+' count=2')||
    (t(i-2)==='stloc.peek '+(n-1)&&Number(t(i-1).match(/^ldloc\.(?:s )?(\d+)$/)?.[1])===n))))return i;
   j-=5;
  }
 }
 if(t(j).startsWith('stloc.peek '))j--;
 for(let k=i;k>j;k--)if(pred[k].length!==1||pred[k][0]!==k-1)return i;
 return j;
}
function variable(t,lane){
 const m=t.match(/^ld(loc|arg)\.(?:(?:vec|n|s) )?(\d+)(?: count=\d+)?$/);
 return m?[m[1],Number(m[2])+lane]:[];
}
function lookup(f,pos,slot,initialized){
 const clears=[];
 // Walk only explicit predecessors. Disallow an exposed address or any overlapping bulk write.
 const {a,pred}=f,seen=new Set(),work=[pos],stores=new Set();
 while(work.length){
  const i=work.pop();
  if(seen.has(i))continue;
  seen.add(i);
  if(!pred[i].length)return [];
  for(const k of pred[i]){
   const t=a[k][1];
   if(t==='ldloca.s '+slot){
    // A confined four-byte initialization terminates this path. It cannot supply a route literal.
    if(initialized&&i===k+1&&pred[i].length===1&&pred[i][0]===k&&a[i][1]==='initblk size=0x4'&&
     a[k][2]==='016'&&a[k][3]===slot.toString(16).padStart(2,'0')&&a[i][2]==='179'&&a[i][3]==='0400'&&h(a[i][0])===h(a[k][0])+3){
     clears.push([a[k][0],a[i][0]]);continue;
    }
    return [];
   }
   if(t.startsWith('stloc.')){
    const m=t.match(/^stloc\.(?:(s|peek|n|v4|peek\.v4) )?(\d+)(?: count=(\d+))?$/);
    if(!m)return [];
    const n=Number(m[2]),len=Number(m[3]||(m[1]?.includes('v4')?4:1));
    if(n<=slot&&slot<n+len){if(len>1)return [];stores.add(k);continue}
   }
   work.push(k);
  }
 }
 if(stores.size&&initialized)for(const row of clears)initialized(...row);
 return [...stores].sort((a,b)=>a-b);
}
function scan(db,initializations=null){
 const ids=new Set(get(db,'SELECT route_id FROM waypoint_routes').map(x=>x.route_id)),calls=get(db,'SELECT * FROM waypoint_calls ORDER BY program,site');
 const rows=[],links=[];
 for(const [p,group] of Object.entries(Object.groupBy(calls,x=>x.program))){
  const raw=fs.readFileSync(local('../Lab/bench/all-routines/script_code/'+p+'.txt'),'utf8').split(/^function 0x/m).slice(1);
  const files=new Map(raw.map(fn=>[fn.match(/^\w+/)[0],fn])),cache=new Map();
  function listing(k){if(!cache.has(k)&&files.has(k))cache.set(k,parse(files.get(k)));return cache.get(k)}
  for(const r of group){
   const f=listing(r.routine),{a,ix}=f,pos=ix.get(h(r.site)),vehicle=r.rva==='4a95de0';
   assert(a[pos][1].startsWith('native 0x'+r.rva+' args='));
   if(vehicle){assert.equal(a[pos][1],'native 0x4a95de0 args=24 results=0');assert.equal(a[pos-1][1],'const.u32 0xbf800000')}
   const input=operand(f,pos,vehicle?19:0),found=[],seen=new Set();
   let kind='unknown',detail='',site='',partial=f.partial;
   function incoming(g,k,q,steps,depth){
    for(const z of g.pred[q]){
     let l=z;
     if(g.a[l][1].startsWith('jmp')&&g.pred[l].length===1)l=g.pred[l][0];
     const count=Number(g.a[l][1].match(/count=(\d+)$/)?.[1]||1);
     trace(g,k,l,count-1,steps,depth);
    }
   }
   function trace(g,k,i,lane,steps,depth){
    if(i<0||depth>6)return;
    const j=unwrap(g,i),[s,t]=g.a[j],key=k+'.'+s+'.'+lane;
    if(seen.has(key))return;
    seen.add(key);
    const [v,slot]=variable(t,lane),callee=t.match(/^call(?:\.s)? 0x(\w+)$/)?.[1],literal=t.match(/^const\.u32 0x(\w+)$/)?.[1]?.padStart(8,'0');
    if(!depth){
     site=s;kind=v==='loc'?'local':v==='arg'?'argument':callee?'helper':/^ldfld/.test(t)?'field':/^ldptr/.test(t)?'pointer':/^const\./.test(t)?'constant':t.split(' ')[0];
     detail=v?String(slot):callee||t.match(/\+0x(\w+)/)?.[1]||'';
    }
    if(ids.has(literal)){found.push([literal,k,s,steps.join('>')||'inline']);return}
    if(v==='loc'){
     const record=initializations?(at,init)=>initializations.push([p,r.site,k,s,String(slot),at,init]):null;
     for(const q of lookup(g,j,slot,record))for(const z of g.pred[q]){
      let l=z;while(l>0&&g.a[l][1].startsWith('jmp')&&g.pred[l].length===1)l=g.pred[l][0];
      trace(g,k,l,0,[...steps,'store-'+g.a[q][0]],depth+1);
     }
    }else if(callee&&depth<3){
     const fn=listing(callee);if(!fn)return;
     partial||=fn.partial;
     for(let q=0;q<fn.a.length;q++)if(fn.a[q][1]==='ret.1')incoming(fn,callee,q,[...steps,'return-'+fn.a[q][0]],depth+1);
    }
   }
   const branch=Number.isInteger(input?.join)&&f.pred[input.join].length>1;
   if(Number.isInteger(input?.join))incoming(f,r.routine,input.join,[],0);
   else if(input)trace(f,r.routine,...input,[],0);
   if(branch){kind='branch';detail=String(f.pred[input.join].length);site=a[input.join][0]}
   if(r.route_id){
    assert(found.some(v=>v[0]===r.route_id&&v[2]===r.literal_site),p+' '+r.site+' '+kind);if(!branch)continue;
   }
   const refs=new Set(found.map(x=>x[0]));
   rows.push([p,r.routine,r.site,r.role,site,kind,detail,partial?'limited':'listed',String(refs.size),r.route_id||'']);
   for(const x of found)links.push([p,r.site,...x]);
  }
 }
 return {rows,links};
}

const schema={
 waypoint_inputs:['Waypoint-inputs.csv','program routine site role source_site source_kind detail flow candidate_count previous_literal'],
 waypoint_paths:['Waypoint-paths.csv','program site route_id literal_routine literal_site via']
};
function csv(t,rows){return [schema[t][1].replaceAll(' ',','),...rows.map(x=>x.join(','))].join('\n')+'\n'}
function check(db,{rows,links},privateScan=false){
 const calls=new Map(get(db,'SELECT * FROM waypoint_calls').map(x=>[x.program+'.'+x.site,x]));
 const ids=new Set(get(db,'SELECT route_id FROM waypoint_routes').map(x=>x.route_id));
 const helpers=new Set(get(db,'SELECT program,caller,callee FROM direct_calls WHERE program=callee_program').map(x=>Object.values(x).join('.')));
 const prior=new Set(get(db,'SELECT route_id FROM waypoint_calls WHERE route_id IS NOT NULL UNION SELECT route_id FROM waypoint_choices').map(x=>x.route_id));
 const names=new Map(get(db,'SELECT id,name FROM program_names').map(x=>[x.id,x.name]));
 const matches=new Set([...calls.values()].filter(x=>x.role!=='vehicle_candidate'&&x.route_id).map(x=>x.program+'.'+x.route_id)),all=new Set(matches);
 const groups=Object.groupBy(links,x=>x[0]+'.'+x[1]),titles=[],seen=new Set(),alternatives=new Set();
 const choices=get(db,'SELECT * FROM waypoint_choices');
 assert.deepEqual([calls.size,rows.length,links.length,choices.length,prior.size],[6878,672,996,11,1663]);
 for(const [p,s,id] of links)if(calls.get(p+'.'+s).role!=='vehicle_candidate')all.add(p+'.'+id);
 let named=0,both=0;
 for(const [p,r,s,role,at,kind,detail,flow,count,old] of rows){
  const key=p+'.'+s,c=calls.get(key),paths=groups[key]||[],routes=[...new Set(paths.map(x=>x[2]))].sort();
  assert(!seen.has(key));seen.add(key);
  assert.deepEqual([c.routine,c.role,c.route_id||'',String(routes.length)],[r,role,old,count]);
  assert((h(at)<h(s)||(kind==='branch'&&at===s))&&['limited','listed'].includes(flow));
  if(old){assert.equal(kind,'branch');assert(routes.length>=2&&routes.includes(old))}
  for(const [,,id,fn,site,via] of paths){
   assert(ids.has(id)&&/^(?:inline|(?:return|store)-[0-9a-f]+(?:>(?:return|store)-[0-9a-f]+)*)$/.test(via));
   if(r!==fn){assert(helpers.has(p+'.'+r+'.'+fn));assert(via.includes('return-'))}
   if(!prior.has(id))alternatives.add(id);
  }
  const direct=routes.some(id=>matches.has(p+'.'+id)),shared=routes.some(id=>all.has(p+'.'+id));
  if(!old&&role==='vehicle_candidate'){if(direct)named++;if(shared)both++}
  const separate=choices.filter(x=>x.program===p&&[x.request_site,x.candidate_call_site].includes(s));
  if(separate.length)assert.deepEqual([kind,detail,separate.length],['field','270',11]);
  const title=[(names.get(p)||'Unnamed script')+' '+p+' / routine '+r+' / site '+s,role==='vehicle_candidate'?'vehicle task candidate 24e30812cedc0559':role,
   kind+' '+detail+' at '+at,old?'branch alternatives for '+old:'',
   routes.length?routes.length+' possible route'+(routes.length===1?'':'s')+' / '+routes.join(' '):'no traced literal',
   separate.length?'separate field choices / '+separate.map(x=>x.route_id).join(' '):'',
   role==='vehicle_candidate'&&shared?(direct?'same script named operation literal':'same script named operation candidate'):'',
   flow==='limited'?'partial branch listing':'','static evidence only'].filter(Boolean).join(' / ');
  titles.push([key,title]);
 }
 assert.equal(Object.keys(groups).length,203);
 for(const k of Object.keys(groups))assert(seen.has(k));
 for(const [k,c] of calls)if(!c.route_id)assert(seen.has(k));
 const v=rows.filter(x=>x[3]==='vehicle_candidate'&&!x[9]);
 assert.deepEqual([v.length,v.filter(x=>+x[8]).length,v.filter(x=>+x[8]>1).length,named,both],[215,74,41,66,73]);
 assert.deepEqual([rows.filter(x=>x[9]).length,alternatives.size,new Set(links.map(x=>x[2])).size,new Set(links.map(x=>x.slice(0,3).join('.'))).size],[7,179,375,961]);
 if(privateScan){
  // Independent byte check, including all store/return markers in each path.
  for(const [p,list] of Object.entries(Object.groupBy(links,x=>x[0]))){
   const src=fs.readFileSync(local('../Lab/bench/all-routines/script_code/'+p+'.txt'),'utf8');
   const wanted=new Set(list.flatMap(x=>[x[4],...x[5].split('>').map(v=>v.split('-')[1])]));
   const sites=new Map();let routine='';
   for(const m of src.matchAll(/^function 0x([a-f0-9]+)|^[ \t]+([0-9a-f]+)[ \t]+([0-9a-f]{3}) ([^\r\n]*)/gm)){
    if(m[1])routine=m[1];
    else if(wanted.has(m[2]))sites.set(m[2],[routine,m[3],m[4].slice(0,32).trim(),m[4].slice(32).trim()]);
   }
   for(const [,,id,fn,s,via] of list){
    const [routine,opcode,bytes]=sites.get(s);
    assert.deepEqual([routine,opcode,Buffer.from(bytes,'hex').readUInt32LE()],[fn,'02e',h(id)]);
    if(via!=='inline')for(const step of via.split('>')){
     const [op,at]=step.split('-'),t=sites.get(at)[3];
     assert(op==='return'?t==='ret.1':t.startsWith('stloc.'));
    }
   }
  }
 }
 return titles.sort((a,b)=>a[0].localeCompare(b[0]));
}
function verify(db,privateScan=false){
 const [rows,links]=Object.entries(schema).map(([t,[name]])=>{
  const data=get(db,'SELECT * FROM '+t+' ORDER BY rowid').map(Object.values);
  assert.equal(fs.readFileSync(local(name),'utf8').replaceAll('\r','')===csv(t,data),true,t);return data;
 });
 if(privateScan)assert.deepEqual(scan(db),{rows,links});
 const titles=check(db,{rows,links},privateScan);
 assert.deepEqual(get(db,"SELECT ref,title FROM catalog WHERE kind='waypointinput' ORDER BY ref").map(Object.values),titles);
 console.log('Verified 672 waypoint inputs, 996 literal paths and 7 prior branch joins.');
}
if(require.main===module){
 const db=new DatabaseSync(local('events.sqlite'));
 const data=scan(db),titles=check(db,data,true);
 db.exec("BEGIN IMMEDIATE;DELETE FROM catalog WHERE kind='waypointinput'");
 try{
  for(const [t,values] of Object.entries({waypoint_inputs:data.rows,waypoint_paths:data.links})){
   const [name,fields]=schema[t],cols=fields.split(' ');
   db.exec('CREATE TABLE IF NOT EXISTS '+t+'('+cols.map(x=>x+' TEXT NOT NULL').join(',')+');DELETE FROM '+t);
   const put=db.prepare('INSERT INTO '+t+' VALUES('+cols.map(()=>'?').join(',')+')');
   for(const row of values)put.run(...row);
   db.prepare('DELETE FROM coverage WHERE dataset=?').run(t);
   db.prepare('INSERT INTO coverage VALUES(?,?,?)').run(t,values.length,'Static recording candidates and call sites. See Waypoints.md.');
   fs.writeFileSync(local(name),csv(t,values).replaceAll('\n','\r\n'));
  }
  const add=db.prepare("INSERT INTO catalog VALUES('waypointinput',?,?)");
  for(const row of titles)add.run(...row);
  verify(db);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
}
module.exports={verify,scan,lookup};
