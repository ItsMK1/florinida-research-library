module.exports=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Goal context inputs · Florinida</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:26px 4%;max-width:1550px;background:#101f29;color:#e5f1f3;font:15px/1.5 system-ui,sans-serif}
a,button,h1{color:#81e1cd}a{margin-right:16px}h1{font-size:30px;margin:18px 0 0}p{margin:6px 0 16px}label{display:grid;gap:4px}section{display:flex;gap:12px;align-items:end;flex-wrap:wrap}
label:first-child{flex:1;min-width:240px}input,select,button{background:#1a3442;color:inherit;border:1px solid #446574;border-radius:6px;font:inherit;padding:8px}
button{cursor:pointer;color:#81e1cd}button:disabled{opacity:.4;cursor:default}button:hover:enabled{background:#234653}div{overflow:auto;margin-top:10px}
table{border-collapse:collapse;width:100%;font-size:14px;text-align:left;white-space:nowrap}td,th{padding:9px;border-bottom:1px solid #304957}th{color:#aac8d2;background:#182e3b}td button{font:14px monospace;padding:2px 6px}small{display:block;color:#a9c1ca}td code{color:#f6cf90}#status{margin-right:auto;align-self:center}#paging{margin:18px 0 0}
</style><nav><a href="Library.html">← Library</a><a href="Contexts.md">Methods</a><a href="Context-inputs.csv">Input totals</a><a href="Context-sites.csv">All sites</a></nav>
<h1>Goal context inputs</h1><p>314 input IDs · 507 scripts · 10,109 call sites. Roles are proposed. Names marked ? are unverified hash matches. Select an ID to find its other uses.</p>
<section><label>Search by script, ID, candidate, native or callback<input type="search" id="q" placeholder="Try eb70469c or PhoneUnavailable"></label>
<label>Proposed role<select id="role"><option value="">All roles</option></select></label>
<label>Evidence<select id="scope"><option value="">All calls</option><option>Literal input</option><option>Two literals</option><option>Hash candidate</option><option>Callback pair</option><option>Unknown input</option><option>Unnamed script</option></select></label>
<button id="clear">Reset</button></section>
<section id="paging"><span id="status" aria-live="polite"></span><button id="back">Previous</button><button id="next">Next</button></section>
<div><table><thead><tr><th>Script</th><th>Routine / site</th><th>Role / native</th><th>Input A</th><th>Input B</th><th>Mode</th><th>Callback A / B</th></tr></thead><tbody id="body"></tbody></table></div>
<p>Blank inputs are unresolved or inapplicable. Virtual callbacks show a type and slot only. Counts describe static calls in Series X 1.0.2.1.</p>
<script>
const {rows,names,programs,native}=/*CONTEXT_DATA*/null;
const el=id=>document.getElementById(id),lookup=Object.fromEntries(native.map(n=>[n.rva,n]));
for(const r of [...new Set(rows.map(x=>x[4]))].sort())el('role').add(new Option(r,r));
const index=rows.map(r=>[...r,programs[r[0]],names[r[5]],names[r[7]],lookup[r[3]].hash,lookup[r[3]].label].join(' ').toLowerCase());
let start=0;
function reset(q=''){el('q').value=q;el('role').value=el('scope').value='';show()}
function show(pos=0){
 start=pos;
 const terms=el('q').value.toLowerCase().trim().split(/ +/).map(x=>x.replace(/^0x/,'')),role=el('role').value,scope=el('scope').selectedIndex;
 const found=rows.filter(([p,r,s,v,k,a,f,b,g,m,c],i)=>(!role||role===k)&&[true,a||b,a&&b,names[a]||names[b],c,!a&&!b,programs[p]==='unnamed'][scope]&&terms.every(t=>index[i].includes(t)));
 el('status').textContent=(found.length?start+1:0)+'–'+Math.min(found.length,start+60)+' of '+found.length+' sites';
 el('back').disabled=!start;el('next').disabled=start+60>=found.length;el('body').replaceChildren();
 for(const [p,r,s,v,k,a,f,b,g,m,c,d] of found.slice(start,start+60)){
  const tr=el('body').insertRow();
  function cell(t,h){const td=tr.insertCell();td.textContent=t;if(h)td.appendChild(document.createElement('small')).textContent=h;return td}
  function key(x,form){const td=cell('');if(!x)return;
   const btn=td.appendChild(document.createElement('button'));btn.textContent=x;btn.onclick=()=>reset(x);
   if(names[x])td.appendChild(document.createElement('code')).textContent=' ? '+names[x];
   td.appendChild(document.createElement('small')).textContent=form;
  }
  cell(p,programs[p]);cell(r,s);cell(k,lookup[v].hash);key(a,f);key(b,g);cell(m);cell(c,d);
 }
}
el('clear').onclick=()=>reset();el('back').onclick=()=>show(start-60);el('next').onclick=()=>show(start+60);
for(const id of ['q','role','scope'])el(id).oninput=()=>show();
show();
</script></html>`;
