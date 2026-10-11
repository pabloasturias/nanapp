package com.pabloasturias.nanapp;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.util.Log;
import com.getcapacitor.JSObject;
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

    @Override
    public void load() {
        super.load();
        instance = this;
    }

    // Método estático para que el Servicio pueda avisar al Plugin
    public static void onNotificationAction(String action) {
        if (instance != null) {
            JSObject ret = new JSObject();
            ret.put("action", action);
            instance.notifyListeners("notificationAction", ret);
        }
    }

    @PluginMethod
    public void startService(PluginCall call) {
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
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            executeStartService(call);
        } else {
            call.reject("Permission not granted");
        }
    }

    private void executeStartService(PluginCall call) {
        String label = call.getString("label", "Nanapp activo");
        String soundFile = call.getString("soundFile", "white_noise.wav");
        Float volume = call.getFloat("volume", 0.5f);
        
        try {
            Intent serviceIntent = new Intent(getContext(), AudioForegroundService.class);
            serviceIntent.putExtra("inputExtra", label);
            serviceIntent.putExtra("soundFile", soundFile);
            serviceIntent.putExtra("volume", volume);
            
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
    public void stopService(PluginCall call) {
        try {
            Intent serviceIntent = new Intent(getContext(), AudioForegroundService.class);
            getContext().stopService(serviceIntent);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void setVolume(PluginCall call) {
        try {
            // Updating the initial UI volume must not start a foreground service without playback.
            if (!AudioForegroundService.isRunning()) {
                call.resolve();
                return;
            }
            Float volume = call.getFloat("volume", 0.5f);
            Intent serviceIntent = new Intent(getContext(), AudioForegroundService.class);
            serviceIntent.putExtra("action", "set_volume");
            serviceIntent.putExtra("volume", volume);
            
            getContext().startService(serviceIntent);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }
}
