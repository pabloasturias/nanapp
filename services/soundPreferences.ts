import { SoundType } from '../types';
export const DEFAULT_ACTIVE_SOUNDS = ['WHITE_NOISE','RAIN','BROWN_NOISE','OCEAN','HAIR_DRYER','SHUSH','WAVES','LULLABY'];
export function readSoundSelection(saved:string|null):string[] {
    if(saved===null)return [...DEFAULT_ACTIVE_SOUNDS];
    const ids=JSON.parse(saved);
    if(!Array.isArray(ids)||ids.length>8||ids.some(id=>(!Object.values(SoundType).includes(id)||id===SoundType.PARENT_VOICE))||new Set(ids).size!==ids.length)throw new Error('Invalid sound selection');
    return ids;
}
