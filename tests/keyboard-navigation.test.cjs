const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
function loader(mocks={}){const cache=new Map();function load(relative){const filename=path.resolve(__dirname,'..',relative);if(cache.has(filename))return cache.get(filename).exports;const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));cache.set(filename,mod);const normal=mod.require.bind(mod);mod.require=id=>{if(Object.hasOwn(mocks,id))return mocks[id];if(id.startsWith('.'))for(const ext of ['.ts','.tsx']){const target=path.resolve(path.dirname(filename),id)+ext;if(fs.existsSync(target))return load(path.relative(path.resolve(__dirname,'..'),target));}return normal(id);};mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);return mod.exports;}return load;}

const viewport=loader()('services/keyboardViewport.ts');
class FakeElement {
 constructor(editable=false){this.editable=editable;this.isConnected=true;this.parentElement=null;this.scrollTop=0;this.clientHeight=0;this.scrollHeight=0;this.overflow='visible';this.value='Mi recuerdo';this.selectionStart=4;}
 matches(){return this.editable;}
 getBoundingClientRect(){return this.rect();}
}
function nodes(tree){if(!tree||typeof tree!=='object')return[];return[tree,...[tree.props?.children].flat(Infinity).flatMap(nodes)];}
test('About entry navigates once without undoing navigation through the close callback',()=>{
 let opened=0,closed=0;const react={useState:initial=>[typeof initial==='function'?initial():initial,()=>{}]};
 const {SettingsModal}=loader({react:{...react,default:react},'../services/LanguageContext':{useLanguage:()=>({t:key=>key,language:'es',setLanguage(){}})},'../services/BabyContext':{useBaby:()=>({babies:[],activeBabyId:null})},'../services/safetyNotice':{SAFETY_COPY:{short:''}}})('components/SettingsModal.tsx');
 const tree=SettingsModal({isOpen:true,volume:.2,fadeDuration:1.5,timerDuration:15,onGoToStory:()=>opened++,onClose:()=>closed++});
 const about=nodes(tree).find(node=>node.type==='button'&&nodes(node).some(child=>child.props?.children==='about_nanapp'));
 assert.ok(about);about.props.onClick();assert.equal(opened,1);assert.equal(closed,0);
});
test('active text becomes visible by scrolling its real container, without altering text or selection',()=>{
 const previous=global.HTMLElement;global.HTMLElement=FakeElement;
 try{const container=new FakeElement();container.overflow='auto';container.clientHeight=176;container.scrollHeight=459;container.rect=()=>({top:90,bottom:266});const field=new FakeElement(true);field.parentElement=container;field.rect=()=>({top:432-container.scrollTop,bottom:526-container.scrollTop,height:94});const doc={activeElement:field,body:{}};const win={innerHeight:851,visualViewport:{height:360,offsetTop:0,scale:1},getComputedStyle:node=>({overflowY:node.overflow})};
 viewport.keepFocusedFieldVisible(doc,win);assert.equal(container.scrollTop,272);assert.equal(field.getBoundingClientRect().bottom,254);assert.equal(field.value,'Mi recuerdo');assert.equal(field.selectionStart,4);
 const settled=container.scrollTop;viewport.keepFocusedFieldVisible(doc,win);assert.equal(container.scrollTop,settled,'visible field must not jitter while typing');
 }finally{global.HTMLElement=previous;}
});
test('viewport uses visual offset and supports engines without visualViewport',()=>{
 assert.deepEqual(viewport.readVisibleFrame({innerHeight:851,visualViewport:{height:360,offsetTop:24,scale:1}}),{height:360,top:24,scale:1});
 assert.deepEqual(viewport.readVisibleFrame({innerHeight:640}),{height:640,top:0,scale:1});
});
test('keyboard observer updates bounds and removes every listener/timer on cleanup',()=>{
 const previous=global.HTMLElement;global.HTMLElement=FakeElement;
 try{const bindings=new Set(),styles=new Map(),frames=new Map(),timers=new Map();let sequence=0;
 function target(name){return{addEventListener:(event,fn)=>bindings.add(name+event),removeEventListener:(event,fn)=>bindings.delete(name+event)}}
 const vv={...target('vv'),height:851,offsetTop:0,scale:1};const doc={...target('doc'),activeElement:null,documentElement:{style:{setProperty:(key,value)=>styles.set(key,value),removeProperty:key=>styles.delete(key)},dataset:{}},body:{}};
 const win={...target('win'),innerHeight:851,visualViewport:vv,requestAnimationFrame:fn=>{frames.set(++sequence,fn);return sequence},cancelAnimationFrame:id=>frames.delete(id),setTimeout:fn=>{timers.set(++sequence,fn);return sequence},clearTimeout:id=>timers.delete(id)};
 const cleanup=viewport.installKeyboardViewport(doc,win);assert.equal(styles.get('--app-visible-height'),'851px');assert.equal(bindings.size,7);assert.equal(doc.documentElement.dataset.keyboardOpen,'false');cleanup();assert.equal(bindings.size,0);assert.equal(frames.size,0);assert.equal(timers.size,0);assert.equal(styles.size,0);
 }finally{global.HTMLElement=previous;}
});

test('rating link targets the same Android application as the Capacitor config',()=>{
 const {SupportModal}=loader({'../services/LanguageContext':{useLanguage:()=>({t:key=>key})}})('components/SupportModal.tsx');
 const tree=SupportModal({isOpen:true,onClose(){},onGoToProducts(){}});const anchor=nodes(tree).find(n=>n.type==='a'&&n.props.href?.includes('play.google.com'));
 assert.ok(anchor);const appId=fs.readFileSync(path.resolve(__dirname,'../capacitor.config.ts'),'utf8').match(/appId:\s*'([^']+)'/)[1];assert.equal(new URL(anchor.props.href).searchParams.get('id'),appId);
});
