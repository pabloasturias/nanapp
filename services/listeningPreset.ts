import { SoundType } from '../types';
export interface ListeningPreset {sound:SoundType;volume:number;minutes:number|null}
export function matchesListeningPreset(preset:ListeningPreset|null,current:ListeningPreset):boolean {
    return preset!==null&&preset.sound===current.sound&&Math.abs(preset.volume-current.volume)<0.005&&preset.minutes===current.minutes;
}
export const presetKey=(babyId:string)=>`nanapp_listening_${babyId}`;
export function readListeningPreset(saved:string|null):ListeningPreset|null {
    if(saved===null)return null;
    const value=JSON.parse(saved);
    if(!value||!Object.values(SoundType).includes(value.sound)||!Number.isFinite(value.volume)||value.volume<0||value.volume>1||!(value.minutes===null||Number.isFinite(value.minutes)&&value.minutes>=10&&value.minutes<=720))throw new Error('Configuración de nana no válida.');
    return {sound:value.sound,volume:value.volume,minutes:value.minutes};
}

export async function persistListeningPreset(storage:{getItem(key:string):string|null;setItem(key:string,value:string):unknown;removeItem(key:string):unknown;flush():Promise<void>},babyId:string,preset:ListeningPreset):Promise<void>{
    const key=presetKey(babyId),next=JSON.stringify(preset),previous=storage.getItem(key);
    readListeningPreset(next);
    try{storage.setItem(key,next);await storage.flush();}
    catch{
        try{if(previous===null)storage.removeItem(key);else storage.setItem(key,previous);await storage.flush();}
        catch{throw new Error('No se pudo confirmar la recuperación de los ajustes. Cierra y vuelve a abrir Nanapp antes de seguir.');}
        throw new Error('No se han podido guardar los ajustes. Se conservan los anteriores; vuelve a intentarlo.');
    }
}
