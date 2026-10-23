import { parseLocalDate } from './recordDates';
export interface Reminder {id:number;title:string;body?:string;active:boolean;scheduledAt?:number;repeatDaily?:boolean;type?:string;value?:number}
export function readReminders(saved:string|null):Reminder[]{
    if(saved===null)return [];
    const records=JSON.parse(saved);
    if(!Array.isArray(records)||records.some(record=>!record||!Number.isInteger(record.id)||record.id<0||record.id>2147483647||typeof record.title!=='string'||typeof record.active!=='boolean'||record.scheduledAt!==undefined&&!Number.isFinite(record.scheduledAt)||record.repeatDaily!==undefined&&typeof record.repeatDaily!=='boolean')||new Set(records.map(record=>record.id)).size!==records.length)throw new Error('No se han podido leer tus avisos. Los datos se conservan.');
    return records;
}
export interface ReminderPlan {scheduledAt:number;repeatDaily:boolean;schedule:{at?:Date;on?:{hour:number;minute:number};repeats?:boolean;allowWhileIdle:boolean}}
export function reminderPlan(value:string,daily:boolean,now=Date.now()):ReminderPlan {
    if(daily){
        if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))throw new Error('Elige una hora válida.');
        const [hour,minute]=value.split(':').map(Number),date=new Date(now);date.setHours(hour,minute,0,0);if(date.getTime()<=now)date.setDate(date.getDate()+1);
        return {scheduledAt:date.getTime(),repeatDaily:true,schedule:{on:{hour,minute},repeats:true,allowWhileIdle:true}};
    }
    const timestamp=parseLocalDate(value);if(timestamp===null||timestamp<=now)throw new Error('Elige una fecha y hora futuras.');
    return {scheduledAt:timestamp,repeatDaily:false,schedule:{at:new Date(timestamp),allowWhileIdle:true}};
}
export interface ReminderApi {
    checkPermissions():Promise<{display:string}>;requestPermissions():Promise<{display:string}>;
    schedule(options:{notifications:{id:number;title:string;body:string;schedule:ReminderPlan['schedule'];extra:{nanappReminder:boolean}}[]}):Promise<unknown>;
    cancel(options:{notifications:{id:number}[]}):Promise<unknown>;
}
interface ReminderStorage {getItem(key:string):string|null;setItem(key:string,value:string):unknown;flush():Promise<void>}
export async function createReminder(api:ReminderApi,storage:ReminderStorage,title:string,plan:ReminderPlan,now=Date.now()):Promise<Reminder[]> {
    const name=title.trim();if(!name||name.length>150)throw new Error('Escribe un título de hasta 150 caracteres.');
    let permission=await api.checkPermissions();if(permission.display!=='granted')permission=await api.requestPermissions();if(permission.display!=='granted')throw new Error('No se ha programado el aviso. Permite las notificaciones de Nanapp en Android.');
    const before=readReminders(storage.getItem('nanapp_reminders'));let id=Math.floor(now%2000000000);while(before.some(record=>record.id===id))id=(id+1)%2000000000;
    await api.schedule({notifications:[{id,title:name,body:'Tu recordatorio de Nanapp.',schedule:plan.schedule,extra:{nanappReminder:true}}]});
    const records=[...before,{id,title:name,active:true,scheduledAt:plan.scheduledAt,repeatDaily:plan.repeatDaily}];
    try{storage.setItem('nanapp_reminders',JSON.stringify(records));await storage.flush();return records;}
    catch(error){
        let cancelled=false;try{await api.cancel({notifications:[{id}]});cancelled=true;}catch{}
        storage.setItem('nanapp_reminders',JSON.stringify(before));try{await storage.flush();}catch{}
        if(!cancelled)throw new Error('No se pudo confirmar ni cancelar el aviso. Revisa los avisos pendientes antes de repetirlo.');
        throw new Error('No se pudo guardar el aviso y se ha cancelado su programación. Vuelve a intentarlo.');
    }
}
