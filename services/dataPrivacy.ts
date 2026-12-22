export const ERASE_PENDING_KEY = 'nanapp_erase_pending';
export const BACKUP_REMINDER_KEY = 'nanapp_backup_reminder';
export function isFamilyContent(key: string): boolean {
    return key === 'nanapp_voice_library' || key === 'nanapp_babies' || key.startsWith('dw_tool_data_') || key.startsWith('nanapp_treatments')
        || ['nanapp_audio_ledger','nanapp_sound_history','nanapp_stats','nanapp_pediatrician_notes','nanapp_deleted_records',
            'nanapp_mama_hydration','nanapp_mama_mood','nanapp_mama_rest','mama_hydration','mama_mood','mama_rest','nanapp_reminders'].includes(key);
}
export function familySummary(data: Record<string,string>) {
    let profiles = 0, records = 0, sessions = 0, voices=0, unavailable = false;
    for (const [key, saved] of Object.entries(data)) {
        if (!isFamilyContent(key) || key.startsWith('mama_') && data['nanapp_'+key] !== undefined) continue;
        try {
            const value = JSON.parse(saved);
            if(key==='nanapp_voice_library'){if(!value||!Array.isArray(value.recordings))throw new Error('Invalid voices');voices=value.recordings.length;}
            else if (key === 'nanapp_babies') profiles = Array.isArray(value) ? value.length : 0;
            else if (key === 'nanapp_audio_ledger') sessions = Array.isArray(value.sessions) ? value.sessions.length : 0;
            else if (key === 'nanapp_sound_history') { if (!data.nanapp_audio_ledger && Array.isArray(value)) sessions = value.length; }
            else if (key === 'nanapp_deleted_records' && Array.isArray(value)) records += value.reduce((count,batch)=>count+(Array.isArray(batch.records)?batch.records.length:0),0);
            else if (Array.isArray(value)) records += value.length;
        } catch { unavailable = true; }
    }
    return {profiles,records,sessions,voices,unavailable,hasContent:profiles+records+sessions+voices>0 || unavailable};
}
// Local change detector, not an identifier, signature or security primitive.
export function familyFingerprint(data: Record<string,string>): string {
    const entries = Object.entries(data).filter(([key]) => isFamilyContent(key)).sort(([a],[b]) => a.localeCompare(b));
    let hash = 2166136261;
    for (const [key,value] of entries) {
        const text = `${key.length}:${key}${value.length}:${value}`;
        for (let index=0;index<text.length;index++) hash = Math.imul(hash ^ text.charCodeAt(index),16777619) >>> 0;
    }
    return hash.toString(16);
}
