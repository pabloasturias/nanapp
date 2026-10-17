import { useBaby } from '../BabyContext';
import { useToolData } from './useToolData';
import type { StoredLog } from '../toolLogs';
import type { ToolId } from '../../components/tools/types';
import { useCallback } from 'react';

export function useBabyToolData<T extends StoredLog>(id: ToolId) {
    const { activeBaby } = useBaby();
    const scoped = useToolData<T>(id, { babyId: activeBaby?.id ?? null });
    const { addLog: append } = useToolData<T>(id);
    const addLog = useCallback((log: Omit<T, 'timestamp'> & { timestamp?: number }) => {
        append({ ...log, babyId: log.babyId ?? activeBaby?.id });
    }, [append, activeBaby?.id]);
    return { ...scoped, addLog };
}
