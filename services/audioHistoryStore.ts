import { NativeStorage } from './StorageService';
import { AUDIO_LEDGER_KEY, mergeSoundSessions, readAudioLedger } from './audioLedger';
import { SoundSession } from './soundHistory';

export function audioSnapshot() {
    return JSON.stringify([NativeStorage.getItem(AUDIO_LEDGER_KEY), NativeStorage.getItem('nanapp_stats'), NativeStorage.getItem('nanapp_sound_history')]);
}
export function readAudioSnapshot(snapshot: string) {
    const [saved, stats, history] = JSON.parse(snapshot);
    return readAudioLedger(saved, stats, history);
}
export function saveSoundSessions(sessions: SoundSession[]) {
    const previous = readAudioSnapshot(audioSnapshot());
    const next = mergeSoundSessions(previous, sessions);
    // One value holds both history and totals. Keep old keys untouched for recovery.
    NativeStorage.setItem(AUDIO_LEDGER_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('nanapp_statistics_changed'));
}
