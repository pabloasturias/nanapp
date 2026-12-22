const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');

function loader(mocks={}) {
 const cache=new Map();
 function load(relative) {
  const filename=path.resolve(__dirname,'..',relative);
  if(cache.has(filename))return cache.get(filename).exports;
  const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));cache.set(filename,mod);
  const normal=mod.require.bind(mod);
  mod.require=id=>{
   if(Object.hasOwn(mocks,id))return mocks[id];
   if(id.startsWith('.'))for(const extension of ['.ts','.tsx']){const target=path.resolve(path.dirname(filename),id)+extension;if(fs.existsSync(target))return load(path.relative(path.resolve(__dirname,'..'),target));}
   return normal(id);
  };
  mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);
  return mod.exports;
 }
 return load;
}

function hooks() {
 let cursor=0;const slots=[],effects=[];
 const api={
  useState(initial){const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return[slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value;}];},
  useRef(value){const i=cursor++;return slots[i]??(slots[i]={current:value});},
  useMemo(callback){return callback();},
  useEffect(callback,deps){const i=cursor++,before=slots[i];if(!before||deps?.some((value,index)=>!Object.is(value,before.deps[index]))){slots[i]={callback,deps,cleanup:before?.cleanup};effects.push(i);}}
 };
 api.default=api;
 return{api,render(component,props){cursor=0;const tree=component(props);while(effects.length){const effect=slots[effects.shift()];effect.cleanup?.();effect.cleanup=effect.callback();}return tree;},cleanup(){for(const value of slots)if(value&&typeof value==='object'&&'cleanup'in value)value.cleanup?.();}};
}

function elements(tree) {
 if(!tree||typeof tree!=='object')return [];
 return[tree,...[tree.props?.children].flat(Infinity).flatMap(elements)];
}
function text(tree){if(typeof tree==='string'||typeof tree==='number')return String(tree);return tree&&typeof tree==='object'?[tree.props?.children].flat(Infinity).map(text).join(''):'';}
const button=(tree,name)=>{const result=elements(tree).find(node=>node.type==='button'&&(node.props['aria-label']===name||text(node).trim()===name));assert.ok(result,'Missing button '+name);return result;};
function environment() {
 const before={window:global.window,document:global.document};
 global.window={innerHeight:844,addEventListener(){},removeEventListener(){},dispatchEvent(){}};
 global.document={activeElement:null,hidden:false,addEventListener(){},removeEventListener(){}};
 return()=>{global.window=before.window;global.document=before.document;};
}

test('Back reaches only the top visible overlay, including busy overlays, then returns to its parent',()=>{
 const {createOverlayBackStack}=loader()('services/backNavigation.ts'),stack=createOverlayBackStack(),calls=[];
 assert.equal(stack.dispatch(),false);
 const leaveVoice=stack.register(()=>calls.push('voice'),100),leaveRecord=stack.register(()=>{},140),leaveCrop=stack.register(()=>calls.push('crop'),180);
 assert.equal(stack.dispatch(),true);assert.deepEqual(calls,['crop']);leaveCrop();
 assert.equal(stack.dispatch(),true);assert.deepEqual(calls,['crop']);leaveRecord();
 assert.equal(stack.dispatch(),true);assert.deepEqual(calls,['crop','voice']);leaveVoice();leaveVoice();assert.equal(stack.dispatch(),false);
});

test('a notification navigation waits until the protected form and its parent close',async()=>{
 const stack=loader()('services/backNavigation.ts').createOverlayBackStack(),calls=[];
 assert.equal(stack.deferNavigation(()=>calls.push('unused')),false);
 const leaveParent=stack.register(()=>{},100),leaveForm=stack.register(()=>{},140);
 assert.equal(stack.deferNavigation(()=>calls.push('sounds')),true);stack.dispatch();assert.deepEqual(calls,[]);
 leaveForm();await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(calls,[]);
 leaveParent();await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(calls,['sounds']);leaveParent();await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(calls,['sounds']);
});

test('RecordDialog preserves an edited note on Back, blocks Back during save, and discards only after confirmation',()=>{
 const reset=environment(),fixture=hooks(),load=loader({react:fixture.api,'react-dom':{createPortal:node=>node},'../services/PlaybackContext':{PlaybackShortcut:()=>null}});
 const {RecordDialog}=load('components/RecordDialog.tsx'),{dispatchOverlayBack}=load('services/backNavigation.ts');
 let closes=0;const props={title:'Nota',onClose:()=>closes++,onSave(){},saving:false,children:'Contenido de prueba'};
 try{
  let tree=fixture.render(RecordDialog,props);elements(tree).find(node=>node.type==='form').props.onInputCapture();
  assert.equal(dispatchOverlayBack(),true);tree=fixture.render(RecordDialog,props);
  assert.equal(closes,0);assert.match(text(tree),/Hay cambios sin guardar/);
  button(tree,'Seguir editando').props.onClick();tree=fixture.render(RecordDialog,props);assert.doesNotMatch(text(tree),/Hay cambios sin guardar/);
  tree=fixture.render(RecordDialog,{...props,saving:true});assert.equal(dispatchOverlayBack(),true);assert.equal(closes,0);
  tree=fixture.render(RecordDialog,props);dispatchOverlayBack();tree=fixture.render(RecordDialog,props);
  button(tree,'Salir sin guardar').props.onClick();assert.equal(closes,1);
 }finally{fixture.cleanup();assert.equal(dispatchOverlayBack(),false);reset();}
});

test('an explicit confirmation dialog can opt out of the unsaved-record question',()=>{
 const reset=environment(),fixture=hooks(),load=loader({react:fixture.api,'react-dom':{createPortal:node=>node},'../services/PlaybackContext':{PlaybackShortcut:()=>null}});
 const {RecordDialog}=load('components/RecordDialog.tsx'),{dispatchOverlayBack}=load('services/backNavigation.ts');let closes=0;
 try{const tree=fixture.render(RecordDialog,{title:'Confirmación',onClose:()=>closes++,onSave(){},saving:false,confirmDiscard:false});elements(tree).find(node=>node.type==='form').props.onChangeCapture();dispatchOverlayBack();assert.equal(closes,1);}finally{fixture.cleanup();reset();}
});

test('voice Back waits for permission/start and finish, preserves the draft, and cannot close during persistence',async()=>{
 const reset=environment(),fixture=hooks();let resolveStart,resolveFinish,resolveSave,closes=0,finishes=0;const storage=new Map();
 const load=loader({react:fixture.api,'react-dom':{createPortal:node=>node},'../services/StorageService':{NativeStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),flush:()=>new Promise(resolve=>resolveSave=resolve)}},'../services/voiceRecorder':{startVoiceRecording:()=>new Promise(resolve=>resolveStart=resolve),finishVoiceRecording:()=>{finishes++;return new Promise(resolve=>resolveFinish=resolve);},discardVoiceRecording:async()=>{}},'../services/volumeCurve':{playbackVolume:value=>value}});
 const {VoiceModal}=load('components/VoiceModal.tsx'),{dispatchOverlayBack}=load('services/backNavigation.ts');
 const props={onClose:()=>closes++,onPlay(){},onStop(){},onClear:async()=>{},volume:.2};
 try{
  let tree=fixture.render(VoiceModal,props);const starting=button(tree,'Grabar mi voz').props.onClick();tree=fixture.render(VoiceModal,props);dispatchOverlayBack();assert.equal(closes,0);
  resolveStart();await starting;await new Promise(resolve=>setImmediate(resolve));tree=fixture.render(VoiceModal,props);
  dispatchOverlayBack();tree=fixture.render(VoiceModal,props);assert.equal(finishes,1);assert.equal(closes,0);dispatchOverlayBack();assert.equal(finishes,1);
  resolveFinish({durationMs:1200,mime:'audio/mp4',data:'AAAA'});await new Promise(resolve=>setImmediate(resolve));tree=fixture.render(VoiceModal,props);
  dispatchOverlayBack();tree=fixture.render(VoiceModal,props);assert.match(text(tree),/todavía no está guardada/);assert.equal(closes,0);
  button(tree,'Conservar grabación').props.onClick();tree=fixture.render(VoiceModal,props);button(tree,'Guardar voz').props.onClick();tree=fixture.render(VoiceModal,props);dispatchOverlayBack();assert.equal(closes,0);
  resolveSave();await new Promise(resolve=>setImmediate(resolve));tree=fixture.render(VoiceModal,props);dispatchOverlayBack();assert.equal(closes,1);
 }finally{fixture.cleanup();reset();}
});

test('restored picker results distinguish cancellation/failure and ignore other plugins without exposing error details',()=>{
 const {restoredExportMessage}=loader()('services/restoredExport.ts');
 assert.equal(restoredExportMessage({pluginId:'Other',methodName:'saveFile',success:true}),null);
 assert.equal(restoredExportMessage({pluginId:'NanappFiles',methodName:'shareFile',success:true}),null);
 assert.equal(restoredExportMessage({pluginId:'NanappFiles',methodName:'saveFile',success:true,data:{cancelled:true}}),'Guardado cancelado.');
 assert.match(restoredExportMessage({pluginId:'NanappFiles',methodName:'saveFile',success:true}),/Archivo guardado/);
 const failure=restoredExportMessage({pluginId:'NanappFiles',methodName:'saveFile',success:false,error:{message:'private path'}});assert.match(failure,/No se pudo confirmar/);assert.doesNotMatch(failure,/private path/);
});

for(const editing of [false,true])test(`Settings keeps the ${editing?'edited':'new'} baby form open until persistence succeeds`,async()=>{
 const fixture=hooks(),Form=()=>null;let resolveSave,rejectSave;
 const baby={id:'a',name:'Perfil de prueba',birthDate:1,gender:'unknown'};
 const persist=()=>new Promise((resolve,reject)=>{resolveSave=resolve;rejectSave=reject;});
 const load=loader({react:fixture.api,'../services/safetyNotice':{SAFETY_COPY:{}},'../services/StorageService':{NativeStorage:{}},'../services/LanguageContext':{useLanguage:()=>({t:key=>key,language:'es',setLanguage(){}})},'../services/BabyContext':{useBaby:()=>({babies:[baby],activeBabyId:'a',addBaby:persist,updateBaby:persist,removeBaby(){},setActiveBabyId(){}})},'./BabyProfileForm':{BabyProfileForm:Form},'./BackupPanel':{BackupPanel:()=>null},'./DeletedRecordsPanel':{DeletedRecordsPanel:()=>null},'./ReadingSettings':{ReadingSettings:()=>null},'@capacitor/core':{Capacitor:{getPlatform:()=> 'android'}},'../constants':{SOUNDS:[]}});
 const {SettingsModal}=load('components/SettingsModal.tsx'),props={isOpen:true};
 try{
  let tree=fixture.render(SettingsModal,props);button(tree,editing?'Editar perfil de Perfil de prueba':'settings_baby_add').props.onClick();tree=fixture.render(SettingsModal,props);
  let form=elements(tree).find(node=>node.type===Form);assert.ok(form);
  const failure=form.props.onSave(baby);tree=fixture.render(SettingsModal,props);assert.ok(elements(tree).some(node=>node.type===Form));rejectSave(new Error('disk full'));await assert.rejects(failure,/disk full/);
  tree=fixture.render(SettingsModal,props);form=elements(tree).find(node=>node.type===Form);assert.ok(form);
  const success=form.props.onSave(baby);tree=fixture.render(SettingsModal,props);assert.ok(elements(tree).some(node=>node.type===Form));resolveSave();await success;
  tree=fixture.render(SettingsModal,props);assert.equal(elements(tree).some(node=>node.type===Form),false);
 }finally{fixture.cleanup();}
});

test('Dentition keeps its form after a failed withdrawal and closes only after a successful durable withdrawal',async()=>{
 const fixture=hooks(),Dialog=()=>null;let resolveRemoval;
 const baby={id:'a',name:'Perfil de prueba',birthDate:1,gender:'unknown'},logs=[{id:'tooth-one',babyId:'a',timestamp:100000,toothId:'UR1'}];
 const load=loader({react:fixture.api,'../CareNotice':{GuideTip:()=>null},'../RecordDialog':{RecordDialog:Dialog},'./ToolEmptyState':{ProfileNeeded:()=>null},'../../services/hooks/useRecordActions':{useRecordActions:()=>({logs,removeLog:()=>new Promise(resolve=>resolveRemoval=resolve),save:async()=>true,saving:false,error:'',reset(){}})},'../../services/hooks/useBabyToolData':{useBabyToolData:()=>({logs})},'../../services/LanguageContext':{useLanguage:()=>({t:key=>key})},'../../services/BabyContext':{useBaby:()=>({babies:[baby],activeBaby:baby,setActiveBabyId(){}})}});
 const {TeethingFull}=load('components/tools/TeethingWidget.tsx'),props={onClose(){},onOpenSettings(){}};
 try{
  let tree=fixture.render(TeethingFull,props);elements(tree).find(node=>node.props?.def?.id==='UR1').props.onClick();tree=fixture.render(TeethingFull,props);assert.ok(elements(tree).some(node=>node.type===Dialog));
  button(tree,'Retirar este registro').props.onClick();tree=fixture.render(TeethingFull,props);assert.equal(elements(tree).find(node=>node.type===Dialog).props.saving,true);
  resolveRemoval(false);await new Promise(resolve=>setImmediate(resolve));tree=fixture.render(TeethingFull,props);assert.ok(elements(tree).some(node=>node.type===Dialog));assert.match(text(tree),/No se ha podido confirmar la retirada/);
  button(tree,'Retirar este registro').props.onClick();resolveRemoval(true);await new Promise(resolve=>setImmediate(resolve));tree=fixture.render(TeethingFull,props);assert.equal(elements(tree).some(node=>node.type===Dialog),false);
 }finally{fixture.cleanup();}
});
