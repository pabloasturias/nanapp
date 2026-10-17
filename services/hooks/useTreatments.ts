import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useBaby } from '../BabyContext';
import { NativeStorage } from '../StorageService';
import { parseTreatments, treatmentKey, Treatment } from '../treatments';

export function useTreatments() {
    const { activeBaby } = useBaby();
    const key = treatmentKey(activeBaby?.id ?? null);
    const subscribe = useCallback((notify: () => void) => {
        window.addEventListener('nanapp_data_changed', notify);
        return () => window.removeEventListener('nanapp_data_changed', notify);
    }, []);
    const saved = useSyncExternalStore(subscribe, () => NativeStorage.getItem(key), () => null);
    const treatments = useMemo(() => parseTreatments(saved), [saved]);
    const setTreatments = useCallback((change: Treatment[] | ((current: Treatment[]) => Treatment[])) => {
        const current = parseTreatments(NativeStorage.getItem(key));
        const next = typeof change === 'function' ? change(current) : change;
        NativeStorage.setItem(key, JSON.stringify(next));
        window.dispatchEvent(new CustomEvent('nanapp_data_changed', { detail: { toolId: 'meds' } }));
    }, [key]);
    return { treatments, setTreatments };
}
