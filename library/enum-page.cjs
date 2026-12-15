module.exports=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Enumeration lookup · Florinida</title>
<style>
*{box-sizing:border-box}body{max-width:1520px;margin:auto;padding:24px 4%;background:#101f29;color:#e6f3f4;font:15px/1.5 system-ui,sans-serif}
h1{font-size:30px;margin:18px 0 0}p{margin:5px 0 16px}a{color:#82e2cc;margin-right:16px}
button,input,select{font:inherit;color:inherit;background:#183442;padding:8px 12px;border:1px solid #416171;border-radius:6px}
button{cursor:pointer;color:#82e2cc}button:enabled:hover{background:#2d5566}button:disabled{opacity:.4;cursor:default}
section{display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-bottom:14px}label{display:grid;gap:5px}label:first-child{flex:1;min-width:230px}input{width:100%}
#status{align-self:center;margin-right:auto}div{overflow:auto}table{width:100%;border-collapse:collapse;white-space:nowrap;text-align:left}
th{color:#accbd4;background:#1a3140;font-size:14px}th,td{border-bottom:1px solid #314b58;padding:8px 12px}td{font:14px monospace}
td button{padding:3px 7px;font:inherit}small{color:#b4cbd6;display:block}td.changed{color:#ffc47f}
</style>
<nav><a href="Library.html">← Library</a><a href="Enumerations.md">Methods</a><a href="Enum-members.csv">Members</a><a href="Enum-sources.csv">Sources</a><a href="Enum-calls.csv">Script leads</a></nav>
<h1>Enumeration lookup</h1>
<p>1,884 IDs · 1,913 definitions · 33,900 member rows. Select a member to compare its values across versions.</p>
<section>
<label>Search by ID, value, file or script<input id="q" type="search" placeholder="Try 54095694 or eb70469c"></label>
<label>View<select id="view"><option value="members">Members</option><option value="changes">Changed values</option><option value="aliases">Shared values</option><option value="sources">File references</option><option value="calls">Script leads</option></select></label>
<button id="example">Compare versions</button><button id="clear">Reset</button>
</section>
<section><span id="status" aria-live="polite"></span><button id="back">Previous</button><button id="next">Next</button></section>
<div><table><thead id="head"></thead><tbody id="body"></tbody></table></div>
<p id="note"></p>
<script>
const {members,sources,files,calls}=/*DATA*/null;
const el=id=>document.getElementById(id),size=50;
const descriptions={members:'Hex values show all 64 bits. Versions share the first eight digits of the definition ID.',changes:'A member has different numeric values under the same enumeration ID. Each affected version is shown.',aliases:'Multiple members use the same value within a single definition.',sources:'The slot is the zero-based index of the definition inside the source file.',calls:'A literal matches one enumeration family. This is a research lead. The runtime argument type and version are unknown.'};
const labels={members:['Definition','Slot','Member','Value · hex','Evidence','Sources'],sources:['Definition','Archive','Ordinal','File hash','Slot'],calls:['Enum ID','Input · hex','Script','Routine','Site','Native ID']};
let start=0,found=[],mode;
function select(query,view){el('q').value=query;el('view').value=view;search()}
function search(){
 mode=el('view').value;
 const terms=el('q').value.toLowerCase().trim().split(/ +/).map(t=>t.replace(/^0x/,''));
 const matched=row=>terms.every(t=>row.join(' ').toLowerCase().includes(t));
 if(mode==='calls')found=calls.filter(matched);
 else if(mode==='sources')found=sources.map(([ref,i,slot])=>[ref,...files[i],slot]).filter(matched);
 else found=members.filter(r=>(mode==='members'||r[4].includes(mode==='changes'?'changed':'shared'))&&matched(r));
 el('note').textContent=descriptions[mode];start=0;page();
}
function page(){
 el('status').textContent=(found.length?start+1:0)+'–'+Math.min(start+size,found.length)+' of '+found.length+' rows';
 el('back').disabled=start===0;el('next').disabled=start+size>=found.length;
 const header=el('head'),body=el('body');header.replaceChildren();body.replaceChildren();
 const tr=header.insertRow();for(const label of labels[mode]||labels.members)tr.appendChild(document.createElement('th')).textContent=label;
 for(const row of found.slice(start,start+size)){
  const tr=body.insertRow();
  row.forEach((v,i)=>{
   const td=tr.insertCell(),member=mode!=='calls'&&mode!=='sources';
   if(i===0||(member&&(i===2||i===5))||(mode==='calls'&&i===1)){
    const btn=td.appendChild(document.createElement('button'));btn.textContent=v;
    btn.onclick=()=>i===5?select(row[0],'sources'):select(i===2?row[0].slice(0,8)+' '+v:v,'members');
   }else td.textContent=v;
   if(member&&i===4&&v.includes('changed'))td.className='changed';
  });
 }
}
el('q').oninput=el('view').onchange=search;el('clear').onclick=()=>select('','members');
el('example').onclick=()=>select('ce566a0f 54095694','changes');
el('back').onclick=()=>{start-=size;page()};el('next').onclick=()=>{start+=size;page()};
search();
</script></html>`;
