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

function playerFixture(platform){
    const slots=[],effects=[],cleanups=[],storage=new Map(),levels=[],starts=[];
    let cursor=0,effectCursor=0,output;
    const originalWindow=global.window,originalDocument=global.document;
    global.window={addEventListener(){},removeEventListener(){},dispatchEvent(){}};
    global.document={hidden:false,addEventListener(){},removeEventListener(){}};
    class Preview {
        setVolume(value){levels.push(value);}setFadeTime(){}play(sound){starts.push({sound,volume:levels.at(-1)});}
        pause(){}stopAll(){}toggleHeartbeatLayer(){}
    }
    const api={
        startService:async options=>{starts.push(options);},setVolume:async({volume})=>{levels.push(volume);},
        getState:async()=>({playing:false,paused:false,sound:null,remaining:null}),
        addListener:async()=>({remove:async()=>{}}),setBaby:async()=>{},stopService:async()=>{},pauseService:async()=>{},setTimer:async()=>{}
    };
    const {useAudioEngine}=load('services/hooks/useAudioEngine.ts',{
        react:{
            useRef:initial=>{const index=cursor++;return slots[index]??(slots[index]={current:initial});},
            useState:initial=>{const index=cursor++;if(!(index in slots))slots[index]=typeof initial==='function'?initial():initial;return [slots[index],value=>{slots[index]=typeof value==='function'?value(slots[index]):value;}];},
            useCallback:callback=>callback,
            useEffect:(callback,deps)=>{const index=effectCursor++,previous=effects[index];if(!previous||deps.some((value,i)=>!Object.is(value,previous.deps[i])))effects[index]={callback,deps,pending:true};}
        },
        '@capacitor/core':{Capacitor:{getPlatform:()=>platform}},
        '../StorageService':{NativeStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)}},
        '../audioEngine':{AudioEngine:Preview},'../LanguageContext':{useLanguage:()=>({t:key=>key})},
        '../nativeAudio':{NativeAudio:api,syncNativeHistory:async()=>{}},
        '../../types':{SoundType:{WHITE_NOISE:'WHITE_NOISE'}},'../volumeCurve':curve
    });
    return {
        levels,starts,storage,get output(){return output;},
        render(){cursor=0;effectCursor=0;output=useAudioEngine(.4,'baby-one');for(let i=0;i<effects.length;i++){const effect=effects[i];if(effect.pending){effect.pending=false;cleanups[i]?.();cleanups[i]=effect.callback();}}return output;},
        cleanup(){for(const cleanup of cleanups)cleanup?.();global.window=originalWindow;global.document=originalDocument;}
    };
}
for(const platform of ['android','web'])test(`${platform} uses the same gain for start, slider, preset and mute without changing saved percentages`,async()=>{
    const env=playerFixture(platform);
    try{
        env.render().play('WHITE_NOISE');
        assert.ok(Math.abs(env.starts.at(-1).volume-.4/curve.MASTER_GAIN)<1e-12);
        env.output.setVolume(1);env.render();assert.equal(env.levels.at(-1),1);assert.equal(env.storage.get('dw_volume'),'1');
        env.output.toggleMute();env.render();assert.equal(env.levels.at(-1),0);assert.equal(env.output.volume,1);assert.equal(env.storage.get('dw_volume'),'1');
        env.output.toggleMute();env.render();assert.equal(env.levels.at(-1),1);
        env.output.play('WHITE_NOISE',null,.2);assert.ok(Math.abs(env.starts.at(-1).volume-.2/curve.MASTER_GAIN)<1e-12);
        env.render();assert.equal(env.output.volume,.2);assert.equal(env.storage.get('dw_volume'),'0.2');
        if(platform==='android')assert.equal(env.starts.at(-1).babyId,'baby-one');
        await Promise.resolve();
    }finally{env.cleanup();}
});
