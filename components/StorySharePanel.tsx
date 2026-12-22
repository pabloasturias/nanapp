import React,{useMemo,useRef,useState} from 'react';
import { ImagePlus,Share2,Download,X } from 'lucide-react';
import type { StoryMonth } from '../services/babyStory';
import { defaultStoryEventIds,storySocialSvg,STORY_DEDICATIONS,type StorySocialLayout,type StorySocialTheme } from '../services/storySocial';
import { canvasBytes,prepareKeepsakePhoto,svgToCanvas } from '../services/keepsakeExport';
import { saveFile,shareFile } from '../services/fileExport';
import { localFileDate } from '../services/displayDates';
import { useOverlayBack } from '../services/hooks/useOverlayBack';
import { PhotoCropper } from './PhotoCropper';

export const StorySharePanel:React.FC<{name:string;month:StoryMonth;onBusyChange:(busy:boolean)=>void}>=({name,month,onBusyChange})=>{
    const [layout,setLayout]=useState<StorySocialLayout>('story'),[theme,setTheme]=useState<StorySocialTheme>('ivory');
    const [showName,setShowName]=useState(true),[showMeasurements,setShowMeasurements]=useState(false);
    const [eventIds,setEventIds]=useState(()=>defaultStoryEventIds(month));
    const [dedication,setDedication]=useState<string>(STORY_DEDICATIONS[0]),[customPhrase,setCustomPhrase]=useState(false);
    const dedicationInput=useRef<HTMLTextAreaElement>(null);
    const [photo,setPhoto]=useState(''),[photoSource,setPhotoSource]=useState(''),[cropping,setCropping]=useState(false);
    const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
    const lock=useRef(false),fileInput=useRef<HTMLInputElement>(null),mounted=useRef(true),photoRequest=useRef(0);
    React.useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;photoRequest.current++;};},[]);
    useOverlayBack(()=>{},115,busy);
    const svg=useMemo(()=>storySocialSvg({name,month,layout,theme,showName,showMeasurements,eventIds,dedication,photo}),[name,month,layout,theme,showName,showMeasurements,eventIds,dedication,photo]);
    const preview=useMemo(()=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,[svg]);
    const setWorking=(value:boolean)=>{lock.current=value;setBusy(value);onBusyChange(value);};
    const pickPhoto=async(event:React.ChangeEvent<HTMLInputElement>)=>{
        const file=event.target.files?.[0];event.target.value='';if(!file||lock.current)return;
        const revision=++photoRequest.current;setWorking(true);setMessage('Preparando la foto…');
        try{if(file.size>12*1024*1024)throw new Error('Elige una foto de menos de 12 MB.');const prepared=await prepareKeepsakePhoto(file);if(!mounted.current||revision!==photoRequest.current)return;setPhotoSource(prepared);setCropping(true);setMessage('');}
        catch(error){if(mounted.current)setMessage(error instanceof Error?error.message:'No se pudo abrir la foto.');}
        finally{if(mounted.current&&revision===photoRequest.current)setWorking(false);}
    };
    const exportImage=async(action:'share'|'save')=>{
        if(lock.current)return;setWorking(true);setMessage('Preparando vuestro recuerdo…');
        let canvas:HTMLCanvasElement|undefined;
        try{
            canvas=await svgToCanvas(svg,1080);const bytes=await canvasBytes(canvas,'image/png');
            const filename=`nanapp-su-mes-${month.index+1}-${layout==='story'?'historia':'publicacion'}-${localFileDate(Date.now())}.png`;
            if(action==='save'){const result=await saveFile(filename,'image/png',bytes);setMessage(result.cancelled?'Guardado cancelado.':'Imagen guardada. Lista para volver a estos días.');}
            else{const result=await shareFile(filename,'image/png',bytes);setMessage(result.cancelled?'Compartir cancelado.':result.shared?'Selector para compartir abierto. Elige Instagram o la aplicación que prefieras.':'Imagen descargada. Puedes añadirla a tu historia o publicación.');}
        }catch(error){setMessage(error instanceof Error?error.message:'No se pudo preparar el recuerdo. Vuelve a intentarlo.');}
        finally{if(canvas){canvas.width=0;canvas.height=0;}if(mounted.current)setWorking(false);}
    };
    const visibleEvents=month.events.filter(event=>showMeasurements||event.kind!=='growth');
    return <section className="rounded-3xl border border-orange-100/20 bg-gradient-to-br from-slate-900 to-slate-950 p-4 space-y-4" aria-label="Compartir el mes de tu bebé">
        <div><p className="text-xs uppercase tracking-widest text-orange-100/60">Vuestra historia, para compartir</p><h4 className="text-xl text-orange-50 mt-2">Un mes de ti</h4><p className="text-sm text-slate-400 mt-2 leading-relaxed">Ese instante que querrías guardar para siempre. Convierte sus momentos en una imagen con su nombre.</p></div>
        <fieldset disabled={busy} className="grid grid-cols-2 gap-2"><legend className="sr-only">Formato para compartir</legend>{([['story','Historia','9:16 · 1080 × 1920'],['post','Publicación','4:5 · 1080 × 1350']] as const).map(([value,label,size])=><button type="button" key={value} aria-pressed={layout===value} onClick={()=>setLayout(value)} className={`min-h-16 p-3 rounded-2xl text-left border ${layout===value?'bg-orange-100/10 border-orange-100/50 text-orange-50':'border-slate-700 text-slate-400'}`}><span className="block text-sm font-medium">{label}</span><span className="block text-[11px] mt-1">{size}</span></button>)}</fieldset>
        <figure><img src={preview} alt={`Vista previa de ${layout==='story'?'historia':'publicación'} de ${showName?name:'tu bebé'}`} className="w-full max-h-[66dvh] object-contain rounded-2xl"/><figcaption className="text-xs text-center text-slate-400 mt-2">Vista previa · solo los momentos que elijas</figcaption></figure>
        <details className="rounded-2xl border border-slate-700 p-4"><summary className="cursor-pointer min-h-8 text-sm text-orange-50">Hacerlo vuestro · foto, frase y momentos</summary><fieldset disabled={busy} className="space-y-4 mt-4 min-w-0">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Estilo del recuerdo">{([['ivory','Marfil'],['midnight','Cielo']] as const).map(([value,label])=><button type="button" key={value} aria-pressed={theme===value} onClick={()=>setTheme(value)} className={`app-button-secondary text-sm ${theme===value?'bg-orange-100/10':''}`}>{label}</button>)}</div>
            <div className="flex flex-wrap gap-2"><input ref={fileInput} type="file" accept="image/*" aria-label="Elegir una foto para el recuerdo mensual" onChange={event=>void pickPhoto(event)} className="sr-only"/><button type="button" onClick={()=>fileInput.current?.click()} className="app-button-secondary flex gap-2 items-center"><ImagePlus size={17}/>{photo?'Cambiar foto':'Añadir una foto'}</button>{photo&&<button type="button" onClick={()=>{setPhoto('');setPhotoSource('');}} className="app-button-secondary flex gap-2 items-center"><X size={16}/>Volver a la luna</button>}</div>
            <label className="block text-sm text-slate-300">Una frase para guardar<select className="app-input mt-2" value={customPhrase?'custom':dedication} onChange={event=>{if(event.target.value==='custom'){setCustomPhrase(true);dedicationInput.current?.focus();}else{setCustomPhrase(false);setDedication(event.target.value);}}}>{STORY_DEDICATIONS.map(text=><option key={text} value={text}>{text}</option>)}<option value="custom">Mi propia frase</option></select></label>
            <label className="block text-sm text-slate-300">Tu dedicatoria<textarea ref={dedicationInput} value={dedication} maxLength={120} onChange={event=>{setCustomPhrase(true);setDedication(event.target.value);}} rows={3} className="app-input mt-2"/></label>
            <label className="flex gap-3 items-start min-h-11 text-sm text-slate-300"><input type="checkbox" checked={showName} onChange={event=>setShowName(event.target.checked)} className="mt-1"/>Mostrar su nombre</label>
            <label className="flex gap-3 items-start min-h-11 text-sm text-slate-300"><input type="checkbox" checked={showMeasurements} onChange={event=>{const enabled=event.target.checked;setShowMeasurements(enabled);setEventIds(ids=>ids.filter(id=>month.events.some(moment=>moment.id===id&&(enabled||moment.kind!=='growth'))).slice(0,3));}} className="mt-1"/>Incluir las medidas anotadas de este mes</label>
            {visibleEvents.length>0&&<fieldset className="space-y-2"><legend className="text-sm text-slate-300 mb-2">Hasta tres momentos</legend>{visibleEvents.map(event=><label key={event.id} className="flex gap-3 items-start min-h-11 text-sm text-slate-300"><input type="checkbox" checked={eventIds.includes(event.id)} disabled={!eventIds.includes(event.id)&&eventIds.filter(id=>visibleEvents.some(event=>event.id===id)).length>=3} onChange={e=>setEventIds(ids=>e.target.checked?[...new Set([...ids.filter(id=>visibleEvents.some(event=>event.id===id)),event.id])].slice(0,3):ids.filter(id=>id!==event.id))} className="mt-1"/><span className="break-words">{event.title}</span></label>)}</fieldset>}
            <p className="text-xs text-slate-400">La foto se utiliza solo en este recuerdo. Revisa los datos que quieres compartir; los textos completos de tus anotaciones no aparecen en la imagen.</p>
        </fieldset></details>
        <div className="grid gap-2"><button type="button" disabled={busy} onClick={()=>void exportImage('share')} className="app-button-primary w-full flex justify-center gap-2 items-center"><Share2 size={18}/>{busy?'Preparando…':layout==='story'?'Compartir historia':'Compartir publicación'}</button><button type="button" disabled={busy} onClick={()=>void exportImage('save')} className="app-button-secondary w-full flex justify-center gap-2 items-center"><Download size={17}/>Guardar imagen</button></div>
        <p className="text-xs text-slate-400 text-center">Una firma discreta de Nanapp acompaña vuestro recuerdo.</p>
        {message&&<p role="status" className="text-sm text-orange-100">{message}</p>}
        {cropping&&photoSource&&<PhotoCropper source={photoSource} onClose={()=>setCropping(false)} onDone={cropped=>{setPhoto(cropped);setCropping(false);}}/>}
    </section>;
};
