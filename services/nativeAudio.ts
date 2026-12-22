import { Capacitor,registerPlugin } from '@capacitor/core';
import { SoundType } from '../types';
import { SoundSession,parseSoundHistory } from './soundHistory';
import { saveSoundSessions } from './audioHistoryStore';
import { NativeStorage } from './StorageService';

export interface NativePlaybackState { playing: boolean; paused: boolean; sound: SoundType | null; remaining: number | null; volume?:number; voiceId?: string; voiceName?: string }
export const NativeAudio = registerPlugin<{
    configureWidget(options:{sound:string;label:string;volume:number;seconds:number|null;babyId?:string;voiceId?:string;queue?:readonly string[]}):Promise<void>;
    pinWidget():Promise<{supported:boolean}>;
    getSafetyNotice(): Promise<{acknowledged: boolean}>;
    acknowledgeSafetyNotice(): Promise<void>;
    eraseLocalData(): Promise<void>;
    setQueue(options: {sounds: string[]}): Promise<void>;
    startService(options: {label: string; soundFile: string; volume: number; babyId?: string; timerSeconds: number | null; queue?: readonly string[]; voiceId?:string}): Promise<void>;
    pauseService(): Promise<void>;
    stopService(): Promise<void>;
    setVolume(options: {volume: number}): Promise<void>;
    setTimer(options: {seconds: number | null}): Promise<void>;
    setBaby(options: {babyId: string | null}): Promise<void>;
    getState(): Promise<NativePlaybackState>;
    getHistory(): Promise<{sessions: SoundSession[]}>;
    acknowledgeHistory(options: {sessions: SoundSession[]}): Promise<void>;
    addListener(name: 'notificationAction', listener: (state: NativePlaybackState & {action: string}) => void): Promise<{remove(): Promise<void>}>;
}>('NativeAudioService');

let pending = Promise.resolve();
export function syncNativeHistory(): Promise<void> {
    if (Capacitor.getPlatform() !== 'android') return Promise.resolve();
    const operation = pending.catch(() => {}).then(async () => {
        const result = await NativeAudio.getHistory();
        const sessions = parseSoundHistory(JSON.stringify(result.sessions));
        if (!sessions.length) return;
        saveSoundSessions(sessions);
        await NativeStorage.flush();
        // Delete only after successful persistence; reimporting a checkpoint is idempotent.
        await NativeAudio.acknowledgeHistory({sessions});
    });
    pending = operation;
    return operation;
}
