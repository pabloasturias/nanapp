import { RemindersDashboard,RemindersFull } from './tools/RemindersWidget';
import React, { useState } from 'react';
import { useTools } from '../services/hooks/useTools';
import { useBaby } from '../services/BabyContext';
import { ToolFeedback } from './ToolFeedback';
import { BabyStoryDashboard, BabyStoryFull } from './tools/BabyStoryWidget';
import { useLanguage } from '../services/LanguageContext';
import { ToolDefinition, ToolId } from './tools/types';
import { ErrorBoundary } from './ErrorBoundary';
import { PlaybackShortcut } from '../services/PlaybackContext';
import { UnassignedHistory } from './UnassignedHistory';
import {
    Bell, Baby, GlassWater, Layers, Moon, Pill, Ruler, Smile, Utensils,
    Timer, Droplets, Syringe, Thermometer, Activity, FileText, Trophy,
    Mic, Calendar, Circle, ChevronRight, Plus, SlidersHorizontal, X,
    RotateCcw, ShieldCheck, BookOpen, Heart, Trees, PawPrint, Flame,
    Moon as MoonIcon, CloudRain, Wind, Activity as HeartbeatIcon
} from 'lucide-react';

// Widget Imports
import { BreastfeedingDashboard, BreastfeedingFull } from './tools/BreastfeedingWidget';
import { DiaperDashboard, DiaperFull } from './tools/DiaperWidget';
import { BottleDashboard, BottleFull } from './tools/BottleWidget';
import { MedsDashboard, MedsFull } from './tools/MedsWidget';
import { GrowthDashboard, GrowthFull } from './tools/GrowthWidget';

import { SolidsDashboard, SolidsFull } from './tools/SolidsWidget';
import { PumpingDashboard, PumpingFull } from './tools/PumpingWidget';
import { VaccinesDashboard, VaccinesFull } from './tools/VaccinesWidget';
import { TeethingDashboard, TeethingFull } from './tools/TeethingWidget';
import { MilestonesDashboard, MilestonesFull } from './tools/MilestonesWidget';
import { NotesDashboard, NotesFull } from './tools/NotesWidget';
import { AgendaDashboard, AgendaFull } from './tools/AgendaWidget';
import { FirstWordsDashboard, FirstWordsFull } from './tools/FirstWordsWidget';
import { RoutineDashboard, RoutineFull } from './tools/RoutineWidget';
import { HeadPositionDashboard, HeadPositionFull } from './tools/HeadPositionWidget';
import { EndocrineDashboard, EndocrineFull } from './tools/EndocrineWidget';
import { SleepDashboard, SleepFull } from './tools/SleepWidget';
import { MamaDashboard, MamaFull } from './tools/MamaWidget';
// Configuration for Core tools
const TOOLS_CONFIG: ToolDefinition[] = [
    { id:'reminders',icon:Bell,translationKey:'tool_reminders',color:'text-orange-100',bgColor:'bg-orange-100/10' },
    { id: 'baby_story', icon: BookOpen, translationKey: 'tool_baby_story', color: 'text-orange-100', bgColor: 'bg-orange-100/10' },
    { id: 'breastfeeding', icon: Baby, translationKey: 'tool_breastfeeding', color: 'text-pink-400', bgColor: 'bg-pink-500/10' },
    { id: 'bottle', icon: GlassWater, translationKey: 'tool_bottle', color: 'text-blue-400', bgColor: 'bg-blue-500/10' },
    { id: 'meds', icon: Pill, translationKey: 'tool_meds', color: 'text-red-400', bgColor: 'bg-red-500/10' },
    { id: 'medical_agenda', icon: Calendar, translationKey: 'tool_medical_agenda', color: 'text-blue-500', bgColor: 'bg-blue-500/10' },
    { id: 'growth', icon: Ruler, translationKey: 'tool_growth', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10' },
    { id: 'sleep', icon: Moon, translationKey: 'tool_sleep', color: 'text-indigo-400', bgColor: 'bg-indigo-500/10' },
    { id: 'diapers', icon: Layers, translationKey: 'tool_diapers', color: 'text-amber-400', bgColor: 'bg-amber-500/10' },
    { id: 'solids', icon: Utensils, translationKey: 'tool_solids', color: 'text-orange-400', bgColor: 'bg-orange-500/10' },
    { id: 'pumping', icon: Droplets, translationKey: 'tool_pumping', color: 'text-violet-400', bgColor: 'bg-violet-500/10' },
    { id: 'first_words', icon: Mic, translationKey: 'tool_first_words', color: 'text-fuchsia-400', bgColor: 'bg-fuchsia-500/10' },
    { id: 'teething', icon: Smile, translationKey: 'tool_teething', color: 'text-rose-400', bgColor: 'bg-rose-500/10' },
    { id: 'vaccines', icon: Syringe, translationKey: 'tool_vaccines', color: 'text-purple-400', bgColor: 'bg-purple-500/10' },
    { id: 'milestones', icon: Trophy, translationKey: 'tool_milestones', color: 'text-yellow-400', bgColor: 'bg-yellow-500/10' },
    { id: 'head_position', icon: RotateCcw, translationKey: 'tool_head_position', color: 'text-purple-400', bgColor: 'bg-purple-500/10' },
    { id: 'routines', icon: Timer, translationKey: 'tool_routines', color: 'text-teal-400', bgColor: 'bg-teal-500/10' },
    { id: 'endocrine_info', icon: ShieldCheck, translationKey: 'tool_endocrine_info', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10' },
    { id: 'mama', icon: Heart, translationKey: 'tool_mama_care', color: 'text-pink-400', bgColor: 'bg-pink-500/10' },
    { id: 'pediatrician_notes', icon: FileText, translationKey: 'tool_pediatrician_notes', color: 'text-slate-400', bgColor: 'bg-slate-500/10' },
];


export const ToolsView: React.FC<{ onOpenSettings: () => void }> = ({ onOpenSettings }) => {
    const { t } = useLanguage();
    const { activeTools, toggleTool,enableAll,preferencesUnavailable } = useTools();
    const {activeBaby,babies,setActiveBabyId}=useBaby();
    const [search,setSearch]=useState('');
    const [category,setCategory]=useState('Todas');
    React.useEffect(()=>{const profile=()=>onOpenSettings();const tool=(event:Event)=>{const id=(event as CustomEvent).detail;if(TOOLS_CONFIG.some(tool=>tool.id===id))handleOpenTool(id);};window.addEventListener('nanapp_open_profile',profile);window.addEventListener('nanapp_open_tool',tool);return()=>{window.removeEventListener('nanapp_open_profile',profile);window.removeEventListener('nanapp_open_tool',tool);};},[onOpenSettings]);
    const [isManageMode, setIsManageMode] = useState(false);

    // Initialize from history state if present, to handle reloads/navigation better
    const [selectedToolId, setSelectedToolId] = useState<ToolId | null>(() => {
        const state = window.history.state;
        return TOOLS_CONFIG.some(tool=>tool.id===state?.toolId)?state.toolId:null;
    });

    // Handle Browser Back Button
    React.useEffect(() => {
        const handlePopState = (event: PopStateEvent) => {
            const state = event.state;
            if (state && TOOLS_CONFIG.some(tool=>tool.id===state.toolId)) {
                setSelectedToolId(state.toolId);
            } else {
                setSelectedToolId(null);
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    const handleOpenTool = (id: ToolId) => {
        setSelectedToolId(id);
        window.history.pushState({ tab: 'tools', toolId: id }, '');
    };

    const handleCloseTool = () => {
        // If we have history state, go back. Otherwise (direct load?), just nullify.
        // But for safety to match our pushState logic:
        if (window.history.state?.toolId) {
            window.history.back();
        } else {
            setSelectedToolId(null);
        }
    };

    const renderToolContent = (toolId: ToolId) => {
        return (
            <ErrorBoundary key={`${toolId}:${activeBaby?.id??"unassigned"}`} fallbackTitle="No se ha podido abrir esta herramienta">
                {(() => {
                    switch (toolId) {
                        case 'reminders': return <RemindersFull onClose={handleCloseTool}/>;
                        case 'baby_story': return <BabyStoryFull onClose={handleCloseTool}/>;
                        case 'breastfeeding': return <BreastfeedingFull onClose={handleCloseTool} />;
                        case 'bottle': return <BottleFull onClose={handleCloseTool} />;
                        case 'meds': return <MedsFull onClose={handleCloseTool} />;
                        case 'medical_agenda': return <AgendaFull onClose={handleCloseTool} />;
                        case 'growth': return <GrowthFull onClose={handleCloseTool} onOpenSettings={onOpenSettings} />;
                        case 'pumping': return <PumpingFull onClose={handleCloseTool} />;
                        case 'vaccines': return <VaccinesFull onClose={handleCloseTool} />;
                        case 'teething': return <TeethingFull onClose={handleCloseTool} onOpenSettings={onOpenSettings} />;
                        case 'milestones': return <MilestonesFull onClose={handleCloseTool} />;
                        case 'pediatrician_notes': return <NotesFull onClose={handleCloseTool} />;
                        case 'first_words': return <FirstWordsFull onClose={handleCloseTool} />;
                        case 'head_position': return <HeadPositionFull onClose={handleCloseTool} onOpenSettings={onOpenSettings} />;
                        case 'solids': return <SolidsFull onClose={handleCloseTool} />;
                        case 'diapers': return <DiaperFull onClose={handleCloseTool} />;
                        case 'sleep': return <SleepFull onClose={handleCloseTool} />;
                        case 'mama': return <MamaFull onClose={handleCloseTool} />;
                        case 'routines': return <RoutineFull onClose={handleCloseTool} />;
                        case 'endocrine_info': return <EndocrineFull onClose={handleCloseTool} />;
                        default: return (
                            <div className="p-8 text-center flex flex-col items-center justify-center h-full opacity-60">
                                <p className="text-slate-400 text-lg mb-2">Próximamente...</p>
                                <p className="text-xs text-slate-600 max-w-[200px] leading-relaxed">Estamos trabajando en esta herramienta.</p>
                            </div>
                        );
                    }
                })()}
            </ErrorBoundary>
        );
    };

    const renderDashboardWidget = (id: ToolId) => {
        return (
            <ErrorBoundary fallbackTitle="">
                {(() => {
                    switch (id) {
                        case 'reminders': return <RemindersDashboard/>;
                        case 'baby_story': return <BabyStoryDashboard/>;
                        case 'breastfeeding': return <BreastfeedingDashboard />;
                        case 'bottle': return <BottleDashboard />;
                        case 'meds': return <MedsDashboard />;
                        case 'medical_agenda': return <AgendaDashboard />;
                        case 'growth': return <GrowthDashboard />;
                        case 'pumping': return <PumpingDashboard />;
                        case 'vaccines': return <VaccinesDashboard />;
                        case 'teething': return <TeethingDashboard />;
                        case 'milestones': return <MilestonesDashboard />;
                        case 'pediatrician_notes': return <NotesDashboard />;
                        case 'first_words': return <FirstWordsDashboard />;
                        case 'head_position': return <HeadPositionDashboard />;
                        case 'solids': return <SolidsDashboard />;
                        case 'diapers': return <DiaperDashboard />;
                        case 'sleep': return <SleepDashboard />;
                        case 'mama': return <MamaDashboard />;
                        case 'routines': return <RoutineDashboard />;
                        case 'endocrine_info': return <EndocrineDashboard />;
                        default: return "--";
                    }
                })()}
            </ErrorBoundary>
        );
    };

    const groups:Record<string,ToolId[]>={
        'Su historia':['baby_story','growth','milestones','first_words','teething'],
        'Día a día':['breastfeeding','bottle','pumping','diapers','sleep','solids','routines'],
        'Cuidados':['meds','medical_agenda','vaccines','pediatrician_notes','head_position','reminders'],
        'Para ti':['endocrine_info','mama']
    };
    const name=(tool:ToolDefinition)=>tool.id==='sleep'?'Sueño':tool.id==='head_position'?'Posición de la cabeza':tool.id==='first_words'?'Primeras palabras':tool.id==='medical_agenda'?'Agenda médica':tool.id==='pediatrician_notes'?'Notas para el pediatra':tool.id==='baby_story'?'Su historia mes a mes':tool.id==='reminders'?'Mis avisos':tool.id==='endocrine_info'?'Disruptores endocrinos':t(tool.translationKey as any);
    const normalize=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
    const matches=(tool:ToolDefinition)=>normalize(name(tool)).includes(normalize(search));
    return <div className="premium-content flex-1 pb-8 px-1 relative">
        {selectedToolId&&<div className="tool-detail safe-screen safe-sides fixed inset-0 z-[60] bg-slate-950 flex flex-col" role="dialog" aria-modal="true" aria-label={name(TOOLS_CONFIG.find(tool=>tool.id===selectedToolId)!)}>
            <div className="safe-header tool-header relative z-50 shrink-0 p-3 flex items-center gap-3 border-b border-white/10 bg-slate-900">
                <button type="button" aria-label="Volver a herramientas" onClick={handleCloseTool} className="w-11 h-11 grid place-items-center text-slate-300"><ChevronRight className="rotate-180" size={23}/></button>
                <div className="flex-1 min-w-0"><h2 className="text-lg text-orange-50 leading-tight">{name(TOOLS_CONFIG.find(tool=>tool.id===selectedToolId)!)}</h2><p className="text-xs text-slate-400 mt-1">{['mama','endocrine_info','reminders'].includes(selectedToolId)?'Un espacio para acompañarte':activeBaby?activeBaby.name:'Registros sin asignar'}</p>{babies.length>1&&!['mama','endocrine_info','reminders'].includes(selectedToolId)&&<select aria-label="Bebé para esta herramienta" value={activeBaby?.id??''} onChange={event=>setActiveBabyId(event.target.value)} className="mt-2 text-sm text-orange-100 bg-slate-800 rounded-lg px-2 max-w-full"><option value="" disabled>Elegir perfil</option>{babies.map(baby=><option key={baby.id} value={baby.id}>{baby.name}</option>)}</select>}</div><PlaybackShortcut/>
            </div>
            {!activeBaby&&!['mama','endocrine_info','reminders'].includes(selectedToolId)&&<button type="button" onClick={onOpenSettings} className="shrink-0 px-4 py-3 text-sm text-orange-100 border-b border-white/10 text-left">Crear o elegir perfil para sus registros</button>}
            <ToolFeedback key={`${selectedToolId}:${activeBaby?.id}`} tool={selectedToolId}/>
            <div className="flex-1 min-h-0 overflow-hidden relative">{renderToolContent(selectedToolId)}</div>
        </div>}
        {!selectedToolId&&<>
            <div className="px-4 pt-5 pb-4 flex items-center gap-3"><div className="flex-1"><h2 className="text-2xl text-orange-50">Herramientas</h2><p className="text-sm text-slate-400 mt-1">Pequeñas ayudas. Grandes recuerdos.</p></div><button type="button" aria-label={isManageMode?'Terminar de gestionar herramientas':'Gestionar herramientas'} onClick={()=>setIsManageMode(value=>!value)} className="w-11 h-11 grid place-items-center rounded-xl border border-white/10 text-slate-300">{isManageMode?<X size={19}/>:<SlidersHorizontal size={19}/>}</button></div>
            {preferencesUnavailable&&<p role="alert" className="mx-4 mb-4 text-sm text-amber-200">No se pudo leer tu selección. Se muestran todas; la selección anterior se conserva.</p>}
            {isManageMode?<div className="px-4 space-y-3"><p className="text-sm text-slate-400">Todas están disponibles. Puedes ocultar las que no uses sin borrar sus registros.</p><button type="button" onClick={enableAll} className="app-button-primary w-full">Activar todas</button>{TOOLS_CONFIG.map(tool=><button type="button" key={tool.id} aria-pressed={activeTools.includes(tool.id)} onClick={()=>toggleTool(tool.id)} className="w-full flex items-center gap-3 text-left p-4 rounded-2xl bg-slate-900 border border-white/10"><tool.icon size={20} className={tool.color}/><span className="flex-1 text-sm text-slate-200">{name(tool)}</span><span className="text-xs text-orange-100">{activeTools.includes(tool.id)?'Activa':'Oculta'}</span></button>)}</div>:<>
                <div className="px-4 space-y-4 mb-5"><UnassignedHistory/><label className="block text-sm text-slate-300">Encuentra una herramienta<input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Hitos, sueño, biberón…" className="app-input mt-2"/></label><div className="flex gap-2 overflow-x-auto pb-1" aria-label="Categorías de herramientas">{['Todas',...Object.keys(groups)].map(group=><button type="button" key={group} aria-pressed={category===group} onClick={()=>setCategory(group)} className={`shrink-0 px-4 py-2 rounded-full text-xs border ${category===group?'bg-orange-100 border-orange-100 text-slate-950':'border-slate-700 text-slate-300'}`}>{group}</button>)}</div></div>
                {Object.entries(groups).filter(([group])=>category==='Todas'||category===group).map(([group,ids])=>{
                    const tools=ids.map(id=>TOOLS_CONFIG.find(tool=>tool.id===id)!).filter(tool=>activeTools.includes(tool.id)&&matches(tool));
                    if(!tools.length)return null;
                    return <section key={group} className="px-4 mb-6"><h3 className="text-sm text-orange-100/80 mb-3">{group}</h3><div className="grid grid-cols-2 gap-3">{tools.map(tool=><button type="button" key={tool.id} onClick={()=>handleOpenTool(tool.id)} className={`text-left bg-slate-900 rounded-3xl p-4 border border-white/10 min-h-36 flex flex-col gap-3 ${tool.id==='baby_story'?'col-span-2 border-orange-100/25 bg-orange-100/5':''}`}><div className="flex justify-between items-center"><span className={`w-10 h-10 grid place-items-center rounded-2xl ${tool.bgColor} ${tool.color}`}><tool.icon size={20}/></span><ChevronRight size={16} className="text-slate-500"/></div><div><h4 className="text-sm text-slate-100 leading-snug mb-2">{name(tool)}</h4><div className="text-xs text-slate-400 normal-case break-words">{renderDashboardWidget(tool.id)}</div></div></button>)}</div></section>;
                })}
                {(!activeTools.length||!TOOLS_CONFIG.some(tool=>activeTools.includes(tool.id)&&matches(tool)&&(category==='Todas'||groups[category]?.includes(tool.id))))&&<div className="p-6 text-center text-sm text-slate-400"><p>No hay herramientas en esta selección.</p><button type="button" onClick={()=>{setSearch('');setCategory('Todas');if(!activeTools.length)enableAll();}} className="app-button-secondary mt-4">Mostrar todas</button></div>}
            </>}
        </>}
    </div>;
};
