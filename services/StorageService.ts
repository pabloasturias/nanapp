import { Preferences } from '@capacitor/preferences';

class SyncStorage {
  private cache: Record<string, string> = {};
  public isReady = false;

  async init() {
    try {
        const { keys } = await Preferences.keys();
        for (const key of keys) {
            const { value } = await Preferences.get({ key });
            if (value !== null) {
                this.cache[key] = value;
            }
        }
        
        // Migrate from localStorage if Preferences is empty for this key
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && !(key in this.cache)) {
                const val = localStorage.getItem(key);
                if (val) {
                    this.cache[key] = val;
                    Preferences.set({ key, value: val }); // Async migrate
                }
            }
        }
        this.isReady = true;
    } catch (e) {
        console.error("Storage init failed", e);
        this.isReady = true; // Fallback
    }
  }

  getItem(key: string): string | null {
    if (!this.isReady) {
        // Fallback to localStorage if accessed before init (e.g. during initial render)
        return localStorage.getItem(key);
    }
    return this.cache[key] !== undefined ? this.cache[key] : null;
  }

  setItem(key: string, value: string) {
    this.cache[key] = value;
    try {
        Preferences.set({ key, value });
        localStorage.setItem(key, value); // Keep mirror for Drive Backup
    } catch(e) {}
  }
  
  removeItem(key: string) {
      delete this.cache[key];
      try {
        Preferences.remove({ key });
        localStorage.removeItem(key);
      } catch(e) {}
  }

  getAllData(): Record<string, string> {
      return { ...this.cache };
  }
}

export const NativeStorage = new SyncStorage();
