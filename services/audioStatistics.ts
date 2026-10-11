import type { SoundType } from '../types';

export interface Statistics {
    totalSessions: number;
    totalPlayTimeMinutes: number;
    mostUsedSound: SoundType | null;
    soundUsage: Record<string, number>;
}

export function readStatistics(saved: string | null): Statistics {
    if (saved === null) return { totalSessions: 0, totalPlayTimeMinutes: 0, mostUsedSound: null, soundUsage: {} };
    const value = JSON.parse(saved);
    const validNumber = (number: unknown) => typeof number === 'number' && Number.isFinite(number) && number >= 0;
    if (!value || !Number.isInteger(value.totalSessions) || !validNumber(value.totalSessions)
        || !validNumber(value.totalPlayTimeMinutes) || !value.soundUsage || typeof value.soundUsage !== 'object'
        || Array.isArray(value.soundUsage) || Object.values(value.soundUsage).some(number => !validNumber(number))
        || (value.mostUsedSound !== null && typeof value.mostUsedSound !== 'string')) {
        throw new Error('Invalid saved audio statistics');
    }
    return value;
}

export function addAudioSession(stats: Statistics, seconds: number, sound: SoundType): Statistics {
    if (!Number.isFinite(seconds) || seconds < 10) return stats;
    const minutes = seconds / 60;
    const soundUsage = { ...stats.soundUsage, [sound]: (stats.soundUsage[sound] ?? 0) + minutes };
    const favorite = Object.entries(soundUsage).reduce((best, entry) => entry[1] > best[1] ? entry : best);
    return { totalSessions: stats.totalSessions + 1, totalPlayTimeMinutes: stats.totalPlayTimeMinutes + minutes,
        soundUsage, mostUsedSound: favorite[0] as SoundType };
}
