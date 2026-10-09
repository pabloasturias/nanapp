import { Preferences } from '@capacitor/preferences';

export class SyncStorage {
  private cache: Record<string, string> = Object.create(null);
  private pending: Promise<void> = Promise.resolve();
  private failures = new Map<string, unknown>();
  public isReady = false;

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

    try {
      const { keys } = await Preferences.keys();
      const nativeKeys = new Set(keys);
      for (const key of keys) {
        const { value } = await Preferences.get({ key });
        if (value !== null) this.cache[key] = value;
      }
      for (const [key, value] of Object.entries(this.cache)) {
        if (!nativeKeys.has(key)) {
          try { await Preferences.set({ key, value }); }
          catch (error) { this.failures.set(key, error); this.report(key, error); }
        }
      }
    } catch (error) { this.report('native initialization', error); }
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
    this.cache[key] = value;
    try { localStorage.setItem(key, value); }
    catch (error) { this.report(key, error); }
    this.enqueue(key, () => Preferences.set({ key, value }));
  }

  removeItem(key: string) {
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
}
export const NativeStorage = new SyncStorage();
