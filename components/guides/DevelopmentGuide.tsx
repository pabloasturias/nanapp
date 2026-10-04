import React, { useState } from 'react';
import { Sparkles, Brain, Dumbbell, ChevronDown, ChevronUp, Zap } from 'lucide-react';
import { useLanguage } from '../../services/LanguageContext';

export const DevelopmentGuide: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { t } = useLanguage();
    const [openSection, setOpenSection] = useState<string | null>('motor');

    const toggle = (id: string) => setOpenSection(openSection === id ? null : id);

    return (
        <div className="flex flex-col h-full bg-slate-950 overflow-y-auto pb-32">
            <div className="text-center space-y-4 pt-10 px-6">
                <div className="relative w-20 h-20 mx-auto">
                    <div className="absolute inset-0 bg-yellow-500/20 rounded-full blur-xl animate-pulse"></div>
                    <div className="relative w-full h-full bg-slate-900 rounded-full flex items-center justify-center border border-slate-700 shadow-2xl">
                        <Sparkles size={40} className="text-yellow-400" />
                    </div>
                </div>
                <div>
                    <h2 className="text-xl font-bold text-white font-['Quicksand'] tracking-tight">{t('guide_dev_title' as any)}</h2>
                    <p className="text-xs font-bold text-yellow-400 uppercase tracking-widest mt-1">{t('guide_dev_subtitle' as any)}</p>
                </div>
                <p className="text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
                    {t('dev_intro' as any)}
                </p>
            </div>

            <div className="p-6 space-y-6 mt-4">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                    <button onClick={() => toggle('motor')} className="w-full p-5 flex items-center justify-between hover:bg-slate-800/80 transition-colors">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-yellow-500/10 rounded-lg text-yellow-400">
                                <Dumbbell size={20} />
                            </div>
                            <h3 className="font-bold text-slate-200">{t('dev_motor_title' as any)}</h3>
                        </div>
                        {openSection === 'motor' ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
                    </button>
                    {openSection === 'motor' && (
                        <div className="p-5 pt-0 border-t border-slate-800/50 mt-2 space-y-4">
                            {[
                                { t: t('dev_motor_1_t' as any), d: t('dev_motor_1_d' as any) },
                                { t: t('dev_motor_2_t' as any), d: t('dev_motor_2_d' as any) },
                                { t: t('dev_motor_3_t' as any), d: t('dev_motor_3_d' as any) }
                            ].map((item, i) => (
                                <div key={i} className="bg-slate-950 p-4 rounded-xl border border-white/5">
                                    <h4 className="text-xs font-bold text-yellow-400 mb-1">{item.t}</h4>
                                    <p className="text-[11px] text-slate-400 leading-relaxed">{item.d}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                    <button onClick={() => toggle('cognitive')} className="w-full p-5 flex items-center justify-between hover:bg-slate-800/80 transition-colors">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                                <Brain size={20} />
                            </div>
                            <h3 className="font-bold text-slate-200">{t('dev_cog_title' as any)}</h3>
                        </div>
                        {openSection === 'cognitive' ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
                    </button>
                    {openSection === 'cognitive' && (
                        <div className="p-5 pt-0 border-t border-slate-800/50 mt-2 space-y-4">
                            <p className="text-xs text-slate-400 italic mb-2">{t('dev_cog_desc' as any)}</p>
                            <div className="grid grid-cols-1 gap-2">
                                {[t('dev_cog_1' as any), t('dev_cog_2' as any), t('dev_cog_3' as any)].map((tip, i) => (
                                    <div key={i} className="flex items-center gap-3 bg-slate-950 p-3 rounded-xl border border-white/5">
                                        <div className="w-1.5 h-1.5 bg-blue-400 rounded-full shrink-0" />
                                        <span className="text-[11px] text-slate-300">{tip}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="bg-gradient-to-br from-yellow-900/40 to-slate-900 border border-yellow-500/30 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-yellow-400 mb-2 flex items-center gap-2">
                        <Zap size={20} />
                        {t('dev_alert_title' as any)}
                    </h3>
                    <p className="text-xs text-yellow-100/70 leading-relaxed">
                        {t('dev_alert_desc' as any)}
                    </p>
                </div>
            </div>
        </div>
    );
};
