import React, { useMemo, useRef, useState } from 'react';
import { X, Download, ChevronDown, Image as ImageIcon } from 'lucide-react';
import { useBaby } from '../services/BabyContext';
import { useLanguage } from '../services/LanguageContext';
import { useToolData } from '../services/hooks/useToolData';
import { GrowthLog } from './tools/types';
import { useSoundHistory } from '../services/hooks/useSoundHistory';
import { keepsakeSvg } from '../services/keepsake';
import { canvasBytes, imagePdf, prepareKeepsakePhoto, svgToCanvas } from '../services/keepsakeExport';
import { postcardSvg } from '../services/keepsakePostcard';
import { babyZodiac, KEEPSAKE_PHRASES } from '../services/keepsakeDetails';
import { saveFile } from '../services/fileExport';
import { syncNativeHistory } from '../services/nativeAudio';

export const KeepsakeModal: React.FC<{ onClose: () => void; onCreateProfile: () => void }> = ({ onClose, onCreateProfile }) => {
    React.useEffect(()=>{void syncNativeHistory().catch(()=>{});},[]);
    const { babies, activeBabyId } = useBaby();
    const { t } = useLanguage();
    const [babyId, setBabyId] = useState(activeBabyId ?? '');
    const [period, setPeriod] = useState('30');
    const [showName, setShowName] = useState(true);
    const [showGrowth, setShowGrowth] = useState(true);
    const [design, setDesign] = useState<'postcard' | 'complete'>('postcard');
    const [layout, setLayout] = useState<'post' | 'story'>('post');
    const [showZodiac, setShowZodiac] = useState(true);
    const [showBirthDate, setShowBirthDate] = useState(false);
    const [showListening, setShowListening] = useState(true);
    const [dedication, setDedication] = useState<string>(KEEPSAKE_PHRASES[0].text);
    const [photo, setPhoto] = useState('');
    const [photoPosition, setPhotoPosition] = useState(50);
    const [photoBusy, setPhotoBusy] = useState(false);
    const photoRequest = useRef(0);
    const dedicationInput = useRef<HTMLTextAreaElement>(null);
    const [busy, setBusy] = useState(false);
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
    const choosePhoto = async (file?: File) => {
        if (!file) return;
        const request = ++photoRequest.current;
        setPhotoBusy(true); setMessage('');
        try {
            const prepared = await prepareKeepsakePhoto(file);
            if (request === photoRequest.current) { setPhoto(prepared); setPhotoPosition(50); }
        } catch (error) { if(request===photoRequest.current)setMessage(error instanceof Error ? error.message : 'No se ha podido preparar la foto.'); }
        finally { if(request===photoRequest.current)setPhotoBusy(false); }
    };
    const clearPhoto = () => { ++photoRequest.current; setPhoto(''); setPhotoBusy(false); };
    const exportCard = async (format: 'pdf' | 'png') => {
        if (!baby) return;
        setBusy(true); setMessage('');
        try {
            const canvas = await svgToCanvas(svg);
            let data: Uint8Array;
            if (format === 'pdf') data = imagePdf(await canvasBytes(canvas,'image/jpeg'),canvas.width,canvas.height);
            else {
                const social = document.createElement('canvas'); social.width=1080; social.height=Math.round(1080*canvas.height/canvas.width);
                social.getContext('2d')!.drawImage(canvas,0,0,social.width,social.height);
                data = await canvasBytes(social);
            }
            const result = await saveFile(`nanapp-${design === 'complete' ? 'recuerdo' : layout === 'story' ? 'historia' : 'postal'}-${new Date(now).toISOString().slice(0,10)}.${format}`,format === 'pdf' ? 'application/pdf' : 'image/png',data);
            setMessage(result.cancelled ? 'Guardado cancelado.' : 'Recuerdo exportado. Puedes guardarlo o compartirlo desde la aplicación que elijas.');
        } catch { setMessage('No se ha podido exportar. Vuelve a intentarlo.'); }
        finally { setBusy(false); }
    };
    return <div role="dialog" aria-modal="true" aria-label="Tu recuerdo de Nanapp" className="fixed inset-0 z-[110] bg-slate-950 flex flex-col">
        <div className="flex justify-between items-center p-4 pt-[max(1rem,env(safe-area-inset-top))] border-b border-slate-800">
            <div><h2 className="text-lg font-bold text-orange-50">Un recuerdo para siempre</h2><p className="text-xs text-slate-400">Sus nanas. Vuestra historia.</p></div>
            <button autoFocus type="button" aria-label="Cerrar recuerdo" onClick={onClose} className="p-3 text-white"><X size={22}/></button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-5">
            {!baby ? <div className="text-center p-6 space-y-4 text-slate-300"><p>Crea un perfil para empezar a guardar sus nanas.</p>
                <button onClick={onCreateProfile} className="p-3 rounded-xl bg-indigo-600 text-white">Crear perfil</button></div> : <div className="max-w-xl mx-auto space-y-5">
                <fieldset disabled={busy}><legend className="text-xs text-slate-300 mb-2">Qué quieres guardar</legend>
                    <div className="grid grid-cols-2 gap-3">{([['postcard','Postal emotiva'],['complete','Recuerdo con estadísticas']] as const).map(([value,label])=><button type="button" key={value} aria-pressed={design===value} onClick={()=>setDesign(value)} className={`p-3 rounded-xl text-sm border transition-colors ${design===value?'bg-orange-100 text-slate-950 border-orange-100':'border-slate-600 text-slate-200'}`}>{label}</button>)}</div>
                </fieldset>
                {unavailable && <p role="alert" className="text-amber-200 text-sm">No se ha podido leer el historial de nanas. Los datos se conservan; la exportación está desactivada.</p>}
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
                    <label className="block text-xs text-slate-300">Formato de imagen<select value={layout} onChange={event=>setLayout(event.target.value as 'post'|'story')} className="w-full mt-2 p-3 rounded-xl bg-slate-800 text-white"><option value="post">Publicación · 1080 × 1350</option><option value="story">Historia · 1080 × 1920</option></select></label>
                    <div className="rounded-xl border border-slate-700 p-4 space-y-3">
                        <label className="block text-sm text-orange-50">Una foto suya, si te apetece<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || photoBusy} onChange={event=>{void choosePhoto(event.target.files?.[0]); event.target.value='';}} className="block w-full mt-3 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-700 file:p-3 file:text-white"/></label>
                        <p className="text-xs text-slate-400">Solo se usa para esta postal. No se sube a internet ni se guarda en el perfil. Sin foto, la luna será la protagonista.</p>
                        {photoBusy && <p role="status" className="text-xs text-orange-100">Preparando la foto…</p>}
                        {photo && <div className="flex items-center gap-3"><label className="flex-1 text-xs text-slate-300">Encuadre<select value={photoPosition} onChange={event=>setPhotoPosition(Number(event.target.value))} className="w-full mt-2 p-2 rounded-lg bg-slate-800 text-white"><option value={0}>Parte superior</option><option value={50}>Centrado</option><option value={100}>Parte inferior</option></select></label><button type="button" onClick={clearPhoto} className="text-sm text-orange-100 underline p-2">Quitar foto</button></div>}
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
                {design==='postcard' && showZodiac && <p className="text-xs text-slate-400">{babyZodiac(baby.birthDate)?.name} según su fecha de nacimiento. Un detalle del horóscopo con un deseo bonito para su vida; usa fechas tradicionales aproximadas.</p>}
                <label className="block text-xs text-slate-300">Una frase para guardar<select value={!dedication ? 'none' : KEEPSAKE_PHRASES.find(phrase=>phrase.text===dedication)?.id ?? 'custom'} onChange={event=>{const phrase=KEEPSAKE_PHRASES.find(phrase=>phrase.id===event.target.value);if(phrase)setDedication(phrase.text);else if(event.target.value==='none')setDedication('');else dedicationInput.current?.focus();}} className="w-full mt-2 p-3 rounded-xl bg-slate-800 text-white">{KEEPSAKE_PHRASES.map(phrase=><option key={phrase.id} value={phrase.id}>{phrase.label}</option>)}<option value="custom">Mi propia dedicatoria</option><option value="none">Sin frase</option></select></label>
                <label className="block text-xs text-slate-300">Tu dedicatoria<textarea ref={dedicationInput} rows={3} value={dedication} maxLength={120} onChange={event=>setDedication(event.target.value)} className="w-full mt-2 p-3 rounded-xl bg-slate-800 text-white"/><span className="block text-right text-slate-400">{dedication.length}/120</span></label>
                <p className="text-xs text-slate-400">El sonido favorito es el más escuchado según los registros de este bebé. Android guarda el avance de escucha y lo actualiza al pausar, parar o cambiar de nana. Los totales antiguos del dispositivo no se atribuyen a ningún bebé.</p>
                <p className="text-xs text-slate-400">Revisa lo que quieres compartir.{design==='complete' ? ' Las curvas de peso son referencias OMS de 0 a 5 años; no se muestran si falta la referencia correspondiente. El recuerdo no es una valoración médica.' : ' La imagen se guarda lista para compartir cuando tú quieras.'}</p>
                    </fieldset>
                </details>
            </div>}
        </div>
        {baby && <div className="shrink-0 border-t border-slate-800 bg-slate-950 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="max-w-xl mx-auto space-y-3">
                <div className="grid grid-cols-2 gap-3">
                    <button disabled={busy || photoBusy || unavailable} onClick={()=>void exportCard('pdf')} className="p-3 border border-slate-600 text-orange-50 font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-40"><Download size={18}/>Guardar PDF</button>
                    <button disabled={busy || photoBusy || unavailable} onClick={()=>void exportCard('png')} className="p-3 bg-orange-100 text-slate-950 font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-40"><ImageIcon size={18}/>Guardar imagen</button>
                </div>
                {busy && <p role="status" className="text-xs text-orange-100">Preparando tu recuerdo…</p>}
                {message && <p role="status" className="text-xs text-slate-200">{message}</p>}
            </div>
        </div>}
    </div>;
};
