import type { StoredLog } from './toolLogs';
import type { BreastfeedingLog,BottleLog,DiaperLog,SleepLog } from '../components/tools/types';
import type { SoundSession } from './soundHistory';
export const TODAY_ENABLED_KEY='nanapp_today_enabled';
export function readTodayEnabled(saved:string|null):boolean {
 if(saved===null)return false;const value=JSON.parse(saved);if(typeof value!=='boolean')throw new Error('No se pudo leer la preferencia de Hoy.');return value;
}
export interface TodayEvent {id:string;timestamp:number;title:string;detail:string;tool:'breastfeeding'|'bottle'|'diapers'|'sleep'|'audio';sound?:string}
export function todayEvents(babyId:string,data:{breastfeeding?:readonly BreastfeedingLog[];bottle?:readonly BottleLog[];diapers?:readonly DiaperLog[];sleep?:readonly SleepLog[]},sounds:readonly SoundSession[],now=Date.now()):TodayEvent[]{
 const start=new Date(now).setHours(0,0,0,0),end=new Date(now);end.setDate(end.getDate()+1);end.setHours(0,0,0,0);
 const result:TodayEvent[]=[];
 const add=(tool:TodayEvent['tool'],log:StoredLog,title:string,detail:string,timestamp=log.timestamp,sound?:string)=>{if(log.babyId===babyId&&timestamp>=start&&timestamp<end.getTime()&&timestamp<=now)result.push({id:tool+':'+(log.id??log.timestamp),timestamp,title,detail,tool,sound});};
 for(const log of data.breastfeeding??[])add('breastfeeding',log,'Lactancia',`${log.side==='L'?'Pecho izquierdo':log.side==='R'?'Pecho derecho':'Toma anotada'} · ${Math.round((Number(log.durationSeconds)||0)/60)} min`);
 for(const log of data.bottle??[])add('bottle',log,'Biberón',`${log.amount} ${log.unit??'ml'}`);
 for(const log of data.diapers??[])add('diapers',log,'Pañal',log.type==='wet'?'Mojado':log.type==='dirty'?'Deposición':'Mojado y deposición');
 for(const log of data.sleep??[]){const ongoing=!Number.isFinite(log.endTime);const finish=ongoing?now:Math.min(now,Number(log.endTime));if(log.timestamp<start&&finish>=start)add('sleep',log,'Sueño',ongoing?'Anotación en curso · empezó antes de hoy':`Continuó hoy · ${Math.max(0,Math.round((finish-start)/60000))} min de este día`,start);else add('sleep',log,'Sueño',ongoing?'Anotación en curso':`${Math.round(Number(log.durationMinutes) || Math.max(0,(finish-log.timestamp)/60000))} min anotados`);}
 for(const session of sounds){const finish=Math.min(now,session.timestamp+session.durationSeconds*1000),at=Math.max(start,session.timestamp);if(finish>at)add('audio',session,'Nana',`${Math.max(1,Math.round((finish-at)/60000))} min registrados`,at,session.sound);}
 return result.sort((a,b)=>b.timestamp-a.timestamp||a.id.localeCompare(b.id));
}
