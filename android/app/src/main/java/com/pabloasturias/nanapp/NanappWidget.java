package com.pabloasturias.nanapp;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.*;
import android.os.Build;
import android.os.Bundle;
import android.widget.RemoteViews;
import com.getcapacitor.JSObject;

public class NanappWidget extends AppWidgetProvider {
    static final String PREFS="NanappWidget",TOGGLE="com.pabloasturias.nanapp.WIDGET_TOGGLE",TIMER="com.pabloasturias.nanapp.WIDGET_TIMER";
    static final String PLAY="com.pabloasturias.nanapp.WIDGET_PLAY",PAUSE="com.pabloasturias.nanapp.WIDGET_PAUSE";
    static android.content.SharedPreferences config(Context context){return context.getSharedPreferences(PREFS,Context.MODE_PRIVATE);}
    static void updateAll(Context context){try{AppWidgetManager manager=AppWidgetManager.getInstance(context);int[] ids=manager.getAppWidgetIds(new ComponentName(context,NanappWidget.class));for(int id:ids)render(context,manager,id);}catch(RuntimeException error){android.util.Log.w("NanappWidget","Cannot refresh widget",error);}}
    @Override public void onUpdate(Context context,AppWidgetManager manager,int[] ids){for(int id:ids)render(context,manager,id);}
    @Override public void onAppWidgetOptionsChanged(Context context,AppWidgetManager manager,int id,Bundle options){render(context,manager,id);}
    @Override public void onReceive(Context context,Intent intent){
        super.onReceive(context,intent);
        if(PAUSE.equals(intent.getAction())){
            // A pause never launches a foreground service or starts audio.
            AudioForegroundService.pausePlayback();
            updateAll(context);
        }else if(TIMER.equals(intent.getAction())&&SafetyNotice.isAcknowledged(context)){
            // Preserve the action from previously placed widgets.
            config(context).edit().putInt("seconds",900).apply();AudioForegroundService.widgetTimer();updateAll(context);
        }
    }
    private static PendingIntent open(Context context){return PendingIntent.getActivity(context,81,new Intent(context,MainActivity.class).setData(android.net.Uri.parse("nanapp://sounds")).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
    private static void render(Context context,AppWidgetManager manager,int id){
        RemoteViews views=new RemoteViews(context.getPackageName(),R.layout.nanapp_widget);
        JSObject state=AudioForegroundService.playbackState();boolean active=state.optBoolean("playing"),paused=state.optBoolean("paused"),ready=SafetyNotice.isAcknowledged(context);
        String file=config(context).getString("sound","white_noise.wav");String label=(active||paused)?state.optString("label","Tus nanas"):config(context).getString("label","Ruido Blanco");
        boolean voiceAvailable=!NanappVoicePlugin.VOICE_FILE.equals(file)||NanappVoicePlugin.playbackReady(context,config(context).getString("voiceId",null));
        String status=!ready?"Abre Nanapp":!active&&!paused&&!voiceAvailable?"Elige una voz":active?"Sonando":paused?"En pausa":"Lista para sonar";
        views.setTextViewText(R.id.widget_title,label);views.setTextViewText(R.id.widget_status,status);
        views.setContentDescription(R.id.widget_root,"Nanapp · "+label+" · "+status);
        views.setContentDescription(R.id.widget_play,"Reproducir "+label);
        views.setContentDescription(R.id.widget_pause,"Pausar "+label);
        views.setFloat(R.id.widget_play,"setAlpha",active ? .55f : 1f);
        views.setFloat(R.id.widget_pause,"setAlpha",active ? 1f : .55f);
        views.setOnClickPendingIntent(R.id.widget_root,open(context));views.setOnClickPendingIntent(R.id.widget_title,open(context));
        if(ready&&(active||paused||voiceAvailable)){
            Intent command=new Intent(context,AudioForegroundService.class).setAction(PLAY);
            PendingIntent play=Build.VERSION.SDK_INT>=26?PendingIntent.getForegroundService(context,84,command,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE):PendingIntent.getService(context,84,command,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_play,play);
        }else{views.setOnClickPendingIntent(R.id.widget_play,open(context));}
        Intent pause=new Intent(context,NanappWidget.class).setAction(PAUSE);
        views.setOnClickPendingIntent(R.id.widget_pause,PendingIntent.getBroadcast(context,85,pause,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
        manager.updateAppWidget(id,views);
    }
    static void erase(Context context)throws java.io.IOException{if(!config(context).edit().clear().commit())throw new java.io.IOException("Cannot erase widget data");updateAll(context);}
}
