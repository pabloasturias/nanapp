import { readVoiceLibrary,VOICE_LIBRARY_KEY } from './voiceLibrary';
import { readTodayEnabled,TODAY_ENABLED_KEY } from './todaySummary';
import { readFamily } from './babyProfiles';
import { parseLogs } from './toolLogs';
import { readStatistics } from './audioStatistics';
import { parseSoundHistory } from './soundHistory';
import { parseTreatments } from './treatments';
import { readAudioLedger } from './audioLedger';
import { readDeletedRecords } from './deletedRecords';
import { readSoundSelection } from './soundPreferences';
import { readListeningPreset } from './listeningPreset';
import { readMamaRecords,MAMA_KEYS } from './mamaRecords';
import { readReminders } from './reminders';
import { readProductFavorites,PRODUCT_FAVORITES_KEY } from './productCatalog';

export const isAppKey = (key: string) => /^(nanapp_|dw_)[a-zA-Z0-9_-]+$/.test(key) && !['nanapp_restore_journal','nanapp_safety_notice_version','nanapp_erase_pending','nanapp_backup_reminder'].includes(key);
export interface Backup { format: 'nanapp'; version: 1; createdAt: number; entries: Record<string, string> }

export function createBackup(data: Record<string, string>, now = Date.now()): Backup {
    const entries={...data};
    for(const kind of ['hydration','mood','rest'] as const){
        const previous=entries[`mama_${kind}`];
        if(entries[MAMA_KEYS[kind]]===undefined&&previous!==undefined){
            readMamaRecords(previous,kind);
            entries[MAMA_KEYS[kind]]=previous;
        }
    }
    return { format: 'nanapp', version: 1, createdAt: now,
        entries: Object.fromEntries(Object.entries(entries).filter(([key]) => isAppKey(key))) };
}

export function validateBackup(value: unknown): Backup {
    const backup = value as Backup;
    if (!backup || backup.format !== 'nanapp' || backup.version !== 1 || !Number.isFinite(backup.createdAt)
        || !backup.entries || typeof backup.entries !== 'object' || Array.isArray(backup.entries)
        || Object.entries(backup.entries).some(([key, value]) => !isAppKey(key) || typeof value !== 'string')
        || JSON.stringify(backup).length > 20_000_000) throw new Error('Copia no válida o de una versión incompatible.');
    readFamily(backup.entries.nanapp_babies ?? null, backup.entries.nanapp_active_baby ?? null);
    for (const [key, value] of Object.entries(backup.entries)) {
        if (key.startsWith('dw_tool_data_')) {
            const records = parseLogs<any>(value);
            const stringFields = ['id','title','content','reason','doctorName','professional','location','medName','dose','treatmentId','presentation','concentration','doseUnit','instructions','heightMethod','word','pronunciation','notes','food','vaccineName','note','batch','center','activity','startTime','icon','milestoneId','toothId','symptoms','orientation','type','side','quality','color','texture','unit','reaction','amount'];
            const numberFields = ['endTime','observedAt','durationMinutes','durationSeconds','weightKg','heightCm','headCm','amountMl','doseNumber'];
            for (const record of records) {
                if (stringFields.some(field => record[field] !== undefined && typeof record[field] !== 'string' && !(field === 'amount' && typeof record.amount === 'number'))
                    || numberFields.some(field => record[field] !== undefined && (!Number.isFinite(record[field]) || record[field] < 0))
                    || ['completed','pinned','manual','timeKnown'].some(field => record[field] !== undefined && typeof record[field] !== 'boolean')) throw new Error('La copia contiene registros con campos no válidos.');
                if (key === 'dw_tool_data_bottle' && (!Number.isFinite(record.amount) || record.amount <= 0 || !['ml','oz'].includes(record.unit))) throw new Error('La copia contiene una toma no válida.');
                const required: Record<string,string[]> = {
                    pediatrician_notes: ['content'], meds: ['medName'], first_words: ['word'], solids: ['food','reaction'],
                    routines: ['activity','startTime'], medical_agenda: ['reason'], teething: ['toothId'], milestones: ['milestoneId'], vaccines: ['vaccineName'], baby_story:['title','content']
                };
                if ((required[key.slice('dw_tool_data_'.length)] ?? []).some(field=>typeof record[field] !== 'string')) throw new Error('La copia contiene registros incompletos.');
            }
        }
        if(key===VOICE_LIBRARY_KEY)readVoiceLibrary(value);
        if(key===TODAY_ENABLED_KEY)readTodayEnabled(value);
        if (key === 'nanapp_stats') readStatistics(value);
        if (key === 'nanapp_audio_ledger') readAudioLedger(value);
        if (key === 'nanapp_deleted_records') readDeletedRecords(value);
        if (key === 'nanapp_active_sounds') readSoundSelection(value);
        if (key.startsWith('nanapp_listening_')) readListeningPreset(value);
        for(const kind of ['hydration','mood','rest'] as const)if(key===MAMA_KEYS[kind])readMamaRecords(value,kind);
        const parsed=key==='dw_tool_data_medical_agenda'?parseLogs<any>(value):[];
        if(parsed.some(log=>log.preparedItems!==undefined&&(!Array.isArray(log.preparedItems)||log.preparedItems.some((item:unknown)=>typeof item!=='string'))))throw new Error('La copia contiene una preparación de cita no válida.');
        if (key === 'nanapp_sound_history') parseSoundHistory(value);
        if (key === 'nanapp_treatments' || key.startsWith('nanapp_treatments_')) parseTreatments(value);
        if(key==='nanapp_reminders')readReminders(value);
        if(key===PRODUCT_FAVORITES_KEY)readProductFavorites(value);
        if (['nanapp_treatments', 'nanapp_reminders', 'nanapp_pediatrician_notes', 'dw_tools_active', 'nanapp_active_sounds', 'dw_fav_sounds', 'dw_fav_tools'].includes(key)
            && !Array.isArray(JSON.parse(value))) throw new Error('La copia contiene una lista no válida.');
    }
    return backup;
}

function base64(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(binary);
}
function unbase64(value: string): Uint8Array { return Uint8Array.from(atob(value), character => character.charCodeAt(0)); }
async function key(password: string, salt: Uint8Array) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: 210000, hash: 'SHA-256' }, material,
        { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function encryptBackup(backup: Backup, password: string): Promise<string> {
    if (password.length < 8) throw new Error('Usa una contraseña de al menos 8 caracteres.');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(password, salt), new TextEncoder().encode(JSON.stringify(backup)));
    return JSON.stringify({ format: 'nanapp-encrypted', version: 1, salt: base64(salt), iv: base64(iv), data: base64(new Uint8Array(ciphertext)) });
}
export async function decryptBackup(text: string, password: string): Promise<Backup> {
    if (text.length > 30_000_000) throw new Error('El archivo es demasiado grande.');
    const envelope = JSON.parse(text);
    if (envelope?.format !== 'nanapp-encrypted' || envelope.version !== 1 || typeof envelope.data !== 'string'
        || typeof envelope.iv !== 'string' || typeof envelope.salt !== 'string') throw new Error('Este archivo no es una copia protegida de Nanapp.');
    const salt = unbase64(envelope.salt), iv = unbase64(envelope.iv);
    if (salt.length !== 16 || iv.length !== 12) throw new Error('Copia no válida.');
    let plaintext;
    try { plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as BufferSource }, await key(password, salt), unbase64(envelope.data) as BufferSource); }
    catch { throw new Error('La contraseña no es correcta o el archivo está dañado.'); }
    return validateBackup(JSON.parse(new TextDecoder().decode(plaintext)));
}
