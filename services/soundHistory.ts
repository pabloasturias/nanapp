import { SoundType } from '../types';
import type { StoredLog } from './toolLogs';

export interface SoundSession extends StoredLog {
    id: string;
    sound: SoundType;
    durationSeconds: number;
}

export function parseSoundHistory(saved: string | null): SoundSession[] {
    const sessions = saved === null ? [] : JSON.parse(saved);
    if (!Array.isArray(sessions) || sessions.some(session => !session || typeof session.id !== 'string'
        || !Number.isFinite(session.timestamp) || !Number.isFinite(session.durationSeconds) || session.durationSeconds < 0
        || Math.abs(session.timestamp) > 8.64e15 || Math.abs(session.timestamp + session.durationSeconds * 1000) > 8.64e15
        || !Object.values(SoundType).includes(session.sound) || (session.babyId !== undefined && typeof session.babyId !== 'string'))
        || new Set(sessions.map(session => session.id)).size !== sessions.length) throw new Error('Invalid sound history');
    return sessions;
}

export function summarizeSounds(sessions: SoundSession[], babyId: string | null, start: number, end: number) {
    const selected = sessions.filter(session => (babyId === null ? !session.babyId : session.babyId === babyId)
        && session.timestamp < end && session.timestamp + session.durationSeconds * 1000 > start);
    const usage: Record<string, number> = {};
    const hours = Array<number>(24).fill(0);
    let seconds = 0;
    for (const session of selected) {
        let cursor = Math.max(start, session.timestamp);
        const finish = Math.min(end, session.timestamp + session.durationSeconds * 1000);
        const duration = (finish - cursor) / 1000;
        usage[session.sound] = (usage[session.sound] ?? 0) + duration;
        seconds += duration;
        // Count actual listening time across hour boundaries, using local time even at DST changes.
        while (cursor < finish) {
            const date = new Date(cursor);
            const nextHour = cursor + (60 - date.getMinutes()) * 60000 - date.getSeconds() * 1000 - date.getMilliseconds();
            const next = Math.min(finish, nextHour);
            hours[date.getHours()] += (next - cursor) / 60_000;
            cursor = next;
        }
    }
    const ranking = Object.entries(usage).sort((a, b) => b[1] - a[1]);
    return { sessions: selected.length, seconds, hours, ranking, favorite: ranking[0]?.[0] ?? null };
}
