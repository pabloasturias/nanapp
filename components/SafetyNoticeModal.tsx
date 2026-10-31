import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck, X } from 'lucide-react';
import { SAFETY_COPY, SOUND_SOURCES } from '../services/safetyNotice';

interface Props { firstUse?: boolean; onClose?: () => void; onAcknowledge?: () => Promise<void> }
export const SafetyNoticeModal: React.FC<Props> = ({ firstUse = false, onClose, onAcknowledge }) => {
    const [read, setRead] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const dialog = useRef<HTMLDivElement>(null);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        dialog.current?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') { event.preventDefault(); if (!firstUse) closeRef.current?.(); }
            if (event.key !== 'Tab') return;
            const targets = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), a[href]') ?? []);
            const first = targets[0], last = targets.at(-1);
            if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last?.focus(); }
            else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog.current)) { event.preventDefault(); first?.focus(); }
        };
        document.addEventListener('keydown', onKey, true);
        return () => { document.removeEventListener('keydown', onKey, true); previous?.focus(); };
    }, [firstUse]);
    const confirm = async () => {
        if (!read || saving || !onAcknowledge) return;
        setSaving(true); setError('');
        try { await onAcknowledge(); }
        catch { setError('No se pudo guardar el aviso. El audio sigue detenido. Vuelve a intentarlo.'); setSaving(false); }
    };
    return createPortal(<div className="readable-surface safe-modal fixed inset-0 z-[250] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4">
        <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="safety-title" aria-describedby="safety-purpose" className="w-full max-w-lg max-h-full min-h-0 flex flex-col rounded-[28px] bg-slate-900 border border-orange-100/15 shadow-2xl outline-none">
            <div className="p-5 border-b border-white/10 flex gap-3 items-center shrink-0">
                <ShieldCheck className="text-orange-100 shrink-0" size={25}/>
                <div className="flex-1"><p className="text-[10px] uppercase tracking-widest text-orange-100/60">{firstUse ? 'Antes de empezar' : 'Siempre a mano'}</p><h2 id="safety-title" className="text-xl text-orange-50 font-medium">Sonidos con cuidado</h2></div>
                {!firstUse && <button type="button" aria-label="Cerrar aviso de uso" onClick={onClose} className="p-3 text-slate-300"><X size={20}/></button>}
            </div>
            <div className="overflow-y-auto min-h-0 p-5 space-y-5 text-sm leading-relaxed text-slate-300">
                <p id="safety-purpose">{SAFETY_COPY.purpose}</p>
                {[
                    ['Cuida sus oídos', SAFETY_COPY.volume], ['Lejos de su cabecita', SAFETY_COPY.placement],
                    ['Un rato, con supervisión', SAFETY_COPY.duration], ['Tu responsabilidad como persona adulta', SAFETY_COPY.supervision],
                    ['Información general', SAFETY_COPY.medical], ['Responsabilidad y derechos', SAFETY_COPY.liability],
                ].map(([title, text]) => <section key={title}><h3 className="font-semibold text-orange-50 mb-1">{title}</h3><p>{text}</p></section>)}
                <div className="pt-3 border-t border-white/10 text-xs space-y-3"><p className="text-slate-400">Fuentes consultadas · 31 octubre 2026. Su consulta no implica que estas entidades avalen Nanapp.</p>{SOUND_SOURCES.map(source => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="block text-orange-100 underline underline-offset-4">{source.title}</a>)}</div>
                {firstUse && <label className="flex items-start gap-3 rounded-2xl border border-orange-100/20 p-4 text-orange-50 cursor-pointer"><input type="checkbox" checked={read} onChange={event => setRead(event.target.checked)} className="mt-1 w-5 h-5 shrink-0 accent-orange-200"/><span>He leído las indicaciones de uso y supervisión. Esta confirmación no supone renunciar a mis derechos.</span></label>}
                {error && <p role="alert" className="text-amber-200">{error}</p>}
            </div>
            {firstUse && <div className="p-4 border-t border-white/10 shrink-0"><button type="button" disabled={!read || saving} onClick={() => void confirm()} className="w-full min-h-12 rounded-2xl bg-orange-100 text-slate-950 font-semibold disabled:opacity-40">{saving ? 'Guardando…' : 'Entendido, continuar'}</button><p className="text-[10px] text-slate-400 text-center mt-2">Puedes volver a leerlo en Uso y cuidados y en Ajustes.</p></div>}
        </div>
    </div>, document.body);
};
