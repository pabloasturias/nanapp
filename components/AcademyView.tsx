import React, { useState } from 'react';
import { useLanguage } from '../services/LanguageContext';
import {
BookOpen,ShieldCheck,Baby,ChevronRight,
Sparkles,Info,Moon,HeartPulse,LifeBuoy,Carrot,Hand,
Heart,Footprints
} from 'lucide-react';
import { EndocrineFull } from './tools/EndocrineWidget';
import { CareGuide } from './guides/CareGuide';
import { EXTRA_GUIDE_TITLES } from '../services/additionalCareGuides';
import { useBaby } from '../services/BabyContext';
import { ageMonthsAt } from '../services/pediatricCare';
import { PlaybackShortcut } from '../services/PlaybackContext';
import { useRememberedScroll } from '../services/hooks/useRememberedScroll';
import { SleepGuide } from './guides/SleepGuide';
import { MentalGuide } from './guides/MentalGuide';
import { CprGuide } from './guides/CprGuide';
import { BabywearingGuide } from './guides/BabywearingGuide';
import { BlwGuide } from './guides/BlwGuide';
import { SigningGuide } from './guides/SigningGuide';
import { DevelopmentGuide } from './guides/DevelopmentGuide';
import { PostpartumGuide } from './guides/PostpartumGuide';
import { WalkingGuide } from './guides/WalkingGuide';

const GUIDE_TITLES:Record<string,string>={
    ...EXTRA_GUIDE_TITLES,endocrine_info:'tool_endocrine_info',sleep:'guide_sleep_title',mental:'guide_mental_title',
    safety:'guide_safety_title',babywear:'guide_babywear_title',blw:'guide_blw_title',
    signing:'guide_signing_title',development:'guide_dev_title',postpartum:'guide_post_title',walking:'guide_walk_title'
};

export const AcademyView: React.FC = () => {
    const scrollRoot=useRememberedScroll<HTMLDivElement>('academy');
    const { t } = useLanguage();
    const {activeBaby}=useBaby();
    const age=activeBaby?ageMonthsAt(activeBaby.birthDate,Date.now()):null;
    const recommended=age===null||activeBaby?.bornPreterm?[]:age<6?['signing','development','fever']:age<12?['development','signing','blw','oral']:['development','signing','walking','oral'];
    const [selectedGuideId,setSelectedGuideId]=useState<string|null>(()=>Object.hasOwn(GUIDE_TITLES,window.history.state?.guideId)?window.history.state.guideId:null);

    const handleOpenGuide = (id: string) => {
        if(!Object.hasOwn(GUIDE_TITLES,id))return;
        setSelectedGuideId(id);
        window.history.pushState({ tab: 'academy', guideId: id }, '');
    };

    const handleCloseGuide = () => {
        if (window.history.state?.guideId) {
            window.history.back();
        } else {
            setSelectedGuideId(null);
        }
    };

    // Handle Browser Back Button for internal guides
    React.useEffect(() => {
        const handlePopState = (event: PopStateEvent) => {
            const state = event.state;
            if (state && Object.hasOwn(GUIDE_TITLES,state.guideId)) {
                setSelectedGuideId(state.guideId);
            } else {
                setSelectedGuideId(null);
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    const renderGuideContent = (id: string) => {
        if(Object.hasOwn(EXTRA_GUIDE_TITLES,id))return <CareGuide id={id} onClose={handleCloseGuide}/>;
        switch (id) {
            case 'endocrine_info': return <EndocrineFull onClose={handleCloseGuide} />;
            case 'sleep': return <SleepGuide onClose={handleCloseGuide} />;
            case 'mental': return <MentalGuide onClose={handleCloseGuide} />;
            case 'safety': return <CprGuide onClose={handleCloseGuide} />;
            case 'babywear': return <BabywearingGuide onClose={handleCloseGuide} />;
            case 'blw': return <BlwGuide onClose={handleCloseGuide} />;
            case 'signing': return <SigningGuide onClose={handleCloseGuide} />;
            case 'development': return <DevelopmentGuide onClose={handleCloseGuide} />;
            case 'postpartum': return <PostpartumGuide onClose={handleCloseGuide} />;
            case 'walking': return <WalkingGuide onClose={handleCloseGuide} />;
            default: return (
                <div className="p-8 text-center flex flex-col items-center justify-center h-full opacity-60">
                    <p className="text-slate-400 text-lg mb-2">{t('academy_soon_title' as any)}</p>
                    <p className="text-xs text-slate-600 max-w-[200px] leading-relaxed">{t('academy_soon_desc' as any)}</p>
                </div>
            );
        }
    };

    return (
        <div ref={scrollRoot} className="premium-content flex-1 pb-8 px-1 relative animate-[fade-in_0.5s_ease-out]">
            
            {/* Guide Detail Modal */}
            {selectedGuideId && (
                <div className="safe-screen safe-sides fixed inset-0 z-[60] bg-slate-950 animate-[slide-up_0.2s_ease-out] flex flex-col">
                    <div className="safe-header relative z-50 shrink-0 p-4 flex items-center gap-4 border-b border-white/5 bg-slate-900/95">
                        <button aria-label="Volver a Academia" onClick={handleCloseGuide} className="w-11 h-11 grid place-items-center text-slate-300 hover:text-white transition-colors">
                            <ChevronRight className="rotate-180" size={24} />
                        </button>
                        <h2 className="text-lg font-bold text-white flex-1 text-center pr-8">
                            {EXTRA_GUIDE_TITLES[selectedGuideId]??t(GUIDE_TITLES[selectedGuideId])}
                        </h2>
                        <PlaybackShortcut/>
                    </div>
                    <div key={selectedGuideId} className="flex-1 min-h-0 overflow-hidden">
                        {renderGuideContent(selectedGuideId)}
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="px-4 pt-4 mb-8">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-3 bg-indigo-500/10 rounded-2xl text-indigo-400 border border-indigo-500/10">
                        <BookOpen size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-white font-['Quicksand']">{t('tab_academy')}</h2>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{t('academy_wisdom' as any)}</p>
                    </div>
                </div>
            </div>

            <div className="px-4 space-y-6">
                
                {/* Medical Disclaimer */}
                <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-4 flex items-start gap-3 shadow-inner">
                    <Info size={16} className="text-slate-500 shrink-0 mt-0.5" />
                    <p className="text-[10px] text-slate-400 leading-relaxed text-justify">
                        {t('academy_disclaimer')}
                    </p>
                </div>

                {/* Special Tools (moved from ToolsView) */}
                <div className="space-y-3">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">{t('academy_special_guides')}</h3>
                    <div 
                        role="button" tabIndex={0} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();handleOpenGuide('endocrine_info');}}} onClick={() => handleOpenGuide('endocrine_info')}
                        className="bg-slate-900 border border-emerald-500/20 rounded-[2rem] p-5 flex items-center gap-4 hover:bg-slate-800 transition-all cursor-pointer relative overflow-hidden"
                    >
                        <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-emerald-500/10 blur-2xl" />
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                            <ShieldCheck size={24} />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-sm font-bold text-white">{t('tool_endocrine_info')}</h3>
                            <p className="text-[10px] text-slate-400">{t('tool_endocrine_subtitle')}</p>
                        </div>
                        <ChevronRight size={16} className="text-slate-600" />
                    </div>
                </div>

                <section className="space-y-3"><h3 className="text-sm text-orange-100">Guías prácticas, también sin conexión</h3><p className="text-xs text-slate-400">Qué observar, qué evitar y cuándo pedir ayuda. Todas las guías están disponibles, sea cual sea su etapa.</p>{recommended.length>0&&<div className="rounded-2xl p-4 bg-orange-100/5 border border-orange-100/15"><p className="text-xs text-slate-300 mb-3">Puede acompañaros ahora · orientación por edad cronológica</p><div className="flex flex-wrap gap-2">{recommended.map(id=><button type="button" key={id} onClick={()=>handleOpenGuide(id)} className="app-button-secondary text-xs">{EXTRA_GUIDE_TITLES[id]??t(GUIDE_TITLES[id])}</button>)}</div></div>}{Object.entries(EXTRA_GUIDE_TITLES).map(([id,title])=><button type="button" key={id} onClick={()=>handleOpenGuide(id)} className="w-full text-left p-4 rounded-2xl bg-slate-900 border border-white/10 flex items-center gap-3"><BookOpen size={20} className="text-orange-100"/><span className="flex-1 text-sm text-orange-50">{title}</span><ChevronRight size={17}/></button>)}</section>
                {/* Standard Guides */}
                <div className="space-y-3">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">{t('academy_parents_library')}</h3>
                    <div className="grid grid-cols-1 gap-3">
                        {[
                            { id: 'sleep', title: 'guide_sleep_title', sub: 'guide_sleep_subtitle', color: 'from-blue-500/20 to-indigo-500/20', icon: Moon },
                            { id: 'mental', title: 'guide_mental_title', sub: 'guide_mental_subtitle', color: 'from-rose-500/20 to-pink-500/20', icon: HeartPulse },
                            { id: 'safety', title: 'guide_safety_title', sub: 'guide_safety_subtitle', color: 'from-red-500/20 to-orange-500/20', icon: LifeBuoy },
                            { id: 'babywear', title: 'guide_babywear_title', sub: 'guide_babywear_subtitle', color: 'from-teal-500/20 to-emerald-500/20', icon: Baby },
                            { id: 'blw', title: 'guide_blw_title', sub: 'guide_blw_subtitle', color: 'from-amber-500/20 to-orange-500/20', icon: Carrot },
                            { id: 'signing', title: 'guide_signing_title', sub: 'guide_signing_subtitle', color: 'from-purple-500/20 to-fuchsia-500/20', icon: Hand },
                            { id: 'development', title: 'guide_dev_title', sub: 'guide_dev_subtitle', color: 'from-yellow-500/20 to-amber-500/20', icon: Sparkles },
                            { id: 'postpartum', title: 'guide_post_title', sub: 'guide_post_subtitle', color: 'from-rose-500/20 to-pink-500/20', icon: Heart },
                            { id: 'walking', title: 'guide_walk_title', sub: 'guide_walk_subtitle', color: 'from-emerald-500/20 to-teal-500/20', icon: Footprints }
                        ].map((guide, i) => (
                            <div 
                                key={i} 
                                role="button" tabIndex={0} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();handleOpenGuide(guide.id);}}} onClick={() => handleOpenGuide(guide.id)}
                                className="p-4 rounded-3xl bg-slate-900 border border-white/10 flex items-center gap-4 hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-white/60">
                                    <guide.icon size={24} />
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-sm font-bold text-white">{t(guide.title as any)}</h3>
                                    <p className="text-[10px] text-slate-400">{t(guide.sub as any)}</p>
                                </div>
                                <ChevronRight size={16} className="text-slate-600" />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Inspiration Card */}
                <div className="p-6 rounded-3xl bg-orange-100/5 border border-orange-100/15 text-orange-50 relative overflow-hidden mt-8 shadow-xl shadow-indigo-900/20">
                    <div className="relative z-10">
                        <Sparkles className="mb-3 text-indigo-200" size={24} />
                        <h3 className="text-lg font-bold mb-1">{t('academy_inspiration_title')}</h3>
                        <p className="text-xs text-indigo-100/80 leading-relaxed">
                            {t('academy_inspiration_desc')}
                        </p>
                    </div>
                    <BookOpen className="absolute -right-8 -bottom-8 text-white/10" size={160} />
                </div>
            </div>
        </div>
    );
};
