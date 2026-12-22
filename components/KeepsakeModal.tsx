import React, { useMemo, useRef, useState } from 'react';
import { X, Download, ChevronDown, Share2, Image as ImageIcon } from 'lucide-react';
import { useBaby } from '../services/BabyContext';
import { useLanguage } from '../services/LanguageContext';
import { useToolData } from '../services/hooks/useToolData';
import { GrowthLog } from './tools/types';
import { useSoundHistory } from '../services/hooks/useSoundHistory';
import { keepsakeSvg } from '../services/keepsake';
import { canvasBytes, imagePdf, prepareKeepsakePhoto, svgToCanvas } from '../services/keepsakeExport';
import { postcardSvg } from '../services/keepsakePostcard';
import { babyZodiac, KEEPSAKE_PHRASES } from '../services/keepsakeDetails';
import { saveFile, shareFile } from '../services/fileExport';
import { PhotoCropper } from './PhotoCropper';
import { NativeStorage } from '../services/StorageService';
import { readKeepsakeStyle } from '../services/keepsakePreferences';
import { syncNativeHistory } from '../services/nativeAudio';
import { useOverlayBack } from '../services/hooks/useOverlayBack';

export const KeepsakeModal: React.FC<{ onClose: () => void; onCreateProfile: () => void }> = ({ onClose, onCreateProfile }) => {
    React.useEffect(()=>{void syncNativeHistory().catch(()=>{});},[]);
    const { babies, activeBabyId } = useBaby();
    const { t } = useLanguage();
    const [babyId, setBabyId] = useState(activeBabyId ?? '');
    const [period, setPeriod] = useState('30');
    const [style]=useState(()=>readKeepsakeStyle(NativeStorage.getItem('nanapp_keepsake_style')));
    const [showName, setShowName] = useState(style.showName);
    const [showGrowth, setShowGrowth] = useState(style.showGrowth);
    const [design, setDesign] = useState<'postcard' | 'complete'>(style.design);
    const [layout, setLayout] = useState<'post' | 'story'>(style.layout);
    const [showZodiac, setShowZodiac] = useState(style.showZodiac);
    const [showBirthDate, setShowBirthDate] = useState(style.showBirthDate);
    const [showListening, setShowListening] = useState(style.showListening);
    const [dedication, setDedication] = useState<string>(KEEPSAKE_PHRASES[0].text);
    const [photo, setPhoto] = useState('');
    const [photoPosition, setPhotoPosition] = useState(50);
    const [photoSource,setPhotoSource]=useState('');
    const [photoEditor,setPhotoEditor]=useState(false);
    const [photoBusy, setPhotoBusy] = useState(false);
    const photoRequest = useRef(0);
    const dedicationInput = useRef<HTMLTextAreaElement>(null);
    const [busy, setBusy] = useState(false);
    const requestClose=()=>{if(!busy&&!photoBusy)onClose();};
    useOverlayBack(requestClose,110);
    const [message, setMessage] = useState('');
    const { sessions, unavailable } = useSoundHistory();
    const { logs: growth } = useToolData<GrowthLog>('growth');
    const baby = babies.find(baby => baby.id === babyId);
    const [now] = useState(Date.now);
    const end = new Date(now);
    const start = new Date(now); start.setHours(0,0,0,0);
    if (period === 'all') start.setTime(baby?.birthDate ?? now);
    else start.setDate(start.getDate() - Number(period) + 1);
    const svg = useMemo(() => {
        if (!baby) return '';
        const options = { baby, sessions, growth, start: start.getTime(), end: end.getTime()+1,
            showName, showGrowth, dedication, soundName: (id: string) => t(id as any) };
        return design === 'complete' ? keepsakeSvg(options) : postcardSvg({ ...options, layout, showZodiac, showBirthDate, showListening, photo, photoPosition });
    }, [baby, sessions, growth, period, showName, showGrowth, dedication, now, design, layout, showZodiac, showBirthDate, showListening, photo, photoPosition, t]);
    const preview = useMemo(() => svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : '', [svg]);
    React.useEffect(()=>setMessage(''),[svg]);
    React.useEffect(()=>{NativeStorage.setItem('nanapp_keepsake_style',JSON.stringify({design,layout,showName,showGrowth,showZodiac,showBirthDate,showListening}));},[design,layout,showName,showGrowth,showZodiac,showBirthDate,showListening]);
    const choosePhoto = async (file?: File) => {
        if (!file) return;
        const request = ++photoRequest.current;
        setPhotoBusy(true); setMessage('');
        try {
            const prepared = await prepareKeepsakePhoto(file);
            if (request === photoRequest.current) {setPhotoSource(prepared);setPhotoEditor(true);setPhotoPosition(50);}
        } catch (error) { if(request===photoRequest.current)setMessage(error instanceof Error ? error.message : 'No se ha podido preparar la foto.'); }
        finally { if(request===photoRequest.current)setPhotoBusy(false); }
    };
    const clearPhoto = () => { ++photoRequest.current; setPhoto('');setPhotoSource('');setPhotoEditor(false); setPhotoBusy(false); };
    const exportCard = async (format: 'pdf' | 'png',operation:'save'|'share'='save') => {
        if (!baby || busy) return;
        setBusy(true); setMessage('');
        try {
            const canvas = await svgToCanvas(svg,format==='png'?1080:2160);
            let data: Uint8Array;
            try {
                data = format==='pdf' ? imagePdf(await canvasBytes(canvas,'image/jpeg'),canvas.width,canvas.height) : await canvasBytes(canvas);
            } finally { canvas.width=0; canvas.height=0; }
            const name=`nanapp-${design === 'complete' ? 'recuerdo' : layout === 'story' ? 'historia' : 'postal'}-${new Date(now).toISOString().slice(0,10)}.${format}`;
            if(operation==='share'){const result=await shareFile(name,format==='pdf'?'application/pdf':'image/png',data);setMessage(result.cancelled?'Compartir cancelado.':result.shared?'Selector para compartir abierto.':'Imagen exportada para que puedas compartirla.');}
            else{const result=await saveFile(name,format==='pdf'?'application/pdf':'image/png',data);setMessage(result.cancelled?'Guardado cancelado.':'Recuerdo exportado. Puedes guardarlo o compartirlo desde la aplicación que elijas.');}
        } catch { setMessage('No se ha podido exportar. Vuelve a intentarlo.'); }
        finally { setBusy(false); }
    };
    return <div role="dialog" aria-modal="true" aria-label="Tu recuerdo de Nanapp" className="safe-sides fixed inset-0 z-[110] bg-slate-950 flex flex-col">
        <div className="safe-header flex justify-between items-center p-4 border-b border-slate-800">
            <div><h2 className="text-lg font-bold text-orange-50">Un recuerdo para siempre</h2><p className="text-xs text-slate-400">Sus nanas. Vuestra historia.</p></div>
            <button autoFocus type="button" aria-label="Cerrar recuerdo" disabled={busy||photoBusy} onClick={requestClose} className="p-3 text-white disabled:opacity-40"><X size={22}/></button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-5">
            {!baby ? <div className="text-center p-6 space-y-4 text-slate-300"><p>Crea un perfil para empezar a guardar sus nanas.</p>
                <button onClick={onCreateProfile} className="p-3 rounded-xl bg-indigo-600 text-white">Crear perfil</button></div> : <div className="max-w-xl mx-auto space-y-5">
                <fieldset disabled={busy}><legend className="text-xs text-slate-300 mb-2">Qué quieres guardar</legend>
                    <div className="grid grid-cols-2 gap-3">{([['postcard','Postal emotiva'],['complete','Recuerdo con estadísticas']] as const).map(([value,label])=><button type="button" key={value} aria-pressed={design===value} onClick={()=>setDesign(value)} className={`p-3 rounded-xl text-sm border transition-colors ${design===value?'bg-orange-100 text-slate-950 border-orange-100':'border-slate-600 text-slate-200'}`}>{label}</button>)}</div>
                </fieldset>
                {unavailable && <p role="alert" className="text-amber-200 text-sm">No se ha podido leer el historial de nanas. Los datos se conservan; la exportación está desactivada.</p>}
                <p className="text-sm text-orange-100/80 text-center break-words">{showName ? baby.name : 'Tu bebé'} · {period==='all'?'Desde su nacimiento':`Últimos ${period} días`}</p>
                {design==='postcard'&&<div role="group" aria-label="Formato del recuerdo" className="grid grid-cols-2 gap-2">{([['post','Publicación'],['story','Historia']] as const).map(([value,label])=><button type="button" key={value} disabled={busy||photoBusy} aria-pressed={layout===value} onClick={()=>setLayout(value)} className={`min-h-12 rounded-xl text-sm border ${layout===value?'border-orange-100/50 text-orange-50 bg-orange-100/10':'border-slate-700 text-slate-400'}`}>{label}</button>)}</div>}
                <figure className="space-y-2">
                    <img src={preview} alt={`Vista previa del recuerdo de ${showName ? baby.name : 'tu bebé'}`} className="w-full max-h-[55dvh] object-contain rounded-xl"/>
                    <figcaption className="text-center text-xs text-slate-400">{design==='complete' ? 'Su historia de nanas y crecimiento' : layout==='story' ? 'Historia · lista para Instagram' : 'Publicación · lista para Instagram'}</figcaption>
                </figure>
                <details className="group rounded-2xl border border-slate-700 bg-slate-900/60">
                    <summary className="list-none cursor-pointer flex items-center justify-between gap-3 p-4 text-orange-50"><span><span className="block text-sm font-semibold">Personalizar este recuerdo</span><span className="block text-xs text-slate-400 mt-1">{design==='postcard' ? 'Foto, frase y pequeños detalles' : 'Bebé, periodo y dedicatoria'}</span></span><ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180"/></summary>
                    <fieldset disabled={busy} className="p-4 pt-0 space-y-5 min-w-0">
                    <div className="grid grid-cols-2 gap-3">
                    <label className="text-xs text-slate-300">Bebé<select value={babyId} onChange={event=>{setBabyId(event.target.value); clearPhoto(); setMessage('');}} className="w-full mt-2 p-3 rounded-xl bg-slate-800 text-white">
                        {babies.map(baby=><option key={baby.id} value={baby.id}>{baby.name}</option>)}</select></label>
                    <label className="text-xs text-slate-300">Periodo<select value={period} onChange={event=>setPeriod(event.target.value)} className="w-full mt-2 p-3 rounded-xl bg-slate-800 text-white">
                        <option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option><option value="all">Desde su nacimiento</option></select></label>
                </div>
                {design==='postcard' && <>
                    <p className="text-xs text-slate-400">Imagen de {layout==='story'?'1080 × 1920':'1080 × 1350'} píxeles. Puedes cambiar el formato sobre la vista previa.</p>
                    <div className="rounded-xl border border-slate-700 p-4 space-y-3">
                        <label className="block text-sm text-orange-50">Una foto suya, si te apetece<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || photoBusy} onChange={event=>{void choosePhoto(event.target.files?.[0]); event.target.value='';}} className="block w-full mt-3 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-700 file:p-3 file:text-white"/></label>
                        <p className="text-xs text-slate-400">Solo se usa para esta postal. No se sube a internet ni se guarda en el perfil. Sin foto, la luna será la protagonista.</p>
                        {photoBusy && <p role="status" className="text-xs text-orange-100">Preparando la foto…</p>}
                        {photo&&<div className="flex gap-3"><button type="button" onClick={()=>setPhotoEditor(true)} className="app-button-secondary flex-1 text-sm">Reencuadrar foto</button><button type="button" onClick={clearPhoto} className="text-sm text-orange-100 underline p-2">Quitar foto</button></div>}
                    </div>
                </>}
                <div className="flex flex-wrap gap-4 text-sm text-slate-200">
                    <label><input type="checkbox" checked={showName} onChange={event=>setShowName(event.target.checked)} className="mr-2"/>Mostrar nombre</label>
                    {design==='complete' ? <label><input type="checkbox" checked={showGrowth} onChange={event=>setShowGrowth(event.target.checked)} className="mr-2"/>Incluir crecimiento</label> : <>
                        <label><input type="checkbox" checked={showBirthDate} onChange={event=>setShowBirthDate(event.target.checked)} className="mr-2"/>Fecha de nacimiento</label>
                        <label><input type="checkbox" checked={showZodiac} onChange={event=>setShowZodiac(event.target.checked)} className="mr-2"/>Signo del zodiaco</label>
                        <label><input type="checkbox" checked={showListening} onChange={event=>setShowListening(event.target.checked)} className="mr-2"/>Su nana y minutos juntos</label>
                    </>}
                </div>
                {design==='postcard' && showZodiac && <p className="text-xs text-slate-400">{babyZodiac(baby.birthDate)?.name} según su fecha de nacimiento. Un detalle decorativo del horóscopo con fechas tradicionales aproximadas. No describe su salud, personalidad ni desarrollo.</p>}
                <label className="block text-xs text-slate-300">Una frase para guardar<select value={!dedication ? 'none' : KEEPSAKE_PHRASES.find(phrase=>phrase.text===dedication)?.id ?? 'custom'} onChange={event=>{const phrase=KEEPSAKE_PHRASES.find(phrase=>phrase.id===event.target.value);if(phrase)setDedication(phrase.text);else if(event.target.value==='none')setDedication('');else dedicationInput.current?.focus();}} className="w-full mt-2 p-3 rounded-xl bg-slate-800 text-white">{KEEPSAKE_PHRASES.map(phrase=><option key={phrase.id} value={phrase.id}>{phrase.label}</option>)}<option value="custom">Mi propia dedicatoria</option><option value="none">Sin frase</option></select></label>
                <label className="block text-xs text-slate-300">Tu dedicatoria<textarea ref={dedicationInput} rows={3} value={dedication} maxLength={120} onChange={event=>setDedication(event.target.value)} className="w-full mt-2 p-3 rounded-xl bg-slate-800 text-white"/><span className="block text-right text-slate-400">{dedication.length}/120</span></label>
                <p className="text-xs text-slate-400">El sonido favorito es el más escuchado según los registros de este bebé. Android guarda el avance de escucha y lo actualiza al pausar, parar o cambiar de nana. Los totales antiguos del dispositivo no se atribuyen a ningún bebé.</p>
                <p className="text-xs text-slate-400">Revisa lo que quieres compartir.{design==='complete' ? ' Las curvas de peso son referencias OMS de 0 a 5 años; no se muestran si falta la referencia correspondiente. El recuerdo no es una valoración médica.' : ' La imagen se guarda lista para compartir cuando tú quieras.'}</p>
                    </fieldset>
                </details>
            </div>}
        </div>
        {baby && <div className="safe-footer shrink-0 border-t border-slate-800 bg-slate-950 p-4">
            <div className="max-w-xl mx-auto space-y-3">
                <div className="keepsake-export-actions grid grid-cols-3 gap-2">
                    <button aria-label="Guardar PDF" disabled={busy || photoBusy || unavailable} onClick={()=>void exportCard('pdf')} className="p-3 border border-slate-600 text-orange-50 font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-40"><Download size={17}/>PDF</button>
                    <button aria-label="Guardar imagen" disabled={busy || photoBusy || unavailable} onClick={()=>void exportCard('png')} className="p-3 bg-orange-100 text-slate-950 font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-40"><ImageIcon size={17}/>Imagen</button>
                    <button type="button" disabled={busy||photoBusy||unavailable} onClick={()=>void exportCard('png','share')} className="app-button-secondary flex items-center justify-center gap-1 text-xs"><Share2 size={16}/>Compartir</button>
                </div>
                {busy && <p role="status" className="text-xs text-orange-100">Preparando tu recuerdo…</p>}
                {message && <p role="status" className="text-xs text-slate-200">{message}</p>}
            </div>
        </div>}
        {photoEditor&&photoSource&&<PhotoCropper source={photoSource} onClose={()=>setPhotoEditor(false)} onDone={cropped=>{setPhoto(cropped);setPhotoEditor(false);}}/>}
    </div>;
};
