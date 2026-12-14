const {DatabaseSync}=require('node:sqlite'),path=require('node:path');
const [kind,...terms]=process.argv.slice(2);
const db=new DatabaseSync(path.join(__dirname,kind==='file'?'Resources.sqlite':'events.sqlite'),{readOnly:true});
const topics={
 surrender:'hands_up handcuff surrender cuffed arrest_ped',
 cuff:'handcuff cuff_ped arrest_ped arrested patdown',
 drag:'task_carriable carry@injured follow_to_offset dragged',
 escort:'follow_to_offset arrest_ped task_carriable handcuff',
 pursuit:'vehicle_chase vehicle_mission driver_racing drive_task flee_ped',
 pullover:'vehicle_park pull_over vehicle_temp_action',
 flee:'task_flee vehicle_mission escape',
 robbery:'robbery cashier duffle shop alarm',
 ems:'revive medic ambulance injured',
 tow:'towtruck tow_truck attach_vehicle flatbed'
};
const queries={
 file:'select path,hash,joaat,kind,bytes from files',
 native:'select n.name,n.hash,n.rva,n.confidence,n.metadata,r.label as openrage_label,r.status,r.source_confidence,r.alternate,r.flags,d.decision from natives n left join native_label_review r using(hash) left join native_review_decisions d using(hash)',
 script:'select p.id,coalesce(n.name,"") as label,t.routines,t.calls,p.source from programs p join routine_totals t on t.program=p.id left join program_names n on n.id=p.id'.replace('""',"''"),
 call:'select n.name,n.hash,c.program,p.name as script,c.routine,c.site,c.argc,c.results from routine_calls c join natives n using(rva) left join program_names p on p.id=c.program',
 routine:'select r.program,p.name as script,r.routine,n.name as native,c.site from procedures r left join program_names p on p.id=r.program left join routine_calls c using(program,routine) left join natives n using(rva)',
 edge:'select program,caller,callee_program,callee,sites from direct_calls',
 scene:'select s.key_hash,p.path,s.peds,s.metadata from scenes s join scene_paths p using(source)',
 point:'select a.guid,a.type,f.family,a.ped_role,a.model_set,a.x,a.y,a.z,a.source from ambient_points a left join scenario_families f on f.id=a.type',
 layout:'select l.id,l.source,r.program,p.name as script,r.routine from layouts l left join layout_refs r on r.layout=l.id left join program_names p on r.program=p.id',
 graph:'select name,hash,source,root_hash,kind,nodes from motion_graphs',
 clip:'select d.id as dictionary,d.name,i.name as clip,i.id,i.seconds,i.variant from clip_inventory i join dictionaries d using(source)',
 search:'select kind,ref,title from catalog',
 topic:'select kind,ref,title from catalog'
};
function find(){
 const valid=db.prepare("select name from sqlite_master where type in ('table','view') and name not like 'sqlite_%'").all().map(r=>r.name);
 if(kind==='tables'){console.log(valid.join(' '));return}
 const catalogKind=!Object.hasOwn(queries,kind)&&!valid.includes(kind)&&db.prepare('select 1 from catalog where kind=? limit 1').get(kind||'');
 const sql=Object.hasOwn(queries,kind)?queries[kind]:valid.includes(kind)&&/^[a-z_]+$/.test(kind)?'select * from '+kind:catalogKind?'select kind,ref,title from catalog where kind=?':null;
 if(!sql||!terms.length){console.log('node --no-warnings find.cjs <'+Object.keys(queries).join('|')+'|tables> <words or IDs>\nTopics: '+Object.keys(topics).join(' '));return}
 const route=kind==='topic';
 const keys=route?(topics[terms[0].toLowerCase()]||'').split(' ').filter(Boolean):terms;
 if(!keys.length)throw Error('Unknown topic');
 const cols=db.prepare(sql).columns().map(x=>'"'+x.name.replaceAll('"','""')+'"');
 const predicate=keys.map(()=>"instr(lower("+cols.map(x=>"ifnull("+x+",'')").join("||' '||")+"),?)>0").join(route?' OR ':' AND ');
 const list=db.prepare('select * from ('+sql+') where '+predicate+' limit 41').all(...(catalogKind?[kind]:[]),...keys.map(x=>x.toLowerCase().replace(/^0x/,'')));
 for(let r of list.slice(0,40))console.log(JSON.stringify(r));
 console.log(list.length>40?'First 40 results. Add more terms for a narrower search.':list.length+' matches.');
}
try{find()}finally{db.close()}
