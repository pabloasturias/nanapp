import React from 'react';
import { BookOpen, ExternalLink } from 'lucide-react';
import { CARE_GUIDES } from '../../services/careGuides';

export const CareGuide: React.FC<{ id: string; onClose: () => void;embedded?:boolean }> = ({ id,embedded }) => {
    const guide = CARE_GUIDES[id];
    if (!guide) return null;
    return <article className={embedded?'p-4 text-slate-300':'h-full overflow-y-auto bg-slate-950 px-5 pt-6 pb-32 text-slate-300'}>
        {guide.emergency && <aside className="rounded-2xl border border-rose-300/30 bg-rose-300/10 p-4 mb-5 text-sm text-rose-100"><strong>Emergencia en España o la UE: 112.</strong> Fuera de la UE, utiliza el número local. Sigue las indicaciones del servicio de emergencias.</aside>}
        <p className="text-base leading-relaxed text-orange-50 mb-6">{guide.intro}</p>
        <p className="text-xs text-slate-400 border-l-2 border-orange-100/30 pl-3 mb-6">Información general. No es una evaluación médica ni sustituye instrucciones profesionales. No retrases una consulta por lo que leas aquí.</p>
        <div className="space-y-4">{guide.sections.map(section => <section key={section.title} className="rounded-3xl border border-white/10 bg-slate-900 p-5"><h3 className="text-base font-semibold text-orange-50 mb-2">{section.title}</h3><p className="text-sm leading-relaxed">{section.text}</p></section>)}</div>
        <section className="mt-8 space-y-4"><h3 className="flex items-center gap-2 text-sm font-semibold text-orange-100"><BookOpen size={17}/>Fuentes y revisión del contenido</h3><p className="text-xs text-slate-400 leading-relaxed">Revisión documental: 1 de noviembre de 2026. Contenido informativo contrastado con las fuentes enlazadas; no validado clínicamente por un pediatra. Disponible para leer sin conexión; los enlaces necesitan internet.</p>{guide.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="flex gap-3 items-start text-sm text-orange-100 underline underline-offset-4 py-2">{source.title}<ExternalLink className="shrink-0 mt-1" size={14}/></a>)}</section>
    </article>;
};
