import React, { useState } from 'react';
import { Heart, Activity, Shield, ChevronDown, ChevronUp, Coffee } from 'lucide-react';
import { useLanguage } from '../../services/LanguageContext';

export const PostpartumGuide: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { t } = useLanguage();
    const [openSection, setOpenSection] = useState<string | null>('physical');

    const toggle = (id: string) => setOpenSection(openSection === id ? null : id);

    return (
        <div className="flex flex-col h-full bg-slate-950 overflow-y-auto pb-32">
            <div className="text-center space-y-4 pt-10 px-6">
                <div className="relative w-20 h-20 mx-auto">
                    <div className="absolute inset-0 bg-rose-500/20 rounded-full blur-xl animate-pulse"></div>
                    <div className="relative w-full h-full bg-slate-900 rounded-full flex items-center justify-center border border-slate-700 shadow-2xl">
                        <Heart size={40} className="text-rose-400" />
                    </div>
                </div>
                <div>
                    <h2 className="text-xl font-bold text-white font-['Quicksand'] tracking-tight">{t('guide_post_title' as any)}</h2>
                    <p className="text-xs font-bold text-rose-400 uppercase tracking-widest mt-1">{t('guide_post_subtitle' as any)}</p>
                </div>
                <p className="text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
                    {t('post_intro' as any)}
                </p>
            </div>

            <div className="p-6 space-y-6 mt-4">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                    <button onClick={() => toggle('physical')} className="w-full p-5 flex items-center justify-between hover:bg-slate-800/80 transition-colors">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-rose-500/10 rounded-lg text-rose-400">
                                <Activity size={20} />
                            </div>
                            <h3 className="font-bold text-slate-200">{t('post_phys_title' as any)}</h3>
                        </div>
                        {openSection === 'physical' ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
                    </button>
                    {openSection === 'physical' && (
                        <div className="p-5 pt-0 border-t border-slate-800/50 mt-2 space-y-4">
                            <div className="bg-slate-950 p-4 rounded-xl border border-rose-900/20">
                                <h4 className="text-xs font-bold text-rose-300 mb-2">{t('post_phys_pelvic' as any)}</h4>
                                <p className="text-[11px] text-slate-400 leading-relaxed">{t('post_phys_pelvic_desc' as any)}</p>
                            </div>
                            <div className="bg-slate-950 p-4 rounded-xl border border-white/5">
                                <h4 className="text-xs font-bold text-slate-200 mb-2">{t('post_phys_rest' as any)}</h4>
                                <p className="text-[11px] text-slate-400 leading-relaxed">{t('post_phys_rest_desc' as any)}</p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                    <button onClick={() => toggle('emotional')} className="w-full p-5 flex items-center justify-between hover:bg-slate-800/80 transition-colors">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
                                <Shield size={20} />
                            </div>
                            <h3 className="font-bold text-slate-200">{t('post_emo_title' as any)}</h3>
                        </div>
                        {openSection === 'emotional' ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
                    </button>
                    {openSection === 'emotional' && (
                        <div className="p-5 pt-0 border-t border-slate-800/50 mt-2 space-y-4">
                            <p className="text-xs text-slate-400 mb-3">{t('post_emo_desc' as any)}</p>
                            <div className="bg-indigo-950/30 p-4 rounded-xl border border-indigo-500/20">
                                <h4 className="text-xs font-bold text-indigo-300 mb-1">{t('post_emo_blues' as any)}</h4>
                                <p className="text-[11px] text-slate-300">{t('post_emo_blues_desc' as any)}</p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-6 rounded-[2rem] bg-rose-900/20 border border-rose-500/20 text-center">
                    <Coffee size={24} className="text-rose-400 mx-auto mb-2" />
                    <h4 className="text-sm font-bold text-rose-200">{t('post_final_title' as any)}</h4>
                    <p className="text-xs text-rose-300/70 mt-1">{t('post_final_desc' as any)}</p>
                </div>
            </div>
        </div>
    );
};
