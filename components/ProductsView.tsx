import React,{useEffect,useMemo,useRef,useState} from 'react';
import { createPortal } from 'react-dom';
import { Search,Heart,ArrowLeft,ExternalLink,ChevronRight,BookOpen,Gift } from 'lucide-react';
import type { Product } from '../types';
import { NativeStorage } from '../services/StorageService';
import { AFFILIATE_DISCLOSURE,CATALOG_SECTIONS,inCatalogSection,type CatalogSection,PRODUCT_CATEGORIES,PRODUCT_FAVORITES_KEY,filterProducts,productChecklist,productIntent,productLink,readProductFavorites } from '../services/productCatalog';
import { ProductCard } from './ProductCard';
import { viewMemory } from '../services/viewMemory';
import { useRememberedScroll } from '../services/hooks/useRememberedScroll';
import { CATALOG_APPEARANCE,productAppearance } from './products/catalogAppearance';

type DiscoverPage=CatalogSection|'registry';
const historyPage=(state:unknown):DiscoverPage|null=>{const value=(state as {discoverSection?:unknown}|null)?.discoverSection;return value==='products'||value==='toys'||value==='books'||value==='registry'?value:null;};

const RegistryInfo:React.FC=()=> <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-orange-100 to-amber-100 p-6 text-slate-950 space-y-5">
 <div aria-hidden="true" className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/30"/>
 <Gift aria-hidden="true" size={44} strokeWidth={1.5} className="relative text-orange-700"/>
 <h3 className="relative text-2xl font-semibold leading-tight">Una lista para preparar juntos</h3>
 <p className="relative text-sm text-orange-950/80 leading-relaxed">Reúne lo que necesitáis y comparte la lista de nacimiento con quien tú elijas.</p>
 <ol className="relative space-y-3 text-sm text-orange-950/85">{['Crea vuestra lista en Amazon.','Añade los artículos que os interesan.','Compártela con familiares y amigos.'].map((step,index)=><li key={step} className="flex gap-3 items-center"><span className="shrink-0 w-7 h-7 rounded-full bg-orange-900/10 grid place-items-center text-xs font-semibold">{index+1}</span>{step}</li>)}</ol>
 <a href="https://www.amazon.es/gp/baby/homepage?tag=100bcb-21" target="_blank" rel="sponsored noopener noreferrer" className="relative flex items-center justify-center gap-2 min-h-12 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-medium text-orange-50">Ver lista de nacimiento<ExternalLink aria-hidden="true" size={16}/></a>
 <p className="relative text-xs text-orange-950/70 leading-relaxed">Enlace de afiliado. La lista se crea y gestiona en Amazon. Consulta allí las opciones y condiciones disponibles.</p>
</section>;

const readSaved=()=>{try{return {ids:readProductFavorites(NativeStorage.getItem(PRODUCT_FAVORITES_KEY)),error:''};}catch{return {ids:[] as number[],error:'No se han podido leer los productos guardados. Los datos anteriores se conservan.'};}};

const ProductDetail:React.FC<{product:Product;saved:boolean;disabled:boolean;onSave:()=>void;onClose:()=>void}>=({product,saved,disabled,onSave,onClose})=>{
 const container=useRef<HTMLDivElement>(null),link=productLink(product),appearance=productAppearance(product.category);
 useEffect(()=>{
  const before=document.activeElement as HTMLElement|null;container.current?.querySelector<HTMLElement>('button')?.focus();
  const key=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();onClose();}
   if(event.key==='Tab'){const nodes=Array.from(container.current?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],summary')??[]).filter(node=>node.getClientRects().length>0);const first=nodes[0],last=nodes.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}
  };window.addEventListener('keydown',key);return()=>{window.removeEventListener('keydown',key);if(before?.isConnected)before.focus();};
 },[]);
 return createPortal(<div ref={container} role="dialog" aria-modal="true" aria-label={'Detalles de '+product.name} className="safe-screen safe-sides readable-surface fixed inset-0 z-[110] bg-slate-950 flex flex-col">
  <header className="safe-header shrink-0 flex items-center gap-3 p-3 border-b border-white/10 bg-slate-900"><button type="button" aria-label="Volver a la lista" onClick={onClose} className="w-11 h-11 rounded-xl grid place-items-center text-slate-200"><ArrowLeft size={22}/></button><span className="flex-1 text-sm text-slate-300">{PRODUCT_CATEGORIES[product.category]}</span><button type="button" disabled={disabled} aria-label={saved?'Quitar producto de guardados':'Guardar este producto'} aria-pressed={saved} onClick={onSave} className="w-11 h-11 grid place-items-center text-orange-100"><Heart size={20} fill={saved?'currentColor':'none'}/></button></header>
  <div className="flex-1 min-h-0 overflow-y-auto"><div className="max-w-xl mx-auto"><div className="p-5 space-y-5"><span className={"inline-flex rounded-full border px-3 py-1.5 uppercase tracking-[.12em] text-[10px] font-medium "+appearance.badge}>{PRODUCT_CATEGORIES[product.category]}</span><h2 className="text-2xl leading-tight text-orange-50">{product.name}</h2><p className="text-base text-slate-300 leading-relaxed">{productIntent(product)}</p><p className="text-sm text-slate-300 leading-relaxed">{product.longDesc}</p><section className="rounded-3xl p-5 border border-white/10 bg-slate-900"><h3 className="text-lg text-orange-50 mb-4">Antes de elegir</h3><ul className="space-y-4 text-sm text-slate-300">{productChecklist(product.category).map((item,index)=><li key={item} className="flex gap-3"><span className={appearance.accent+" tabular-nums"}>0{index+1}</span><span>{item}</span></li>)}</ul></section><p className="text-sm text-slate-400 leading-relaxed">El enlace abre una búsqueda en Amazon para encontrar este artículo o alternativas. Los resultados pueden incluir otros modelos: comprueba nombre, vendedor, medidas y condiciones antes de comprar.</p><p className="text-xs text-slate-400 leading-relaxed">Catálogo orientativo, sin comprobación independiente de prestaciones o certificaciones. No son recomendaciones sanitarias.</p><p className="text-xs text-slate-400 leading-relaxed">{AFFILIATE_DISCLOSURE}</p></div></div></div>
  <footer className="shrink-0 p-4 border-t border-white/10 bg-slate-900" style={{paddingBottom:'max(1rem,env(safe-area-inset-bottom))'}}><div className="max-w-xl mx-auto">{link?<a href={link.href} target="_blank" rel="sponsored noopener noreferrer" className="app-button-primary w-full flex gap-3 items-center justify-center">{link.label}<ExternalLink size={17}/></a>:<p className="text-sm text-slate-400 text-center">Enlace no disponible</p>}<p className="text-[11px] text-slate-400 text-center mt-2">Enlace de afiliado · precio y disponibilidad en Amazon</p></div></footer>
 </div>,document.body);
};

export const ProductsView:React.FC=()=>{
 const [initialBrowse]=useState(()=>viewMemory.readCatalog());
 const [products,setProducts]=useState<Product[]>([]),[loadState,setLoadState]=useState<'loading'|'ready'|'error'>('loading');
 const [saved,setSaved]=useState(readSaved),[saving,setSaving]=useState(false),[message,setMessage]=useState('');
 const [page,setPage]=useState<DiscoverPage|null>(()=>Object.hasOwn(window.history.state??{},'discoverSection')?historyPage(window.history.state):initialBrowse.page);
 const section:CatalogSection=page==='toys'||page==='books'?page:'products';
 const appearance=CATALOG_APPEARANCE[page??'products'],SectionIcon=appearance.Icon;
 const [category,setCategory]=useState(initialBrowse.category),[query,setQuery]=useState(initialBrowse.query),[onlySaved,setOnlySaved]=useState(initialBrowse.onlySaved),[limit,setLimit]=useState(initialBrowse.limit),[sort,setSort]=useState(initialBrowse.sort);
 const [selectedId,setSelectedId]=useState<number|null>(()=>Number.isSafeInteger(window.history.state?.productId)?window.history.state.productId:null);
 const scrollRoot=useRememberedScroll<HTMLDivElement>(JSON.stringify(['discover',page,category,query,onlySaved,sort]),page===null||page==='registry'||loadState==='ready');
 useEffect(()=>{
  const state=window.history.state;
  if(page&&state?.tab==='discover'&&!Object.hasOwn(state,'discoverSection')){
   window.history.replaceState({...state,discoverSection:null,productId:null},'');
   window.history.pushState({...state,discoverSection:page,productId:null},'');
  }
 },[]);
 useEffect(()=>{viewMemory.saveCatalog({page,category,query,onlySaved,limit,sort});},[page,category,query,onlySaved,limit,sort]);
 useEffect(()=>{let active=true;void import('../data/products/es.json').then(module=>{if(active){setProducts(module.default as Product[]);setLoadState('ready');}}).catch(()=>{if(active)setLoadState('error');});return()=>{active=false;};},[]);
 useEffect(()=>{const pop=(event:PopStateEvent)=>{setSelectedId(Number.isSafeInteger(event.state?.productId)?event.state.productId:null);setPage(historyPage(event.state));};window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop);},[]);
 const filterKey=JSON.stringify([section,category,query,onlySaved]),previousFilter=useRef(filterKey);
 useEffect(()=>{if(previousFilter.current!==filterKey){previousFilter.current=filterKey;setLimit(12);}},[filterKey]);
 const filtered=useMemo(()=>{const found=filterProducts(products,{query,category,onlySaved,saved:saved.ids,section});return sort==='name'?[...found].sort((a,b)=>a.name.localeCompare(b.name,'es')):found;},[products,query,category,onlySaved,saved.ids,sort,section]);
 const selected=products.find(product=>product.id===selectedId);
 const toggleSaved=async(id:number)=>{
  if(saved.error||saving)return;setSaving(true);setMessage('');
  const next=saved.ids.includes(id)?saved.ids.filter(value=>value!==id):[...saved.ids,id];
  try{NativeStorage.setItem(PRODUCT_FAVORITES_KEY,JSON.stringify(next));await NativeStorage.flush();setSaved({ids:next,error:''});setMessage(next.includes(id)?'Producto guardado en este dispositivo.':'Producto retirado de tus guardados.');}catch{setMessage('No se pudo confirmar el guardado. Vuelve a intentarlo.');}finally{setSaving(false);}
 };
 const open=(product:Product)=>{window.history.pushState({...window.history.state,tab:'discover',productId:product.id},'');setSelectedId(product.id);};
 const close=()=>{if(window.history.state?.productId)window.history.back();else setSelectedId(null);};
 const choose=(id:DiscoverPage)=>{window.history.pushState({...window.history.state,tab:'discover',discoverSection:id,productId:null},'');setPage(id);setCategory('all');setQuery('');setOnlySaved(false);setMessage('');};
 const menu=()=>{if(historyPage(window.history.state))window.history.back();else setPage(null);};
 return <>
  <div ref={scrollRoot} inert={!!selected} className="flex-1 min-h-0 px-4 pt-5 pb-12 space-y-4">
   {page===null?<>
    <header className="flex items-center gap-3 py-1"><span className="grid place-items-center w-12 h-12 shrink-0 rounded-2xl border border-teal-400/10 bg-gradient-to-br from-teal-500/20 to-emerald-500/20 text-teal-300"><BookOpen aria-hidden="true" size={24}/></span><div><h2 className="text-2xl font-semibold text-orange-50">Descubrir</h2><p className="text-xs text-slate-400 mt-1">Ideas para acompañar vuestra historia</p></div></header>
    <nav aria-label="Menú de Descubrir" className="flex flex-col gap-4">
     {Object.entries(CATALOG_SECTIONS).map(([id,item])=>{
      const style=CATALOG_APPEARANCE[id as CatalogSection],Icon=style.Icon;
      return <button type="button" key={id} onClick={()=>choose(id as CatalogSection)} className={'group relative min-h-40 w-full overflow-hidden rounded-[2rem] border bg-slate-800/50 p-5 text-left transition-colors active:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-100 '+style.card}>
       <span aria-hidden="true" className={'pointer-events-none absolute inset-y-0 right-0 w-2/3 bg-gradient-to-l to-transparent '+style.wash}/>
       <Icon aria-hidden="true" size={148} strokeWidth={1.25} fill={id==='products'?'currentColor':'none'} className={'pointer-events-none absolute -bottom-7 -right-5 opacity-[.12] '+style.watermark}/>
       <span className="relative flex items-start justify-between gap-3"><span className={'grid place-items-center w-12 h-12 rounded-xl '+style.icon}><Icon aria-hidden="true" size={24} fill={id==='products'?'currentColor':'none'}/></span><ChevronRight aria-hidden="true" size={20} className={'mt-2 '+style.accent}/></span>
       <span className="relative block mt-4"><span className="block text-xl font-semibold text-orange-50 mb-1">{item.title}</span><span className="block text-sm text-slate-300 leading-relaxed max-w-[270px]">{item.description}</span></span>
      </button>;
     })}
     <button type="button" onClick={()=>choose('registry')} className="group relative w-full overflow-hidden rounded-[2rem] border border-orange-400/15 hover:border-orange-400/40 bg-slate-800/50 p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-100">
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-2/3 bg-gradient-to-l from-orange-500/15 to-transparent"/>
      <span className="relative flex items-center gap-4"><span className="grid place-items-center w-12 h-12 shrink-0 rounded-xl bg-orange-500/20 text-orange-300"><Gift aria-hidden="true" size={24}/></span><span className="flex-1 min-w-0"><span className="block text-lg font-semibold text-orange-50 mb-1">Lista de nacimiento</span><span className="block text-xs text-slate-300 leading-relaxed">Prepara lo que necesitáis y compártelo con los vuestros.</span></span><ChevronRight aria-hidden="true" size={20} className="shrink-0 text-orange-300"/></span>
     </button>
    </nav>
   </>:<>
    <header className="sticky top-0 z-20 -mx-4 border-b border-white/5 bg-slate-950/95 px-4 pb-4 backdrop-blur-xl">
     <button type="button" onClick={menu} className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-300"><ArrowLeft aria-hidden="true" size={20}/>Volver al menú</button>
     <div className="flex items-center justify-between gap-3 pt-1"><div className="flex min-w-0 items-center gap-3"><span className={'grid place-items-center w-10 h-10 shrink-0 rounded-xl '+appearance.icon}><SectionIcon aria-hidden="true" size={21}/></span><h2 className="text-xl font-semibold text-orange-50">{page==='registry'?'Lista de nacimiento':CATALOG_SECTIONS[section].title}</h2></div>{page!=='registry'&&<button type="button" aria-pressed={onlySaved} onClick={()=>{setOnlySaved(value=>!value);setCategory('all');setQuery('');}} className={'shrink-0 min-h-11 px-3 rounded-full border border-white/10 flex items-center gap-2 text-xs '+appearance.accent}><Heart aria-hidden="true" size={15} fill={onlySaved?'currentColor':'none'}/>Guardados</button>}</div>
    </header>
    {page==='registry'?<RegistryInfo/>:<>
   <section className="scroll-mt-4 space-y-3"><div className="flex items-center gap-3 justify-between"><p className="text-xs text-slate-400">{onlySaved?'Tus guardados':'Enlaces de afiliado de Amazon'}</p><span className="text-xs text-slate-400 tabular-nums">{loadState==='ready'?filtered.length+' '+(filtered.length===1?'artículo':'artículos'):''}</span></div>

    <label className="block"><span className="sr-only">Buscar productos</span><div className="relative"><Search size={18} className="absolute left-3 top-3.5 text-slate-500"/><input type="search" aria-label="Buscar productos" placeholder={section==='books'?'Busca un libro':section==='toys'?'Busca un juguete':'Busca un producto'} value={query} onChange={e=>setQuery(e.target.value)} className="app-input !pl-10"/></div></label>
    {section==='products'&&<div className="flex gap-2 overflow-x-auto pb-1 min-w-0 [scrollbar-width:none]" aria-label="Categorías de productos">{Object.entries(PRODUCT_CATEGORIES).filter(([id])=>id==='all'||products.some(product=>inCatalogSection(product,section)&&product.category===id)).map(([id,title])=><button type="button" key={id} aria-pressed={category===id} onClick={()=>setCategory(id)} className={'shrink-0 px-4 py-2.5 text-xs rounded-full border '+(category===id?'bg-teal-500/15 text-teal-200 border-teal-400/40':'border-white/10 text-slate-300 bg-slate-900')}>{title}</button>)}</div>}
    <div className="flex justify-between gap-3 items-center"><label className="text-xs text-slate-400">Orden<select aria-label="Orden de productos" value={sort} onChange={e=>setSort(e.target.value==='name'?'name':'selection')} className="bg-slate-900 rounded-xl border border-white/10 px-2 py-2 ml-2 text-slate-200"><option value="selection">Selección editorial</option><option value="name">Nombre A–Z</option></select></label>{(onlySaved||query||category!=='all')&&<button type="button" onClick={()=>{setCategory('all');setOnlySaved(false);setQuery('');}} className="text-xs text-orange-100 py-2">Ver todo</button>}</div>
    {saved.error&&<p role="alert" className="text-sm text-amber-100">{saved.error}</p>}{message&&<p role="status" className="text-sm text-orange-100">{message}</p>}
    {loadState==='loading'?<p role="status" className="py-8 text-slate-400 text-sm">Preparando las ideas…</p>:loadState==='error'?<p role="alert" className="text-sm text-slate-300">No se pudo abrir el catálogo. Vuelve a entrar en Descubrir.</p>:filtered.length?<div className="flex flex-col gap-3">{filtered.slice(0,limit).map(product=><ProductCard key={product.id} product={product} saved={saved.ids.includes(product.id)} disabled={!!saved.error||saving} onSave={()=>void toggleSaved(product.id)} onOpen={()=>open(product)}/>)}</div>:<div className="text-center rounded-3xl border border-dashed border-slate-700 p-7 space-y-3"><Heart size={28} strokeWidth={1.2} className="mx-auto text-orange-100/60"/><p className="text-sm text-slate-300">{onlySaved?'No tienes guardados en esta sección. Pulsa el corazón de un artículo para encontrarlo aquí.':'No hay ideas con esos filtros. Prueba otra palabra o categoría.'}</p><button type="button" onClick={()=>{setCategory('all');setOnlySaved(false);setQuery('');}} className="app-button-secondary text-xs">Explorar catálogo</button></div>}
    {limit<filtered.length&&<button type="button" onClick={()=>setLimit(value=>value+12)} className="app-button-secondary w-full">Ver más · quedan {filtered.length-limit}</button>}
   </section>
    </>}
   </>}
   <p className="text-xs text-slate-400 leading-relaxed">{AFFILIATE_DISCLOSURE}</p>
   <details className="text-sm border-t border-white/10 pt-4"><summary className="text-slate-300 cursor-pointer py-2">Cómo está preparado este catálogo</summary><p className="text-xs text-slate-400 leading-relaxed mt-3">Es una selección editorial de ideas para comparar, sin orden aleatorio ni puntuaciones de calidad. No hemos probado los artículos ni verificado sus certificaciones. No son recomendaciones sanitarias. Revisa el modelo concreto y sus advertencias.</p><p className="text-xs text-slate-400 leading-relaxed mt-3">Los enlaces abren búsquedas para ofrecer alternativas si un modelo ya no aparece. Guardados se conserva en este dispositivo. Consultar el catálogo no envía el perfil del bebé a Amazon; al abrir un enlace se aplican las condiciones del sitio externo.</p></details>
  </div>
  {selected&&<ProductDetail key={selected.id} product={selected} saved={saved.ids.includes(selected.id)} disabled={saving||!!saved.error} onSave={()=>void toggleSaved(selected.id)} onClose={close}/>}
 </>;
};
