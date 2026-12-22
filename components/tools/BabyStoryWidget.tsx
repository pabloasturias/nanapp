import React,{useEffect,useMemo,useState} from 'react';
import { BookOpen,Download,Pencil,Plus,Trash2 } from 'lucide-react';
import { useBaby } from '../../services/BabyContext';
import { useBabyToolData } from '../../services/hooks/useBabyToolData';
import { useRecordActions } from '../../services/hooks/useRecordActions';
import { ageMonth,buildBabyStory,memoryDate,shortStoryDate,storyMonthTitle } from '../../services/babyStory';
import { localInputDate } from '../../services/recordDates';
import { storyPages,storyPdf } from '../../services/storyExport';
import { canvasBytes,svgToCanvas } from '../../services/keepsakeExport';
import { saveFile } from '../../services/fileExport';
import { sameRecord } from '../../services/toolLogs';
import type { FirstWordsLog,GrowthLog,MemoryLog,MilestoneLog,TeethingLog,ToolId } from './types';
import { StorySharePanel } from '../StorySharePanel';
import { heightMeasurementLabel } from '../../services/growthLabels';
import { useOverlayBack } from '../../services/hooks/useOverlayBack';
import { localFileDate } from '../../services/displayDates';
import { RecordDialog } from '../RecordDialog';
import { ProfileNeeded,ToolEmptyState } from './ToolEmptyState';

export const BabyStoryDashboard:React.FC=()=>{const {logs}=useBabyToolData<MemoryLog>('baby_story');return <span>{logs.length?`${logs.length} ${logs.length===1?'recuerdo propio':'recuerdos propios'}, junto a sus primeras veces`:'Sus medidas, sus primeras veces y lo que no quieres olvidar'}</span>;};
export const BabyStoryFull:React.FC<{onClose:()=>void}>=()=>{
    const {activeBaby}=useBaby();
    const memories=useRecordActions<MemoryLog>('baby_story');
    const {logs:growth}=useBabyToolData<GrowthLog>('growth'),{logs:milestones}=useBabyToolData<MilestoneLog>('milestones'),{logs:words}=useBabyToolData<FirstWordsLog>('first_words'),{logs:teeth}=useBabyToolData<TeethingLog>('teething');
    const [now,setNow]=useState(Date.now),[index,setIndex]=useState(()=>activeBaby?ageMonth(activeBaby.birthDate,Date.now()):0);
    const [open,setOpen]=useState(false),[editing,setEditing]=useState<MemoryLog|null>(null),[title,setTitle]=useState(''),[content,setContent]=useState(''),[date,setDate]=useState(localInputDate);
    const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[scope,setScope]=useState<'month'|'all'>('month');
    const months=useMemo(()=>activeBaby?buildBabyStory(activeBaby,{growth,milestones,words,teeth,memories:memories.logs},now):[],[activeBaby,growth,milestones,words,teeth,memories.logs,now]);
    useEffect(()=>{const refresh=()=>setNow(Date.now());const id=setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',refresh);};},[]);
    useOverlayBack(()=>{},110,busy);
    const selected=months.find(month=>month.index===index)??months.at(-1);
    if(!activeBaby||!selected)return <ProfileNeeded/>;
    const begin=(log?:MemoryLog)=>{memories.reset();setEditing(log??null);setTitle(log?.title??'');setContent(log?.content??'');setDate(localInputDate(log?.timestamp));setOpen(true);};
    const save=async()=>{try{if(!title.trim())throw new Error('Dale un título a este recuerdo.');const timestamp=memoryDate(date,activeBaby.birthDate,Date.now(),editing?.timestamp);if(await memories.save({timestamp,title:title.trim(),content:content.trim()},editing)){setNow(Date.now());setIndex(ageMonth(activeBaby.birthDate,timestamp));setOpen(false);}}catch(error){memories.setError(error instanceof Error?error.message:'Revisa el recuerdo.');}};
    const exportStory=async()=>{
        if(busy)return;setBusy(true);setMessage('Preparando vuestra historia…');
        try{
            const chosen=scope==='month'?[selected]:months.filter(month=>month.events.length>0);
            const pages=storyPages(activeBaby.name,chosen.length?chosen:[selected]);
            if(pages.length>120)throw new Error('La historia es muy larga. Guarda un mes cada vez.');
            const images:{jpeg:Uint8Array;width:number;height:number}[]=[];let bytes=0;
            for(let i=0;i<pages.length;i++){
                setMessage(`Preparando página ${i+1} de ${pages.length}…`);
                const canvas=await svgToCanvas(pages[i].svg,1440);
                try{const jpeg=await canvasBytes(canvas,'image/jpeg');bytes+=jpeg.length;if(bytes>18*1024*1024)throw new Error('El recuerdo ocupa demasiado. Guarda un mes cada vez.');images.push({jpeg,width:canvas.width,height:canvas.height});}
                finally{canvas.width=0;canvas.height=0;}
            }
            const pdf=storyPdf(images);images.length=0;
            const result=await saveFile(`nanapp-su-historia-${scope==='month'?`mes-${selected.index+1}`:'mes-a-mes'}-${localFileDate(Date.now())}.pdf`,'application/pdf',pdf);
            setMessage(result.cancelled?'Guardado cancelado.':'Vuestra historia se ha exportado.');
        }catch(error){setMessage(error instanceof Error?error.message:'No se pudo preparar el recuerdo.');}
        finally{setBusy(false);}
    };
    const go=(tool:ToolId)=>window.dispatchEvent(new CustomEvent('nanapp_open_tool',{detail:tool}));
    const metrics=[['Peso',selected.weight,'kg'],[heightMeasurementLabel(selected.heightMethod),selected.height,'cm'],['Cabeza',selected.head,'cm']] as const;
    return <div className="h-full overflow-y-auto p-4 space-y-5">
        <div className="rounded-3xl border border-orange-100/20 bg-orange-100/5 p-5"><BookOpen size={25} className="text-orange-100 mb-3"/><h3 className="text-2xl text-orange-50">Así fue creciendo {activeBaby.name}</h3><p className="text-sm leading-relaxed text-slate-300 mt-3">Un día, estos pequeños días serán vuestros grandes recuerdos. Guarda aquí cómo fue todo.</p><div className="flex flex-wrap gap-2">{['Mi primer viaje','Mis pendientes','Mi primer objeto de apego'].map(label=><button type="button" key={label} disabled={busy} onClick={()=>{begin();setTitle(label);}} className="app-button-secondary text-xs">{label}</button>)}</div><p className="text-xs text-slate-400">Son recuerdos familiares. Los objetos blandos y juguetes deben quedar fuera del espacio de sueño del bebé.</p><button type="button" disabled={busy} onClick={()=>begin()} className="app-button-primary mt-4 flex gap-2 items-center"><Plus size={17}/>Guardar un recuerdo</button></div>
        <label className="block text-sm text-slate-300">Volver a un mes<select aria-label="Mes de su historia" value={selected.index} onChange={event=>setIndex(Number(event.target.value))} disabled={busy} className="app-input mt-2">{months.map(month=><option key={month.index} value={month.index}>{storyMonthTitle(month.index)} · {shortStoryDate(month.start)}</option>)}</select></label>
        <div><h4 className="text-xl text-orange-50">{storyMonthTitle(selected.index)}</h4><p className="text-xs text-slate-400 mt-1">{shortStoryDate(selected.start)} - {shortStoryDate(selected.end-1)}</p></div>
        <div className="grid grid-cols-3 gap-2">{metrics.map(([label,value,unit])=><div key={label} className="bg-slate-900 border border-white/10 rounded-2xl p-3"><p className="text-xs text-slate-400">{label}</p><p className="text-sm text-orange-50 mt-2">{value===undefined?'Sin medida':`${value.toLocaleString('es-ES')} ${unit}`}</p></div>)}</div>
        <p className="text-xs text-slate-400">Últimas medidas anotadas en este mes. Cada primera vez y palabra que guardes se añade aquí.</p>
        {!selected.events.length?<ToolEmptyState title="Aquí cabe lo que no quieres olvidar" description="Un paseo, una carcajada, la primera vez que te abrazó. También se reunirán sus hitos, palabras, dientes y medidas."/>:<ol className="space-y-3">{selected.events.map(event=>{
            const log=event.kind==='memory'?memories.logs.find(log=>event.id===`memory:${log.id??log.timestamp}`):undefined;
            const previewEnd=event.detail.length>360?Math.max(1,event.detail.lastIndexOf(' ',360)):event.detail.length;
            const source:ToolId=event.kind==='milestone'?'milestones':event.kind==='word'?'first_words':event.kind==='tooth'?'teething':'growth';
            return <li key={event.id} className="bg-slate-900 border border-white/10 rounded-2xl p-4"><p className="text-xs text-orange-100/70">{shortStoryDate(event.timestamp)}</p><h5 className="text-base text-orange-50 mt-2 break-words">{event.title}</h5>{event.detail&&<p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap break-words mt-2">{event.detail.slice(0,previewEnd)}</p>}{event.detail.length>360&&<details className="text-sm text-slate-300"><summary className="text-orange-100 cursor-pointer mt-2">Seguir leyendo</summary><p className="whitespace-pre-wrap break-words leading-relaxed">{event.detail.slice(previewEnd)}</p></details>}<div className="flex gap-2 mt-3"><button type="button" disabled={busy} onClick={()=>log?begin(log):go(source)} className="text-xs text-slate-300 min-h-11 flex gap-2 items-center"><Pencil size={14}/>{log?'Editar recuerdo':'Abrir registro'}</button>{log&&<button type="button" disabled={busy} aria-label={`Retirar recuerdo ${log.title}`} onClick={()=>memories.removeLog(record=>sameRecord(record,log))} className="p-3 text-slate-400 ml-auto"><Trash2 size={17}/></button>}</div></li>;
        })}</ol>}
        <StorySharePanel key={activeBaby.id+':'+selected.index} name={activeBaby.name} month={selected} onBusyChange={setBusy}/>
        <details className="rounded-3xl border border-white/10 bg-slate-900 p-5"><summary className="cursor-pointer min-h-11 text-sm text-orange-50">Guardar la historia completa en PDF</summary><div className="space-y-4 mt-4"><p className="text-sm text-slate-400">El PDF conserva todos los textos y registros del periodo. Las imágenes para compartir muestran los momentos que elijas.</p><label className="block text-sm text-slate-300">Qué quieres guardar<select aria-label="Contenido del PDF de su historia" value={scope} onChange={event=>setScope(event.target.value as 'month'|'all')} disabled={busy} className="app-input mt-2"><option value="month">Solo este mes</option><option value="all">Todos los meses con recuerdos</option></select></label><button type="button" aria-label="Guardar PDF de su historia" disabled={busy} onClick={()=>void exportStory()} className="app-button-secondary w-full flex justify-center items-center gap-2"><Download size={18}/>{busy?'Preparando…':'Guardar PDF completo'}</button>{message&&<p role="status" className="text-sm text-orange-100">{message}</p>}</div></details>
        {open&&<RecordDialog title={editing?'Editar recuerdo':'Un recuerdo para siempre'} onClose={()=>!memories.saving&&setOpen(false)} onSave={()=>void save()} saving={memories.saving} saveLabel="Guardar recuerdo"><label className="block text-sm text-slate-300">Qué quieres recordar<input aria-label="Título del recuerdo" maxLength={100} value={title} onChange={event=>setTitle(event.target.value)} placeholder="La primera vez que vio el mar" className="app-input mt-2"/></label><label className="block text-sm text-slate-300">Cuándo pasó<input aria-label="Fecha del recuerdo" type="date" min={localInputDate(activeBaby.birthDate)} max={localInputDate()} value={date} onChange={event=>setDate(event.target.value)} className="app-input mt-2"/></label><label className="block text-sm text-slate-300">Cómo fue<textarea aria-label="Texto del recuerdo" maxLength={5000} rows={5} value={content} onChange={event=>setContent(event.target.value)} placeholder="Tenías los pies llenos de arena y no dejabas de reír…" className="app-input mt-2"/></label>{memories.error&&<p role="alert" className="text-sm text-red-200">{memories.error}</p>}</RecordDialog>}
    </div>;
};
