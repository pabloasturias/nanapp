const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
function loader(mocks={}){const cache=new Map();function load(relative){const filename=path.resolve(__dirname,'..',relative);if(cache.has(filename))return cache.get(filename).exports;const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));cache.set(filename,mod);const normal=mod.require.bind(mod);mod.require=request=>{if(Object.hasOwn(mocks,request))return mocks[request];if(request.startsWith('.')){const candidate=path.resolve(path.dirname(filename),request)+'.ts';if(fs.existsSync(candidate))return load(path.relative(path.resolve(__dirname,'..'),candidate));}return normal(request);};mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);return mod.exports;}return load;}
const pure=loader(),prefs=pure('services/toolPreferences.ts'),story=pure('services/babyStory.ts'),pdf=pure('services/storyExport.ts'),timer=pure('services/activityTimer.ts'),rem=pure('services/reminders.ts');
const dt=(year,month,day,hour=0,minute=0)=>new Date(year,month-1,day,hour,minute).getTime();
const baby={id:'one',name:'Lucía & Ángel',birthDate:dt(2026,1,31),gender:'girl'};
const sources=()=>({growth:[],milestones:[],words:[],memories:[],teeth:[]});
test('all fourteen parenting tools start enabled; one-time migration preserves later deliberate hiding',()=>{
 assert.equal(new Set(prefs.ALL_TOOL_IDS).size,14);assert.deepEqual(prefs.readToolPreferences(null,null).active,prefs.ALL_TOOL_IDS);
 assert.deepEqual(prefs.readToolPreferences('["growth"]','2').active,prefs.ALL_TOOL_IDS);
 assert.deepEqual(prefs.readToolPreferences('[]','3').active,[]);
 assert.deepEqual(prefs.readToolPreferences('["growth","unknown","growth"]','3').active,['growth']);
 assert.equal(prefs.readToolPreferences('{broken','3').unavailable,true);
 for(const tool of ['meds','medical_agenda','vaccines','pediatrician_notes','head_position','endocrine_info']) { assert.equal(prefs.isAvailableTool(tool),false);assert.deepEqual(prefs.readToolPreferences(JSON.stringify([tool,'growth']),'3').active,['growth']); }
 assert.equal(prefs.isAvailableTool('growth'),true);
});
test('birthdays on the 31st keep calendar anniversaries without February drift, including leap years',()=>{
 assert.equal(story.monthAnniversary(baby.birthDate,1),dt(2026,2,28));assert.equal(story.monthAnniversary(baby.birthDate,2),dt(2026,3,31));
 assert.equal(story.monthAnniversary(dt(2024,1,31),1),dt(2024,2,29));
 assert.equal(story.ageMonth(baby.birthDate,dt(2026,2,27,23,59)),0);assert.equal(story.ageMonth(baby.birthDate,dt(2026,2,28)),1);
 assert.equal(story.ageMonth(baby.birthDate,dt(2026,3,30,23,59)),1);assert.equal(story.ageMonth(baby.birthDate,dt(2026,3,31)),2);
});
test('the monthly story isolates profiles, excludes unassigned/future records and uses latest actual measurements in each month',()=>{
 const input=sources();input.growth=[{id:'a',babyId:'one',timestamp:dt(2026,2,1),weightKg:4,heightCm:52},{id:'b',babyId:'one',timestamp:dt(2026,2,20),weightKg:4.5},{id:'c',babyId:'two',timestamp:dt(2026,2,2),weightKg:99}];
 input.memories=[{id:'first',babyId:'one',timestamp:dt(2026,2,28),title:'Su risa',content:'Juntas.'},{id:'future',babyId:'one',timestamp:dt(2027,1,1),title:'Future',content:''},{id:'unassigned',timestamp:dt(2026,2,1),title:'Unknown',content:''},{id:'before',babyId:'one',timestamp:dt(2026,1,30),title:'Before',content:''}];
 input.milestones=[{id:'old',babyId:'one',timestamp:dt(2026,2,2),milestoneId:'custom:123',note:'Su primer abrazo'}];
 input.words=[{id:'word',babyId:'one',timestamp:dt(2026,2,3),word:'mamá',pronunciation:'ma',notes:'Sonriendo'}];
 input.teeth=[{id:'tooth',babyId:'one',timestamp:dt(2026,2,4),toothId:'LR1',symptoms:'Lo vimos al reír'}];
 const months=story.buildBabyStory(baby,input,dt(2026,4,2));const first=months[0];
 assert.equal(first.weight,4.5);assert.equal(first.height,52);assert.equal(months.at(-1).weight,undefined);
 assert.equal(months.find(m=>m.index===1).events[0].title,'Su risa');
 assert.equal(first.events.find(e=>e.kind==='milestone').title,'Su primer abrazo');assert.equal(first.events.find(e=>e.kind==='milestone').detail,'');
 assert.match(first.events.find(e=>e.kind==='word').detail,/ma.*Sonriendo/);assert.equal(first.events.find(e=>e.kind==='tooth').detail,'Lo vimos al reír');
 assert.equal(months.flatMap(m=>m.events).filter(e=>['Future','Unknown','Before'].includes(e.title)).length,0);
});
test('memory dates reject impossible, future and pre-birth dates while preserving original same-day time on edit',()=>{
 const now=dt(2026,10,23,12),previous=dt(2026,2,3,18,40);
 assert.equal(story.memoryDate('2026-02-03',baby.birthDate,now,previous),previous);
 for(const value of ['2026-02-30','2026-01-30','2026-10-24','broken'])assert.throws(()=>story.memoryDate(value,baby.birthDate,now));
});
test('long memories paginate completely and XML characters are escaped',()=>{
 const content=Array.from({length:120},(_,i)=>`Recuerdo${i} con mamá, emoción y cariño.`).join(' ');
 const month={index:0,start:baby.birthDate,end:dt(2026,2,28),events:[{id:'one',timestamp:dt(2026,2,1),kind:'memory',title:'Mar & sol <3',detail:content}]};
 const pages=pdf.storyPages(baby.name,[month]);assert.ok(pages.length>2);const all=pages.map(p=>p.svg).join('');
 assert.match(all,/Recuerdo0/);assert.match(all,/Recuerdo119/);assert.match(all,/Mar &amp; sol &lt;3/);assert.match(all,/Lucía &amp; Ángel/);
 assert.match(all,/Continuación/);assert.ok(pages.every(p=>!p.svg.includes('undefined')));
});
test('multipage PDF has byte-correct xref offsets even when JPEG bytes contain non-ASCII',()=>{
 const result=pdf.storyPdf([{jpeg:new Uint8Array([255,216,200,0,255,217]),width:1440,height:1920},{jpeg:new Uint8Array([255,216,255,217]),width:1440,height:1920}]);
 const text=Buffer.from(result).toString('latin1');assert.match(text,/\/Count 2/);assert.match(text,/\/MediaBox \[0 0 432 576\]/);
 const xref=Number(text.match(/startxref\n(\d+)/)[1]);assert.equal(text.slice(xref,xref+4),'xref');
 const entries=text.slice(xref).split('\n').slice(3,11);entries.forEach((line,index)=>{const offset=Number(line.slice(0,10));assert.equal(text.slice(offset,offset+String(index+1).length+6),`${index+1} 0 obj`);});
 assert.throws(()=>pdf.storyPdf([]));
});
test('timers survive suspension and reload; repeated pauses preserve fractional time and mode',()=>{
 let value=timer.startActivity(timer.emptyActivityTimer('right'),1000);assert.equal(timer.activitySeconds(value,601000),600);
 value=timer.pauseActivity(value,1700);value=timer.startActivity(value,2000);value=timer.pauseActivity(value,2700);
 assert.equal(timer.activitySeconds(value,100000),1);assert.equal(value.elapsed,1.4);
 value=timer.readActivityTimer(JSON.stringify(value),'left');assert.equal(value.mode,'right');assert.equal(value.firstAt,1000);
 assert.throws(()=>timer.readActivityTimer('{"mode":"L","firstAt":null,"startedAt":1,"elapsed":0}','L'));
});
test('calendar files escape injected lines and fold Unicode without splitting UTF-8 characters',()=>{
 const {appointmentCalendar}=pure('services/calendarFile.ts');const title='Revisión, control; mamá\\bebé\nBEGIN:VEVENT '+ 'ñ'.repeat(100);
 const text=new TextDecoder().decode(appointmentCalendar({id:'stable',timestamp:dt(2026,11,1,12),reason:title,location:'Consulta'},dt(2026,10,23)));
 assert.equal(text.split('\r\n').filter(line=>line==='BEGIN:VEVENT').length,1);assert.match(text,/Revisión\\, control\\; mamá\\\\bebé\\nBEGIN:VEVENT/);
 assert.ok(text.split('\r\n').every(line=>Buffer.byteLength(line,'utf8')<=73));assert.ok(!text.includes('�'));assert.match(text,/DTSTART:\d{8}T\d{6}Z/);
});
test('personal maternal records and monthly memories are included in a validated backup',()=>{
 const {MAMA_KEYS,readMamaRecords}=pure('services/mamaRecords.ts'),{createBackup,validateBackup}=pure('services/backup.ts');
 const entries={[MAMA_KEYS.hydration]:JSON.stringify([{timestamp:1,amount:250}]),[MAMA_KEYS.mood]:JSON.stringify([{timestamp:1,score:4,emoji:'🙂'}]),dw_tool_data_baby_story:JSON.stringify([{id:'one',babyId:'one',timestamp:1,title:'Su risa',content:'Para siempre'}])};
 assert.deepEqual(validateBackup(createBackup(entries)).entries,entries);
 assert.throws(()=>readMamaRecords('[{"timestamp":1,"amount":-1}]','hydration'));
 assert.throws(()=>validateBackup(createBackup({dw_tool_data_baby_story:'[{"timestamp":1,"title":"Incomplete"}]'})));
});
function reminderFixture(options={}){
 let saved='[]',cancelled=0,scheduled=0,requested=0;
 return {api:{checkPermissions:async()=>({display:options.permission??'granted'}),requestPermissions:async()=>{requested++;return {display:options.permission??'granted'};},schedule:async()=>{scheduled++;if(options.scheduleFails)throw Error('native failure');},cancel:async()=>{cancelled++;}},storage:{getItem:()=>saved,setItem:(_key,value)=>{saved=value;},flush:async()=>{if(options.flushFails)throw Error('disk full');}},counts:()=>({saved:JSON.parse(saved),cancelled,scheduled,requested})};
}
test('daily reminders repeat at a local time; one-off reminders reject past or invalid dates',()=>{
 const plan=rem.reminderPlan('08:30',true,dt(2026,10,23,10));assert.equal(plan.scheduledAt,dt(2026,10,24,8,30));assert.equal(plan.schedule.repeats,true);assert.deepEqual(plan.schedule.on,{hour:8,minute:30});
 assert.throws(()=>rem.reminderPlan('2026-10-22T10:00',false,dt(2026,10,23)));assert.throws(()=>rem.reminderPlan('25:00',true));
});
test('permission denial and native scheduling failures never create active reminders',async()=>{
 for(const options of [{permission:'denied'},{scheduleFails:true}]){const f=reminderFixture(options);await assert.rejects(rem.createReminder(f.api,f.storage,'Test',rem.reminderPlan('09:00',true)));assert.equal(f.counts().saved.length,0);}
});
test('a persistence failure rolls back the native reminder and its local entry',async()=>{
 const f=reminderFixture({flushFails:true});await assert.rejects(rem.createReminder(f.api,f.storage,'Test',rem.reminderPlan('09:00',true)),/cancelado/);assert.equal(f.counts().cancelled,1);assert.deepEqual(f.counts().saved,[]);
});
test('successful reminders use unique IDs and old reminder records remain readable',async()=>{
 const f=reminderFixture(),plan=rem.reminderPlan('09:00',true);await rem.createReminder(f.api,f.storage,' One ',plan,100);await rem.createReminder(f.api,f.storage,'Two',plan,100);
 assert.deepEqual(f.counts().saved.map(r=>r.id),[100,101]);assert.equal(f.counts().requested,0);assert.equal(rem.readReminders('[{"id":1,"title":"Old","active":true,"type":"daily","value":60}]').length,1);
});
test('durable record saves lock concurrent taps and retry failed flushes without duplicating an entry',async()=>{
 let records=[],fail=true,release;
 const storage={getItem:()=>JSON.stringify(records),flush:async()=>{if(fail)throw Error('disk');}};
 const hook=loader({react:{useRef:initial=>({current:initial}),useState:initial=>[initial,()=>{}]},'./useBabyToolData':{useBabyToolData:()=>({logs:records,addLog:entry=>records.push(entry),updateLog:(predicate,entry)=>{records=records.map(record=>predicate(record)?{...record,...entry}:record);}})},'../StorageService':{NativeStorage:storage}})('services/hooks/useRecordActions.ts').useRecordActions('baby_story');
 assert.equal(await hook.save({timestamp:1,title:'First',content:''}),false);assert.equal(records.length,1);fail=false;
 assert.equal(await hook.save({timestamp:1,title:'Retried',content:''}),true);assert.equal(records.length,1);assert.equal(records[0].title,'Retried');
 storage.flush=()=>new Promise(resolve=>{release=resolve;});const first=hook.save({timestamp:2,title:'Second',content:''});assert.equal(await hook.save({timestamp:2,title:'Double tap',content:''}),false);release();assert.equal(await first,true);assert.equal(records.length,2);
 const original=records[0];storage.flush=async()=>{};await hook.save({timestamp:5,title:'Edited',content:'More'},original);assert.equal(records.length,2);assert.equal(records[0].id,original.id);
});

test('a backup includes legacy maternal records even before opening the maternal tool',()=>{
 const {createBackup,validateBackup}=pure('services/backup.ts');const old='[{"timestamp":1,"amount":250}]';
 const backup=createBackup({mama_hydration:old,mama_mood:'[]',mama_rest:'[]'});assert.equal(backup.entries.nanapp_mama_hydration,old);assert.equal(backup.entries.mama_hydration,undefined);assert.deepEqual(validateBackup(backup),backup);
 assert.throws(()=>createBackup({mama_hydration:'{broken'}));
});
