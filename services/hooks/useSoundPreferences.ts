import { useEffect,useState } from 'react';
import { NativeStorage } from '../StorageService';
import { SoundType } from '../../types';
import { DEFAULT_ACTIVE_SOUNDS,readSoundSelection } from '../soundPreferences';
export { DEFAULT_ACTIVE_SOUNDS } from '../soundPreferences';
export const AVAILABLE_SOUNDS:SoundType[]=Object.values(SoundType).filter(sound=>sound!==SoundType.PARENT_VOICE);

export function useSoundPreferences() {
    const [preferences,setPreferences]=useState(()=>{
        try {return {ids:readSoundSelection(NativeStorage.getItem('nanapp_active_sounds')),unavailable:false};}
        catch {return {ids:[...DEFAULT_ACTIVE_SOUNDS],unavailable:true};}
    });
    useEffect(()=>{
        if(!preferences.unavailable)NativeStorage.setItem('nanapp_active_sounds',JSON.stringify(preferences.ids));
    },[preferences]);
    const toggleSoundVisibility=(soundId:string)=>setPreferences(current=>{
        if(current.unavailable || !AVAILABLE_SOUNDS.includes(soundId as SoundType))return current;
        if(current.ids.includes(soundId))return current.ids.length>1?{...current,ids:current.ids.filter(id=>id!==soundId)}:current;
        return current.ids.length<8?{...current,ids:[...current.ids,soundId]}:current;
    });
    const reorderSounds=(ids:string[])=>setPreferences(current=>{
        if(current.unavailable)return current;
        try {const next=readSoundSelection(JSON.stringify(ids));return {...current,ids:next};}catch{return current;}
    });
    return {activeSoundIds:preferences.ids,availableSoundIds:AVAILABLE_SOUNDS,preferencesUnavailable:preferences.unavailable,toggleSoundVisibility,reorderSounds};
}
