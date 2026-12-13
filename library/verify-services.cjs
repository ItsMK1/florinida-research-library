const fs=require('node:fs'),assert=require('node:assert/strict');process.chdir(__dirname);
const raw=fs.readFileSync('Service-data.js','utf8');const serviceData=JSON.parse(raw.slice('const serviceData='.length).trim().slice(0,-1));
const {fleet,duty,summary}=serviceData;
const html=fs.readFileSync('Fleet-and-uniforms.html','utf8');
for(const m of html.matchAll(/href="([^"]+)"/g))assert(fs.existsSync(m[1]),m[1]);
const elem=t=>({tag:t,style:{},value:'',children:[],textContent:'',setAttribute(k,v){this[k]=v},append(v){this.children.push(v)},replaceChildren(){this.children=[]}});
const els={},doc={createElement:elem,getElementById:k=>els[k]??=elem(k)};
const ui=new Function('document','serviceData',html.split('<script>')[1].split('</script>')[0]+'\nreturn {go,vehicle,uniform};')(doc,serviceData);
assert.equal(els.list.children.length,81);
assert.equal(fleet.length,373);assert.equal(duty.length,22);
const includes=s=>assert(JSON.stringify(els.card).includes(s),s);
includes('4e51be6b');includes('25a217e7');
els.shortcuts.children[1].onclick();includes('38332f67');includes('95751f71');
els.shortcuts.children[2].onclick();includes('f2ab3402');
els.shortcuts.children[5].onclick();includes('badgepolicegeneric');
const visit=(el,t)=>el.tag===t?el:el.children.map(x=>visit(x,t)).find(x=>x);
let configs=0,outfits=0;
for(let v of fleet){
 let p=elem('root');ui.vehicle(p,v);
 if(v.configs.length){let sel=visit(p,'select');for(let c of v.configs){sel.value=c.i;sel.onchange();configs++}}
}
for(let d of duty){
 let p=elem('root');ui.uniform(p,d);
 let sel=visit(p,'select');for(let i=0;i<d.outfits.length;i++){sel.value=String(i);sel.onchange();outfits++}
}
assert.equal(configs,3879);assert.equal(outfits,493);
els.filter.value='stethoscope';els.filter.oninput();assert(els.list.children.length>0);
els.filter.value='___no_record___';els.filter.oninput();assert.equal(els.list.children.length,0);
els.fleet.onclick();assert.equal(els.list.children.length,373);
els.filter.value='0x4e51be6b';els.filter.oninput();includes('Lowline');
for(let [name,n] of [['Uniform-items',429],['Vehicle-options',21278],['Livery-options',25572]])assert.equal(fs.readFileSync(name+'.csv','utf8').trim().split(/\r?\n/).length,n+1);
console.log('Passed all vehicle and uniform selectors, searches, links and exports',summary)
