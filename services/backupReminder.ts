import { BACKUP_REMINDER_KEY, familyFingerprint, familySummary } from './dataPrivacy';
export { BACKUP_REMINDER_KEY };
const DAY = 86400000;
export interface BackupReminderState { intervalDays: number; firstDataAt: number|null; lastBackupAt:number|null; lastFingerprint:string|null; snoozedUntil:number|null }
export function readBackupReminder(saved:string|null):BackupReminderState {
    const fallback:BackupReminderState={intervalDays:30,firstDataAt:null,lastBackupAt:null,lastFingerprint:null,snoozedUntil:null};
    if (!saved) return fallback;
    try {
        const v=JSON.parse(saved);
        if (![0,7,30,90].includes(v.intervalDays) || ['firstDataAt','lastBackupAt','snoozedUntil'].some(key=>v[key]!==null && (!Number.isFinite(v[key]) || v[key]<0)) || v.lastFingerprint!==null && typeof v.lastFingerprint!=='string') return fallback;
        return {intervalDays:v.intervalDays,firstDataAt:v.firstDataAt,lastBackupAt:v.lastBackupAt,lastFingerprint:v.lastFingerprint,snoozedUntil:v.snoozedUntil};
    } catch { return fallback; }
}
export function initializeBackupReminder(state:BackupReminderState,data:Record<string,string>,now=Date.now()):BackupReminderState {
    return state.firstDataAt===null && familySummary(data).hasContent ? {...state,firstDataAt:now} : state;
}
export function backupIsDue(state:BackupReminderState,data:Record<string,string>,now=Date.now()):boolean {
    if (!state.intervalDays || state.firstDataAt===null || !familySummary(data).hasContent || now<(state.snoozedUntil??0)) return false;
    if (state.lastFingerprint===familyFingerprint(data)) return false;
    return now-(state.lastBackupAt??state.firstDataAt)>=state.intervalDays*DAY;
}
export const snoozeBackup = (state:BackupReminderState,now=Date.now()):BackupReminderState => ({...state,snoozedUntil:now+7*DAY});
export const completedBackup = (state:BackupReminderState,data:Record<string,string>,now=Date.now()):BackupReminderState => ({...state,firstDataAt:state.firstDataAt??now,lastBackupAt:now,lastFingerprint:familyFingerprint(data),snoozedUntil:null});
interface Store {getItem(key:string):string|null;setItem(key:string,value:string):void;flush():Promise<void>}
export async function persistBackupReminder(storage:Store,state:BackupReminderState) {
    storage.setItem(BACKUP_REMINDER_KEY,JSON.stringify(state));
    await storage.flush();
    if (typeof window!=='undefined') window.dispatchEvent(new Event('nanapp_backup_changed'));
}
