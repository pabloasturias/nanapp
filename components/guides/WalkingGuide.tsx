import React, { useState } from 'react';
import { Footprints, CheckCircle2, XCircle, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { useLanguage } from '../../services/LanguageContext';

export const WalkingGuide: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { t } = useLanguage();
    const [openSection, setOpenSection] = useState<string | null>('shoes');

    const toggle = (id: string) => setOpenSection(openSection === id ? null : id);

    return (
        <div className="flex flex-col h-full bg-slate-950 overflow-y-auto pb-32">
            <div className="text-center space-y-4 pt-10 px-6">
                <div className="relative w-20 h-20 mx-auto">
                    <div className="absolute inset-0 bg-emerald-500/20 rounded-full blur-xl animate-pulse"></div>
                    <div className="relative w-full h-full bg-slate-900 rounded-full flex items-center justify-center border border-slate-700 shadow-2xl">
                        <Footprints size={40} className="text-emerald-400" />
                    </div>
                </div>
                <div>
                    <h2 className="text-xl font-bold text-white font-['Quicksand'] tracking-tight">{t('guide_walk_title' as any)}</h2>
                    <p className="text-xs font-bold text-emerald-400 uppercase tracking-widest mt-1">{t('guide_walk_subtitle' as any)}</p>
                </div>
                <p className="text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
                    {t('walk_intro' as any)}
                </p>
            </div>

            <div className="p-6 space-y-6 mt-4">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                    <button onClick={() => toggle('shoes')} className="w-full p-5 flex items-center justify-between hover:bg-slate-800/80 transition-colors">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
                                <CheckCircle2 size={20} />
                            </div>
                            <h3 className="font-bold text-slate-200">{t('walk_shoes_title' as any)}</h3>
                        </div>
                        {openSection === 'shoes' ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
                    </button>
                    {openSection === 'shoes' && (
                        <div className="p-5 pt-0 border-t border-slate-800/50 mt-2 space-y-4">
                            <div className="grid grid-cols-1 gap-3">
                                {[
                                    { t: t('walk_shoes_flat' as any), d: t('walk_shoes_flat_desc' as any) },
                                    { t: t('walk_shoes_flex' as any), d: t('walk_shoes_flex_desc' as any) },
                                    { t: t('walk_shoes_wide' as any), d: t('walk_shoes_wide_desc' as any) }
                                ].map((item, i) => (
                                    <div key={i} className="flex gap-3 items-start bg-slate-950 p-3 rounded-xl border border-white/5">
                                        <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                                        <div>
                                            <span className="text-xs font-bold text-slate-200 block">{item.t}</span>
                                            <span className="text-[10px] text-slate-400">{item.d}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                    <button onClick={() => toggle('donts')} className="w-full p-5 flex items-center justify-between hover:bg-slate-800/80 transition-colors">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-red-500/10 rounded-lg text-red-400">
                                <XCircle size={20} />
                            </div>
                            <h3 className="font-bold text-slate-200">{t('walk_donts_title' as any)}</h3>
                        </div>
                        {openSection === 'donts' ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
                    </button>
                    {openSection === 'donts' && (
                        <div className="p-5 pt-0 border-t border-slate-800/50 mt-2 space-y-4">
                            <div className="bg-red-950/20 p-4 rounded-xl border border-red-500/20">
                                <h4 className="text-xs font-bold text-red-300 mb-2">{t('walk_donts_walker' as any)}</h4>
                                <p className="text-[11px] text-slate-400 leading-relaxed">{t('walk_donts_walker_desc' as any)}</p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-2xl p-5 flex items-start gap-4">
                    <Info className="text-emerald-400 shrink-0 mt-1" size={20} />
                    <div>
                        <h4 className="text-sm font-bold text-emerald-200 mb-1">{t('walk_barefoot_title' as any)}</h4>
                        <p className="text-xs text-slate-300 leading-relaxed">{t('walk_barefoot_desc' as any)}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};
