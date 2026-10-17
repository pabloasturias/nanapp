import { Preferences } from '@capacitor/preferences';
import { isAppKey } from './backup';

export class SyncStorage {
  private cache: Record<string, string> = Object.create(null);
  private pending: Promise<void> = Promise.resolve();
  private failures = new Map<string, unknown>();
  public isReady = false;
  private restoring = false;

  private report(key: string, error: unknown) {
    console.error('Storage operation failed', key, error);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nanapp_storage_error'));
    }
  }

  async init() {
    // Read the local mirror first so a native read failure never produces an empty fallback.
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key !== null) {
          const value = localStorage.getItem(key);
          if (value !== null) this.cache[key] = value;
        }
      }
    } catch (error) { this.report('local mirror', error); }

    let recovering = this.cache.nanapp_restore_journal !== undefined;
    try {
      const { keys } = await Preferences.keys();
      const nativeKeys = new Set(keys);
      if (nativeKeys.has('nanapp_restore_journal') || recovering) {
        recovering = true;
        const { value } = await Preferences.get({ key: 'nanapp_restore_journal' });
        const before = JSON.parse(value ?? this.cache.nanapp_restore_journal ?? 'null');
        if (!before || typeof before !== 'object' || Array.isArray(before)
            || Object.entries(before).some(([key, value]) => !isAppKey(key) || typeof value !== 'string')) throw new Error('Invalid recovery journal');
        await this.writeNativeSnapshot(before, keys);
        for (const key of Object.keys(this.cache).filter(isAppKey)) { delete this.cache[key]; localStorage.removeItem(key); }
        for (const [key, value] of Object.entries(before)) { this.cache[key] = value as string; localStorage.setItem(key, value as string); }
        await Preferences.remove({ key: 'nanapp_restore_journal' });
        delete this.cache.nanapp_restore_journal;
        localStorage.removeItem('nanapp_restore_journal');
        nativeKeys.delete('nanapp_restore_journal');
        for (const key of keys.filter(isAppKey)) nativeKeys.delete(key);
        Object.keys(before).forEach(key => nativeKeys.add(key));
      }
      for (const key of nativeKeys) {
        const { value } = await Preferences.get({ key });
        if (value !== null) this.cache[key] = value;
      }
      for (const [key, value] of Object.entries(this.cache)) {
        if (!nativeKeys.has(key)) {
          try { await Preferences.set({ key, value }); }
          catch (error) { this.failures.set(key, error); this.report(key, error); }
        }
      }
    } catch (error) { this.report('native initialization', error); if (recovering) throw error; }
    this.isReady = true;
  }

  getItem(key: string): string | null {
    if (!this.isReady) return localStorage.getItem(key);
    return this.cache[key] ?? null;
  }

  private enqueue(key: string, operation: () => Promise<void>) {
    // Preserve invocation order even when the native bridge completes requests asynchronously.
    this.pending = this.pending.then(operation).then(() => {
      this.failures.delete(key);
    }).catch(error => {
      this.failures.set(key, error);
      this.report(key, error);
    });
  }

  setItem(key: string, value: string) {
    if (this.restoring) throw new Error('Restore in progress');
    this.cache[key] = value;
    try { localStorage.setItem(key, value); }
    catch (error) { this.report(key, error); }
    this.enqueue(key, () => Preferences.set({ key, value }));
  }

  removeItem(key: string) {
    if (this.restoring) throw new Error('Restore in progress');
    delete this.cache[key];
    try { localStorage.removeItem(key); }
    catch (error) { this.report(key, error); }
    this.enqueue(key, () => Preferences.remove({ key }));
  }

  async flush() {
    await this.pending;
    if (this.failures.size) throw new Error('Some data could not be persisted');
  }

  getAllData(): Record<string, string> { return { ...this.cache }; }

  private async writeNativeSnapshot(data: Record<string, string>, existing: string[]) {
    for (const [key, value] of Object.entries(data)) await Preferences.set({ key, value });
    for (const key of existing.filter(key => isAppKey(key) && !(key in data))) await Preferences.remove({ key });
  }

  async restoreData(data: Record<string, string>) {
    if (this.restoring || Object.entries(data).some(([key, value]) => !isAppKey(key) || typeof value !== 'string')) throw new Error('Invalid restore');
    this.restoring = true;
    const before = Object.fromEntries(Object.entries(this.cache).filter(([key]) => isAppKey(key)));
    const allKeys = [...new Set([...Object.keys(before), ...Object.keys(data)])];
    let recoveryFailed = false;
    try {
      await this.flush();
      // A durable journal makes an interrupted restore recoverable on the next launch.
      localStorage.setItem('nanapp_restore_journal',JSON.stringify(before));
      await Preferences.set({ key: 'nanapp_restore_journal', value: JSON.stringify(before) });
      await this.writeNativeSnapshot(data, allKeys);
      for (const key of allKeys) localStorage.removeItem(key);
      for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value);
      await Preferences.remove({ key: 'nanapp_restore_journal' });
      localStorage.removeItem('nanapp_restore_journal');
      for (const key of allKeys) delete this.cache[key];
      Object.assign(this.cache, data);
    } catch (error) {
      try {
        await this.writeNativeSnapshot(before, allKeys);
        for (const key of allKeys) localStorage.removeItem(key);
        for (const [key, value] of Object.entries(before)) localStorage.setItem(key, value);
        await Preferences.remove({ key: 'nanapp_restore_journal' });
        localStorage.removeItem('nanapp_restore_journal');
      } catch { recoveryFailed = true; this.report('restore recovery', error); }
      if (recoveryFailed) throw new Error('No se ha podido recuperar la copia anterior. Cierra y vuelve a abrir Nanapp antes de guardar más datos; el diario de recuperación se conserva.');
      throw error;
    } finally { this.restoring = recoveryFailed; }
  }
}
export const NativeStorage = new SyncStorage();
