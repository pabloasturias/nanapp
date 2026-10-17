import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { audioSnapshot, readAudioSnapshot } from '../audioHistoryStore';

export function useSoundHistory() {
    const subscribe=useCallback((notify:()=>void)=>{
        window.addEventListener('nanapp_statistics_changed',notify);
        return ()=>window.removeEventListener('nanapp_statistics_changed',notify);
    },[]);
    const snapshot=useSyncExternalStore(subscribe,audioSnapshot,()=> '[null,null,null]');
    return useMemo(()=>{try{return {sessions:readAudioSnapshot(snapshot).sessions,unavailable:false};}
        catch{return {sessions:[],unavailable:true};}},[snapshot]);
}
