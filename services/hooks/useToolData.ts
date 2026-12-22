import { NativeStorage } from '../StorageService';
import { useCallback,useMemo,useSyncExternalStore } from 'react';
import { ToolId } from '../../components/tools/types';
import { belongsToBaby,parseLogs,selectLogs,sameRecord,StoredLog } from '../toolLogs';
import { retainDeletedRecords } from '../deletedRecords';

export const useToolData = <T extends StoredLog>(toolId: ToolId, options?: { babyId: string | null }) => {
    const key = `dw_tool_data_${toolId}`;
    const babyId = options?.babyId;
    const subscribe = useCallback((notify: () => void) => {
        const handler = (event: Event) => {
            if ((event as CustomEvent).detail?.toolId === toolId) notify();
        };
        window.addEventListener('nanapp_data_changed', handler);
        return () => window.removeEventListener('nanapp_data_changed', handler);
    }, [toolId]);
    const snapshot = useSyncExternalStore(subscribe, () => NativeStorage.getItem(key), () => null);
    const allLogs = useMemo(() => parseLogs<T>(snapshot), [snapshot]);
    const logs = useMemo(() => selectLogs(allLogs, babyId), [allLogs, babyId]);
    const removal = useMemo(() => ({busy:false}), [key]);

    // All instances write against current shared data, never a stale component snapshot.
    const mutate = useCallback((change: (current: T[]) => T[],action='saved') => {
        const updated = parseLogs<T>(JSON.stringify(change(parseLogs<T>(NativeStorage.getItem(key)))));
        NativeStorage.setItem(key, JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('nanapp_data_changed', { detail: { toolId,action } }));
    }, [key, toolId]);

    const addLog = useCallback((newLog: Omit<T, 'timestamp'> & { timestamp?: number }) => {
        const entry = { ...newLog, id: newLog.id ?? crypto.randomUUID(), timestamp: newLog.timestamp ?? Date.now() } as T;
        if (babyId !== undefined) {
            if (babyId === null) delete entry.babyId;
            else entry.babyId = babyId;
        }
        mutate(current => parseLogs<T>(JSON.stringify([...current, entry])));
    }, [babyId, mutate]);
    const updateLog = useCallback((predicate: (log: T) => boolean, updates: Partial<T>) => {
        mutate(current => {
            const index = current.findIndex(log => belongsToBaby(log, babyId) && predicate(log));
            return current.map((log, i) => i === index ? { ...log, ...updates, babyId: log.babyId } : log);
        });
    }, [babyId, mutate]);
    const updateLatestLog = useCallback((updates: Partial<T>) => updateLog(() => true, updates), [updateLog]);
    const removeLog = useCallback(async (predicate: (log: T) => boolean):Promise<boolean> => {
        if(removal.busy)return false;
        removal.busy=true;
        let historyChanged=false;
        try {
            const removed=parseLogs<T>(NativeStorage.getItem(key)).filter(log=>belongsToBaby(log,babyId)&&predicate(log));
            if(!removed.length)return false;
            retainDeletedRecords(NativeStorage,toolId,removed);
            // Keep the history intact until its recovery copy is durable.
            await NativeStorage.flush?.();
            // Re-read after persistence: additions made while waiting must survive.
            mutate(current=>current.filter(log=>!(belongsToBaby(log,babyId)&&removed.some(record=>sameRecord(log,record)))),'removed');
            historyChanged=true;
            await NativeStorage.flush?.();
            return true;
        } catch {
            if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('nanapp_toast',{detail:{message:historyChanged
                ?'No se pudo confirmar la retirada. Revisa el historial y los registros retirados antes de repetirla.'
                :'No se ha podido retirar el registro. Se conserva en su historial. Vuelve a intentarlo.'}}));
            return false;
        } finally {removal.busy=false;}
    }, [babyId, key, toolId, mutate, removal]);
    const getLatestLog = useCallback(() => logs[0] ?? null, [logs]);
    const getLogsByDate = useCallback((date: Date = new Date()) => {
        const start = new Date(date).setHours(0, 0, 0, 0);
        const end = new Date(date).setHours(23, 59, 59, 999);
        return logs.filter(log => log.timestamp >= start && log.timestamp <= end);
    }, [logs]);
    return { logs, addLog, updateLog, updateLatestLog, removeLog, getLatestLog, getLogsByDate };
};
