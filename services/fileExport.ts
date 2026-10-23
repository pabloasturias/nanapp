import { Capacitor, registerPlugin } from '@capacitor/core';
import { PreparedFileBridge, withPreparedFile } from './preparedFile';

const Files = registerPlugin<PreparedFileBridge & {
    saveFile(options: { name: string; mime: string; token: string; size: number }): Promise<{ cancelled?: boolean }>;
    shareFile(options: { name: string; mime: string; token: string; size: number }): Promise<void>;
}>('NanappFiles');

export async function shareFile(name:string,mime:string,data:Uint8Array):Promise<{cancelled:boolean;shared:boolean}> {
    if(Capacitor.getPlatform()==='android'){
        await withPreparedFile(Files,data,token=>Files.shareFile({name,mime,token,size:data.length}));
        return {cancelled:false,shared:true};
    }
    const file=new File([data as BlobPart],name,{type:mime});
    if(navigator.canShare?.({files:[file]})){
        try{await navigator.share({files:[file],title:'Un recuerdo de Nanapp'});return {cancelled:false,shared:true};}
        catch(error){if(error instanceof DOMException&&error.name==='AbortError')return {cancelled:true,shared:false};throw error;}
    }
    await saveFile(name,mime,data);return {cancelled:false,shared:false};
}

export async function saveFile(name: string, mime: string, data: Uint8Array) {
    if (Capacitor.getPlatform() === 'android') {
        return withPreparedFile(Files,data,token=>Files.saveFile({name,mime,token,size:data.length}));
    }
    const url = URL.createObjectURL(new Blob([data as BlobPart], { type: mime }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return { cancelled: false };
}
