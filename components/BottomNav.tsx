import React from 'react';
import { Music, Wrench, Compass, BookOpen } from 'lucide-react';
import { useLanguage } from '../services/LanguageContext';

interface BottomNavProps {
    activeTab:'audio'|'tools'|'academy'|'discover';
    setActiveTab:(tab:BottomNavProps['activeTab'])=>void;
}
const tabs=[['audio','tab_sounds',Music],['tools','tab_tools',Wrench],['academy','tab_academy',BookOpen],['discover','tab_discover',Compass]] as const;

export const BottomNav:React.FC<BottomNavProps>=({activeTab,setActiveTab})=>{
    const {t}=useLanguage();
    return <nav aria-label="Navegación principal" className="safe-footer bottom-nav shrink-0 border-t border-white/[0.06] bg-slate-950 px-3 pt-2">
        <div className="flex max-w-lg mx-auto">{tabs.map(([tab,label,Icon])=><button key={tab} type="button" aria-label={t(label)} aria-current={activeTab===tab?'page':undefined} onClick={()=>setActiveTab(tab)}
            className={`flex-1 min-w-0 min-h-14 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors ${activeTab===tab?'text-orange-100 bg-orange-100/[0.05]':'text-slate-400 hover:text-slate-200'}`}>
            <Icon size={20} strokeWidth={activeTab===tab?1.9:1.5}/><span className="text-[10px] font-medium">{t(label).replace('Herramientas','Herra\u00admientas')}</span>
        </button>)}</div>
    </nav>;
};
