package com.pabloasturias.nanapp;

import android.Manifest;
import android.media.MediaRecorder;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Base64;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.*;

@CapacitorPlugin(name="NanappVoice",permissions={@Permission(alias="microphone",strings={Manifest.permission.RECORD_AUDIO})})
public class NanappVoicePlugin extends Plugin {
    static final String VOICE_FILE="parent_voice.wav"; // MediaPlayer detects the recorded container from its header.
    private static NanappVoicePlugin instance;
    private boolean foreground=true;
    @Override public void load(){super.load();instance=this;}
    static void eraseActive(){if(instance!=null){++instance.revision;instance.discardInternal();}}
    private MediaRecorder recorder;
    private JSObject draft;
    private long started;
    private int revision;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private File temporary(){return new File(getContext().getNoBackupFilesDir(),"nanapp-voice-recording.tmp");}
    static File playbackFile(android.content.Context context){return new File(context.getNoBackupFilesDir(),VOICE_FILE);}
    static boolean playbackReady(android.content.Context context,String id){return NativePlaybackPolicy.preparedVoiceMatches(playbackFile(context),id);}
    @PluginMethod public void startRecording(PluginCall call){
        call.getData().put("recordRevision",++revision);
        if(getPermissionState("microphone")!=PermissionState.GRANTED){requestPermissionForAlias("microphone",call,"microphoneResult");return;}
        begin(call);
    }
    @PermissionCallback private void microphoneResult(PluginCall call){if(getPermissionState("microphone")!=PermissionState.GRANTED){call.reject("Permite el micrófono para grabar tu voz.");return;}handler.post(()->begin(call));}
    private void begin(PluginCall call){getActivity().runOnUiThread(()->{
        if(call.getInt("recordRevision",-1)!=revision){call.reject("Grabación cancelada.");return;}
        if(!foreground){call.reject("Vuelve a Nanapp para grabar tu voz.");return;}
        if(recorder!=null||draft!=null){call.reject("Termina o descarta la grabación anterior.");return;}
        try{
            if(!SafetyNotice.isAcknowledged(getContext()))throw new IOException("Lee primero las indicaciones de uso.");
            AudioForegroundService.pausePlayback();
            NativeAudioServicePlugin.onNotificationAction("recording");
            recorder=new MediaRecorder();recorder.setAudioSource(MediaRecorder.AudioSource.MIC);recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);recorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);recorder.setAudioChannels(1);recorder.setAudioSamplingRate(44100);recorder.setAudioEncodingBitRate(48000);recorder.setMaxDuration(60000);recorder.setMaxFileSize(500000);recorder.setOutputFile(temporary().getAbsolutePath());
            recorder.setOnInfoListener((source,what,extra)->{if(source==recorder&&(what==MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED||what==MediaRecorder.MEDIA_RECORDER_INFO_MAX_FILESIZE_REACHED))finishInternal();});
            recorder.setOnErrorListener((source,what,extra)->{if(source==recorder)discardInternal();});
            recorder.prepare();recorder.start();started=SystemClock.elapsedRealtime();handler.postDelayed(this::finishInternal,60000);call.resolve();
        }catch(Exception error){discardInternal();call.reject("No se pudo iniciar la grabación.",error);}
    });}
    private void finishInternal(){
        if(recorder==null)return;handler.removeCallbacksAndMessages(null);long duration=Math.min(60000,SystemClock.elapsedRealtime()-started);
        try{recorder.stop();recorder.release();recorder=null;File file=temporary();if(duration<500||file.length()==0||file.length()>500000)throw new IOException("Grabación demasiado corta o grande");byte[] bytes=new byte[(int)file.length()];try(FileInputStream input=new FileInputStream(file)){int offset=0,n;while(offset<bytes.length&&(n=input.read(bytes,offset,bytes.length-offset))>0)offset+=n;if(offset!=bytes.length)throw new IOException("Lectura incompleta");}draft=new JSObject().put("mime","audio/mp4").put("data",Base64.encodeToString(bytes,Base64.NO_WRAP)).put("durationMs",duration);
        }catch(Exception error){draft=null;if(recorder!=null){try{recorder.release();}catch(Exception ignored){}recorder=null;}}
        finally{temporary().delete();}
    }
    @PluginMethod public void finishRecording(PluginCall call){getActivity().runOnUiThread(()->{finishInternal();if(draft==null){call.reject("No se pudo recuperar la grabación. Prueba a grabar de nuevo.");return;}JSObject result=draft;draft=null;call.resolve(result);});}
    private void discardInternal(){handler.removeCallbacksAndMessages(null);if(recorder!=null){try{recorder.stop();}catch(Exception ignored){}try{recorder.release();}catch(Exception ignored){}recorder=null;}draft=null;temporary().delete();}
    @PluginMethod public void discardRecording(PluginCall call){++revision;getActivity().runOnUiThread(()->{discardInternal();call.resolve();});}
    @PluginMethod public void preparePlayback(PluginCall call){
        try{String encoded=call.getString("data",""),mime=call.getString("mime","");if(encoded.length()>666668||!java.util.Arrays.asList("audio/mp4","audio/webm","audio/ogg").contains(mime))throw new IOException("Invalid voice");byte[] bytes=Base64.decode(encoded,Base64.NO_WRAP);NativePlaybackPolicy.prepareVoice(playbackFile(getContext()),call.getString("id"),bytes);call.resolve();}catch(Exception error){call.reject("No se pudo preparar tu voz.",error);}
    }
    @PluginMethod public void clearPlayback(PluginCall call){getActivity().runOnUiThread(()->{try{AudioForegroundService.forgetVoice();File file=playbackFile(getContext());NativePlaybackPolicy.clearVoiceIdentity(file);if(file.exists()&&!file.delete())throw new IOException("Cannot clear voice");if(VOICE_FILE.equals(NanappWidget.config(getContext()).getString("sound","")))NanappWidget.config(getContext()).edit().remove("sound").remove("label").remove("voiceId").commit();NanappWidget.updateAll(getContext());call.resolve();}catch(Exception error){call.reject("No se pudo retirar la voz preparada.",error);}});}
    @Override protected void handleOnResume(){foreground=true;super.handleOnResume();}
    @Override protected void handleOnPause(){foreground=false;finishInternal();super.handleOnPause();}
    @Override protected void handleOnDestroy(){++revision;discardInternal();if(instance==this)instance=null;super.handleOnDestroy();}
    static void eraseFiles(android.content.Context context)throws IOException{for(String name:new String[]{VOICE_FILE+".id",VOICE_FILE+".id.tmp",VOICE_FILE,VOICE_FILE+".tmp","nanapp-voice-recording.tmp"}){File file=new File(context.getNoBackupFilesDir(),name);if(file.exists()&&!file.delete())throw new IOException("Cannot erase voice");}}
}
