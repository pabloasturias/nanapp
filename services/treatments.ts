import { parseLocalDate } from './recordDates';
export interface Treatment {
    id: string;
    name: string;
    dose: string;
    frequency?: string;
    notify: boolean;
    color: string;
    presentation?: string;
    concentration?: string;
    doseUnit?: string;
    instructions?: string;
    paused?: boolean;
    endsOn?: string;
}

// Old configurations remain unassigned; never copy a medication or dose to another baby.
export const treatmentKey = (babyId: string | null) => babyId ? `nanapp_treatments_${babyId}` : 'nanapp_treatments';
export function parseTreatments(saved: string | null): Treatment[] {
    const entries = saved === null ? [] : JSON.parse(saved);
    if (!Array.isArray(entries) || entries.some(entry => !entry || typeof entry.id !== 'string'
        || typeof entry.name !== 'string' || typeof entry.dose !== 'string' || typeof entry.color !== 'string'
        || typeof entry.notify !== 'boolean' || (entry.frequency !== undefined && typeof entry.frequency !== 'string')
        || ['presentation','concentration','doseUnit','instructions','endsOn'].some(field => entry[field] !== undefined && typeof entry[field] !== 'string')
        || (entry.paused !== undefined && typeof entry.paused !== 'boolean')
        || (entry.endsOn && (entry.endsOn.length!==10 || parseLocalDate(entry.endsOn)===null)))
        || new Set(entries.map(entry => entry.id)).size !== entries.length) throw new Error('Invalid treatments');
    return entries;
}

// Earlier entries have no treatmentId: never infer an association from a display name.
export function treatmentEntries<T extends {treatmentId?:string}>(logs:T[],id:string):T[] {
    return logs.filter(log=>log.treatmentId===id);
}
export function treatmentInactive(treatment:Treatment, date:string):boolean {
    return treatment.paused===true || !!treatment.endsOn && treatment.endsOn<date;
}
export function possibleDuplicate(logs:{treatmentId?:string;timestamp:number;id?:string}[], id:string, timestamp:number, editingId?:string):boolean {
    return logs.some(log=>(!editingId||log.id!==editingId)&&log.treatmentId===id&&Math.abs(log.timestamp-timestamp)<60_000);
}
