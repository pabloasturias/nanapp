import { NativeStorage } from '../StorageService';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { SoundType } from '../../types';
import { addAudioSession, readStatistics } from '../audioStatistics';
export type { Statistics } from '../audioStatistics';

const key = 'nanapp_stats';
export const useStatistics = () => {
    const subscribe = useCallback((notify: () => void) => {
        window.addEventListener('nanapp_statistics_changed', notify);
        return () => window.removeEventListener('nanapp_statistics_changed', notify);
    }, []);
    const snapshot = useSyncExternalStore(subscribe, () => NativeStorage.getItem(key), () => null);
    const result = useMemo(() => {
        try { return { stats: readStatistics(snapshot), unavailable: false }; }
        catch { return { stats: readStatistics(null), unavailable: true }; }
    }, [snapshot]);
    const logSession = useCallback((durationSeconds: number, soundId: SoundType) => {
        let current;
        try { current = readStatistics(NativeStorage.getItem(key)); }
        catch { return false; } // Preserve unreadable history without blocking audio playback.
        const next = addAudioSession(current, durationSeconds, soundId);
        if (next === current) return;
        NativeStorage.setItem(key, JSON.stringify(next));
        window.dispatchEvent(new Event('nanapp_statistics_changed'));
    }, []);
    return { ...result, logSession };
};
