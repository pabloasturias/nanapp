import { addAudioSession, readStatistics, Statistics } from './audioStatistics';
import { parseSoundHistory, SoundSession } from './soundHistory';

export const AUDIO_LEDGER_KEY = 'nanapp_audio_ledger';
export interface AudioLedger { version: 1; stats: Statistics; sessions: SoundSession[] }
export function readAudioLedger(saved: string | null, oldStats: string | null = null, oldHistory: string | null = null): AudioLedger {
    if (saved === null) return { version: 1, stats: readStatistics(oldStats), sessions: parseSoundHistory(oldHistory) };
    const value = JSON.parse(saved);
    if (value?.version !== 1 || !value.stats || !Array.isArray(value.sessions)) throw new Error('Invalid audio ledger');
    return { version: 1, stats: readStatistics(JSON.stringify(value.stats)), sessions: parseSoundHistory(JSON.stringify(value.sessions)) };
}

// A native session may arrive repeatedly as checkpoints. Count only the new seconds.
export function mergeSoundSessions(ledger: AudioLedger, incoming: SoundSession[]): AudioLedger {
    const sessions = new Map(ledger.sessions.map(session => [session.id, session]));
    let stats = ledger.stats;
    for (const session of parseSoundHistory(JSON.stringify(incoming))) {
        if (session.durationSeconds < 10) continue;
        const previous = sessions.get(session.id);
        if (previous && (previous.sound !== session.sound || previous.babyId !== session.babyId || previous.timestamp !== session.timestamp)) throw new Error('Conflicting session identity');
        if (previous && previous.durationSeconds >= session.durationSeconds) continue;
        if (!previous) stats = addAudioSession(stats, session.durationSeconds, session.sound);
        else {
            const minutes = (session.durationSeconds - previous.durationSeconds) / 60;
            const soundUsage = { ...stats.soundUsage, [session.sound]: (stats.soundUsage[session.sound] ?? 0) + minutes };
            const favorite = Object.entries(soundUsage).reduce((best, entry) => entry[1] > best[1] ? entry : best);
            stats = { ...stats, totalPlayTimeMinutes: stats.totalPlayTimeMinutes + minutes, soundUsage, mostUsedSound: favorite[0] as SoundSession['sound'] };
        }
        sessions.set(session.id, session);
    }
    return { version: 1, stats, sessions: [...sessions.values()] };
}
