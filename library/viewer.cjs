'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.resolve(__dirname,name),'utf8').replace(/^\ufeff/,'').trim();
const gui=process.env.FLORINIDA_SIXNG_GUI||path.resolve(__dirname,'../../TKFR-work/out/vehicle-research/sixng-gui.exe');
const game=process.env.FLORINIDA_GAME_DIR||read('../../Florinida FR Pursuit Test/out/Series X/game-dir.txt');
const work=path.resolve(__dirname,'../Lab/bench/md-index');
const duty=JSON.parse(read('Service-data.js').slice('const serviceData='.length,-1)).duty;
const example='gameplay@locomotion@male_generic@handcuffed/walk';
function chooseModel(token) {
 const m=/^([a-f0-9]{8})(?:#([0-9]+))?$/i.exec(token || '04db886a');
 const kit=m&&duty.find(d=>d.id===m[1].toLowerCase());
 if(!kit)throw Error('Use a kit ID from Fleet and uniforms, e.g. 04db886a#0.');
 const look=Number(m[2]||0);
 if(!kit.outfits[look]?.listed)throw Error('Choose a listed outfit. Extra variations have no selectable SixNG outfit number.');
 return 'packs.rpf#outfit:'+kit.name+'#look='+look;
}
function findClip(spec) {
 const {DatabaseSync}=require('node:sqlite');
 const db=new DatabaseSync(path.join(__dirname,'events.sqlite'),{readOnly:true});
 try{
  db.exec('pragma busy_timeout=5000');
  const i=spec.lastIndexOf('/');
  const found=db.prepare('select d.name as dict, c.name as clip from dictionaries d cross join clip_inventory c on c.source=d.source where d.name=? and c.name=? limit 1').get(spec.slice(0,i),spec.slice(i+1));
  if(i<=0||!found)throw Error('No exact match. Use Copy clip in Clip-index.html.');
  return found.dict+'/'+found.clip;
 }finally{db.close()}
}
function command(spec,kit) {
 for(const p of [gui,game,path.join(work,'index','packs.json')])if(!fs.existsSync(p))throw Error('Missing local viewer dependency '+p);
 const args=['--model',chooseModel(kit),'--no-picker'];
 if(spec)args.push('--anim',findClip(spec),'--anim-pos','0');
 return {gui,args,work,game};
}
function test(){
 let listed=0;
 for(const kit of duty)kit.outfits.forEach((o,i)=>{
  let pick=()=>chooseModel(kit.id+'#'+i);
  if(o.listed){assert.equal(pick(),'packs.rpf#outfit:'+kit.name+'#look='+i);listed++}
  else assert.throws(pick,/listed/);
 });
 assert.equal(listed,322);assert.throws(()=>chooseModel('../bad'));
 assert.throws(()=>findClip('missing/dictionary'),/exact match/);
 assert.equal(command(example,'').args[1],'packs.rpf#outfit:ped_0x04db886a#look=0');
 assert.equal(command(example,'').args[4],example);
 const ui={},elem=()=>({children:[],value:'',append(c){this.children.push(c)},replaceChildren(){this.children=[]}});
 const doc={createElement:elem,getElementById:k=>ui[k]??=elem()};
 let copied;
 new Function('document','indexRows','navigator',read('Clip-index.html').split('<script>')[1].split('</script>')[0])(doc,[['anim.rpf@ab97d010',example.split('/')[0],'adb9ac41',[['83504c9c','walk',3.4,1]]]],{clipboard:{writeText:text=>{copied=text}}});
 ui.results.children[0].children.at(-1).children[0].onclick();
 assert.equal(copied,example);
 console.log('Viewer handoff verified with cuffed walk and '+listed+' listed outfit selectors. No viewer launched.');
}
async function run(){
 const io=require('node:readline/promises').createInterface({input:process.stdin,output:process.stdout});
 try{
  console.log('Florinida FR  /  SixNG preview\nPaste a reference from Copy clip, type demo for cuffed walk, or leave blank for a uniform.');
  const ref=(await io.question('Clip > ')).trim();
  console.log('\nPress Enter for Key Lento patrol or enter a listed kit and outfit, e.g. 5488e259#0 for EMT.');
  const kit=(await io.question('Uniform > ')).trim();
  const {gui,args,game,work}=command(ref==='demo'?example:ref,kit);
  const child=require('node:child_process').spawn(gui,args,{cwd:work,env:{...process.env,SIXNG_GAME:game,SIXNG_WORK:work},detached:true,stdio:'ignore'});
  await require('node:events').once(child,'spawn');child.unref();
 }finally{io.close()}
}
module.exports={command,test};
if(require.main===module){
 if(process.argv.includes('--self-test'))test();
 else run().catch(e=>{console.error(e.message);process.exitCode=1});
}
