export const MAMA_KEYS={hydration:'nanapp_mama_hydration',mood:'nanapp_mama_mood',rest:'nanapp_mama_rest'};
export function readMamaRecords<T>(saved:string|null,kind:keyof typeof MAMA_KEYS):T[] {
    if(saved===null)return [];
    const records=JSON.parse(saved);
    if(!Array.isArray(records)||records.some(record=>!record||!Number.isFinite(record.timestamp)||
        (kind==='hydration'&&(!Number.isFinite(record.amount)||record.amount<=0))||
        (kind==='mood'&&(!Number.isInteger(record.score)||record.score<1||record.score>5||typeof record.emoji!=='string'))||
        (kind==='rest'&&(!Number.isFinite(record.hours)||record.hours<0||record.hours>24))))throw new Error('No se han podido leer tus registros personales. Los datos se conservan.');
    return records;
}
