import { parseLogs,StoredLog } from './toolLogs';
export const DELETED_RECORDS_KEY = 'nanapp_deleted_records';
export interface DeletedBatch { id: string; toolId: string; deletedAt: number; records: StoredLog[] }
export function readDeletedRecords(saved: string | null): DeletedBatch[] {
    const batches = saved === null ? [] : JSON.parse(saved);
    if (!Array.isArray(batches)) throw new Error('Invalid deleted records');
    for (const batch of batches) {
        if (!batch || typeof batch.id !== 'string' || !/^[a-z_]+$/.test(batch.toolId) || !Number.isFinite(batch.deletedAt)) throw new Error('Invalid deleted record');
        parseLogs(JSON.stringify(batch.records));
    }
    return batches;
}
interface Storage { getItem(key:string):string|null; setItem(key:string,value:string):unknown; flush?():Promise<void> }
export function retainDeletedRecords(storage: Storage, toolId: string, records: StoredLog[]) {
    if (!records.length) return;
    const previous = readDeletedRecords(storage.getItem(DELETED_RECORDS_KEY));
    storage.setItem(DELETED_RECORDS_KEY,JSON.stringify([...previous,{id:crypto.randomUUID(),toolId,deletedAt:Date.now(),records}]));
}
export async function restoreDeletedRecords(storage:Storage,id:string) {
    const batches=readDeletedRecords(storage.getItem(DELETED_RECORDS_KEY));
    const batch=batches.find(batch=>batch.id===id);
    if(!batch)return null;
    const key=`dw_tool_data_${batch.toolId}`;
    const current=parseLogs(storage.getItem(key));
    const restored=batch.records.filter(record=>!current.some(existing=>record.id ? existing.id===record.id&&existing.babyId===record.babyId : JSON.stringify(existing)===JSON.stringify(record)));
    storage.setItem(key,JSON.stringify(parseLogs(JSON.stringify([...current,...restored]))));
    // The only recovery copy must remain until the restored history is durable.
    // Retrying after a failed write is safe because records are deduplicated above.
    await storage.flush?.();
    const latest=readDeletedRecords(storage.getItem(DELETED_RECORDS_KEY));
    storage.setItem(DELETED_RECORDS_KEY,JSON.stringify(latest.filter(batch=>batch.id!==id)));
    await storage.flush?.();
    return batch.toolId;
}
