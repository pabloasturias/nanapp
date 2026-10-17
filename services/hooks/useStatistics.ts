import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { SoundType } from '../../types';
import { readStatistics } from '../audioStatistics';
import { audioSnapshot, readAudioSnapshot, saveSoundSessions } from '../audioHistoryStore';
export type { Statistics } from '../audioStatistics';

export const useStatistics = () => {
    const subscribe = useCallback((notify: () => void) => {
        window.addEventListener('nanapp_statistics_changed', notify);
        return () => window.removeEventListener('nanapp_statistics_changed', notify);
    }, []);
    const snapshot = useSyncExternalStore(subscribe, audioSnapshot, () => '[null,null,null]');
    const result = useMemo(() => {
        try { return { stats: readAudioSnapshot(snapshot).stats, unavailable: false }; }
        catch { return { stats: readStatistics(null), unavailable: true }; }
    }, [snapshot]);
    const logSession = useCallback((durationSeconds: number, soundId: SoundType, babyId?: string, timestamp = Date.now() - durationSeconds * 1000) => {
        if (!Number.isFinite(durationSeconds) || durationSeconds < 10) return;
        try { saveSoundSessions([{ id: crypto.randomUUID(), timestamp, durationSeconds, sound: soundId, ...(babyId ? {babyId} : {}) }]); }
        catch { return false; }
    }, []);
    return { ...result, logSession };
};
