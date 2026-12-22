const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
function loader(mocks={}){const cache=new Map();function load(relative){const filename=path.resolve(__dirname,'..',relative);if(cache.has(filename))return cache.get(filename).exports;const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));cache.set(filename,mod);const normal=mod.require.bind(mod);mod.require=request=>{if(Object.hasOwn(mocks,request))return mocks[request];if(request.startsWith('.')){const candidate=path.resolve(path.dirname(filename),request)+'.ts';if(fs.existsSync(candidate))return load(path.relative(path.resolve(__dirname,'..'),candidate));}return normal(request);};mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);return mod.exports;}return load;}
const load=loader(),rem=load('services/backupReminder.ts'),privacy=load('services/dataPrivacy.ts');
const DAY=86400000,content={nanapp_babies:'[{"id":"test","name":"Ejemplo"}]',dw_tool_data_growth:'[{"timestamp":1,"weightKg":4}]'};
test('reminders start after the first personal data, stay quiet for 30 days, and do not nag an empty app',()=>{
    let state=rem.readBackupReminder(null);assert.equal(state.intervalDays,30);assert.equal(rem.backupIsDue(state,{},100*DAY),false);
    assert.equal(rem.initializeBackupReminder(state,{},0).firstDataAt,null);
    state=rem.initializeBackupReminder(state,content,0);assert.equal(state.firstDataAt,0);
    assert.equal(rem.backupIsDue(state,content,29*DAY),false);assert.equal(rem.backupIsDue(state,content,30*DAY),true);
    assert.equal(rem.backupIsDue(state,{},31*DAY),false);
});
test('a successful backup resets reminders; only family content changes require another backup',()=>{
    const state=rem.completedBackup(rem.readBackupReminder(null),content,DAY);
    assert.equal(rem.backupIsDue(state,content,200*DAY),false);
    assert.equal(rem.backupIsDue(state,{...content,dw_volume:'1',nanapp_text_size:'large'},200*DAY),false);
    const edited={...content,dw_tool_data_growth:'[{"timestamp":1,"weightKg":4.1}]'};
    assert.equal(rem.backupIsDue(state,edited,30*DAY),false);assert.equal(rem.backupIsDue(state,edited,31*DAY),true,'editing an old entry is still a change');
    assert.equal(rem.backupIsDue({...state,intervalDays:0},edited,1000*DAY),false);
});
test('snoozing waits a week, preferences survive reading, and corrupt settings use a conservative default',()=>{
    const due=rem.initializeBackupReminder(rem.readBackupReminder(null),content,0),snoozed=rem.snoozeBackup(due,30*DAY);
    assert.equal(rem.backupIsDue(snoozed,content,36*DAY),false);assert.equal(rem.backupIsDue(snoozed,content,37*DAY),true);
    assert.deepEqual(rem.readBackupReminder(JSON.stringify({...snoozed,intervalDays:90})),{...snoozed,intervalDays:90});
    for(const bad of ['{','null','{}','{"intervalDays":-1}'])assert.equal(rem.readBackupReminder(bad).intervalDays,30);
});
test('backup-local scheduling and erasure markers never travel inside an exported backup',()=>{
    const {createBackup,validateBackup}=load('services/backup.ts');
    const backup=createBackup({...content,nanapp_backup_reminder:'private',nanapp_erase_pending:'1'},0);
    assert.equal(backup.entries.nanapp_backup_reminder,undefined);assert.equal(backup.entries.nanapp_erase_pending,undefined);
    assert.throws(()=>validateBackup({...backup,entries:{nanapp_erase_pending:'1'}}));
});
test('the data overview counts records, avoids counting migrated sound history twice and flags unreadable content',()=>{
    const summary=privacy.familySummary({...content,nanapp_audio_ledger:'{"sessions":[{},{}]}',nanapp_sound_history:'[{},{}]',nanapp_mama_mood:'[{}]'});
    assert.deepEqual(summary,{profiles:1,records:2,sessions:2,voices:0,unavailable:false,hasContent:true});
    assert.equal(privacy.familySummary({dw_tool_data_growth:'{broken'}).unavailable,true);
});
function mirror(seed={}){const data=new Map(Object.entries(seed));return {get length(){return data.size;},key:index=>[...data.keys()][index]??null,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key),data};}
function storageFixture(seed={}){
    const native=mirror(seed),local=mirror(seed),fail={remove:false,keys:false};global.localStorage=local;
    const Preferences={keys:async()=>{if(fail.keys)throw Error('read failure');return {keys:[...native.data.keys()]};},get:async({key})=>({value:native.getItem(key)}),set:async({key,value})=>native.setItem(key,value),remove:async({key})=>{if(fail.remove&&key!=='nanapp_erase_pending')throw Error('erase failure');native.removeItem(key);}};
    const {SyncStorage}=loader({'@capacitor/preferences':{Preferences}})('services/StorageService.ts');
    return {native,local,fail,create:()=>new SyncStorage()};
}
test('complete erasure clears both mirrors, legacy keys and retired records, blocks stale writes and reopens empty',async()=>{
    const env=storageFixture({...content,mama_mood:'[{}]',nanapp_deleted_records:'[{}]'}),storage=env.create();await storage.init();let nativeCleaned=0;
    await storage.eraseAllData(async()=>{nativeCleaned++;assert.throws(()=>storage.setItem('nanapp_old','resurrect'));});
    assert.equal(nativeCleaned,1);assert.equal(env.native.length,0);assert.equal(env.local.length,0);assert.deepEqual(storage.getAllData(),{});
    assert.throws(()=>storage.setItem('nanapp_babies','old'));const reopened=env.create();await reopened.init();assert.deepEqual(reopened.getAllData(),{});
});
test('a failed erasure stays write-locked and startup resumes clearing instead of restoring a previous family',async()=>{
    const env=storageFixture({...content,nanapp_restore_journal:JSON.stringify({nanapp_babies:'old'})}),storage=env.create();
    // Add the restore journal after normal init, simulating an older recovery snapshot.
    env.local.removeItem('nanapp_restore_journal');env.native.removeItem('nanapp_restore_journal');await storage.init();
    storage.setItem('nanapp_restore_journal',JSON.stringify({nanapp_babies:'old'}));await storage.flush();env.fail.remove=true;
    await assert.rejects(storage.eraseAllData(async()=>{}));assert.equal(env.native.getItem('nanapp_erase_pending'),'1');assert.throws(()=>storage.setItem('nanapp_babies','old'));
    env.fail.remove=false;let cleanup=0;const reopened=env.create();await reopened.init(async()=>{cleanup++;});assert.equal(cleanup,1);assert.deepEqual(reopened.getAllData(),{});assert.equal(env.local.length,0);assert.equal(env.native.length,0);
});
test('native cleanup failures keep the durable erasure intent and prevent loading personal data on restart',async()=>{
    const env=storageFixture(content),storage=env.create();await storage.init();await assert.rejects(storage.eraseAllData(async()=>{throw Error('native cleanup failed');}));
    const reopened=env.create();await assert.rejects(reopened.init(async()=>{throw Error('still unavailable');}));assert.equal(reopened.isReady,false);assert.equal(reopened.isErasing(),true);assert.equal(env.native.getItem('nanapp_erase_pending'),'1');
    const recovered=env.create();await recovered.init(async()=>{});assert.deepEqual(recovered.getAllData(),{});
});
test('web Preferences mirrors are not recursively copied into more prefixed mirrors at startup',async()=>{
    const env=storageFixture({'CapacitorStorage.nanapp_babies':'duplicate',...content}),storage=env.create();await storage.init();
    assert.equal(storage.getAllData()['CapacitorStorage.nanapp_babies'],undefined);
    assert.equal(env.native.getItem('CapacitorStorage.CapacitorStorage.nanapp_babies'),null);
});
test('Android data cleanup cancels scheduled reminders and clears its native private stores',async()=>{
    const calls=[];const clean=loader({'@capacitor/core':{Capacitor:{getPlatform:()=> 'android'}},'./nativeAudio':{NativeAudio:{eraseLocalData:async()=>calls.push('erase')}},'@capacitor/local-notifications':{LocalNotifications:{getPending:async()=>({notifications:[{id:4},{id:9}]}),cancel:async options=>calls.push(options),removeAllDeliveredNotifications:async()=>calls.push('delivered')}}})('services/privacyCleanup.ts').cleanNativePersonalData;
    await clean();assert.deepEqual(calls,['erase',{notifications:[{id:4},{id:9}]},'delivered']);
});
test('native media surfaces expose the ordered library, timer action, artwork and pause-safe skipping',()=>{
    const source=fs.readFileSync(path.resolve(__dirname,'../android/app/src/main/java/com/pabloasturias/nanapp/AudioForegroundService.java'),'utf8');
    for(const token of ['ACTION_SKIP_TO_PREVIOUS','ACTION_SKIP_TO_NEXT','Apagar en 15 minutos','public/media-artwork-flat-v3.png','METADATA_KEY_DISPLAY_TITLE','PLAYBACK_POSITION_UNKNOWN','pausedSelection = !resume','soundQueue.indexOf(currentSoundFile)'])assert.ok(source.includes(token),token);
    const plugin=fs.readFileSync(path.resolve(__dirname,'../android/app/src/main/java/com/pabloasturias/nanapp/NanappFilesPlugin.java'),'utf8');assert.ok(plugin.includes('"application/octet-stream".equals(mime)'),'encrypted backup MIME is supported by native picker');
});

test('emoji-only memory edits and retired entries still count towards personal backup changes',()=>{
    const before={dw_tool_data_baby_story:'[{"content":"Su primera sonrisa 🙂"}]'},after={dw_tool_data_baby_story:'[{"content":"Su primera sonrisa 😊"}]'};
    assert.notEqual(privacy.familyFingerprint(before),privacy.familyFingerprint(after));
    assert.equal(privacy.familySummary({mama_mood:'[{}]',nanapp_mama_mood:'[{}]',nanapp_deleted_records:'[{"records":[{},{},{}]}]'}).records,4);
});
