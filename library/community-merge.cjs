'use strict';
const fs=require('node:fs'),{DatabaseSync}=require('node:sqlite'),assert=require('node:assert/strict');
const path=require('node:path'),file=s=>path.join(__dirname,s);
const meta=JSON.parse(fs.readFileSync(file('Community-merge.json'),'utf8'));
function generate(){
 const literal=JSON.stringify(meta.data).replace(/</g,'\\u003c');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>December 22 · Florinida</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f8f6f0;color:#092637;font:16px/1.5 system-ui}header{background:#062338;border-top:5px solid #ff6d39;color:white;padding:32px 6%}header b{font-size:12px;letter-spacing:.22em;color:#80ddce}h1{margin:10px 0 6px;font-size:clamp(28px,4vw,46px);line-height:1.1}header a{color:#97e5d7}main{margin:22px auto;width:88%}p{max-width:90ch}nav{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:12px 0}input,button,select{padding:10px 12px;border-radius:8px;border:1px solid #9fbab7;background:white;color:inherit;font:inherit}input{flex:1;min-width:180px}button{background:#05685b;color:white;border:0;cursor:pointer}button:disabled{opacity:.35;cursor:default}#count{margin-right:auto}details{margin:9px 0;background:white;border:1px solid #d4ded9;border-radius:10px;overflow-wrap:anywhere}summary{cursor:pointer;padding:14px;color:#085f58;font-weight:660}summary small{display:block;color:#55676d;font-weight:500;margin:4px 0 0 19px}dl{margin:0;padding:0 14px 14px 32px;display:grid;grid-template-columns:minmax(85px,22%) 1fr;gap:6px}dt{font-weight:bold}dd{margin:0}a{color:#076257}
</style><header><b>FLORINIDA / DEC 22, 2026</b><h1>Community changes</h1>
<p>1,137 searchable additions and 147 notes on 146 existing entries. The picture records link menu items to texture keys. No artwork is bundled.</p>
<a href="Library.html">Library</a> &nbsp; <a href="Community-merge.md">Sources and checks</a> &nbsp; <a href="Community-merge.json">JSON export</a></header>
<main><nav><input id="query" type="search" placeholder="Try armour, alligator or an ID" aria-label="Search changes"><select id="topic" aria-label="Category"><option value="">All categories</option></select><select id="mode" aria-label="Change"><option value="">All changes</option><option value="new">New entries</option><option value="old">Existing entries</option></select><button id="clear">Clear</button></nav>
<nav><b id="count" aria-live="polite"></b><button id="prev">Previous</button><button id="next">Next</button></nav><div id="list"></div></main>
<script>
const data=${literal},el=id=>document.getElementById(id),hay=data.map(r=>[r.id,r.title,r.source,r.group,...Object.values(r.fields)].join(' ').toLowerCase());
function put(p,t,v){const n=document.createElement(t);n.textContent=v;p.append(n);return n}
for(const g of [...new Set(data.map(x=>x.group))].sort())put(el('topic'),'option',g).value=g;
let start=0;
function show(reset=true){
 if(reset)start=0;
 const terms=el('query').value.toLowerCase().trim().split(/\\s+/).map(x=>x.replace(/^0x/,'')),filter=el('topic').value,mode=el('mode').value;
 const rows=data.filter((r,i)=>(!mode||mode===(r.add?'new':'old'))&&(!filter||r.group===filter)&&terms.every(t=>hay[i].includes(t)));
 el('count').textContent=rows.length?(start+1)+'–'+Math.min(start+25,rows.length)+' of '+rows.length:'No matches';
 el('prev').disabled=!start;el('next').disabled=start+25>=rows.length;el('list').replaceChildren();
 for(const r of rows.slice(start,start+25)){
  const d=put(el('list'),'details',''),s=put(d,'summary',r.title),dl=put(d,'dl','');d.open=rows.length<=3;
  put(s,'small',r.group+' · '+r.source+' · '+(r.add?'New':'Updated'));
  for(const [k,v] of Object.entries(r.fields)){put(dl,'dt',k);put(dl,'dd',String(v))}
 }
}
el('prev').onclick=()=>{start-=25;show(false)};el('next').onclick=()=>{start+=25;show(false)};
el('query').oninput=el('mode').onchange=el('topic').onchange=()=>show();
el('clear').onclick=()=>{el('query').value=el('topic').value=el('mode').value='';show()};
function route(){el('query').value=location.hash.slice(1);show()}window.onhashchange=route;route();
</script></html>`;
}
function verify(db){
 const q=(s,...a)=>db.prepare(s).all(...a);
 const batch=q('select * from community_updates where batch=?',meta.date);
 assert.equal(batch.length,1284);assert.equal(meta.data.length,batch.length);
 const index=new Map(meta.data.map(x=>[x.group+'/'+x.id,x]));
 const ids=new Map();
 for(const row of db.prepare("select kind,ref,title from catalog where kind in ('globalpart','globalslot','native','picturelink','communitypart','communitywardrobe')").iterate())ids.set(row.kind+'/'+row.ref,row.title);
 const textures=new Set();let links=0;
 for(const r of batch){
  const x=index.get(r.topic+'/'+r.id);assert(x);assert.equal(r.origin,x.source);
  assert.deepEqual(JSON.parse(r.details),x.fields);assert.equal(r.title,x.title);assert.equal(r.kind,x.kind);assert.equal(r.ref,x.ref);assert.equal(r.added,+x.add);
  const title=ids.get(x.kind+'/'+x.ref);assert(title);
  if(x.add)assert(title.includes(x.title));
  if(x.kind==='picturelink'){links++;textures.add(x.fields['Texture ID']);assert(Number.isInteger(x.fields['Texture index position']))}
 }
 assert.equal(links,1135);assert.equal(textures.size,1089);assert.equal(batch.filter(x=>x.added).length,meta.added);
 const edits=q('select * from community_title_changes where batch=?',meta.date);assert.equal(edits.length,146);
 for(const e of edits){assert.notEqual(e.original,e.current);assert.equal(ids.get(e.kind+'/'+e.ref),e.current)}
 assert.equal(meta.baseline+meta.added,meta.total);
 assert(fs.readFileSync(file('Community-merge.html'),'utf8').includes('<script>'+generate().split('<script>')[1]));
 console.log('Verified 1,135 picture links, two new Kerosene records and 146 enriched entries.');
}
if(require.main===module){
 const db=new DatabaseSync(file('events.sqlite'),{readOnly:true});
 if(!process.argv.includes('--check'))fs.writeFileSync(file('Community-merge.html'),generate());
 verify(db);db.close();
}
module.exports={verify};
