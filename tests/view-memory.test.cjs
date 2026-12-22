const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
function loader(mocks={}){const cache=new Map();function load(relative){const filename=path.resolve(__dirname,'..',relative);if(cache.has(filename))return cache.get(filename).exports;const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));cache.set(filename,mod);const normal=mod.require.bind(mod);mod.require=id=>{if(Object.hasOwn(mocks,id))return mocks[id];if(id.startsWith('.'))for(const ext of ['.ts','.tsx']){const target=path.resolve(path.dirname(filename),id)+ext;if(fs.existsSync(target))return load(path.relative(path.resolve(__dirname,'..'),target));}return normal(id);};mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);return mod.exports;}return load;}

test('catalog browsing preserves page, filters and expanded list without storing family records',()=>{
 const memory=loader()('services/viewMemory.ts').createViewMemory();
 const state={page:'toys',category:'play',query:'madera',onlySaved:true,limit:48,sort:'name'};
 memory.saveCatalog(state);state.query='changed by caller';assert.equal(memory.readCatalog().query,'madera');
 const copy=memory.readCatalog();copy.limit=12;assert.equal(memory.readCatalog().limit,48);
 assert.equal(loader()('services/viewMemory.ts').createViewMemory().readCatalog().page,null);
});
test('scroll positions isolate views and reject invalid coordinates with bounded session memory',()=>{
 const memory=loader()('services/viewMemory.ts').createViewMemory();memory.saveScroll('academy',420);memory.saveScroll('toys',800);
 for(const value of [NaN,Infinity,-1])memory.saveScroll('academy',value);
 assert.equal(memory.readScroll('academy'),420);assert.equal(memory.readScroll('toys'),800);assert.equal(memory.readScroll('products'),0);
 for(let index=0;index<101;index++)memory.saveScroll('entry-'+index,index+1);
 assert.equal(memory.readScroll('entry-0'),0);assert.equal(memory.readScroll('entry-100'),101);
});
test('restoring scroll waits for the loaded list and unmounting cannot erase the last position',()=>{
 const memory=loader()('services/viewMemory.ts').createViewMemory();memory.saveScroll('academy',420);
 const before={raf:global.requestAnimationFrame,cancel:global.cancelAnimationFrame};let effect,listener,frames=0,cancelled=0;
 const scroller={scrollTop:0,addEventListener(name,callback){assert.equal(name,'scroll');listener=callback;},removeEventListener(name,callback){assert.equal(name,'scroll');assert.equal(listener,callback);listener=null;}};
 global.requestAnimationFrame=()=>++frames;global.cancelAnimationFrame=()=>cancelled++;
 const {useRememberedScroll}=loader({react:{useRef:()=>({current:{closest:()=>scroller}}),useLayoutEffect:callback=>{effect=callback;}},'../viewMemory':{viewMemory:memory}})('services/hooks/useRememberedScroll.ts');
 try{
  useRememberedScroll('academy',false);assert.equal(effect(),undefined);assert.equal(frames,0);
  useRememberedScroll('academy',true);const cleanup=effect();assert.equal(scroller.scrollTop,420);
  scroller.scrollTop=650;listener();scroller.scrollTop=0;cleanup();assert.equal(memory.readScroll('academy'),650);assert.equal(cancelled,1);
  useRememberedScroll('products',true);effect()();assert.equal(scroller.scrollTop,0);assert.equal(memory.readScroll('academy'),650);
 }finally{global.requestAnimationFrame=before.raf;global.cancelAnimationFrame=before.cancel;}
});
function hooks(){let cursor=0;const slots=[],effects=[];const api={useState(initial){const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return[slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value;}];},useRef(value){const i=cursor++;return slots[i]??(slots[i]={current:value});},useMemo(callback){return callback();},useEffect(callback,deps){const i=cursor++,before=slots[i];if(!before||deps.some((value,index)=>!Object.is(value,before.deps[index]))){slots[i]={callback,deps,cleanup:before?.cleanup};effects.push(i);}}};return{api,render(component){cursor=0;const tree=component();while(effects.length){const effect=slots[effects.shift()];effect.cleanup?.();effect.cleanup=effect.callback();}return tree;},cleanup(){for(const slot of slots)slot?.cleanup?.();}};}
function nodes(tree){if(!tree||typeof tree!=='object')return[];return[tree,...[tree.props?.children].flat(Infinity).flatMap(nodes)];}
test('returning to Discover restores filters and list length and recreates a menu Back entry once',async()=>{
 const before=global.window,historyCalls=[];global.window={history:{state:{tab:'discover'},replaceState(state){historyCalls.push('replace');this.state=state;},pushState(state){historyCalls.push('push');this.state=state;}},addEventListener(){},removeEventListener(){}};
 let active=hooks();const react=Object.fromEntries(['useState','useRef','useMemo','useEffect'].map(key=>[key,(...args)=>active.api[key](...args)]));
 const load=loader({react,'../services/StorageService':{NativeStorage:{getItem:()=>null}},'../services/hooks/useRememberedScroll':{useRememberedScroll:()=>({current:null})},'../data/products/es.json':{default:[]}});
 const memory=load('services/viewMemory.ts').viewMemory;memory.saveCatalog({page:'toys',category:'all',query:'conejo',onlySaved:false,limit:48,sort:'name'});
 try{
  const {ProductsView}=load('components/ProductsView.tsx');let tree=active.render(ProductsView);await new Promise(resolve=>setImmediate(resolve));tree=active.render(ProductsView);
  assert.equal(nodes(tree).find(node=>node.props?.['aria-label']==='Buscar productos').props.value,'conejo');
  assert.equal(nodes(tree).find(node=>node.props?.['aria-label']==='Orden de productos').props.value,'name');
  assert.equal(memory.readCatalog().limit,48);assert.deepEqual(historyCalls,['replace','push']);
  active.cleanup();active=hooks();active.render(ProductsView);await new Promise(resolve=>setImmediate(resolve));tree=active.render(ProductsView);
  assert.equal(memory.readCatalog().limit,48);assert.deepEqual(historyCalls,['replace','push']);
 }finally{active.cleanup();global.window=before;}
});
