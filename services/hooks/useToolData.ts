import { NativeStorage } from '../StorageService';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { ToolId } from '../../components/tools/types';
import { belongsToBaby, parseLogs, selectLogs, StoredLog } from '../toolLogs';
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
    const removeLog = useCallback((predicate: (log: T) => boolean) => {
        mutate(current => {
            const removed = current.filter(log => belongsToBaby(log,babyId) && predicate(log));
            retainDeletedRecords(NativeStorage,toolId,removed);
            return current.filter(log=>!removed.includes(log));
        },'removed');
    }, [babyId, mutate]);
    const getLatestLog = useCallback(() => logs[0] ?? null, [logs]);
    const getLogsByDate = useCallback((date: Date = new Date()) => {
        const start = new Date(date).setHours(0, 0, 0, 0);
        const end = new Date(date).setHours(23, 59, 59, 999);
        return logs.filter(log => log.timestamp >= start && log.timestamp <= end);
    }, [logs]);
    return { logs, addLog, updateLog, updateLatestLog, removeLog, getLatestLog, getLogsByDate };
};
