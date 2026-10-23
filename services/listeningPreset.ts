import { SoundType } from '../types';
export interface ListeningPreset {sound:SoundType;volume:number;minutes:number|null}
export const presetKey=(babyId:string)=>`nanapp_listening_${babyId}`;
export function readListeningPreset(saved:string|null):ListeningPreset|null {
    if(saved===null)return null;
    const value=JSON.parse(saved);
    if(!value||!Object.values(SoundType).includes(value.sound)||!Number.isFinite(value.volume)||value.volume<0||value.volume>1||!(value.minutes===null||Number.isFinite(value.minutes)&&value.minutes>=10&&value.minutes<=720))throw new Error('Configuración de nana no válida.');
    return {sound:value.sound,volume:value.volume,minutes:value.minutes};
}
