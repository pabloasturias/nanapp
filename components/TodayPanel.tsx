import { useLanguage } from '../services/LanguageContext';
import React,{ useEffect,useMemo,useState } from 'react';
import { CalendarDays,ChevronRight } from 'lucide-react';
import { NativeStorage } from '../services/StorageService';
import { useBaby } from '../services/BabyContext';
import { useBabyToolData } from '../services/hooks/useBabyToolData';
import { useSoundHistory } from '../services/hooks/useSoundHistory';
import { readTodayEnabled,TODAY_ENABLED_KEY,todayEvents } from '../services/todaySummary';
import type { BreastfeedingLog,BottleLog,DiaperLog,SleepLog } from './tools/types';
import type { ToolId } from './tools/types';

const TodayContents:React.FC<{onOpen:(id:ToolId)=>void;onAudio:()=>void;onProfile:()=>void}>=({onOpen,onAudio,onProfile})=>{
 const {t}=useLanguage();
 const {activeBaby}=useBaby(),{logs:breastfeeding}=useBabyToolData<BreastfeedingLog>('breastfeeding'),{logs:bottle}=useBabyToolData<BottleLog>('bottle'),{logs:diapers}=useBabyToolData<DiaperLog>('diapers'),{logs:sleep}=useBabyToolData<SleepLog>('sleep'),{sessions,unavailable}=useSoundHistory();
 const [now,setNow]=useState(Date.now),[limit,setLimit]=useState(8);
 useEffect(()=>{const update=()=>setNow(Date.now());const timer=setInterval(update,30000);document.addEventListener('visibilitychange',update);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update);};},[]);
 useEffect(()=>setLimit(8),[activeBaby?.id]);
 const events=useMemo(()=>activeBaby?todayEvents(activeBaby.id,{breastfeeding,bottle,diapers,sleep},sessions,now):[],[activeBaby?.id,breastfeeding,bottle,diapers,sleep,sessions,now]);
 if(!activeBaby)return <button type="button" onClick={onProfile} className="text-sm text-orange-100 py-3">Elige o crea un perfil para ver su día.</button>;
 return <div className="pt-3 space-y-3"><p className="text-xs text-slate-400">{activeBaby.name} · {new Date(now).toLocaleDateString('es-ES',{day:'numeric',month:'long'})}. Solo lo que has registrado.</p>{unavailable&&<p role="alert" className="text-xs text-amber-100">El historial de nanas no se pudo leer. Se conservan los datos anteriores.</p>}{!events.length?<p className="text-sm text-slate-400 py-3">Su día irá apareciendo aquí cuando guardes tomas, pañales, sueño o escuchéis una nana.</p>:<ol className="divide-y divide-white/5">{events.slice(0,limit).map(event=><li key={event.id}><button type="button" onClick={()=>event.tool==='audio'?onAudio():onOpen(event.tool)} className="w-full text-left py-3 flex items-center gap-3"><time className="text-xs tabular-nums text-orange-100/70 shrink-0">{new Date(event.timestamp).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</time><span className="flex-1 min-w-0"><span className="block text-sm text-orange-50">{event.sound?'Nana · '+t(event.sound as any):event.title}</span><span className="block text-xs text-slate-400 mt-1">{event.detail}</span></span><ChevronRight aria-hidden="true" size={16} className="text-slate-500"/></button></li>)}</ol>}{events.length>limit&&<button type="button" onClick={()=>setLimit(value=>value+16)} className="app-button-secondary w-full text-xs">Ver más momentos de hoy</button>}</div>;
};
export const TodayPanel:React.FC<{onOpen:(id:ToolId)=>void;onAudio:()=>void;onProfile:()=>void}>=props=>{
 const [state,setState]=useState(()=>{try{return {enabled:readTodayEnabled(NativeStorage.getItem(TODAY_ENABLED_KEY)),error:''};}catch{return {enabled:false,error:'No se ha podido leer la preferencia. Tus datos se conservan.'};}}),[busy,setBusy]=useState(false);
 const toggle=async()=>{if(busy||state.error)return;setBusy(true);try{const enabled=!state.enabled;NativeStorage.setItem(TODAY_ENABLED_KEY,JSON.stringify(enabled));await NativeStorage.flush();setState({enabled,error:''});}catch{setState(value=>({...value,error:'No se pudo confirmar el cambio. Vuelve a abrir Herramientas para reintentarlo.'}));}finally{setBusy(false);}};
 return <section className="mx-4 mb-5 p-4 rounded-3xl border border-orange-100/15 bg-orange-100/5"><div className="flex items-center gap-3"><CalendarDays aria-hidden="true" size={21} className="text-orange-100"/><div className="flex-1"><h3 className="text-sm font-medium text-orange-50">Hoy</h3><p className="text-xs text-slate-400 mt-1">Sus registros del día, juntos</p></div><button type="button" role="switch" aria-label="Mostrar resumen de hoy" aria-checked={state.enabled} disabled={busy||!!state.error} onClick={()=>void toggle()} className="w-12 min-h-11 shrink-0 grid place-items-center disabled:opacity-40"><span aria-hidden="true" className={'block w-12 h-7 rounded-full p-1 transition-colors '+(state.enabled?'bg-orange-100':'bg-slate-700')}><span className={'block w-5 h-5 rounded-full bg-slate-950 transition-transform '+(state.enabled?'translate-x-5':'translate-x-0')}/></span></button></div>{state.error&&<p role="alert" className="text-xs text-amber-100 mt-3">{state.error}</p>}{state.enabled&&<TodayContents {...props}/>}</section>;
};
