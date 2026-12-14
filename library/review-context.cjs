// Identity checks for three disputed labels. No runtime assertions.
const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
process.chdir(__dirname);
const db=new DatabaseSync('events.sqlite',{readOnly:true});
const src='../Lab/upstream/kerosene/e185d444912bb926d7f6a9d07d6467403c50535e/src/';
const fuel=fs.readFileSync(src+'fuel.cpp','utf8'),character=fs.readFileSync(src+'criminal.cpp','utf8');
assert(fuel.includes('kSetLevel = 0x27AF2B2CB362AC7B')&&fuel.includes('(kSetLevel, v, 1.0f)'));
assert(character.includes('kGetProfile = 0x6FD083FFCF8D1155')&&character.includes('(kGetProfile, kKey[who])'));
function key(s){let h=0;for(let b of Buffer.from(s)){h=Math.imul(h+b,1025);h^=h>>>6}h=Math.imul(h,9);h^=h>>>11;return (Math.imul(h,32769)>>>0).toString(16)}
const people=new Map(['jason','lucia'].map(n=>['const.u32 0x'+key(n),n]));
const wanted=db.prepare("SELECT program,routine,site,hash,rva FROM routine_calls JOIN natives USING(rva) WHERE hash IN ('27af2b2cb362ac7b','6fd083ffcf8d1155','bf3072e0cffae89e') ORDER BY program,site").all();
const results=['hash,program,routine,site,observation'];let program,lines;
const counts={};
for(const r of wanted){
 if(program!==r.program){
  program=r.program;lines=new Map();let previous;
  for(const m of fs.readFileSync('../Lab/bench/all-routines/script_code/'+program+'.txt','utf8').matchAll(/^function 0x\w+|^ +(\w+) +(\w{3}) ([^\r\n]*)/gm)){
   if(!m[1]){previous=null;continue}
   const inst={site:m[1],op:m[2],args:m[3].slice(0,32).trim(),text:m[3].slice(32).trim(),previous};
   lines.set(m[1],inst);if(previous)previous.next=inst;previous=inst;
  }
 }
 const current=lines.get(r.site);assert(current.text.startsWith('native 0x'+r.rva+' '));
 const p=current.previous,n=current.next;
 let tag='';
 if(r.rva==='4502000')tag=people.get(p?.text)||'';
 if(r.rva==='4a90d90'&&p?.text==='const.1f')tag='literal 1.0f';
 if(r.rva==='4503000'&&p&&/^ld(sfld|fld\.this|loc|arg)/.test(p.text)&&n?.text.startsWith('br.z32 ')&&
  n.next?.op===p.op&&n.next.args===p.args&&n.next.next?.text==='native 0x450a950 args=1 results=0')tag='same load before conditional unregister';
 if(tag){results.push([r.hash,program,r.routine,r.site,tag].join(','));counts[tag]=(counts[tag]||0)+1}
}
console.log(counts);
assert.equal(counts.jason,31);assert.equal(counts.lucia,22);assert.equal(counts['literal 1.0f'],78);
assert.equal(counts['same load before conditional unregister'],154);
fs.writeFileSync('Native-context-sites.csv',results.join('\r\n')+'\r\n');db.close();
