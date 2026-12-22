import { readVoiceLibrary,VOICE_LIBRARY_KEY } from '../services/voiceLibrary';
import { NativeVoice,discardVoiceRecording } from '../services/voiceRecorder';
import React, { useState } from 'react';
import { NativeStorage } from '../services/StorageService';
import { Backup, createBackup, decryptBackup, encryptBackup } from '../services/backup';
import { saveFile } from '../services/fileExport';
import { Capacitor } from '@capacitor/core';
import { syncNativeHistory, NativeAudio } from '../services/nativeAudio';
import { completedBackup, persistBackupReminder, readBackupReminder, BACKUP_REMINDER_KEY } from '../services/backupReminder';
import { cancelNativeReminders } from '../services/privacyCleanup';

export const BackupPanel: React.FC<{onBusyChange?:(busy:boolean)=>void}> = ({onBusyChange}) => {
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [pending, setPending] = useState<Backup | null>(null);
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const inputClass = 'w-full p-3 rounded-xl bg-slate-950 border border-slate-600 text-sm text-white';
    const exportData = async (name: string) => {
        await syncNativeHistory();
        await NativeStorage.flush();
        const snapshot = NativeStorage.getAllData();
        const encrypted = await encryptBackup(createBackup(snapshot), password);
        const result = await saveFile(name, 'application/octet-stream', new TextEncoder().encode(encrypted));
        let reminderUpdated = true;
        if (!result.cancelled) {
            try { await persistBackupReminder(NativeStorage, completedBackup(readBackupReminder(NativeStorage.getItem(BACKUP_REMINDER_KEY)),snapshot)); }
            catch { reminderUpdated = false; }
        }
        return {...result,reminderUpdated};
    };
    const run = async (action: () => Promise<void>) => {
        setBusy(true); onBusyChange?.(true); setMessage('');
        try { await action(); }
        catch (error) { setMessage(error instanceof Error ? error.message : 'No se ha podido completar la operación.'); }
        finally { setBusy(false); onBusyChange?.(false); }
    };
    const inspect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        setPending(null);
        if (!file) return;
        void run(async () => {
            if (file.size > 30_000_000) throw new Error('El archivo es demasiado grande.');
            const backup = await decryptBackup(await file.text(), password);
            setPending(backup);
        });
    };
    const names = pending ? JSON.parse(pending.entries.nanapp_babies ?? '[]').map((baby: { name: string }) => baby.name).join(', ') : '';
    const records = pending ? Object.entries(pending.entries).filter(([key]) => key.startsWith('dw_tool_data_') || (key === 'nanapp_sound_history' && !pending.entries.nanapp_audio_ledger))
        .reduce((total, [, value]) => total + JSON.parse(value).length, 0) : 0;
    const voiceRecords=pending?readVoiceLibrary(pending.entries[VOICE_LIBRARY_KEY]??null).recordings.length:0;
    const soundRecords = pending?.entries.nanapp_audio_ledger ? JSON.parse(pending.entries.nanapp_audio_ledger).sessions.length : 0;
    return <div className="bg-slate-800/30 p-5 rounded-3xl border border-slate-700/30 space-y-3">
        <h3 className="text-sm font-semibold text-slate-200">Copia protegida de tus datos</h3>
        <p className="text-xs text-slate-400">Guarda perfiles, registros, voces y ajustes en un archivo cifrado. Tú eliges dónde guardarlo. Nanapp no lo envía a un servidor.</p>
        <label className="block text-xs text-slate-300">Contraseña de la copia
            <input type="password" autoComplete="new-password" value={password} disabled={busy}
                onChange={event => { setPassword(event.target.value); setPending(null); }} className={`${inputClass} mt-2`} />
        </label>
        <label className="block text-xs text-slate-300">Repite la contraseña para crear una copia
            <input type="password" autoComplete="new-password" value={confirmation} disabled={busy}
                onChange={event => setConfirmation(event.target.value)} className={`${inputClass} mt-2`} />
        </label>
        <p className="text-xs text-amber-200">Conserva esta contraseña: sin ella no se puede recuperar el archivo.</p>
        <button type="button" disabled={busy || password.length < 8 || password !== confirmation} className="w-full py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold disabled:opacity-40"
            onClick={() => void run(async () => {
                const result = await exportData(`nanapp-copia-${new Date().toISOString().slice(0, 10)}.nanapp`);
                setMessage(result.cancelled ? 'Guardado cancelado.' : result.reminderUpdated ? 'Archivo de copia creado. Guárdalo en un lugar que puedas recuperar.' : 'El archivo se ha creado, pero no se pudo actualizar el recordatorio. Comprueba dónde lo guardaste.');
            })}>Crear copia</button>
        <label className={`block text-center p-3 rounded-xl border border-slate-500 text-sm text-slate-200 ${busy || !password ? 'opacity-40' : 'cursor-pointer'}`}>
            Abrir una copia
            <input aria-label="Abrir una copia de Nanapp" type="file" accept=".nanapp,application/octet-stream,application/json" disabled={busy || !password}
                onChange={inspect} className="sr-only" />
        </label>
        {pending && <div className="p-3 rounded-xl bg-slate-950 border border-amber-400/30 space-y-3">
            <p className="text-sm text-white">Copia del {new Date(pending.createdAt).toLocaleString()}</p>
            <p className="text-xs text-slate-300">Perfiles: {names || 'Sin perfiles'} · {records + soundRecords} registros · {voiceRecords} voces</p>
            <p className="text-xs text-amber-200">Reemplazará los datos de este dispositivo. Antes guardarás una copia de los datos actuales con la contraseña indicada. La reproducción se detendrá y la app se reiniciará.</p>
            <p className="text-xs text-slate-300">Los avisos programados en este móvil se cancelarán. Los de la copia no se programan automáticamente: revísalos en Mis avisos después de recuperar.</p>
            <button type="button" disabled={busy} className="w-full py-3 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm disabled:opacity-40"
                onClick={() => void run(async () => {
                    if (password !== confirmation) throw new Error('Repite la contraseña para guardar la copia de seguridad anterior.');
                    if (Capacitor.getPlatform() === 'android') await NativeAudio.stopService();
                    else window.dispatchEvent(new Event('nanapp_stop_audio'));
                    await syncNativeHistory();
                    const result = await exportData(`nanapp-antes-de-recuperar-${Date.now()}.nanapp`);
                    if (result.cancelled) { setMessage('Recuperación cancelada. Tus datos no han cambiado.'); return; }
                    await discardVoiceRecording();
                    if(Capacitor.getPlatform()==='android')await NativeVoice.clearPlayback();
                    await cancelNativeReminders();
                    await NativeStorage.restoreData(pending.entries);
                    window.location.reload();
                })}>Reemplazar con esta copia</button>
            <button type="button" disabled={busy} onClick={() => setPending(null)} className="text-xs text-slate-300">Cancelar recuperación</button>
        </div>}
        {busy && <p role="status" className="text-xs text-indigo-200">Preparando los datos…</p>}
        {message && <p role="status" className="text-xs text-slate-200">{message}</p>}
    </div>;
};
