import { Capacitor,registerPlugin } from '@capacitor/core';
import { MAX_VOICE_BYTES,MAX_VOICE_SECONDS,type VoiceRecording } from './voiceLibrary';
export type VoiceDraft=Pick<VoiceRecording,'data'|'mime'|'durationMs'>;
export const NativeVoice=registerPlugin<{startRecording():Promise<void>;finishRecording():Promise<VoiceDraft>;discardRecording():Promise<void>;clearPlayback():Promise<void>;preparePlayback(options:VoiceDraft & {id:string}):Promise<void>}>('NanappVoice');
let recorder:MediaRecorder|null=null,stream:MediaStream|null=null,started=0,pending:Promise<VoiceDraft>|null=null,rejectDraft:((reason:Error)=>void)|null=null,limitTimer:ReturnType<typeof setTimeout>|null=null,generation=0;
const release=()=>{stream?.getTracks().forEach(track=>track.stop());stream=null;if(limitTimer)clearTimeout(limitTimer);limitTimer=null;};
export async function startVoiceRecording():Promise<void>{
 if(Capacitor.getPlatform()==='android'){await NativeVoice.startRecording();return;}
 if(recorder||pending)throw new Error('Termina o descarta la grabación anterior.');
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw new Error('Este dispositivo no permite grabar aquí.');
 const request=++generation;let captured:MediaStream;try{captured=await navigator.mediaDevices.getUserMedia({audio:true});}catch{throw new Error('No se pudo activar el micrófono. Revisa su permiso y que no lo esté usando otra aplicación.');}if(request!==generation){captured.getTracks().forEach(track=>track.stop());throw new Error('Grabación cancelada.');}stream=captured;
 const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(value=>MediaRecorder.isTypeSupported(value));
 try{
  if(!mime)throw new Error('Formato de grabación no compatible.');
  recorder=new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:48000});const parts:Blob[]=[];
  let resolveCapture!:(value:VoiceDraft)=>void,rejectCapture!:(reason:Error)=>void;pending=new Promise<VoiceDraft>((resolve,reject)=>{resolveCapture=resolve;rejectCapture=reject;rejectDraft=reject;});void pending.catch(()=>{});
  const active=recorder;
  active.ondataavailable=event=>{if(request===generation&&event.data.size)parts.push(event.data);};
  active.onerror=()=>{if(request!==generation)return;release();rejectCapture(new Error('No se pudo grabar la voz.'));recorder=null;};
  active.onstop=async()=>{captured.getTracks().forEach(track=>track.stop());if(request!==generation)return;release();recorder=null;try{const blob=new Blob(parts,{type:mime});if(blob.size>MAX_VOICE_BYTES)throw new Error('La grabación ocupa demasiado. Prueba con una más corta.');const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('No se pudo leer la grabación.'));reader.readAsDataURL(blob);});if(request===generation)resolveCapture({data,mime:mime.split(';')[0] as VoiceDraft['mime'],durationMs:Math.min(MAX_VOICE_SECONDS*1000,Date.now()-started)});}catch(error){rejectCapture(error instanceof Error?error:new Error('No se pudo preparar la voz.'));}};
  started=Date.now();active.start();limitTimer=setTimeout(()=>{if(active.state==='recording')active.stop();},MAX_VOICE_SECONDS*1000);
 }catch(error){release();recorder=null;pending=null;throw error;}
}
export async function finishVoiceRecording():Promise<VoiceDraft>{
 if(Capacitor.getPlatform()==='android')return NativeVoice.finishRecording();
 if(!pending)throw new Error('No hay una grabación pendiente.');const finishing=pending;if(recorder?.state==='recording')recorder.stop();try{return await finishing;}finally{if(pending===finishing){pending=null;rejectDraft=null;}}
}
export async function discardVoiceRecording():Promise<void>{
 ++generation;if(Capacitor.getPlatform()==='android'){await NativeVoice.discardRecording();return;}
 rejectDraft?.(new Error('Grabación descartada.'));if(recorder?.state==='recording')recorder.stop();release();recorder=null;pending=null;rejectDraft=null;
}

if(typeof window!=='undefined')window.addEventListener('nanapp_stop_recording',()=>{void discardVoiceRecording().catch(()=>{});});
