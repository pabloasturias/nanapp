const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
function load(source,mocks={}){
    const filename=path.resolve(__dirname,'..',source),mod=new Module(filename,module);
    mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));
    const normal=mod.require.bind(mod);mod.require=request=>Object.hasOwn(mocks,request)?mocks[request]:normal(request);
    mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
    return mod.exports;
}
const curve=load('services/volumeCurve.ts');
test('the quiet range preserves previous output while maximum unlocks 8 dB of headroom',()=>{
    for(let i=0;i<=40;i++)assert.ok(Math.abs(curve.playbackVolume(i/100)*curve.MASTER_GAIN-i/100)<1e-12);
    assert.equal(curve.playbackVolume(0),0);assert.equal(curve.playbackVolume(1),1);
    assert.ok(Math.abs(20*Math.log10(curve.playbackVolume(1)*curve.MASTER_GAIN)-8)<1e-12);
    assert.ok(Math.abs(curve.playbackVolume(.4-1e-8)-curve.playbackVolume(.4+1e-8))<1e-7);
});
test('the volume curve is bounded and monotonic and rejects invalid input',()=>{
    let previous=0;
    for(let i=0;i<=10000;i++){const value=curve.playbackVolume(i/10000);assert.ok(value>=previous&&value<=1);previous=value;}
    assert.equal(curve.playbackVolume(-1),0);assert.equal(curve.playbackVolume(2),1);
    for(const value of [NaN,Infinity,-Infinity])assert.equal(curve.playbackVolume(value),0);
});

function playerFixture(platform,nativePlaying=false){
    const slots=[],effects=[],cleanups=[],storage=new Map(),levels=[],starts=[],prepared=[];
    let cursor=0,effectCursor=0,output,pauses=0;
    const gate={acknowledged:true,checked:true,erasing:false};
    const originalWindow=global.window,originalDocument=global.document;
    global.window={addEventListener(){},removeEventListener(){},dispatchEvent(){}};
    global.document={hidden:false,addEventListener(){},removeEventListener(){}};
    class Preview {
        setVolume(value){levels.push(value);}setFadeTime(){}play(sound){starts.push({sound,volume:levels.at(-1)});}
        pause(){}stopAll(){}toggleHeartbeatLayer(){}
    }
    const api={
        startService:async options=>{starts.push(options);},setVolume:async({volume})=>{levels.push(volume);},
        getState:async()=>({playing:nativePlaying,paused:false,sound:nativePlaying?'WHITE_NOISE':null,remaining:null}),
        addListener:async()=>({remove:async()=>{}}),setBaby:async()=>{},stopService:async()=>{},pauseService:async()=>{pauses++;},setTimer:async()=>{},setQueue:async()=>{}
    };
    const {useAudioEngine}=load('services/hooks/useAudioEngine.ts',{
        react:{
            useRef:initial=>{const index=cursor++;return slots[index]??(slots[index]={current:initial});},
            useState:initial=>{const index=cursor++;if(!(index in slots))slots[index]=typeof initial==='function'?initial():initial;return [slots[index],value=>{slots[index]=typeof value==='function'?value(slots[index]):value;}];},
            useCallback:callback=>callback,
            useEffect:(callback,deps)=>{const index=effectCursor++,previous=effects[index];if(!previous||deps.some((value,i)=>!Object.is(value,previous.deps[i])))effects[index]={callback,deps,pending:true};}
        },
        '@capacitor/core':{Capacitor:{getPlatform:()=>platform}},
        '../safetyNotice':{hasSafetyAcknowledgment:()=>gate.acknowledged,hasCheckedSafetyNotice:()=>gate.checked},
        '../StorageService':{NativeStorage:{isErasing:()=>gate.erasing,getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)}},
        '../audioEngine':{AudioEngine:Preview},'../LanguageContext':{useLanguage:()=>({t:key=>key})},
        '../nativeAudio':{NativeAudio:api,syncNativeHistory:async()=>{}},
        '../../types':{SoundType:{WHITE_NOISE:'WHITE_NOISE',PARENT_VOICE:'PARENT_VOICE'}},'../volumeCurve':curve,'../confirmedOutput':load('services/confirmedOutput.ts'),
        '../voiceLibrary':load('services/voiceLibrary.ts'), '../voiceRecorder':{NativeVoice:{preparePlayback:async voice=>{prepared.push(voice);}}}
    });
    return {
        levels,starts,storage,gate,prepared,api,get pauses(){return pauses;},get output(){return output;},
        render(){cursor=0;effectCursor=0;output=useAudioEngine(.4,'baby-one');for(let i=0;i<effects.length;i++){const effect=effects[i];if(effect.pending){effect.pending=false;cleanups[i]?.();cleanups[i]=effect.callback();}}return output;},
        cleanup(){for(const cleanup of cleanups)cleanup?.();global.window=originalWindow;global.document=originalDocument;}
    };
}
for(const platform of ['android','web'])test(`${platform} uses the same gain for start, slider, preset and mute without changing saved percentages`,async()=>{
    const env=playerFixture(platform);
    try{
        env.render().play('WHITE_NOISE');
        assert.ok(Math.abs(env.starts.at(-1).volume-.4/curve.MASTER_GAIN)<1e-12);
        await env.output.setVolume(1);env.render();assert.equal(env.levels.at(-1),1);assert.equal(env.storage.get('dw_volume'),'1');
        await env.output.toggleMute();env.render();assert.equal(env.levels.at(-1),0);assert.equal(env.output.volume,1);assert.equal(env.storage.get('dw_volume'),'1');
        await env.output.toggleMute();env.render();assert.equal(env.levels.at(-1),1);
        env.output.play('WHITE_NOISE',null,.2);assert.ok(Math.abs(env.starts.at(-1).volume-.2/curve.MASTER_GAIN)<1e-12);
        await new Promise(resolve=>setImmediate(resolve));env.render();assert.equal(env.output.volume,.2);assert.equal(env.storage.get('dw_volume'),'0.2');
        if(platform==='android')assert.equal(env.starts.at(-1).babyId,'baby-one');
        await Promise.resolve();
    }finally{env.cleanup();}
});

for(const platform of ['android','web'])test(`${platform} refuses all play/resume/preset starts until the notice is acknowledged`,async()=>{
    const env=playerFixture(platform);
    try{
        env.gate.acknowledged=false;env.render();
        for(const args of [['WHITE_NOISE'],['WHITE_NOISE',30],['WHITE_NOISE',null,1]])assert.equal(env.output.play(...args),false);
        env.render();assert.equal(env.starts.length,0);assert.equal(env.output.isPlaying,false);assert.equal(env.output.currentSound,null);
        env.gate.acknowledged=true;env.render();assert.equal(env.starts.length,0,'acknowledgment never autoplays');
        env.output.play('WHITE_NOISE');assert.equal(env.starts.length,1);
        await Promise.resolve();
    }finally{env.cleanup();}
});
test('an older Android session is paused while the current safety notice is unread',async()=>{
    const env=playerFixture('android',true);
    try{env.gate.acknowledged=false;env.render();await Promise.resolve();env.render();assert.equal(env.pauses,1);assert.equal(env.output.isPlaying,false);assert.equal(env.starts.length,0);}
    finally{env.cleanup();}
});

test('a valid background session is not interrupted just because the acknowledgment read is still pending',async()=>{
    const env=playerFixture('android',true);
    try{env.gate.checked=false;env.gate.acknowledged=false;env.render();await Promise.resolve();env.render();assert.equal(env.pauses,0);assert.equal(env.output.isPlaying,true);env.gate.checked=true;env.gate.acknowledged=true;env.render();assert.equal(env.pauses,0);}
    finally{env.cleanup();}
});

for(const platform of ['android','web'])test(`${platform} cannot restart sound while personal data is being erased`,()=>{
    const env=playerFixture(platform);try{env.gate.erasing=true;env.render();assert.equal(env.output.play('WHITE_NOISE'),false);assert.equal(env.starts.length,0);}finally{env.cleanup();}
});


for(const platform of ['android','web'])test(`${platform}: saved voices cannot bypass the notice or erasure lock`,()=>{
 const env=playerFixture(platform);try{const voice={id:'voice',name:'Voz de prueba',createdAt:1,durationMs:1000,mime:'audio/mp4',data:'AAAA'};env.render();env.gate.acknowledged=false;assert.equal(env.output.play('PARENT_VOICE',900,undefined,voice),false);assert.equal(env.starts.length,0);env.gate.acknowledged=true;env.gate.erasing=true;assert.equal(env.output.play('PARENT_VOICE',900,undefined,voice),false);assert.equal(env.starts.length,0);}finally{env.cleanup();}
});


test('Android voice playback prepares local bytes and carries volume, timer and recording identity',async()=>{
 const env=playerFixture('android');try{env.render();const voice={id:'sample-voice',name:'Voz de prueba',createdAt:1,durationMs:1000,mime:'audio/mp4',data:'AAAA'};env.output.play('PARENT_VOICE',900,.25,voice);await new Promise(resolve=>setImmediate(resolve));assert.equal(env.prepared.length,1);const request=env.starts.find(item=>item.soundFile==='parent_voice.wav');assert.ok(request);assert.equal(request.voiceId,voice.id);assert.equal(request.label,voice.name);assert.equal(request.timerSeconds,900);assert.equal(request.volume,curve.playbackVolume(.25));}finally{env.cleanup();}
});

test('pausing a pending voice start prevents both preparation and automatic playback',async()=>{
 const env=playerFixture('android');try{env.render();env.output.play('PARENT_VOICE',900,undefined,{id:'sample-voice',name:'Voz de prueba',createdAt:1,durationMs:1000,mime:'audio/mp4',data:'AAAA'});env.output.pause();await new Promise(resolve=>setImmediate(resolve));assert.equal(env.prepared.length,0);assert.equal(env.starts.length,0);}finally{env.cleanup();}
});

for(const platform of ['android','web'])test(`${platform}: an absent voice never falls through to a missing bundled sound`,()=>{const env=playerFixture(platform);try{env.render();assert.equal(env.output.play('PARENT_VOICE'),false);assert.equal(env.starts.length,0);}finally{env.cleanup();}});


test('Android only persists an acknowledged volume and reports a failed adjustment',async()=>{
 const env=playerFixture('android');try{
  env.render();let acknowledge;env.api.setVolume=()=>new Promise(resolve=>{acknowledge=resolve;});
  const pending=env.output.setVolume(.8);env.render();assert.equal(env.output.volume,.4);assert.equal(env.output.volumePending,true);assert.notEqual(env.storage.get('dw_volume'),'0.8');
  acknowledge();await pending;env.render();assert.equal(env.output.volume,.8);assert.equal(env.output.volumePending,false);assert.equal(env.storage.get('dw_volume'),'0.8');
  env.api.setVolume=async()=>{throw Error('native failure');};await env.output.setVolume(1);env.render();assert.equal(env.output.volume,.8);assert.equal(env.storage.get('dw_volume'),'0.8');assert.equal(env.output.volumePending,false);assert.match(env.output.volumeError,/No se pudo confirmar/);
 }finally{env.cleanup();}
});
