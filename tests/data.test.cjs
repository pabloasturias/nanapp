const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

function loader(mocks = {}) {
    const cache = new Map();
    function load(relative) {
        const filename = path.resolve(__dirname, '..', relative);
        if (cache.has(filename)) return cache.get(filename).exports;
        const mod = new Module(filename, module);
        mod.filename = filename;
        mod.paths = Module._nodeModulePaths(path.dirname(filename));
        cache.set(filename, mod);
        const normalRequire = mod.require.bind(mod);
        mod.require = request => {
            if (Object.hasOwn(mocks, request)) return mocks[request];
            if (request === './StorageService' && Object.hasOwn(mocks,'../StorageService')) return mocks['../StorageService'];
            if (request.startsWith('.')) {
                const candidate = path.resolve(path.dirname(filename), request) + '.ts';
                if (fs.existsSync(candidate)) return load(path.relative(path.resolve(__dirname, '..'), candidate));
            }
            return normalRequire(request);
        };
        mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText, filename);
        return mod.exports;
    }
    return load;
}
const { readFamily, removeProfile, persistFamily } = loader()('services/babyProfiles.ts');
const { parseLogs, selectLogs, hoursSinceLastWet } = loader()('services/toolLogs.ts');
const { parseBottleAmount, feedingToday, bottleHistory } = loader()('services/feedingSummary.ts');
const { readStatistics, addAudioSession } = loader()('services/audioStatistics.ts');
const baby = id => ({ id, name: id, birthDate: 0, gender: 'unknown' });
const { createBackup, validateBackup, encryptBackup, decryptBackup } = loader()('services/backup.ts');
const { parseSoundHistory, summarizeSounds } = loader()('services/soundHistory.ts');
const { keepsakeSvg } = loader()('services/keepsake.ts');
const { postcardSvg } = loader()('services/keepsakePostcard.ts');
const { babyZodiac, wrapKeepsakeText, KEEPSAKE_PHRASES } = loader()('services/keepsakeDetails.ts');
const { imagePdf, prepareKeepsakePhoto } = loader()('services/keepsakeExport.ts');
const { preferredSound, adjacentSound } = loader()('services/playbackChoice.ts');
const { profileEntry } = loader()('services/profileEntry.ts');
const { readListeningPreset, presetKey } = loader()('services/listeningPreset.ts');
const { cropRectangle } = loader()('services/photoCrop.ts');
const { chartPosition } = loader()('services/chartGeometry.ts');
const { readKeepsakeStyle } = loader()('services/keepsakePreferences.ts');
const { WHO_WEIGHT } = loader()('services/data/whoWeightOfficial.ts');
const { readAudioLedger, mergeSoundSessions } = loader()('services/audioLedger.ts');
const { WHO_DATA, getPercentiles } = loader()('services/data/whoGrowthData.ts');
const { localInputDate, parseRecordDate } = loader()('services/recordDates.ts');
const { parseGrowthEntry } = loader()('services/growthEntry.ts');
const { retainDeletedRecords, restoreDeletedRecords, readDeletedRecords } = loader()('services/deletedRecords.ts');

test('one profile validator preserves local birthdays and rejects invalid or future dates and blank names',()=>{
    const now=new Date(2026,9,17,12).getTime();
    const profile=profileEntry('  María   del Mar ','2024-02-29','unknown',now);
    assert.equal(profile.name,'María del Mar');assert.equal(profile.birthDate,new Date(2024,1,29).getTime());assert.equal(profile.gender,'unknown');
    for(const date of ['2026-02-30','2026-10-18','not-a-date'])assert.throws(()=>profileEntry('Ana',date,'girl',now));
    assert.throws(()=>profileEntry('   ','2026-01-01','girl',now));
    assert.throws(()=>profileEntry('A'.repeat(61),'2026-01-01','girl',now));
});

test('personal listening presets preserve silence, unlimited duration and per-baby keys',()=>{
    assert.notEqual(presetKey('one'),presetKey('two'));
    assert.deepEqual(readListeningPreset('{"sound":"RAIN","volume":0,"minutes":null}'),{sound:'RAIN',volume:0,minutes:null});
    assert.equal(readListeningPreset(null),null);
    for(const value of [{sound:'invalid',volume:.2,minutes:30},{sound:'RAIN',volume:2,minutes:30},{sound:'RAIN',volume:.2,minutes:-1}])assert.throws(()=>readListeningPreset(JSON.stringify(value)));
});

test('backup validation preserves valid personal presets and rejects malformed durations',()=>{
    const entries={nanapp_listening_example:JSON.stringify({sound:'RAIN',volume:0,minutes:30})};
    const backup=createBackup(entries);
    assert.deepEqual(validateBackup(backup).entries,entries);
    assert.throws(()=>validateBackup({...backup,entries:{nanapp_listening_example:'{"sound":"RAIN","volume":0.4,"minutes":-20}'}}));
});

test('crop rectangles stay inside portrait and landscape images, with consistent zoom limits',()=>{
    assert.deepEqual(cropRectangle(800,1200,50,100,1),{left:0,top:400,side:800});
    assert.deepEqual(cropRectangle(1200,800,100,0,2),{left:800,top:0,side:400});
    for(const [width,height] of [[800,1200],[1200,800]])for(const zoom of [-1,1,2,8])for(const position of [-20,50,120]){
        const crop=cropRectangle(width,height,position,position,zoom);
        assert.ok(crop.left>=0&&crop.top>=0&&crop.side>0&&crop.left+crop.side<=width&&crop.top+crop.side<=height);
    }
    assert.throws(()=>cropRectangle(0,100,0,0,1));
});

test('chart touch coordinates match SVG coordinates at different screen scales',()=>{
    assert.equal(chartPosition(170,20,300),115);
    assert.equal(chartPosition(320,20,600),115);
    assert.equal(chartPosition(95,20,150),115);
    assert.equal(chartPosition(95,20,0),0);
});

test('keepsake design preferences keep only approved fields, never a photo or baby name',()=>{
    const style=readKeepsakeStyle(JSON.stringify({design:'complete',layout:'story',showName:false,photo:'secret',babyName:'private'}));
    assert.equal(style.layout,'story');assert.equal(style.showName,false);
    assert.equal(Object.hasOwn(style,'photo'),false);assert.equal(Object.hasOwn(style,'babyName'),false);
    assert.equal(readKeepsakeStyle('{broken').showBirthDate,false);
});

test('quick listening recovers a valid last nana and falls back to the chosen visible order', () => {
    assert.equal(preferredSound('RAIN',['SHUSH','RAIN']),'RAIN');
    assert.equal(preferredSound('RAIN',['SHUSH','WHITE_NOISE']),'SHUSH');
    assert.equal(preferredSound('unknown',['not-a-sound','BROWN_NOISE']),'BROWN_NOISE');
    assert.equal(preferredSound(null,[]),'WHITE_NOISE');
});

test('next and previous follow the customized library and wrap without choosing hidden sounds', () => {
    const chosen=['SHUSH','RAIN','WHITE_NOISE'];
    assert.equal(adjacentSound('SHUSH',chosen,1),'RAIN');
    assert.equal(adjacentSound('SHUSH',chosen,-1),'WHITE_NOISE');
    assert.equal(adjacentSound('WHITE_NOISE',chosen,1),'SHUSH');
    assert.equal(adjacentSound('FOREST',chosen,1),'SHUSH');
    assert.equal(adjacentSound('FOREST',chosen,-1),'WHITE_NOISE');
    assert.equal(adjacentSound('RAIN',['RAIN'],1),'RAIN');
});

test('decorative zodiac follows local birthdays, including leap day and year boundaries', () => {
    const boundaries=[[1,20,'Acuario'],[2,19,'Piscis'],[3,21,'Aries'],[4,20,'Tauro'],[5,21,'Géminis'],[6,21,'Cáncer'],[7,23,'Leo'],[8,23,'Virgo'],[9,23,'Libra'],[10,23,'Escorpio'],[11,22,'Sagitario'],[12,22,'Capricornio']];
    for(let i=0;i<boundaries.length;i++) {
        const [month,day,name]=boundaries[i];
        assert.equal(babyZodiac(new Date(2026,month-1,day,0,1).getTime()).name,name);
        assert.equal(babyZodiac(new Date(2026,month-1,day-1,23,59).getTime()).name,boundaries[(i+11)%12][2]);
    }
    assert.equal(babyZodiac(new Date(2024,1,29).getTime()).name,'Piscis');
    assert.equal(babyZodiac(new Date(2026,0,1).getTime()).name,'Capricornio');
    assert.equal(babyZodiac(NaN),null);
});

test('postcard respects privacy, family boundaries, empty history and image safety in both formats', () => {
    const birth=new Date(2026,6,11).getTime();
    const options={baby:{id:'a',name:'Lucía <&>',birthDate:birth,gender:'girl'},sessions:[],growth:[],start:birth,end:birth+86400000,dedication:'Mamá <te quiere> & siempre',showName:true,showGrowth:false,soundName:id=>id,layout:'post',showZodiac:true,showBirthDate:true,showListening:true};
    const empty=postcardSvg(options);
    assert.match(empty,/width="1080" height="1350"/);assert.match(empty,/CÁNCER/);
    assert.match(empty,/Lucía &lt;&amp;&gt;/);assert.match(empty,/Mamá &lt;te quiere&gt; &amp; siempre/);
    assert.doesNotMatch(empty,/0 minutos|LA BANDA SONORA|<image/);
    const privateCard=postcardSvg({...options,layout:'story',showName:false,showZodiac:false,showBirthDate:false,photo:'https://tracker.invalid/photo.svg'});
    assert.match(privateCard,/width="1080" height="1920"/);
    assert.doesNotMatch(privateCard,/Lucía|CÁNCER|Desde que llegaste|tracker|<image/);
    const sessions=[{id:'one',babyId:'a',timestamp:birth,durationSeconds:120,sound:'Lluvia'},{id:'other',babyId:'b',timestamp:birth,durationSeconds:6000,sound:'Oculto'}];
    const card=postcardSvg({...options,sessions,photo:'data:image/jpeg;base64,YWJj',photoPosition:0});
    assert.match(card,/2 minutos de nana · 1 sesión/);assert.match(card,/Lluvia/);assert.doesNotMatch(card,/Oculto/);
    assert.match(card,/preserveAspectRatio="xMidYMin slice"/);
    assert.doesNotMatch(postcardSvg({...options,sessions,showListening:false}),/LA BANDA SONORA|2 minutos/);
});

test('dedication wrapping preserves long words and whole Unicode characters', () => {
    const value='🙂'.repeat(40)+' '+ 'A'.repeat(80);
    const lines=wrapKeepsakeText(value,35);
    assert.ok(lines.every(line=>Array.from(line).length<=35));
    assert.equal(lines.join('').replaceAll(' ',''),value.replaceAll(' ',''));
    for(const phrase of KEEPSAKE_PHRASES) assert.ok(phrase.text.length<=120);
});

test('PDF page proportions follow the selected image and photos reject unsupported or huge files', async () => {
    const pdf=new TextDecoder().decode(imagePdf(new Uint8Array([1,2,3]),2160,3840));
    assert.match(pdf,/MediaBox \[0 0 432 768\]/);assert.match(pdf,/q 432 0 0 768 0 0 cm/);
    await assert.rejects(prepareKeepsakePhoto({type:'image/svg+xml',size:10}),/JPG/);
    await assert.rejects(prepareKeepsakePhoto({type:'image/jpeg',size:21*1024*1024}),/20 MB/);
});

test('native checkpoints add only new seconds, preserve historical totals and reject identity changes', () => {
    const old={totalSessions:4,totalPlayTimeMinutes:10,mostUsedSound:'RAIN',soundUsage:{RAIN:10}};
    let ledger=readAudioLedger(null,JSON.stringify(old));
    const session={id:'native',timestamp:1000,durationSeconds:15,sound:'WHITE_NOISE',babyId:'a'};
    ledger=mergeSoundSessions(ledger,[session]);
    ledger=mergeSoundSessions(ledger,[{...session,durationSeconds:60}]);
    ledger=mergeSoundSessions(ledger,[{...session,durationSeconds:30}]);
    ledger=mergeSoundSessions(ledger,[{...session,durationSeconds:60}]);
    assert.equal(ledger.stats.totalSessions,5);assert.equal(ledger.stats.totalPlayTimeMinutes,11);
    assert.equal(ledger.sessions.length,1);assert.equal(ledger.sessions[0].durationSeconds,60);
    assert.equal(ledger.stats.mostUsedSound,'RAIN');
    assert.throws(()=>mergeSoundSessions(ledger,[{...session,babyId:'b',durationSeconds:120}]));
    assert.deepEqual(readAudioLedger(JSON.stringify(ledger)),ledger);
    assert.throws(()=>readAudioLedger('{broken'));
});

test('native outbox is acknowledged only after durable writes, and a retry does not duplicate listening', async () => {
    const storage=mirror();let fail=true,acknowledged=0;
    storage.flush=async()=>{if(fail)throw Error('disk full');};
    const sessions=[{id:'pending',timestamp:1000,durationSeconds:60,sound:'RAIN',babyId:'a'}];
    global.window={dispatchEvent(){}};
    const {syncNativeHistory}=loader({
        '@capacitor/core':{Capacitor:{getPlatform:()=> 'android'},registerPlugin:()=>({getHistory:async()=>({sessions}),acknowledgeHistory:async()=>{acknowledged++;}})},
        './StorageService':{NativeStorage:storage},
    })('services/nativeAudio.ts');
    await assert.rejects(syncNativeHistory());assert.equal(acknowledged,0);
    fail=false;await syncNativeHistory();
    assert.equal(acknowledged,1);
    const ledger=readAudioLedger(storage.getItem('nanapp_audio_ledger'));
    assert.equal(ledger.stats.totalSessions,1);assert.equal(ledger.stats.totalPlayTimeMinutes,1);
    delete global.window;
});

test('official length and head tables replace approximate rows and never extrapolate unknown references', () => {
    assert.deepEqual(WHO_DATA.boys.length[0],[0,46.3,47.9,49.9,51.8,53.4]);
    assert.deepEqual(WHO_DATA.girls.head[0],[0,31.7,32.7,33.9,35.1,36.1]);
    assert.equal(WHO_DATA.girls.length.length,25);assert.equal(WHO_DATA.boys.head.length,61);
    assert.equal(getPercentiles('unknown','weight',3),null);
    assert.equal(getPercentiles('girl','length',25),null);
    assert.equal(getPercentiles('boy','head',61),null);
    assert.equal(getPercentiles('boy','weight',-1),null);
    const half=getPercentiles('boy','weight',0.5);
    assert.equal(half.p50,(WHO_DATA.boys.weight[0][3]+WHO_DATA.boys.weight[1][3])/2);
});

test('manual record dates use local time and reject future and impossible dates', () => {
    const now=new Date(2026,9,17,12).getTime();
    assert.equal(localInputDate(new Date(2026,9,16,23,45).getTime(),true),'2026-10-16T23:45');
    assert.equal(parseRecordDate('2026-10-16T23:45',now),new Date(2026,9,16,23,45).getTime());
    assert.equal(parseRecordDate('2026-02-30',now),null);
    assert.equal(parseRecordDate('2026-10-18T00:00',now),null);
    assert.equal(parseRecordDate('',now),null);
});

test('growth forms accept partial decimal measurements and reject invalid numbers or dates', () => {
    const now=new Date(2026,9,17,12).getTime(),birth=new Date(2026,8,1).getTime();
    const entry=parseGrowthEntry('2026-10-16','4,5','','38.2',birth,now);
    assert.equal(entry.weightKg,4.5);assert.equal(entry.heightCm,undefined);assert.equal(entry.headCm,38.2);
    for (const values of [['','',''],['-1','',''],['4abc','',''],['0','','']])assert.throws(()=>parseGrowthEntry('2026-10-16',...values,birth,now));
    assert.throws(()=>parseGrowthEntry('2026-08-31','4','','',birth,now));
    assert.throws(()=>parseGrowthEntry('2026-10-18','4','','',birth,now));
});

test('removed records can be recovered after reopening without losing subsequent entries or changing baby', async () => {
    const original={id:'old',timestamp:1,babyId:'a',amount:120,unit:'ml',type:'formula'};
    const later={id:'new',timestamp:2,babyId:'b',amount:60,unit:'ml',type:'formula'};
    const storage=mirror({'dw_tool_data_bottle':JSON.stringify([later])});
    retainDeletedRecords(storage,'bottle',[original]);
    const batch=readDeletedRecords(storage.getItem('nanapp_deleted_records'))[0];
    await restoreDeletedRecords(storage,batch.id);await restoreDeletedRecords(storage,batch.id);
    assert.deepEqual(JSON.parse(storage.getItem('dw_tool_data_bottle')),[later,original]);
    assert.deepEqual(readDeletedRecords(storage.getItem('nanapp_deleted_records')),[]);
});

test('chosen nanas survive initialization and unreadable preferences are not overwritten', () => {
    for(const original of ['["RAIN","WHITE_NOISE"]','{broken']) {
        const storage=mirror({nanapp_active_sounds:original});
        const {useSoundPreferences}=loader({
            '../StorageService':{NativeStorage:storage},
            react:{useState:initial=>[typeof initial==='function'?initial():initial,()=>{}],useEffect:effect=>effect()},
        })('services/hooks/useSoundPreferences.ts');
        const preferences=useSoundPreferences();
        assert.equal(storage.getItem('nanapp_active_sounds'),original);
        assert.equal(preferences.preferencesUnavailable,original==='{broken');
        if(original!=='{broken')assert.deepEqual(preferences.activeSoundIds,['RAIN','WHITE_NOISE']);
    }
});

test('when restore and rollback both fail, writes stay blocked until startup recovery succeeds', async () => {
    global.localStorage=mirror({nanapp_old:'old'});
    const native=mirror({nanapp_old:'old'});let failing=false;
    const Preferences={keys:async()=>({keys:[...Array(native.length)].map((_,i)=>native.key(i))}),get:async({key})=>({value:native.getItem(key)}),
        set:async({key,value})=>{if(failing&&key!=='nanapp_restore_journal')throw Error('disk unavailable');native.setItem(key,value);},remove:async({key})=>native.removeItem(key)};
    const {SyncStorage}=loader({'@capacitor/preferences':{Preferences}})('services/StorageService.ts');
    const storage=new SyncStorage();await storage.init();failing=true;
    await assert.rejects(storage.restoreData({nanapp_new:'new'}));
    assert.throws(()=>storage.setItem('nanapp_more','more'));
    assert.ok(native.getItem('nanapp_restore_journal'));
    failing=false;
    const reopened=new SyncStorage();await reopened.init();
    assert.equal(reopened.getItem('nanapp_old'),'old');assert.equal(native.getItem('nanapp_restore_journal'),null);
});

test('a local restore journal prevents using a mixed mirror when the native bridge cannot be read', async () => {
    global.localStorage=mirror({nanapp_new:'partial',nanapp_restore_journal:JSON.stringify({nanapp_old:'old'})});
    const {SyncStorage}=loader({'@capacitor/preferences':{Preferences:{keys:async()=>{throw Error('bridge unavailable');}}}})('services/StorageService.ts');
    await assert.rejects(new SyncStorage().init());
    assert.ok(global.localStorage.getItem('nanapp_restore_journal'));
});

test('a local journal can finish recovery even if the native journal removal was the last completed write', async () => {
    const {native,storage}=nativeHarness({nanapp_new:'new'});
    global.localStorage.setItem('nanapp_restore_journal',JSON.stringify({nanapp_old:'old'}));
    await storage.init();
    assert.equal(storage.getItem('nanapp_old'),'old');assert.equal(native.getItem('nanapp_new'),null);
    assert.equal(global.localStorage.getItem('nanapp_restore_journal'),null);
});

test('encrypted backup round trip preserves data and never exports unrelated keys', async () => {
    const backup = createBackup({nanapp_babies:JSON.stringify([baby('a')]),dw_tool_data_bottle:'[{"timestamp":1,"amount":120,"unit":"ml","type":"formula"}]', unrelated:'secret',nanapp_restore_journal:'secret'});
    assert.equal(Object.hasOwn(backup.entries,'unrelated'),false);
    assert.equal(Object.hasOwn(backup.entries,'nanapp_restore_journal'),false);
    const text = await encryptBackup(backup,'test-password');
    assert.equal(Object.hasOwn(JSON.parse(text),'entries'),false);
    assert.equal(text.includes('dw_tool_data_bottle'),false);
    assert.deepEqual(await decryptBackup(text,'test-password'),backup);
    await assert.rejects(decryptBackup(text,'wrong-password'));
    const damaged=JSON.parse(text); damaged.data=damaged.data.slice(0,-10)+'AAAAAAAAAA';
    await assert.rejects(decryptBackup(JSON.stringify(damaged),'test-password'));
    await assert.rejects(encryptBackup(backup,'short'));
});

test('backup preview rejects unsafe keys, unknown format versions and invalid records', () => {
    for(const backup of [null,{}, {format:'nanapp',version:2,createdAt:0,entries:{}},
        {format:'nanapp',version:1,createdAt:0,entries:{unrelated:'value'}},
        createBackup({nanapp_babies:'null'}),createBackup({dw_tool_data_bottle:'[{"timestamp":"invalid"}]'}),
        createBackup({nanapp_sound_history:'[null]'})]) assert.throws(()=>validateBackup(backup));
});

test('sound history splits listening minutes between hours and isolates babies and legacy totals', () => {
    const start=new Date(2026,9,11,9,30).getTime();
    const sessions=[{id:'1',timestamp:start,sound:'RAIN',durationSeconds:3600,babyId:'a'},
        {id:'2',timestamp:start,sound:'OCEAN',durationSeconds:7200,babyId:'b'},
        {id:'3',timestamp:start,sound:'WHITE_NOISE',durationSeconds:7200}];
    const result=summarizeSounds(sessions,'a',start,start+3600000);
    assert.equal(result.seconds,3600);assert.equal(result.hours[9],30);assert.equal(result.hours[10],30);
    assert.equal(result.favorite,'RAIN');assert.equal(result.sessions,1);
    assert.equal(summarizeSounds([], 'a',start,start+1000).favorite,null);
    assert.equal(summarizeSounds(sessions,null,start,start+3600000).favorite,'WHITE_NOISE');
});

test('sound sessions are clipped to the selected dates and do not invent listening before or after them', () => {
    const sessions=[{id:'1',timestamp:0,sound:'RAIN',durationSeconds:120,babyId:'a'}];
    assert.equal(summarizeSounds(sessions,'a',30000,90000).seconds,60);
    assert.equal(summarizeSounds(sessions,'a',120000,180000).sessions,0);
    for(const text of ['null','[null]','[{"id":"1","timestamp":0,"durationSeconds":-1,"sound":"RAIN"}]'])assert.throws(()=>parseSoundHistory(text));
});

test('official WHO weight table matches published anchor rows and has all 61 months', () => {
    assert.equal(WHO_WEIGHT.girls.length,61);assert.equal(WHO_WEIGHT.boys.length,61);
    assert.deepEqual(WHO_WEIGHT.girls[0],[0,2.4,2.8,3.2,3.7,4.2]);
    assert.deepEqual(WHO_WEIGHT.girls[2],[2,4,4.5,5.1,5.9,6.5]);
    assert.deepEqual(WHO_WEIGHT.boys[0],[0,2.5,2.9,3.3,3.9,4.3]);
});

test('keepsake escapes personal text and uses only real data for the chosen baby', () => {
    const options={baby:{...baby('a'),name:'Ana & <Leo>',gender:'girl'},sessions:[],growth:[],start:0,end:86400000,showName:true,showGrowth:true,dedication:'<script>hello</script>',soundName:id=>id};
    const empty=keepsakeSvg(options);
    assert.match(empty,/Ana &amp; &lt;Leo&gt;/);assert.doesNotMatch(empty,/<script>/);assert.match(empty,/Todavía no hay medidas/);
    const populated=keepsakeSvg({...options,growth:[{timestamp:1000,babyId:'a',weightKg:3.2},{timestamp:1000,babyId:'b',weightKg:55}]});
    assert.match(populated,/curvas OMS/);assert.match(populated,/P97/);
    const privateCard=keepsakeSvg({...options,showName:false,showGrowth:false});
    assert.doesNotMatch(privateCard,/Ana/);assert.doesNotMatch(privateCard,/curvas OMS/);
    const unknown=keepsakeSvg({...options,baby: {...options.baby,gender:'unknown'},growth:[{timestamp:1000,babyId:'a',weightKg:3.2}]});
    assert.doesNotMatch(unknown,/curvas OMS/);assert.match(unknown,/sin referencia de percentiles/);
});

function nativeHarness(seed={}) {
    const native=mirror(seed);global.localStorage=mirror(seed);
    let failingKey=null;
    const Preferences={keys:async()=>({keys:[...Array(native.length)].map((_,i)=>native.key(i))}),get:async({key})=>({value:native.getItem(key)}),
        set:async({key,value})=>{if(key===failingKey){failingKey=null;throw Error('simulated write failure');}native.setItem(key,value);},remove:async({key})=>native.removeItem(key)};
    const {SyncStorage}=loader({'@capacitor/preferences':{Preferences}})('services/StorageService.ts');
    return {native,storage:new SyncStorage(),failOnce:key=>{failingKey=key;}};
}

test('restoring replaces app data but preserves unrelated preferences', async () => {
    const {native,storage}=nativeHarness({nanapp_old:'old',unrelated:'kept'});await storage.init();
    await storage.restoreData({nanapp_new:'new'});
    assert.equal(native.getItem('nanapp_old'),null);assert.equal(storage.getItem('nanapp_new'),'new');
    assert.equal(native.getItem('unrelated'),'kept');assert.equal(native.getItem('nanapp_restore_journal'),null);
});

test('a failing restore rolls back all app values and retains earlier cache', async () => {
    const {native,storage,failOnce}=nativeHarness({nanapp_old:'old'});await storage.init();failOnce('nanapp_new');
    await assert.rejects(storage.restoreData({nanapp_other:'partial',nanapp_new:'new'}));
    assert.equal(native.getItem('nanapp_old'),'old');assert.equal(native.getItem('nanapp_other'),null);
    assert.equal(storage.getItem('nanapp_old'),'old');assert.equal(native.getItem('nanapp_restore_journal'),null);
});

test('an interrupted restore is recovered before the app opens', async () => {
    const {native,storage}=nativeHarness({nanapp_new:'partial',nanapp_restore_journal:JSON.stringify({nanapp_old:'previous'})});
    await storage.init();
    assert.equal(native.getItem('nanapp_new'),null);assert.equal(storage.getItem('nanapp_old'),'previous');
    assert.equal(native.getItem('nanapp_restore_journal'),null);
});

test('bottle entry accepts decimal amounts but rejects missing, zero and invalid amounts', () => {
    assert.equal(parseBottleAmount(' 60 '), 60);
    assert.equal(parseBottleAmount('2,5'), 2.5);
    assert.equal(parseBottleAmount('2.5'), 2.5);
    for (const value of ['', ' ', '0', '-1', 'NaN', 'Infinity', '1e3', '1,2,3', '120ml']) {
        assert.equal(parseBottleAmount(value), null);
    }
});

test('daily feeding totals isolate profiles, convert ounces and exclude water, yesterday and future', () => {
    const now = new Date(2026, 9, 11, 12).getTime();
    const logs = [
        { timestamp: now, babyId: 'a', amount: 60, unit: 'ml', type: 'formula' },
        { timestamp: now - 1000, babyId: 'a', amount: 2, unit: 'oz', type: 'mixed' },
        { timestamp: now, babyId: 'a', amount: 100, unit: 'ml', type: 'water' },
        { timestamp: now, babyId: 'b', amount: 500, unit: 'ml', type: 'formula' },
        { timestamp: now, amount: 500, unit: 'ml', type: 'formula' },
        { timestamp: now - 86400000, babyId: 'a', amount: 500, unit: 'ml', type: 'formula' },
        { timestamp: now + 1000, babyId: 'a', amount: 500, unit: 'ml', type: 'formula' },
    ];
    const bf = [{ timestamp: now }, { timestamp: now + 1 }, { timestamp: now - 86400000 }];
    assert.deepEqual(feedingToday(selectLogs(logs, 'a'), bf, now), { bfToday: 1, bottleToday: 119 });
    assert.equal(feedingToday(selectLogs(logs, 'b'), [], now).bottleToday, 500);
});

test('bottle history uses chronological local calendar days, preserves empty days and midnight boundaries', () => {
    const now = new Date(2026, 9, 26, 12).getTime(); // Includes Madrid daylight saving change.
    const today = new Date(2026, 9, 26).getTime();
    const yesterday = new Date(2026, 9, 25).getTime();
    const logs = [
        {timestamp: today, amount: 120, unit: 'ml', type: 'formula'},
        {timestamp: yesterday, amount: 60, unit: 'ml', type: 'formula'},
        {timestamp: today - 1, amount: 30, unit: 'ml', type: 'mixed'},
        {timestamp: now + 1, amount: 999, unit: 'ml', type: 'formula'},
    ];
    const history = bottleHistory(logs, 3, now);
    assert.deepEqual(history.map(day => day.totalMl), [0, 90, 120]);
    assert.deepEqual(history.map(day => day.count), [0, 2, 1]);
    assert.equal(history[2].timestamp, today);
    assert.equal(bottleHistory([], 14, now).length, 14);
    assert.equal(bottleHistory([], 14, now).every(day => day.totalMl === 0), true);
});

test('audio sessions do not mutate earlier snapshots or round every short session to a minute', () => {
    const previous = readStatistics(null);
    const next = addAudioSession(previous, 30, 'RAIN');
    const later = addAudioSession(next, 30, 'RAIN');
    assert.equal(later.totalPlayTimeMinutes, 1);
    assert.equal(later.totalSessions, 2);
    assert.deepEqual(previous.soundUsage, {});
    assert.equal(next.soundUsage.RAIN, 0.5);
    for (const seconds of [0, 9, -1, NaN, Infinity]) assert.equal(addAudioSession(later, seconds, 'RAIN'), later);
});

test('existing audio totals remain readable; malformed totals are preserved by rejecting writes', () => {
    const saved = { totalSessions: 4, totalPlayTimeMinutes: 15, mostUsedSound: 'RAIN', soundUsage: { RAIN: 15 } };
    assert.deepEqual(readStatistics(JSON.stringify(saved)), saved);
    for (const raw of ['{', '{}', 'null', JSON.stringify({ ...saved, totalPlayTimeMinutes: -1 })]) {
        assert.throws(() => readStatistics(raw));
    }
});

test('audio statistics consumers append to the latest shared totals', () => {
    const storage = mirror();
    global.window = { dispatchEvent() {}, addEventListener() {}, removeEventListener() {} };
    const { useStatistics } = loader({
        '../StorageService': { NativeStorage: storage },
        react: { useCallback: fn => fn, useMemo: fn => fn(), useSyncExternalStore: (_subscribe, get) => get() },
    })('services/hooks/useStatistics.ts');
    const first = useStatistics();
    const second = useStatistics();
    first.logSession(60, 'RAIN');
    second.logSession(120, 'OCEAN');
    assert.equal(useStatistics().stats.totalSessions, 2);
    assert.equal(useStatistics().stats.totalPlayTimeMinutes, 3);
    assert.equal(useStatistics().stats.mostUsedSound, 'OCEAN');
    storage.setItem('nanapp_audio_ledger', '{broken');
    assert.equal(first.logSession(60, 'RAIN'), false);
    assert.equal(useStatistics().unavailable, true);
    assert.equal(storage.getItem('nanapp_audio_ledger'), '{broken');
    delete global.window;
});

function mirror(seed = {}) {
    const data = new Map(Object.entries(seed));
    return {
        get length() { return data.size; },
        key: index => [...data.keys()][index] ?? null,
        getItem: key => data.get(key) ?? null,
        setItem: (key, value) => data.set(key, value),
        removeItem: key => data.delete(key),
    };
}
test('deleting the last profile remains deleted after reopening', () => {
    const storage = mirror();
    persistFamily(storage, { babies: [baby('a')], activeBabyId: 'a' });
    persistFamily(storage, removeProfile(readFamily(storage.getItem('nanapp_babies'), 'a'), 'a'));
    assert.deepEqual(readFamily(storage.getItem('nanapp_babies'), storage.getItem('nanapp_active_baby')),
        { babies: [], activeBabyId: null });
});
test('deleting selected profile selects another without deleting its records', () => {
    assert.deepEqual(removeProfile({ babies: [baby('a'), baby('b')], activeBabyId: 'a' }, 'a'),
        { babies: [baby('b')], activeBabyId: 'b' });
});
test('deleting an unselected profile preserves selection', () => {
    assert.equal(removeProfile({ babies: [baby('a'), baby('b')], activeBabyId: 'b' }, 'a').activeBabyId, 'b');
});
test('missing active selection recovers to an existing profile', () => {
    assert.equal(readFamily(JSON.stringify([baby('a')]), 'missing').activeBabyId, 'a');
});
test('corrupt or duplicate profiles are rejected instead of replaced with empty data', () => {
    for (const value of ['{', '{}', '[null]', JSON.stringify([baby('a'), baby('a')])]) {
        assert.throws(() => readFamily(value, null));
    }
});
test('each baby has its own records and unassigned history stays separate', () => {
    const logs = [{ timestamp: 1, babyId: 'a' }, { timestamp: 2, babyId: 'b' }, { timestamp: 3 }];
    assert.deepEqual(selectLogs(logs, 'a'), [logs[0]]);
    assert.deepEqual(selectLogs(logs, 'b'), [logs[1]]);
    assert.deepEqual(selectLogs(logs, null), [logs[2]]);
    assert.equal(selectLogs(logs, undefined).length, 3);
});
test('manual entries sort by actual date, not insertion order', () => {
    assert.deepEqual(parseLogs('[{"timestamp":5},{"timestamp":10},{"timestamp":0}]').map(l => l.timestamp), [10,5,0]);
});
test('invalid histories cannot silently turn into empty lists', () => {
    for (const value of ['{', '{}', '[{"timestamp":"yesterday"}]']) assert.throws(() => parseLogs(value));
});
test('missing wet records mean unknown, not 24 hours', () => {
    assert.equal(hoursSinceLastWet([]), null);
    assert.equal(hoursSinceLastWet([{ timestamp: 0, type: 'dirty' }]), null);
});
test('last wet record is calculated from the latest wet or mixed record', () => {
    assert.equal(hoursSinceLastWet([{timestamp: 0, type: 'wet'}, {timestamp: 3600000, type: 'mixed'}], 7200000), 1);
    assert.equal(hoursSinceLastWet([{timestamp: 8000000, type: 'wet'}], 7200000), 0);
});
test('native initialization failures retain the local mirror without allowing stale writes', async () => {
    global.localStorage = mirror({ sample: 'kept' });
    const { SyncStorage } = loader({ '@capacitor/preferences': { Preferences: { keys: async () => { throw Error('offline'); } } } })('services/StorageService.ts');
    const storage = new SyncStorage();
    await assert.rejects(storage.init());
    assert.equal(storage.getItem('sample'), 'kept');
    assert.equal(storage.isReady,false);
    assert.throws(()=>storage.setItem('sample','overwritten'));
    assert.equal(global.localStorage.getItem('sample'),'kept');
});
test('native writes stay ordered and flush waits until remove is persisted', async () => {
    global.localStorage = mirror();
    const calls = [];
    const { SyncStorage } = loader({ '@capacitor/preferences': { Preferences: {
        keys: async () => ({ keys: [] }),
        set: async ({value}) => { await new Promise(resolve => setTimeout(resolve, value === 'first' ? 15 : 0)); calls.push(value); },
        remove: async () => { calls.push('removed'); },
    } } })('services/StorageService.ts');
    const storage = new SyncStorage();
    await storage.init();
    storage.setItem('k', 'first');
    storage.setItem('k', 'second');
    storage.removeItem('k');
    await storage.flush();
    assert.deepEqual(calls, ['first','second','removed']);
    assert.equal(storage.getItem('k'), null);
});
test('failed persistence is observable and a successful retry clears it', async () => {
    global.localStorage = mirror();
    let fail = true;
    const { SyncStorage } = loader({ '@capacitor/preferences': { Preferences: {
        keys: async () => ({ keys: [] }),
        set: async () => { if (fail) throw Error('disk full'); },
    } } })('services/StorageService.ts');
    const storage = new SyncStorage();
    await storage.init();
    storage.setItem('k', 'value');
    await assert.rejects(storage.flush());
    fail = false;
    storage.setItem('k', 'value');
    await storage.flush();
});
// Exercise the hook's mutation callbacks without a renderer. This verifies shared data behavior;
// component mounting, StrictMode and UI navigation still require the browser smoke test.
test('two hook consumers preserve concurrent additions and scoped mutations', async () => {
    const storage = mirror();
    const events = [];
    global.window = { dispatchEvent: event => events.push(event.detail), addEventListener() {}, removeEventListener() {} };
    const { useToolData } = loader({
        '../StorageService': { NativeStorage: storage },
        react: { useCallback: fn => fn, useMemo: fn => fn(), useSyncExternalStore: (_subscribe, get) => get() },
    })('services/hooks/useToolData.ts');
    const a = useToolData('diapers', {babyId:'a'});
    const b = useToolData('diapers', {babyId:'b'});
    a.addLog({timestamp: 0, type:'wet'});
    b.addLog({timestamp: 1, type:'dirty'});
    assert.equal(JSON.parse(storage.getItem('dw_tool_data_diapers')).length, 2);
    a.updateLatestLog({type:'mixed'});
    assert.equal(useToolData('diapers', {babyId:'b'}).logs[0].type, 'dirty');
    await a.removeLog(() => true);
    assert.deepEqual(useToolData('diapers', {babyId:'b'}).logs.map(l => l.timestamp), [1]);
    assert.equal(events.length, 4);
    delete global.window;
});
test('a stale callback cannot overwrite an unreadable stored history', () => {
    const storage = mirror();
    const { useToolData } = loader({
        '../StorageService': { NativeStorage: storage },
        react: { useCallback: fn => fn, useMemo: fn => fn(), useSyncExternalStore: (_subscribe, get) => get() },
    })('services/hooks/useToolData.ts');
    const hook = useToolData('diapers');
    storage.setItem('dw_tool_data_diapers', '{broken');
    assert.throws(() => hook.addLog({type:'wet'}));
    assert.equal(storage.getItem('dw_tool_data_diapers'), '{broken');
});

test('baby tool wrapper preserves explicit agenda selection and closes sleep from a fresh snapshot', () => {
    const storage = mirror();
    global.window = { dispatchEvent() {}, addEventListener() {}, removeEventListener() {} };
    const { useBabyToolData } = loader({
        '../StorageService': { NativeStorage: storage },
        '../BabyContext': { useBaby: () => ({ activeBaby: baby('a') }) },
        react: { useCallback: fn=>fn, useMemo: fn=>fn(), useSyncExternalStore: (_subscribe,get)=>get() },
    })('services/hooks/useBabyToolData.ts');
    useBabyToolData('medical_agenda').addLog({ timestamp: 10, reason: 'Visit', babyId: 'b' });
    assert.equal(JSON.parse(storage.getItem('dw_tool_data_medical_agenda'))[0].babyId,'b');
    useBabyToolData('sleep').addLog({ timestamp: 20, type: 'nap' });
    const sleep = useBabyToolData('sleep');
    const latest = sleep.logs[0];
    sleep.updateLog(log=>log.timestamp === latest.timestamp && log.babyId === latest.babyId,{endTime:30});
    assert.equal(useBabyToolData('sleep').logs[0].endTime,30);
    delete global.window;
});

test('treatments stay separate per baby and deleting the last treatment persists an empty list', () => {
    const storage = mirror({ nanapp_treatments: '[{"id":"old","name":"Legacy","dose":"old dose","notify":false,"color":"color"}]' });
    let active = baby('a');
    global.window = { dispatchEvent() {}, addEventListener() {}, removeEventListener() {} };
    const { useTreatments } = loader({
        '../StorageService': { NativeStorage: storage },
        '../BabyContext': { useBaby: () => ({activeBaby:active}) },
        react: { useCallback: fn=>fn, useMemo: fn=>fn(), useSyncExternalStore: (_subscribe,get)=>get() },
    })('services/hooks/useTreatments.ts');
    assert.deepEqual(useTreatments().treatments,[]);
    useTreatments().setTreatments([{id:'new',name:'A',dose:'Recorded',notify:false,color:'color'}]);
    active=baby('b');
    assert.deepEqual(useTreatments().treatments,[]);
    active=baby('a');
    useTreatments().setTreatments(current=>current.filter(t=>t.id!=='new'));
    assert.equal(storage.getItem('nanapp_treatments_a'),'[]');
    assert.equal(JSON.parse(storage.getItem('nanapp_treatments'))[0].id,'old');
    delete global.window;
});

test('a damaged per-baby sound history never gets overwritten or crashes audio cleanup', () => {
    const storage = mirror({nanapp_sound_history:'{broken'});
    const { useStatistics } = loader({
        '../StorageService': { NativeStorage: storage },
        react: { useCallback:fn=>fn,useMemo:fn=>fn(),useSyncExternalStore:(_subscribe,get)=>get() },
    })('services/hooks/useStatistics.ts');
    assert.equal(useStatistics().logSession(60,'RAIN','a'),false);
    assert.equal(storage.getItem('nanapp_sound_history'),'{broken');
    assert.equal(storage.getItem('nanapp_stats'),null);
});

test('timer uses elapsed time after suspension and freezes its countdown while paused', () => {
    const realNow=Date.now, realSet=global.setInterval, realClear=global.clearInterval;
    let now=1000, tick;
    Date.now=()=>now;
    global.setInterval=callback=>{tick=callback;return 1;};
    global.clearInterval=()=>{};
    const states=[],refs=[];let stateIndex=0,refIndex=0;
    const { useTimer } = loader({
        '../StorageService':{NativeStorage:mirror()},
        react:{
            useCallback:fn=>fn,useEffect(){},
            useState:initial=>{const index=stateIndex++;if(!(index in states))states[index]=initial;return [states[index],value=>{states[index]=typeof value==='function'?value(states[index]):value;}];},
            useRef:initial=>{const index=refIndex++;return refs[index]??(refs[index]={current:initial});},
        },
    })('services/hooks/useTimer.ts');
    const render=()=>{stateIndex=0;refIndex=0;return useTimer(1);};
    try {
        let timer=render();timer.start(true);
        now+=45000;tick();timer=render();assert.equal(timer.remaining,15);
        timer.stop();now+=120000;timer=render();timer.start(false);
        now+=10000;tick();timer=render();assert.equal(timer.remaining,5);
        timer.toggleActive(true);timer=render();assert.equal(timer.isActive,false);
        timer.toggleActive(true);timer=render();assert.equal(timer.remaining,60);
        now+=65000;tick();assert.equal(render().remaining,null);
        timer=render();timer.applyPreset(30,false);timer=render();assert.equal(timer.duration,30);assert.equal(timer.remaining,1800);assert.equal(timer.isActive,true);
        now+=60000;timer=render();assert.equal(timer.remaining,1800);
        timer.applyPreset(15,true);now+=10000;tick();assert.equal(render().remaining,890);
        timer=render();timer.applyPreset(null,true);assert.equal(render().isActive,false);assert.equal(render().remaining,null);
    } finally {Date.now=realNow;global.setInterval=realSet;global.clearInterval=realClear;}
});
