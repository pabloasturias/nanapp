import React, { useMemo, useState } from 'react';
import { X, Download, Image as ImageIcon } from 'lucide-react';
import { useBaby } from '../services/BabyContext';
import { useLanguage } from '../services/LanguageContext';
import { useToolData } from '../services/hooks/useToolData';
import { GrowthLog } from './tools/types';
import { useSoundHistory } from '../services/hooks/useSoundHistory';
import { keepsakeSvg } from '../services/keepsake';
import { canvasBytes, imagePdf, svgToCanvas } from '../services/keepsakeExport';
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
    const [dedication, setDedication] = useState('Tu nana, nuestra pequeña historia.');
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
    const svg = useMemo(() => baby ? keepsakeSvg({ baby, sessions, growth, start: start.getTime(), end: end.getTime()+1,
        showName, showGrowth, dedication, soundName: id => t(id as any) }) : '', [baby, sessions, growth, period, showName, showGrowth, dedication, now]);
    const preview = useMemo(() => svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : '', [svg]);
    const exportCard = async (format: 'pdf' | 'png') => {
        if (!baby) return;
        setBusy(true); setMessage('');
        try {
            const canvas = await svgToCanvas(svg);
            let data: Uint8Array;
            if (format === 'pdf') data = imagePdf(await canvasBytes(canvas,'image/jpeg'),canvas.width,canvas.height);
            else {
                const social = document.createElement('canvas'); social.width=1080; social.height=1350;
                social.getContext('2d')!.drawImage(canvas,0,0,1080,1350);
                data = await canvasBytes(social);
            }
            const result = await saveFile(`nanapp-recuerdo-${new Date(now).toISOString().slice(0,10)}.${format}`,format === 'pdf' ? 'application/pdf' : 'image/png',data);
            setMessage(result.cancelled ? 'Guardado cancelado.' : 'Recuerdo exportado. Puedes guardarlo o compartirlo desde la aplicación que elijas.');
        } catch { setMessage('No se ha podido exportar. Vuelve a intentarlo.'); }
        finally { setBusy(false); }
    };
    return <div role="dialog" aria-modal="true" aria-label="Tu recuerdo de Nanapp" className="fixed inset-0 z-[110] bg-slate-950 flex flex-col">
        <div className="flex justify-between items-center p-4 pt-[max(1rem,env(safe-area-inset-top))] border-b border-slate-800">
            <div><h2 className="text-lg font-bold text-orange-50">Tu recuerdo de Nanapp</h2><p className="text-xs text-slate-400">Las nanas que acompañan su historia</p></div>
            <button autoFocus type="button" aria-label="Cerrar recuerdo" onClick={onClose} className="p-3 text-white"><X size={22}/></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
            {!baby ? <div className="text-center p-6 space-y-4 text-slate-300"><p>Crea un perfil para empezar a guardar sus nanas.</p>
                <button onClick={onCreateProfile} className="p-3 rounded-xl bg-indigo-600 text-white">Crear perfil</button></div> : <div className="max-w-xl mx-auto space-y-5">
                <div className="grid grid-cols-2 gap-3">
                    <label className="text-xs text-slate-300">Bebé<select value={babyId} onChange={event=>setBabyId(event.target.value)} className="w-full mt-2 p-3 rounded-xl bg-slate-800 text-white">
                        {babies.map(baby=><option key={baby.id} value={baby.id}>{baby.name}</option>)}</select></label>
                    <label className="text-xs text-slate-300">Periodo<select value={period} onChange={event=>setPeriod(event.target.value)} className="w-full mt-2 p-3 rounded-xl bg-slate-800 text-white">
                        <option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option><option value="all">Desde su nacimiento</option></select></label>
                </div>
                <div className="flex flex-wrap gap-4 text-sm text-slate-200">
                    <label><input type="checkbox" checked={showName} onChange={event=>setShowName(event.target.checked)} className="mr-2"/>Mostrar nombre</label>
                    <label><input type="checkbox" checked={showGrowth} onChange={event=>setShowGrowth(event.target.checked)} className="mr-2"/>Incluir crecimiento</label>
                </div>
                <label className="block text-xs text-slate-300">Dedicatoria opcional<input value={dedication} maxLength={120} onChange={event=>setDedication(event.target.value)} className="w-full mt-2 p-3 rounded-xl bg-slate-800 text-white"/></label>
                <p className="text-xs text-slate-400">El sonido favorito es el más escuchado según los registros de este bebé. Android guarda el avance de escucha y lo actualiza al pausar, parar o cambiar de nana. Los totales antiguos del dispositivo no se atribuyen a ningún bebé.</p>
                {unavailable && <p role="alert" className="text-amber-200 text-sm">No se ha podido leer el historial de nanas. Los datos se conservan; la exportación está desactivada.</p>}
                <img src={preview} alt={`Vista previa del recuerdo de ${showName ? baby.name : 'tu bebé'}`} className="w-full rounded-xl shadow-xl"/>
                <p className="text-xs text-slate-400">Revisa lo que quieres compartir. Las curvas de peso son referencias OMS de 0 a 5 años; no se muestran si falta la referencia correspondiente. El recuerdo no es una valoración médica.</p>
                <div className="grid grid-cols-2 gap-3">
                    <button disabled={busy || unavailable} onClick={()=>void exportCard('pdf')} className="p-4 bg-orange-200 text-slate-950 font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-40"><Download size={18}/>Guardar PDF</button>
                    <button disabled={busy || unavailable} onClick={()=>void exportCard('png')} className="p-4 bg-indigo-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-40"><ImageIcon size={18}/>Imagen Instagram</button>
                </div>
                {busy && <p role="status" className="text-sm text-indigo-200">Preparando tu recuerdo…</p>}
                {message && <p role="status" className="text-sm text-slate-200">{message}</p>}
            </div>}
        </div>
    </div>;
};
