const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
function loader(mocks={}){const cache=new Map();function load(relative){const filename=path.resolve(__dirname,'..',relative);if(cache.has(filename))return cache.get(filename).exports;const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));cache.set(filename,mod);const normal=mod.require.bind(mod);mod.require=id=>{if(Object.hasOwn(mocks,id))return mocks[id];if(id.startsWith('.'))for(const ext of ['.ts','.tsx']){const target=path.resolve(path.dirname(filename),id)+ext;if(fs.existsSync(target))return load(path.relative(path.resolve(__dirname,'..'),target));}return normal(id);};mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);return mod.exports;}return load;}


const load=loader(),preset=load('services/listeningPreset.ts');
test('remembered listening configuration compares sound, volume and timer, including no timer',()=>{
 const value={sound:'WHITE_NOISE',volume:.2,minutes:15};
 assert.equal(preset.matchesListeningPreset(value,{...value}),true);
 for(const current of [{...value,sound:'RAIN'},{...value,volume:.3},{...value,minutes:null}])assert.equal(preset.matchesListeningPreset(value,current),false);
 assert.equal(preset.matchesListeningPreset(null,value),false);
});
test('remembering settings waits for native confirmation and only changes the selected baby',async()=>{
 const data=new Map([['nanapp_listening_other','untouched']]);let release;const pending=new Promise(resolve=>release=resolve);let done=false;
 const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key),flush:()=>pending};
 const saving=preset.persistListeningPreset(storage,'one',{sound:'WHITE_NOISE',volume:.2,minutes:null}).then(()=>done=true);
 await Promise.resolve();assert.equal(done,false);release();await saving;assert.equal(done,true);assert.equal(data.get('nanapp_listening_other'),'untouched');assert.equal(JSON.parse(data.get('nanapp_listening_one')).minutes,null);
});
test('failed settings save restores both existing values and the absence of a preset',async()=>{
 for(const previous of [null,JSON.stringify({sound:'RAIN',volume:.15,minutes:30})]){
 let current=previous,calls=0;const storage={getItem:()=>current,setItem:(_,value)=>current=value,removeItem:()=>current=null,flush:async()=>{if(++calls===1)throw Error('disk');}};
 await assert.rejects(preset.persistListeningPreset(storage,'one',{sound:'WHITE_NOISE',volume:.2,minutes:15}),/anteriores/);assert.equal(current,previous);assert.equal(calls,2);
 }
});
test('failed rollback is reported and invalid settings cannot overwrite saved preferences',async()=>{
 let writes=0;const storage={getItem:()=>null,setItem:()=>writes++,removeItem:()=>{},flush:async()=>{throw Error('disk');}};
 await assert.rejects(preset.persistListeningPreset(storage,'one',{sound:'WHITE_NOISE',volume:.2,minutes:null}),/recuperación/);
 writes=0;await assert.rejects(preset.persistListeningPreset(storage,'one',{sound:'WHITE_NOISE',volume:NaN,minutes:15}));assert.equal(writes,0);
});
function nodes(tree){if(!tree||typeof tree!=='object')return[];return[tree,...[tree.props?.children].flat(Infinity).flatMap(nodes)];}
test('saved voice provides independent playback and edit buttons, never nested buttons',()=>{
 const {SoundButton}=loader({'../services/LanguageContext':{useLanguage:()=>({t:value=>value})}})('components/SoundButton.tsx');let played=0,edited=0;
 const tree=SoundButton({sound:{id:'PARENT_VOICE',label:'Tu voz',Icon:()=>null},label:'Tu voz, su nana',subtitle:'Mamá',isActive:true,isPlaying:false,onClick:()=>played++,onEdit:()=>edited++});
 const buttons=nodes(tree).filter(node=>node.type==='button');assert.equal(buttons.length,2);assert.ok(buttons.every(button=>nodes(button).filter(node=>node.type==='button').length===1));
 buttons[0].props.onClick();assert.equal(played,1);assert.equal(edited,0);buttons[1].props.onClick();assert.equal(edited,1);assert.equal(played,1);assert.equal(buttons[1].props['aria-haspopup'],'dialog');
});
const baby={id:'one',name:'Luna & Sol',birthDate:new Date(2026,0,1).getTime(),gender:'girl'};
test('empty keepsakes preserve the real name without inventing listening sessions or an empty hourly chart',()=>{
 const svg=load('services/keepsake.ts').keepsakeSvg({baby,sessions:[],growth:[],start:baby.birthDate,end:baby.birthDate+86400000,showName:true,showGrowth:false,dedication:'Te quiero',soundName:value=>value});
 assert.match(svg,/Luna &amp; Sol/);assert.match(svg,/VUESTRA HISTORIA EMPIEZA AQUÍ/);assert.doesNotMatch(svg,/Máximo:|00 h|LA NANA MÁS ESCUCHADA/);
});
test('monthly history keeps missing measures out of the keepsake and preserves real measurements and memories',()=>{
 const month={index:0,start:baby.birthDate,end:baby.birthDate+86400000,events:[]};const {storyPages}=load('services/storyExport.ts');
 const empty=storyPages(baby.name,[month])[0].svg;assert.doesNotMatch(empty,/Sin medida|kg|cm/);assert.match(empty,/Cada mes, una nueva página/);
 const measured=storyPages(baby.name,[{...month,weight:3.4,events:[{timestamp:baby.birthDate,title:'Primera sonrisa',detail:'Con la abuela'}]}])[0].svg;
 assert.match(measured,/3,4 kg/);assert.match(measured,/Primera sonrisa/);assert.match(measured,/Con la abuela/);assert.doesNotMatch(measured,/Sin medida|Longitud|Cabeza/);
});
