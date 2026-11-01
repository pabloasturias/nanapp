const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
function loader(mocks={}){const cache=new Map();function load(relative){const filename=path.resolve(__dirname,'..',relative);if(cache.has(filename))return cache.get(filename).exports;const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));cache.set(filename,mod);const normal=mod.require.bind(mod);mod.require=request=>{if(Object.hasOwn(mocks,request))return mocks[request];if(request.startsWith('.')){const candidate=path.resolve(path.dirname(filename),request)+'.ts';if(fs.existsSync(candidate))return load(path.relative(path.resolve(__dirname,'..'),candidate));}return normal(request);};mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);return mod.exports;}return load;}
function fixture(platform='web'){
    let value=null,native=false;const failures={read:false,write:false,mismatch:false};
    const api=loader({
        '@capacitor/core':{Capacitor:{getPlatform:()=>platform}},
        '@capacitor/preferences':{Preferences:{get:async()=>{if(failures.read)throw Error('read failure');return {value:failures.mismatch?null:value};},set:async options=>{if(failures.write)throw Error('full disk');value=options.value;}}},
        './nativeAudio':{NativeAudio:{getSafetyNotice:async()=>{if(failures.read)throw Error('native read failure');return {acknowledged:failures.mismatch?false:native};},acknowledgeSafetyNotice:async()=>{if(failures.write)throw Error('native write failure');native=true;}}},
    })('services/safetyNotice.ts');
    return {api,failures,set value(next){value=next;},get value(){return value;}};
}
for(const platform of ['web','android']){
    test(`${platform}: absent notice and storage read failures keep playback locked`,async()=>{
        const {api,failures}=fixture(platform);assert.equal(api.hasSafetyAcknowledgment(),false);assert.equal(await api.loadSafetyAcknowledgment(),false);
        failures.read=true;assert.equal(await api.loadSafetyAcknowledgment(),false);assert.equal(api.hasSafetyAcknowledgment(),false);
    });
    test(`${platform}: failed writes and mismatched readback do not unlock; retry persists without autoplay`,async()=>{
        const {api,failures}=fixture(platform);failures.write=true;await assert.rejects(api.acknowledgeSafetyNotice());assert.equal(api.hasSafetyAcknowledgment(),false);
        failures.write=false;failures.mismatch=true;await assert.rejects(api.acknowledgeSafetyNotice());assert.equal(api.hasSafetyAcknowledgment(),false);
        failures.mismatch=false;await api.acknowledgeSafetyNotice();assert.equal(api.hasSafetyAcknowledgment(),true);assert.equal(await api.loadSafetyAcknowledgment(),true);
        failures.read=true;assert.equal(await api.loadSafetyAcknowledgment(),false,'a fresh failed read never inherits an earlier successful session');
    });
}
test('a different notice revision requires another acknowledgment',async()=>{
    const env=fixture();env.value='previous-version';assert.equal(await env.api.loadSafetyAcknowledgment(),false);await env.api.acknowledgeSafetyNotice();assert.equal(env.value,env.api.SAFETY_NOTICE_VERSION);
});
test('export, import and direct restore cannot carry a safety acknowledgment between families/devices',()=>{
    const {createBackup,validateBackup,isAppKey}=loader()('services/backup.ts');
    const key='nanapp_safety_notice_version';assert.equal(isAppKey(key),false);
    assert.deepEqual(createBackup({[key]:'2026-10-31.1',dw_volume:'0.2'},0).entries,{dw_volume:'0.2'});
    assert.throws(()=>validateBackup({format:'nanapp',version:1,createdAt:0,entries:{[key]:'2026-10-31.1'}}));
});
test('Android start, permission return and notification/media resume share the current version gate, outside OS backups',()=>{
    const api=fixture().api;
    const read=name=>fs.readFileSync(path.resolve(__dirname,'../android/app/src/main/java/com/pabloasturias/nanapp',name),'utf8');
    const marker=read('SafetyNotice.java'),plugin=read('NativeAudioServicePlugin.java'),service=read('AudioForegroundService.java');
    assert.ok(marker.includes(`VERSION = "${api.SAFETY_NOTICE_VERSION}"`));assert.ok(marker.includes(`KEY = "${api.SAFETY_NOTICE_KEY}"`));
    assert.match(marker,/getNoBackupFilesDir\(\)/);assert.match(marker,/getFD\(\)\.sync\(\)/);
    for(const method of ['public void startService','private void executeStartService']){
        const body=plugin.slice(plugin.indexOf(method),plugin.indexOf(method)+310);assert.match(body,/SafetyNotice\.isAcknowledged\(getContext\(\)\)/);
    }
    const play=service.slice(service.indexOf('private void playAudio()'),service.indexOf('private void playAudio()')+800);
    assert.ok(play.indexOf('SafetyNotice.isAcknowledged(this)')<play.indexOf('requestFocus()'));assert.match(play,/stopAudio\(\)/);
});
test('all Academy routes have curated sections and official sources; retired hazardous promises stay absent from Spanish copy',()=>{
    const load=loader(),guides=load('services/careGuides.ts').CARE_GUIDES,es=load('services/translations.ts').translations.es;
    assert.deepEqual(Object.keys(guides).sort(),['sleep','mental','safety','babywear','blw','signing','development','postpartum','walking','fever','formula','milk_storage','oral'].sort());
    for(const guide of Object.values(guides)){assert.ok(guide.sections.length>=3);assert.ok(guide.sources.length);for(const source of guide.sources)assert.ok(new URL(source.url).protocol==='https:');}
    for(const key of ['sleep','mental','safety','babywear','blw','signing','dev','post','walk'])assert.ok(es[`guide_${key}_title`]);
    const all=JSON.stringify(es);for(const phrase of ['Ruido Blanco fuerte','El sueño cura','Es sobreestimulación, no dolor','90dB','50-60dB','sin riesgo de asfixia','activa el sueño automáticamente'])assert.ok(!all.includes(phrase),phrase);
});
test('the visible catalog withholds flagged products and no longer endorses medical or absolute safety claims',()=>{
    const products=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/products/es.json'),'utf8'));
    assert.equal(new Set(products.map(p=>p.id)).size,products.length);
    const names=products.map(p=>p.name).join(' ');for(const blocked of ['Swimava','Mimos Plagiocefalia','Windi','Gestagyn','Té Lactancia','Baby Shusher','Banbaloo','Colchón Pigü'])assert.ok(!names.includes(blocked),blocked);
    const text=JSON.stringify(products);for(const claim of ['garantiza que respire','jugar sin riesgos','anti-asfixia más recomendado','volumen alto necesario','cuando no puedes supervisarle'])assert.ok(!text.includes(claim),claim);
});
