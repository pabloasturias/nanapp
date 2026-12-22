import React,{useMemo} from 'react';
import { useLanguage } from '../../../services/LanguageContext';
import { DAY_MS,timelinePosition } from '../../../services/timeWindows';

export interface TimeEvent {timestamp:number;durationSeconds?:number;color?:string;label?:string;type?:string}
interface TimelineChartProps {events:TimeEvent[];referenceDate?:Date}
export const TimelineChart:React.FC<TimelineChartProps>=({events,referenceDate})=>{
    const {t}=useLanguage();
    const reference=referenceDate?.getTime()??Date.now();
    const activeEvents=useMemo(()=>events.flatMap(event=>{const position=timelinePosition(event.timestamp,event.durationSeconds,reference);return position?[{event,...position}]:[];}),[events,reference]);
    return <div className="w-full select-none">
        <div className="relative h-24 bg-slate-900/50 rounded-xl border border-slate-800 overflow-hidden" role="img" aria-label="Registros de las últimas 24 horas">
            <div className="absolute inset-0 pointer-events-none">{[24,20,16,12,8,4,0].map(hours=><div key={hours} className="absolute top-0 bottom-0 border-l border-slate-800 text-[9px] text-slate-400 px-1 flex flex-col justify-end pb-1" style={{left:`${(1-hours*3600000/DAY_MS)*100}%`,transform:hours===0?'translateX(-100%)':undefined}}>{hours===0?t('chart_now'):`-${hours}h`}</div>)}</div>
            {activeEvents.map(({event,left,width},index)=><div key={index} className={`absolute top-1/2 -translate-y-1/2 h-12 rounded-md shadow-sm border border-black/20 ${event.color||'bg-blue-500'}`} style={{left:`${left}%`,width:`${width}%`}} title={event.label||new Date(event.timestamp).toLocaleTimeString('es-ES')}>
                {event.label&&width>5&&<span className="text-[9px] font-bold text-white/90 truncate absolute inset-0 flex items-center justify-center p-1">{event.label}</span>}
            </div>)}
        </div>
        <div className="flex justify-between text-[10px] text-slate-400 mt-1 px-1"><span>{t('chart_24h_ago')}</span><span>{t('chart_now')}</span></div>
    </div>;
};
