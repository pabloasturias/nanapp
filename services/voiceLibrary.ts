export const VOICE_LIBRARY_KEY='nanapp_voice_library';
export const MAX_VOICES=3,MAX_VOICE_SECONDS=60,MAX_VOICE_BYTES=500000;
export interface VoiceRecording {id:string;name:string;createdAt:number;durationMs:number;mime:'audio/mp4'|'audio/webm'|'audio/ogg';data:string}
export interface VoiceLibrary {selectedId:string|null;recordings:VoiceRecording[]}
export function readVoiceLibrary(saved:string|null):VoiceLibrary {
 if(saved===null)return {selectedId:null,recordings:[]};const value=JSON.parse(saved);
 if(!value||!Array.isArray(value.recordings)||value.recordings.length>MAX_VOICES||!(value.selectedId===null||typeof value.selectedId==='string'))throw new Error('No se han podido leer tus voces. Los datos se conservan.');
 for(const item of value.recordings){
  if(!item||typeof item.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(item.id)||typeof item.name!=='string'||!item.name.trim()||item.name.length>60||!Number.isFinite(item.createdAt)||item.createdAt<0||!Number.isFinite(item.durationMs)||item.durationMs<500||item.durationMs>MAX_VOICE_SECONDS*1000+1000||!['audio/mp4','audio/webm','audio/ogg'].includes(item.mime)||typeof item.data!=='string'||!item.data.length||item.data.length>Math.ceil(MAX_VOICE_BYTES/3)*4||item.data.length%4!==0||item.data.length/4*3-(item.data.endsWith('==')?2:item.data.endsWith('=')?1:0)>MAX_VOICE_BYTES||!/^[A-Za-z0-9+/]*={0,2}$/.test(item.data))throw new Error('La grabación no es válida o es demasiado grande.');
 }
 if(new Set(value.recordings.map((item:VoiceRecording)=>item.id)).size!==value.recordings.length||value.selectedId!==null&&!value.recordings.some((item:VoiceRecording)=>item.id===value.selectedId))throw new Error('La selección de voz no es válida.');
 return value;
}
export function selectedVoice(saved:string|null):VoiceRecording|null {const library=readVoiceLibrary(saved);return library.recordings.find(item=>item.id===library.selectedId)??null;}
export function voiceDataUrl(voice:VoiceRecording):string {return `data:${voice.mime};base64,${voice.data}`;}

export function saveVoiceSnapshot(saved:string|null,voice:VoiceRecording):VoiceLibrary {
 const library=readVoiceLibrary(saved),others=library.recordings.filter(item=>item.id!==voice.id);
 if(others.length>=MAX_VOICES)throw new Error('Ya tienes tres voces. Puedes retirar una para guardar otra.');
 return readVoiceLibrary(JSON.stringify({selectedId:voice.id,recordings:[...others,voice]}));
}
