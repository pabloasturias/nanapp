const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const ts=require('typescript');

function loader(mocks={}) {
 const cache=new Map();
 function load(relative) {
  const filename=path.resolve(__dirname,'..',relative);
  if(cache.has(filename))return cache.get(filename).exports;
  const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));cache.set(filename,mod);
  const normal=mod.require.bind(mod);
  mod.require=request=>{
   if(Object.hasOwn(mocks,request))return mocks[request];
   if(request.startsWith('.')){for(const extension of ['.ts','.tsx']){const candidate=path.resolve(path.dirname(filename),request)+extension;if(fs.existsSync(candidate))return load(path.relative(path.resolve(__dirname,'..'),candidate));}}
   return normal(request);
  };
  mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,filename);
  return mod.exports;
 }
 return load;
}
function mirror(seed={}) {
 const data=new Map(Object.entries(seed));
 return {data,get length(){return data.size;},key:i=>[...data.keys()][i]??null,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)};
}

test('a partially unreadable native snapshot cannot be overwritten from an older local mirror',async()=>{
 const before=global.localStorage;
 const local=mirror({dw_tool_data_bottle:'old mirror'}),native=mirror({nanapp_babies:'current family',dw_tool_data_bottle:'newer native records'});
 global.localStorage=local;
 try{
  const {SyncStorage}=loader({'@capacitor/preferences':{Preferences:{
   keys:async()=>({keys:[...native.data.keys()]}),get:async({key})=>{if(key==='dw_tool_data_bottle')throw Error('native read unavailable');return {value:native.getItem(key)};},
   set:async({key,value})=>native.setItem(key,value),remove:async({key})=>native.removeItem(key)
  }}})('services/StorageService.ts');
  const storage=new SyncStorage();
  await assert.rejects(storage.init());
  assert.equal(storage.isReady,false);
  assert.throws(()=>storage.setItem('dw_tool_data_bottle','[]'));
  assert.throws(()=>storage.removeItem('dw_tool_data_bottle'));
  await assert.rejects(storage.flush());
  await assert.rejects(storage.restoreData({dw_tool_data_bottle:'[]'}));
  assert.equal(native.getItem('dw_tool_data_bottle'),'newer native records');
  assert.equal(local.getItem('dw_tool_data_bottle'),'old mirror');
 }finally{global.localStorage=before;}
});

test('a failed recovery write retains the retired copy and a retry restores exactly one record',async()=>{
 const storage=mirror(),api=loader()('services/deletedRecords.ts');
 const record={id:'retired',timestamp:1,babyId:'one',content:'A memory'};
 api.retainDeletedRecords(storage,'pediatrician_notes',[record]);
 const batch=api.readDeletedRecords(storage.getItem(api.DELETED_RECORDS_KEY))[0];
 let fail=true;
 storage.flush=async()=>{if(fail)throw Error('disk full');};
 await assert.rejects(api.restoreDeletedRecords(storage,batch.id));
 assert.equal(api.readDeletedRecords(storage.getItem(api.DELETED_RECORDS_KEY)).length,1);
 fail=false;
 await api.restoreDeletedRecords(storage,batch.id);
 assert.deepEqual(JSON.parse(storage.getItem('dw_tool_data_pediatrician_notes')),[record]);
 assert.deepEqual(api.readDeletedRecords(storage.getItem(api.DELETED_RECORDS_KEY)),[]);
});

test('recovering a batch preserves another retirement that happens while persistence is pending',async()=>{
 const storage=mirror(),api=loader()('services/deletedRecords.ts');
 api.retainDeletedRecords(storage,'diapers',[{id:'first',timestamp:1,type:'wet'}]);
 const first=api.readDeletedRecords(storage.getItem(api.DELETED_RECORDS_KEY))[0];
 let release,flushing=0;
 storage.flush=()=>++flushing===1?new Promise(resolve=>{release=resolve;}):Promise.resolve();
 const recovering=api.restoreDeletedRecords(storage,first.id);
 api.retainDeletedRecords(storage,'diapers',[{id:'later',timestamp:2,type:'dirty'}]);
 release();await recovering;
 assert.deepEqual(api.readDeletedRecords(storage.getItem(api.DELETED_RECORDS_KEY)).map(batch=>batch.records[0].id),['later']);
});

test('retrying a failed legacy edit preserves the latest values even after changing its date',async()=>{
 let records=[{timestamp:1,babyId:'one',content:'Original'}],fail=true;
 const legacy={...records[0]};
 const hook=loader({
  react:{useRef:initial=>({current:initial}),useState:initial=>[initial,()=>{}]},
  './useBabyToolData':{useBabyToolData:()=>({
   addLog:entry=>records.push(entry),
   updateLog:(predicate,entry)=>{records=records.map(record=>predicate(record)?{...record,...entry}:record);}
  })},
  '../StorageService':{NativeStorage:{getItem:()=>JSON.stringify(records),flush:async()=>{if(fail)throw Error('disk unavailable');}}}
 })('services/hooks/useRecordActions.ts').useRecordActions('pediatrician_notes');
 assert.equal(await hook.save({timestamp:2,content:'First attempt'},legacy),false);
 fail=false;
 assert.equal(await hook.save({timestamp:3,content:'Latest attempt'},legacy),true);
 assert.equal(records.length,1);
 assert.equal(records[0].timestamp,3);
 assert.equal(records[0].content,'Latest attempt');
 assert.equal(records[0].babyId,'one');
 assert.equal(typeof records[0].id,'string');
});

test('an edit of a record removed elsewhere fails instead of reporting a successful save',async()=>{
 let flushed=0,added=0;
 const hook=loader({
  react:{useRef:initial=>({current:initial}),useState:initial=>[initial,()=>{}]},
  './useBabyToolData':{useBabyToolData:()=>({addLog:()=>{added++;},updateLog:()=>{throw Error('unexpected update');}})},
  '../StorageService':{NativeStorage:{getItem:()=> '[{"id":"removed","timestamp":1,"babyId":"other"}]',flush:async()=>{flushed++;}}}
 })('services/hooks/useRecordActions.ts').useRecordActions('pediatrician_notes');
 assert.equal(await hook.save({timestamp:2,content:'Edit'},{id:'removed',timestamp:1,babyId:'one'}),false);
 assert.equal(flushed,0);assert.equal(added,0);
});

test('restoring a family cancels previous device schedules and propagates cancellation failures',async()=>{
 const calls=[];let fail=false;
 const api=loader({
  '@capacitor/core':{Capacitor:{getPlatform:()=> 'android'}},
  './nativeAudio':{NativeAudio:{}},
  '@capacitor/local-notifications':{LocalNotifications:{
   getPending:async()=>({notifications:[{id:7},{id:9}]}),
   cancel:async options=>{calls.push(options);if(fail)throw Error('native cancellation unavailable');},
   removeAllDeliveredNotifications:async()=>calls.push('delivered')
  }}
 })('services/privacyCleanup.ts');
 await api.cancelNativeReminders();
 assert.deepEqual(calls,[{notifications:[{id:7},{id:9}]},'delivered']);
 fail=true;await assert.rejects(api.cancelNativeReminders());
 assert.equal(calls.filter(value=>value==='delivered').length,1);
});

test('a failed retired-copy write leaves the original history intact and reports failure without rejection',async()=>{
 const before=global.window,events=[],record={id:'one',timestamp:1,babyId:'a',type:'wet'};
 global.window={dispatchEvent:event=>events.push(event),addEventListener(){},removeEventListener(){}};
 const storage=mirror({dw_tool_data_diapers:JSON.stringify([record])});
 storage.flush=async()=>{throw Error('retirement store unavailable');};
 try{
  const {useToolData}=loader({
   react:{useCallback:fn=>fn,useMemo:fn=>fn(),useSyncExternalStore:(_subscribe,get)=>get()},
   '../StorageService':{NativeStorage:storage}
  })('services/hooks/useToolData.ts');
  assert.equal(await useToolData('diapers',{babyId:'a'}).removeLog(()=>true),false);
  assert.deepEqual(JSON.parse(storage.getItem('dw_tool_data_diapers')),[record]);
  assert.equal(events.at(-1).type,'nanapp_toast');
 }finally{global.window=before;}
});

test('recovering a record never treats an equal ID from another baby as the recovered record',async()=>{
 const other={id:'shared',babyId:'two',timestamp:2,content:'Other baby'};
 const original={id:'shared',babyId:'one',timestamp:1,content:'Original baby'};
 const storage=mirror({dw_tool_data_pediatrician_notes:JSON.stringify([other])}),api=loader()('services/deletedRecords.ts');
 storage.flush=async()=>{};
 api.retainDeletedRecords(storage,'pediatrician_notes',[original]);
 const batch=api.readDeletedRecords(storage.getItem(api.DELETED_RECORDS_KEY))[0];
 await api.restoreDeletedRecords(storage,batch.id);
 assert.deepEqual(JSON.parse(storage.getItem('dw_tool_data_pediatrician_notes')),[other,original]);
});

function reactFixture(mocks={}) {
 const React=require('react'),slots=[];let cursor=0;
 const load=loader({...mocks,react:{...React,
  useState:initial=>{const index=cursor++;if(!(index in slots))slots[index]=typeof initial==='function'?initial():initial;return [slots[index],value=>{slots[index]=typeof value==='function'?value(slots[index]):value;}];},
  useRef:initial=>{const index=cursor++;return slots[index]??(slots[index]={current:initial});},
  useEffect:()=>{}
 }});
 return {load,render:component=>{cursor=0;return component();}};
}

test('profiles are published only after durable writes; duplicate changes are blocked and failed retries keep the old family',async()=>{
 const baby={id:'first',name:'Example',birthDate:1577836800000,gender:'unknown'};
 const storage=mirror({nanapp_babies:JSON.stringify([baby]),nanapp_active_baby:baby.id});
 let release,fail=false,failAlways=false,flushes=0;
 storage.flush=()=>{flushes++;if(failAlways)return Promise.reject(Error('disk still unavailable'));if(fail){fail=false;return Promise.reject(Error('disk'));}return flushes===1?new Promise(resolve=>{release=resolve;}):Promise.resolve();};
 const env=reactFixture({'./StorageService':{NativeStorage:storage}});
 const {BabyProvider}=env.load('services/BabyContext.tsx');
 const value=()=>env.render(()=>BabyProvider({children:null})).props.value;
 const pending=value().addBaby({name:'New profile',birthDate:1577836800000,gender:'unknown'});
 assert.equal(value().babies.length,1,'pending writes must not appear as saved profiles');
 await assert.rejects(value().addBaby({name:'Second tap',birthDate:1577836800000,gender:'unknown'}),/Espera/);
 release();await pending;
 assert.equal(value().babies.length,2);
 const saved=value().babies;
 fail=true;
 await assert.rejects(value().updateBaby(baby.id,{name:'Unconfirmed edit'}),/No se ha podido confirmar/);
 assert.deepEqual(value().babies,saved);
 assert.deepEqual(JSON.parse(storage.getItem('nanapp_babies')),saved);
 await value().updateBaby(baby.id,{name:'Confirmed edit'});
 assert.equal(value().babies[0].name,'Confirmed edit');
 const confirmed=value().babies;
 failAlways=true;
 await assert.rejects(value().addBaby({name:'Unconfirmed profile',birthDate:1577836800000,gender:'unknown'}),/No se pudo confirmar la recuperación del perfil.*no borres los datos/);
 assert.deepEqual(value().babies,confirmed,'failed rollback must never publish the candidate family');
 assert.equal(value().activeBabyId,baby.id);
 failAlways=false;
 await value().addBaby({name:'Retried profile',birthDate:1577836800000,gender:'unknown'});
 assert.equal(value().babies.length,3,'retry must add a single profile');
 assert.equal(value().babies.filter(profile=>profile.name==='Unconfirmed profile').length,0);
});

test('profile forms wait for asynchronous saves, block double submission and keep errors visible for retry',async()=>{
 let rejectSave,called=0;
 const deferred=new Promise((_resolve,reject)=>{rejectSave=reject;});
 const initial={id:'first',name:'Example',birthDate:1577836800000,gender:'unknown'};
 const env=reactFixture();
 const {BabyProfileForm}=env.load('components/BabyProfileForm.tsx');
 const render=()=>env.render(()=>BabyProfileForm({initial,onSave:()=>{called++;return deferred;},onCancel:()=>{throw Error('unexpected close');}}));
 const findButton=form=>form.props.children.at(-1).props.children.at(-1);
 const saving=render().props.onSubmit({preventDefault(){}});
 assert.equal(findButton(render()).props.disabled,true);
 await render().props.onSubmit({preventDefault(){}});
 assert.equal(called,1);
 rejectSave(Error('No se pudo guardar en el dispositivo.'));
 await saving;
 const form=render();
 assert.equal(findButton(form).props.disabled,false);
 assert.equal(form.props.children.find(child=>child?.props?.role==='alert').props.children,'No se pudo guardar en el dispositivo.');
});

test('retirement waits for the recovery copy, prevents double taps and preserves concurrent additions and other babies',async()=>{
 const before=global.window;global.window={dispatchEvent(){},addEventListener(){},removeEventListener(){}};
 const a={id:'a',timestamp:1,babyId:'one',type:'wet'},b={id:'a',timestamp:2,babyId:'two',type:'dirty'},later={id:'later',timestamp:3,babyId:'one',type:'mixed'};
 const storage=mirror({dw_tool_data_diapers:JSON.stringify([b,a])});
 let release,flushing=0;storage.flush=()=>++flushing===1?new Promise(resolve=>{release=resolve;}):Promise.resolve();
 try{
  const {useToolData}=loader({
   react:{useCallback:fn=>fn,useMemo:fn=>fn(),useSyncExternalStore:(_subscribe,get)=>get()},
   '../StorageService':{NativeStorage:storage}
  })('services/hooks/useToolData.ts');
  const one=useToolData('diapers',{babyId:'one'}),pending=one.removeLog(()=>true);
  assert.equal(await one.removeLog(()=>true),false);
  assert.equal(JSON.parse(storage.getItem('dw_tool_data_diapers')).length,2);
  storage.setItem('dw_tool_data_diapers',JSON.stringify([later,b,a]));
  release();assert.equal(await pending,true);
  assert.deepEqual(JSON.parse(storage.getItem('dw_tool_data_diapers')),[later,b]);
  const retired=JSON.parse(storage.getItem('nanapp_deleted_records'));
  assert.equal(retired.length,1);assert.deepEqual(retired[0].records,[a]);
 }finally{global.window=before;}
});
