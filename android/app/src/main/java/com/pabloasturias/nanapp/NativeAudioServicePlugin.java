package com.pabloasturias.nanapp;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.util.Log;
import com.getcapacitor.JSObject;
import com.getcapacitor.JSArray;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "NativeAudioService",
    permissions = {
        @Permission(
            alias = "notifications",
            strings = { Manifest.permission.POST_NOTIFICATIONS }
        )
    }
)
public class NativeAudioServicePlugin extends Plugin {
    private static final String TAG = "NativeAudioService";
    private static NativeAudioServicePlugin instance;
    private int playbackRequest = 0;
    private String selectedBabyId;
    private boolean babySelected = false;
    private java.util.ArrayList<String> selectedQueue = SoundCatalog.defaults();

    private java.util.ArrayList<String> queueFrom(JSArray ids) throws Exception {
        java.util.ArrayList<String> result = new java.util.ArrayList<>();
        if (ids == null || ids.length() > 8) throw new Exception("Invalid queue");
        for (int i = 0; i < ids.length(); i++) {
            String file = SoundCatalog.file(ids.getString(i));
            if (file == null || NanappVoicePlugin.VOICE_FILE.equals(file) || result.contains(file)) throw new Exception("Invalid queue");
            result.add(file);
        }
        return result;
    }

    @PluginMethod
    public void setQueue(PluginCall call) {
        try {
            java.util.ArrayList<String> next = queueFrom(call.getArray("sounds"));
            getActivity().runOnUiThread(() -> {
                selectedQueue = next;
                AudioForegroundService.updateQueue(next);
                call.resolve();
            });
        } catch (Exception error) { call.reject("Cannot update sound queue", error); }
    }

    @PluginMethod
    public void eraseLocalData(PluginCall call) {
        playbackRequest++;
        getActivity().runOnUiThread(() -> { try {
            AudioForegroundService.finishPlayback();
            getContext().stopService(new Intent(getContext(), AudioForegroundService.class));
            NativeSoundHistory.erase(getContext());
            SafetyNotice.erase(getContext());
            NanappVoicePlugin.eraseActive();
            NanappVoicePlugin.eraseFiles(getContext());
            NanappWidget.erase(getContext());
            NanappFilesPlugin.erasePrivateFiles(getContext());
            selectedBabyId = null; babySelected = false; selectedQueue = SoundCatalog.defaults();
            call.resolve();
        } catch (Exception error) { call.reject("Cannot finish local data erasure", error); } });
    }

    @Override
    public void load() {
        super.load();
        instance = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (instance == this) instance = null;
        super.handleOnDestroy();
    }

    // Método estático para que el Servicio pueda avisar al Plugin
    public static void onNotificationAction(String action) {
        if (instance != null) {
            JSObject ret = AudioForegroundService.playbackState();
            ret.put("action", action);
            instance.notifyListeners("notificationAction", ret, true);
        }
    }

    @PluginMethod
    public void configureWidget(PluginCall call){try{String sound=call.getString("sound","WHITE_NOISE"),file=SoundCatalog.file(sound);if(file==null)throw new Exception("Invalid widget sound");float volume=call.getFloat("volume",.08f);if(!Float.isFinite(volume)||volume<0||volume>1)throw new Exception("Invalid widget volume");Double seconds=call.getDouble("seconds");if(seconds!=null&&(!Double.isFinite(seconds)||seconds<0||seconds>43200))throw new Exception("Invalid widget timer");String label=NanappVoicePlugin.VOICE_FILE.equals(file)?call.getString("label","Tu voz"):SoundCatalog.label(file);if(label.length()>100)throw new Exception("Invalid widget label");java.util.ArrayList<String> queue=call.getArray("queue")==null?selectedQueue:queueFrom(call.getArray("queue"));if(!NanappWidget.config(getContext()).edit().putString("sound",file).putString("label",label).putFloat("volume",volume).putInt("seconds",seconds==null?-1:(int)Math.ceil(seconds)).putString("babyId",call.getString("babyId")).putString("voiceId",call.getString("voiceId")).putString("queue",new org.json.JSONArray(queue).toString()).commit())throw new Exception("Cannot save widget");NanappWidget.updateAll(getContext());call.resolve();}catch(Exception error){call.reject("No se pudo actualizar el widget.",error);}}
    @PluginMethod
    public void pinWidget(PluginCall call){getActivity().runOnUiThread(()->{android.appwidget.AppWidgetManager manager=android.appwidget.AppWidgetManager.getInstance(getContext());boolean supported=Build.VERSION.SDK_INT>=26&&manager.isRequestPinAppWidgetSupported();if(supported)manager.requestPinAppWidget(new android.content.ComponentName(getContext(),NanappWidget.class),null,null);call.resolve(new JSObject().put("supported",supported));});}

    @PluginMethod
    public void getSafetyNotice(PluginCall call) {
        JSObject result = new JSObject();
        result.put("acknowledged", SafetyNotice.isAcknowledged(getContext()));
        call.resolve(result);
    }

    @PluginMethod
    public void acknowledgeSafetyNotice(PluginCall call) {
        try { SafetyNotice.acknowledge(getContext()); NanappWidget.updateAll(getContext()); call.resolve(); }
        catch (Exception error) { call.reject("Cannot persist safety notice", error); }
    }

    @PluginMethod
    public void startService(PluginCall call) {
        if (!SafetyNotice.isAcknowledged(getContext())) { call.reject("Read the safety notice before playback"); return; }
        call.getData().put("requestId", ++playbackRequest);
        if (Build.VERSION.SDK_INT >= 33) {
            if (getPermissionState("notifications") != PermissionState.GRANTED) {
                requestPermissionForAlias("notifications", call, "checkPermissionCallback");
                return;
            }
        }
        executeStartService(call);
    }

    @PermissionCallback
    private void checkPermissionCallback(PluginCall call) {
        // Android permits media playback with a foreground service even when drawer notifications are denied.
        executeStartService(call);
    }

    private void executeStartService(PluginCall call) {
        if (!SafetyNotice.isAcknowledged(getContext())) { call.reject("Read the safety notice before playback"); return; }
        if (call.getInt("requestId", -1) != playbackRequest) { call.reject("Playback request cancelled"); return; }
        String label = call.getString("label", "Nanapp activo");
        String soundFile = call.getString("soundFile", "white_noise.wav");
        Float volume = call.getFloat("volume", 0.5f);
        
        try {
            NativePlaybackPolicy.requireVolume(volume);
            Double seconds = call.getDouble("timerSeconds");
            NativePlaybackPolicy.requireTimer(seconds);
            NativePlaybackPolicy.requireSound(soundFile);
            if (NanappVoicePlugin.VOICE_FILE.equals(soundFile) && !NanappVoicePlugin.playbackReady(getContext(),call.getString("voiceId"))) throw new Exception("Elige y prepara esta voz desde Nanapp antes de escucharla.");
            if (call.getArray("queue") != null) selectedQueue = queueFrom(call.getArray("queue"));
            if (!soundFile.equals(SoundCatalog.file(soundFile.replace(".wav", "").toUpperCase(java.util.Locale.ROOT)))) throw new Exception("Invalid sound file");
            Intent serviceIntent = new Intent(getContext(), AudioForegroundService.class);
            serviceIntent.putExtra("inputExtra", label);
            serviceIntent.putExtra("soundFile", soundFile);
            serviceIntent.putExtra("voiceId",call.getString("voiceId"));
            serviceIntent.putStringArrayListExtra("soundQueue", new java.util.ArrayList<>(selectedQueue));
            serviceIntent.putExtra("volume", volume);
            serviceIntent.putExtra("babyId", babySelected ? selectedBabyId : call.getString("babyId"));
            serviceIntent.putExtra("timerSeconds", seconds == null ? -1.0 : seconds);
            
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                getContext().startForegroundService(serviceIntent);
            } else {
                getContext().startService(serviceIntent);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void getState(PluginCall call) {
        getActivity().runOnUiThread(() -> call.resolve(AudioForegroundService.playbackState()));
    }

    @PluginMethod
    public void getHistory(PluginCall call) {
        getActivity().runOnUiThread(() -> { try {
            AudioForegroundService.checkpointPlayback();
            JSObject result = new JSObject();
            result.put("sessions", NativeSoundHistory.get(getContext()).snapshot());
            call.resolve(result);
        } catch (Exception error) { call.reject("No se pudo leer el historial de nanas", error); } });
    }

    @PluginMethod
    public void acknowledgeHistory(PluginCall call) {
        try {
            JSArray sessions = call.getArray("sessions");
            if (sessions == null) { call.reject("Missing sessions"); return; }
            NativeSoundHistory.get(getContext()).acknowledge(sessions);
            call.resolve();
        } catch (Exception error) { call.reject("No se pudo confirmar el historial", error); }
    }

    @PluginMethod
    public void setBaby(PluginCall call) {
        getActivity().runOnUiThread(() -> { try {
            selectedBabyId = call.getString("babyId");
            babySelected = true;
            AudioForegroundService.selectBaby(selectedBabyId);
            call.resolve();
        } catch (Exception error) { call.reject("No se pudo cambiar el perfil", error); } });
    }

    @PluginMethod
    public void pauseService(PluginCall call) {
        playbackRequest++;
        getActivity().runOnUiThread(() -> { try {
            AudioForegroundService.pausePlayback();
            call.resolve();
        } catch (Exception error) { call.reject("No se pudo pausar la nana", error); } });
    }

    @PluginMethod
    public void stopService(PluginCall call) {
        playbackRequest++;
        getActivity().runOnUiThread(() -> { try {
            AudioForegroundService.finishPlayback();
            Intent serviceIntent = new Intent(getContext(), AudioForegroundService.class);
            getContext().stopService(serviceIntent);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        } });
    }

    @PluginMethod
    public void setVolume(PluginCall call) {
        getActivity().runOnUiThread(() -> { try {
            Float volume = call.getFloat("volume", 0.5f);
            if (!Float.isFinite(volume) || volume < 0 || volume > 1) { call.reject("Invalid volume"); return; }
            AudioForegroundService.changeVolume(volume);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        } });
    }

    @PluginMethod
    public void setTimer(PluginCall call) {
        try {
            Double seconds = call.getDouble("seconds");
            NativePlaybackPolicy.requireTimer(seconds);
            AudioForegroundService.scheduleTimer(seconds == null ? -1.0 : seconds);
            call.resolve();
        } catch (Exception error) { call.reject("No se pudo ajustar el temporizador", error); }
    }
}
