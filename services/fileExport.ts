import { Capacitor, registerPlugin } from '@capacitor/core';

const Files = registerPlugin<{ saveFile(options: { name: string; mime: string; base64: string }): Promise<{ cancelled?: boolean }> }>('NanappFiles');

export async function saveFile(name: string, mime: string, data: Uint8Array) {
    if (Capacitor.getPlatform() === 'android') {
        let binary = '';
        for (let index = 0; index < data.length; index += 8192) binary += String.fromCharCode(...data.subarray(index, index + 8192));
        return Files.saveFile({ name, mime, base64: btoa(binary) });
    }
    const url = URL.createObjectURL(new Blob([data as BlobPart], { type: mime }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return { cancelled: false };
}
