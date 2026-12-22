import { Preferences } from '@capacitor/preferences';
import { isAppKey } from './backup';
import { ERASE_PENDING_KEY } from './dataPrivacy';

// Kept only in the local mirror, never in a family backup or native migration.
export const PENDING_WRITES_KEY='__nanapp_pending_writes_v1';
type PendingWrite={value:string|null;base:string|null;revision:number};
export class SyncStorage {
  private cache: Record<string, string> = Object.create(null);
  private pending: Promise<void> = Promise.resolve();
  private failures = new Map<string, unknown>();
  private dirty = new Map<string,PendingWrite>();
  private confirmed = new Map<string,string|null>();
  private writeRevision=0;
  public isReady = false;

  hasPendingWrites(keys?:readonly string[]):boolean {return [...this.dirty.keys()].some(key=>!keys||keys.includes(key));}
  private savePendingJournal(){
    try{if(this.dirty.size)localStorage.setItem(PENDING_WRITES_KEY,JSON.stringify(Object.fromEntries(this.dirty)));else localStorage.removeItem(PENDING_WRITES_KEY);}
    catch(error){this.report('pending mirror',error);}
  }
  private loadPendingJournal(){
    const saved=localStorage.getItem(PENDING_WRITES_KEY);if(saved===null)return;
    const value=JSON.parse(saved);
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.entries(value).some(([key,item])=>key===PENDING_WRITES_KEY||!item||typeof item!=='object'||!('value'in item)||!('base'in item)||!['string','object'].includes(typeof item.value)||item.value!==null&&typeof item.value!=='string'||item.base!==null&&typeof item.base!=='string'))throw new Error('No se pudieron leer los cambios pendientes. Los datos se conservan.');
    for(const [key,item]of Object.entries(value))this.dirty.set(key,{...(item as PendingWrite),revision:++this.writeRevision});
  }
  private queueWrite(key:string,entry:PendingWrite){
    this.pending=this.pending.then(async()=>{
      if(entry.value===null)await Preferences.remove({key});else await Preferences.set({key,value:entry.value});
      this.confirmed.set(key,entry.value);this.failures.delete(key);
      const latest=this.dirty.get(key);
      if(latest?.revision===entry.revision)this.dirty.delete(key);
      else if(latest)latest.base=entry.value;
      this.savePendingJournal();
    }).catch(error=>{this.failures.set(key,error);this.report(key,error);});
  }
  private markWrite(key:string,value:string|null){
    const previous=this.dirty.get(key),entry={value,base:previous?previous.base:this.confirmed.get(key)??null,revision:++this.writeRevision};
    this.dirty.set(key,entry);this.savePendingJournal();this.queueWrite(key,entry);
  }
  private restoring = false;
  private erasing = false;

  private report(key: string, error: unknown) {
    console.error('Storage operation failed', key, error);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nanapp_storage_error'));
    }
  }

  async init(cleanNativeData: () => Promise<void> = async () => {}) {
    this.isReady = false;
    // Read the local mirror first so a native read failure never produces an empty fallback.
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key !== null && key!==PENDING_WRITES_KEY && !key.startsWith('CapacitorStorage.')) {
          const value = localStorage.getItem(key);
          if (value !== null) this.cache[key] = value;
        this.confirmed.set(key,value);
        }
      }
    } catch (error) { this.report('local mirror', error); }

    this.loadPendingJournal();
    let recovering = this.cache.nanapp_restore_journal !== undefined || this.cache[ERASE_PENDING_KEY] !== undefined;
    try {
      const { keys } = await Preferences.keys();
      const nativeKeys = new Set(keys);
      if (nativeKeys.has(ERASE_PENDING_KEY) || this.cache[ERASE_PENDING_KEY] !== undefined) {
        this.erasing = true;
        recovering = true;
        await cleanNativeData();
        await this.finishErasure();
        this.erasing = false;
        this.isReady = true;
        return;
      }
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
        if (key.startsWith('CapacitorStorage.')) continue;
        const { value } = await Preferences.get({ key });
        if (value !== null) this.cache[key] = value;
      }
      // Only a recorded unconfirmed write may supersede an existing native value.
      for(const [key,entry]of [...this.dirty]){
        const native=this.confirmed.get(key)??null;
        if(native!==entry.base&&native!==entry.value)throw new Error('Hay cambios pendientes que no coinciden con los datos nativos. Se conservan ambas copias.');
        if(entry.value===null)delete this.cache[key];else this.cache[key]=entry.value;
        if(native===entry.value)this.dirty.delete(key);else this.queueWrite(key,entry);
      }
      await this.pending;this.savePendingJournal();
      for (const [key, value] of Object.entries(this.cache)) {
        if (!nativeKeys.has(key)&&!this.dirty.has(key)) {
          try { await Preferences.set({ key, value });this.confirmed.set(key,value); }
          catch (error) { this.failures.set(key, error); this.report(key, error); }
        }
      }
    } catch (error) {
      this.report('native initialization', error);
      // A mirror can be older than the native store. Never mount writable forms
      // after a partial read, or a default/old history could replace newer data.
      throw error;
    }
    this.isReady = true;
  }

  getItem(key: string): string | null {
    if (!this.isReady) return localStorage.getItem(key);
    return this.cache[key] ?? null;
  }

  setItem(key: string, value: string) {
    if (!this.isReady || this.restoring || this.erasing) throw new Error('Data operation in progress');
    this.markWrite(key,value);
    this.cache[key] = value;
    try { localStorage.setItem(key, value); }
    catch (error) { this.report(key, error); }

    if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('nanapp_storage_changed',{detail:{key}}));
  }

  removeItem(key: string) {
    if (!this.isReady || this.restoring || this.erasing) throw new Error('Data operation in progress');
    this.markWrite(key,null);
    delete this.cache[key];
    try { localStorage.removeItem(key); }
    catch (error) { this.report(key, error); }

  }

  async flush() {
    if (!this.isReady) throw new Error('Storage initialization has not completed');
    for(const [key,entry]of this.dirty)if(this.failures.has(key))this.queueWrite(key,entry);
    await this.pending;
    if (this.failures.size) throw new Error('Some data could not be persisted');
  }

  getAllData(): Record<string, string> { return { ...this.cache }; }
  isErasing(): boolean { return this.erasing || this.cache[ERASE_PENDING_KEY] !== undefined; }

  private async finishErasure() {
    const {keys} = await Preferences.keys();
    for (const key of keys) if (key !== ERASE_PENDING_KEY) await Preferences.remove({key});
    const mirrorKeys = Array.from({length:localStorage.length},(_,index)=>localStorage.key(index)).filter((key):key is string=>key!==null && key!==ERASE_PENDING_KEY);
    for (const key of mirrorKeys) localStorage.removeItem(key);
    await Preferences.remove({key:ERASE_PENDING_KEY});
    localStorage.removeItem(ERASE_PENDING_KEY);
    this.cache = Object.create(null);
    this.failures.clear();this.dirty.clear();this.confirmed.clear();
  }

  async eraseAllData(cleanNativeData: () => Promise<void>) {
    if (this.restoring) throw new Error('Hay una recuperación en curso. Espera a que termine.');
    this.erasing = true;
    await this.pending;
    // Keep the intent durable until every store is empty. Never restore an old family snapshot.
    localStorage.setItem(ERASE_PENDING_KEY,'1');
    await Preferences.set({key:ERASE_PENDING_KEY,value:'1'});
    await cleanNativeData();
    await this.finishErasure();
    // Stay write-locked until reload so mounted components cannot re-create deleted records.
  }

  private async writeNativeSnapshot(data: Record<string, string>, existing: string[]) {
    for (const [key, value] of Object.entries(data)) await Preferences.set({ key, value });
    for (const key of existing.filter(key => isAppKey(key) && !(key in data))) await Preferences.remove({ key });
  }

  async restoreData(data: Record<string, string>) {
    if (!this.isReady || this.restoring || this.erasing || Object.entries(data).some(([key, value]) => !isAppKey(key) || typeof value !== 'string')) throw new Error('Invalid restore');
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
