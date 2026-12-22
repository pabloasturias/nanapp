package com.pabloasturias.nanapp;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.media.AudioManager;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;
import android.util.Log;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.io.InputStream;
import android.media.MediaPlayer;
import android.content.res.AssetFileDescriptor;
import com.getcapacitor.JSObject;
import java.util.UUID;
import java.util.Locale;

public class AudioForegroundService extends Service {
    public static final String CHANNEL_ID = "NanappAudioServiceChannel";
    public static final String ACTION_PAUSE = "com.pabloasturias.nanapp.ACTION_PAUSE";
    public static final String ACTION_PLAY = "com.pabloasturias.nanapp.ACTION_PLAY";
    public static final String ACTION_STOP = "com.pabloasturias.nanapp.ACTION_STOP";
    public static final String ACTION_DISMISS = "com.pabloasturias.nanapp.ACTION_DISMISS";
    
    public static final String ACTION_PREVIOUS = "com.pabloasturias.nanapp.ACTION_PREVIOUS";
    public static final String ACTION_NEXT = "com.pabloasturias.nanapp.ACTION_NEXT";
    public static final String ACTION_TIMER_15 = "com.pabloasturias.nanapp.ACTION_TIMER_15";
    private java.util.ArrayList<String> soundQueue = SoundCatalog.defaults();
    private boolean pausedSelection = false;
    private Bitmap cachedArt;
    static void updateQueue(java.util.ArrayList<String> queue) {
        AudioForegroundService target = instance;
        if (target == null) return;
        target.soundQueue = new java.util.ArrayList<>(queue);
        if (!target.playing && target.pausedPlayer == null && !target.pausedSelection) return;
        target.updatePlaybackState(target.playing ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED);
        target.updateNotification(target.currentLabel, target.playing);
    }
    private static final String TAG = "NanappAudioService";
    private static volatile boolean running = false;
    private static volatile AudioForegroundService instance;
    private static volatile long requestedDeadline = 0;
    private static volatile boolean timerRequested = false;

    public static void scheduleTimer(double seconds) {
        requestedDeadline = seconds >= 0 ? SystemClock.elapsedRealtime() + (long) (seconds * 1000) : 0;
        timerRequested = true;
        AudioForegroundService target = instance;
        if (target != null) target.timerHandler.post(() -> {
            if (instance == target) target.applyRequestedTimer();
        });
    }

    public static boolean isRunning() {
        return running;
    }
    static void finishPlayback() {
        if (instance != null) instance.stopAudio();
    }
    static void checkpointPlayback() {
        if (instance != null && instance.playing) instance.checkpointHistory(true);
    }
    static void pausePlayback() {
        AudioForegroundService target = instance;
        if (target == null) return;
        target.pauseAudio();
        target.updatePlaybackState(PlaybackStateCompat.STATE_PAUSED);
        target.updateNotification(target.currentLabel, false);
        target.stopForeground(false);
    }
    static void selectBaby(String id) {
        AudioForegroundService target = instance;
        if (target == null || java.util.Objects.equals(target.babyId,id)) return;
        target.checkpointHistory(false);
        target.babyId = id;
        if (target.playing) target.beginHistory();
    }
    static void changeVolume(float volume) {
        AudioForegroundService target = instance;
        if (target == null || !Float.isFinite(volume) || volume < 0f || volume > 1f) return;
        if (Math.abs(target.currentVolume - volume) < .000001f) return;
        target.currentVolume = volume;
        if (target.playing) target.rampVolumeTo(volume, 120);
        else { target.outputVolume = volume; target.applyPlayerVolumes(); }
    }
    private MediaSessionCompat mediaSession;
    private NotificationManager notificationManager;
    private String currentLabel = "Sonido activo";
    private PowerManager.WakeLock wakeLock;
    private String currentSoundFile = null;
    private String voiceId;
    static void widgetTimer(){if(instance!=null)instance.timerForFifteen();}
    static void forgetVoice(){if(instance!=null&&NanappVoicePlugin.VOICE_FILE.equals(instance.currentSoundFile)){instance.stopAudio();instance.stopSelf();}}
    private float currentVolume = 0.5f;
    private float outputVolume = 0f;
    private float timerGain = 1f;
    private int timerGainRevision = 0;
    private int volumeRampRevision = 0;
    private void applyPlayerVolumes() {
        float value = Math.max(0f, Math.min(1f, outputVolume * timerGain));
        if (currentPlayer != null) currentPlayer.setVolume(value, value);
        if (nextPlayer != null) nextPlayer.setVolume(value, value);
    }
    private void rampVolumeTo(float destination, long milliseconds) {
        final int revision=++volumeRampRevision;
        final long started=SystemClock.elapsedRealtime();
        final float from = outputVolume;
        Runnable ramp=new Runnable(){@Override public void run(){
            if(revision!=volumeRampRevision||!playing)return;
            float progress=Math.min(1f,(SystemClock.elapsedRealtime()-started)/(float)milliseconds);
            float eased = progress * progress * (3f - 2f * progress);
            try{
                outputVolume = from + (destination - from) * eased;
                applyPlayerVolumes();
            }catch(IllegalStateException ignored){return;}
            if(progress<1f)timerHandler.postDelayed(this,20);
        }};
        ramp.run();
    }
    private void rampInVolume() {
        outputVolume = 0f;
        applyPlayerVolumes();
        rampVolumeTo(currentVolume, 1200);
    }
    private AudioManager audioManager;
    private AudioFocusRequest focusRequest;
    private MediaPlayer pausedPlayer;
    private boolean playing = false;
    private String babyId;
    private String sessionId;
    private long sessionStartedAt;
    private long sessionElapsedAt;
    private final Runnable historyCheckpoint = new Runnable() { @Override public void run() {
        checkpointHistory(true);
        if (playing) timerHandler.postDelayed(this, 15000);
    }};
    private final Handler timerHandler = new Handler(Looper.getMainLooper());
    private long timerDeadline = 0;
    private long pausedTimerMs = -1;
    private static final long TIMER_FADE_MS = 8000;
    private final Runnable fadeTimer = new Runnable() { @Override public void run() {
        if (!playing || timerDeadline <= 0) return;
        float remaining = Math.max(0, timerDeadline - SystemClock.elapsedRealtime());
        float fraction = Math.min(1f, remaining / TIMER_FADE_MS);
        timerGain = fraction * fraction * (3f - 2f * fraction);
        try { applyPlayerVolumes(); } catch (IllegalStateException ignored) { return; }
        if (remaining > 0) timerHandler.postDelayed(this, 40);
    }};
    private void scheduleTimerFade() {
        timerHandler.removeCallbacks(fadeTimer);
        final int revision = ++timerGainRevision;
        if (playing && timerDeadline > 0) {
            long untilFade = Math.max(0, timerDeadline - SystemClock.elapsedRealtime() - TIMER_FADE_MS);
            if (untilFade == 0) { fadeTimer.run(); return; }
            else timerHandler.postDelayed(fadeTimer, untilFade);
        }
        if (!playing || timerGain >= 1f) { timerGain = 1f; applyPlayerVolumes(); return; }
        // Extending/disabling a timer during its fade restores volume gradually too.
        final float from = timerGain;
        final long started = SystemClock.elapsedRealtime();
        Runnable restore = new Runnable() { @Override public void run() {
            if (revision != timerGainRevision || !playing) return;
            float progress = Math.min(1f, (SystemClock.elapsedRealtime() - started) / 300f);
            float eased = progress * progress * (3f - 2f * progress);
            timerGain = from + (1f - from) * eased;
            try { applyPlayerVolumes(); } catch (IllegalStateException ignored) { return; }
            if (progress < 1f) timerHandler.postDelayed(this, 20);
        }};
        restore.run();
    }
    private final Runnable expireTimer = new Runnable() { @Override public void run() {
        if (timerDeadline > 0 && SystemClock.elapsedRealtime() >= timerDeadline) {
            stopSelf();
        } else if (timerDeadline > 0) timerHandler.postDelayed(this, timerDeadline - SystemClock.elapsedRealtime());
    }};
    private final AudioManager.OnAudioFocusChangeListener focusListener = change -> {
        if (change < 0) {
            pauseAudio();
            updatePlaybackState(PlaybackStateCompat.STATE_PAUSED);
            updateNotification(currentLabel, false);
            stopForeground(false);
            NativeAudioServicePlugin.onNotificationAction(ACTION_PAUSE);
        }
    };
    private final BroadcastReceiver noisyReceiver = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            pauseAudio();
            updatePlaybackState(PlaybackStateCompat.STATE_PAUSED);
            updateNotification(currentLabel, false);
            stopForeground(false);
            NativeAudioServicePlugin.onNotificationAction(ACTION_PAUSE);
        }
    };

    private final BroadcastReceiver buttonReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String action = intent.getAction();
            Log.d(TAG, "Botón pulsado: " + action);
            
            if (ACTION_PAUSE.equals(action)) {
                pauseAudio();
                updatePlaybackState(PlaybackStateCompat.STATE_PAUSED);
                updateNotification(currentLabel, false);
                stopForeground(false);
            } else if (ACTION_PLAY.equals(action)) {
                if (promoteToForeground()) playAudio();
            } else if (ACTION_PREVIOUS.equals(action)) {
                moveSound(-1);
            } else if (ACTION_NEXT.equals(action)) {
                moveSound(1);
            } else if (ACTION_TIMER_15.equals(action)) {
                timerForFifteen();
            } else if (ACTION_STOP.equals(action)) {
                stopSelf();
            } else if (ACTION_DISMISS.equals(action)) {
                stopSelf();
            }
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        running = true;
        instance = this;
        notificationManager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
        mediaSession = new MediaSessionCompat(this, "NanappSession");
        
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override
            public void onPlay() {
                super.onPlay();
                Log.d(TAG, "MediaSession callback: onPlay");
                if (promoteToForeground()) playAudio();
            }

            @Override
            public void onPause() {
                super.onPause();
                Log.d(TAG, "MediaSession callback: onPause");
                pauseAudio();
                updatePlaybackState(PlaybackStateCompat.STATE_PAUSED);
                updateNotification(currentLabel, false);
                stopForeground(false);
            }

            @Override public void onSkipToNext() { moveSound(1); }
            @Override public void onSkipToPrevious() { moveSound(-1); }
            @Override public void onCustomAction(String action, Bundle extras) {
                if (ACTION_TIMER_15.equals(action)) timerForFifteen();
            }
            @Override
            public void onStop() {
                super.onStop();
                Log.d(TAG, "MediaSession callback: onStop");
                stopSelf();
            }
        });

        PowerManager powerManager = (PowerManager) getSystemService(POWER_SERVICE);
        if (powerManager != null) {
            wakeLock = powerManager.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Nanapp::AudioWakeLock");
        }
        
        updateMetadata(currentLabel);
        mediaSession.setSessionActivity(openAppIntent());
        mediaSession.setActive(true);

        IntentFilter filter = new IntentFilter();
        filter.addAction(ACTION_PAUSE);
        filter.addAction(ACTION_PREVIOUS);
        filter.addAction(ACTION_NEXT);
        filter.addAction(ACTION_TIMER_15);
        filter.addAction(ACTION_PLAY);
        filter.addAction(ACTION_STOP);
        filter.addAction(ACTION_DISMISS);
        // Keep playback commands private on every supported Android version.
        ContextCompat.registerReceiver(this, buttonReceiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED);
        IntentFilter noisy = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        ContextCompat.registerReceiver(this, noisyReceiver, noisy, ContextCompat.RECEIVER_NOT_EXPORTED);
    }

    private String timerSummary() {
        long remaining = playing && timerDeadline > 0 ? timerDeadline - SystemClock.elapsedRealtime() : pausedTimerMs;
        String status = playing ? "Sonando" : "En pausa";
        if (remaining < 0) return status + " · Sin temporizador";
        return status + " · Quedan " + Math.max(1, (long) Math.ceil(remaining / 60000.0)) + " min";
    }
    private void updateMetadata(String title) {
        Bitmap art = loadArtBitmap();
        MediaMetadataCompat metadata = new MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, title)
                .putString(MediaMetadataCompat.METADATA_KEY_DISPLAY_TITLE, title)
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, "Nanapp · " + timerSummary())
                .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, "Un ratito de calma")
                .putString(MediaMetadataCompat.METADATA_KEY_DISPLAY_SUBTITLE, timerSummary())
                .putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, art)
                .build();
        mediaSession.setMetadata(metadata);
    }
    private Bitmap loadArtBitmap() {
        if (cachedArt != null) return cachedArt;
        for (String path : new String[]{"public/media-artwork-flat-v3.png", "public/app_logo.png"}) {
            try (InputStream input = getAssets().open(path)) {
                Bitmap source = BitmapFactory.decodeStream(input);
                if (source != null) {
                    cachedArt = Bitmap.createScaledBitmap(source, 512, 512, true);
                    if (source != cachedArt) source.recycle();
                    return cachedArt;
                }
            } catch (Exception ignored) { }
        }
        cachedArt = BitmapFactory.decodeResource(getResources(), R.mipmap.ic_launcher);
        return cachedArt;
    }
    private void updatePlaybackState(int state) {
        long actions = PlaybackStateCompat.ACTION_PLAY | PlaybackStateCompat.ACTION_PAUSE | PlaybackStateCompat.ACTION_PLAY_PAUSE | PlaybackStateCompat.ACTION_STOP;
        if (soundQueue.size() > 1) actions |= PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS | PlaybackStateCompat.ACTION_SKIP_TO_NEXT;
        PlaybackStateCompat.Builder stateBuilder = new PlaybackStateCompat.Builder().setActions(actions)
                .addCustomAction(new PlaybackStateCompat.CustomAction.Builder(ACTION_TIMER_15, "Apagar en 15 minutos", R.drawable.ic_timer_white).build());
        // These are continuous loops, not a 24-second song: do not expose a fictional seek bar.
        stateBuilder.setState(state, PlaybackStateCompat.PLAYBACK_POSITION_UNKNOWN, state == PlaybackStateCompat.STATE_PLAYING ? 1f : 0f);
        mediaSession.setPlaybackState(stateBuilder.build());
        NanappWidget.updateAll(this);
        updateMetadata(currentLabel);
        if (state == PlaybackStateCompat.STATE_PLAYING || state == PlaybackStateCompat.STATE_PAUSED) updateNotification(currentLabel, state == PlaybackStateCompat.STATE_PLAYING);
        timerHandler.removeCallbacks(refreshMedia);
        if (state == PlaybackStateCompat.STATE_PLAYING) timerHandler.postDelayed(refreshMedia, 30000);
    }
    private final Runnable refreshMedia = new Runnable() { @Override public void run() {
        if (!playing) return;
        updateMetadata(currentLabel);
        updateNotification(currentLabel, true);
        timerHandler.postDelayed(this, 30000);
    }};
    private PendingIntent openAppIntent() {
        Intent intent = new Intent(this, MainActivity.class).setData(android.net.Uri.parse("nanapp://sounds")).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(this, 0, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
    private void timerForFifteen() {
        if (!SafetyNotice.isAcknowledged(this)) return;
        scheduleTimer(15 * 60);
        applyRequestedTimer();
        updatePlaybackState(playing ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED);
        updateNotification(currentLabel, playing);
        NativeAudioServicePlugin.onNotificationAction("timer");
    }
    private void moveSound(int direction) {
        if (!SafetyNotice.isAcknowledged(this)) { playAudio(); return; }
        if (soundQueue.size() < 2 || currentSoundFile == null) return;
        int index = soundQueue.indexOf(currentSoundFile);
        int next = index < 0 ? (direction<0?soundQueue.size()-1:0) : (index + direction + soundQueue.size()) % soundQueue.size();
        boolean resume = playing;
        long remaining = playing && timerDeadline > 0 ? Math.max(0, timerDeadline - SystemClock.elapsedRealtime()) : pausedTimerMs;
        stopAudio();
        timerHandler.removeCallbacks(expireTimer);
        timerDeadline = 0;
        pausedTimerMs = remaining;
        currentSoundFile = soundQueue.get(next);
        currentLabel = SoundCatalog.label(currentSoundFile);
        pausedSelection = !resume;
        if (resume) { if (promoteToForeground()) playAudio(); }
        else { updatePlaybackState(PlaybackStateCompat.STATE_PAUSED); updateNotification(currentLabel, false); }
        NativeAudioServicePlugin.onNotificationAction("soundChanged");
    }

    private boolean promoteToForeground() {
        try {
            Notification notification = buildNotification(currentLabel, true);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(1, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(1, notification);
            }
            return true;
        } catch (Exception e) {
            Log.e(TAG, "Error promoting to foreground: " + e.getMessage());
            // Failed foreground promotion must never leave playback running or a pending start timeout.
            stopAudio();
            stopSelf();
            return false;
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if(NanappWidget.PLAY.equals(intent.getAction()) || NanappWidget.TOGGLE.equals(intent.getAction())){
            // Fulfil startForegroundService even if the notice changed or a legacy widget pauses.
            createNotificationChannel();
            if (!promoteToForeground()) return START_NOT_STICKY;
            if(!SafetyNotice.isAcknowledged(this)){stopAudio();stopForeground(true);stopSelf();return START_NOT_STICKY;}
            if(playing){
                if(NanappWidget.TOGGLE.equals(intent.getAction())){pauseAudio();updatePlaybackState(PlaybackStateCompat.STATE_PAUSED);updateNotification(currentLabel,false);stopForeground(false);}
                else{updatePlaybackState(PlaybackStateCompat.STATE_PLAYING);updateNotification(currentLabel,true);}
                return START_NOT_STICKY;
            }
            if(pausedPlayer!=null||pausedSelection){playAudio();return START_NOT_STICKY;}
            android.content.SharedPreferences saved=NanappWidget.config(this);
            try{org.json.JSONArray configured=new org.json.JSONArray(saved.getString("queue","[]"));java.util.ArrayList<String> restored=new java.util.ArrayList<>();if(configured.length()>8)throw new Exception("Invalid queue");for(int i=0;i<configured.length();i++){String file=configured.getString(i);if(!file.equals(SoundCatalog.file(file.replace(".wav","").toUpperCase(Locale.ROOT)))||NanappVoicePlugin.VOICE_FILE.equals(file)||restored.contains(file))throw new Exception("Invalid queue");restored.add(file);}if(saved.contains("queue"))intent.putStringArrayListExtra("soundQueue",restored);}catch(Exception ignored){}

            intent.putExtra("soundFile",saved.getString("sound","white_noise.wav")).putExtra("inputExtra",saved.getString("label","Ruido Blanco")).putExtra("volume",saved.getFloat("volume",.08f)).putExtra("timerSeconds",(double)saved.getInt("seconds",900)).putExtra("babyId",saved.getString("babyId",null)).putExtra("voiceId",saved.getString("voiceId",null));
        }
        try {
            String requestedSound = intent.getStringExtra("soundFile");
            NativePlaybackPolicy.requireSound(requestedSound == null ? currentSoundFile : requestedSound);
            NativePlaybackPolicy.requireVolume(intent.getFloatExtra("volume", currentVolume));
            double requestedSeconds = intent.getDoubleExtra("timerSeconds", -1);
            NativePlaybackPolicy.requireTimer(requestedSeconds == -1 ? null : requestedSeconds);
            if (NanappVoicePlugin.VOICE_FILE.equals(requestedSound == null ? currentSoundFile : requestedSound)
                    && !NanappVoicePlugin.playbackReady(this,intent.getStringExtra("voiceId"))) {
                throw new IllegalArgumentException("Prepared voice does not match the requested voice");
            }
        } catch (RuntimeException error) {
            Log.e(TAG,"Invalid playback request",error);
            stopAudio();
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }
        String input = intent.getStringExtra("inputExtra");
        if (input != null) currentLabel = input;
        
        String soundFile = intent.getStringExtra("soundFile");
        if (soundFile != null && !soundFile.equals(currentSoundFile)) {
            stopAudio();
            currentSoundFile = soundFile;
        }

        java.util.ArrayList<String> requestedQueue = intent.getStringArrayListExtra("soundQueue");
        if (requestedQueue != null) soundQueue = requestedQueue;
        currentLabel = NanappVoicePlugin.VOICE_FILE.equals(currentSoundFile)?(input==null?"Tu voz":input):SoundCatalog.label(currentSoundFile);
        voiceId=intent.getStringExtra("voiceId");
        changeVolume(intent.getFloatExtra("volume", currentVolume));
        
        String nextBaby = intent.getStringExtra("babyId");
        if (!java.util.Objects.equals(babyId, nextBaby)) checkpointHistory(false);
        babyId = nextBaby;
        updateMetadata(currentLabel);
        createNotificationChannel();
        if (!promoteToForeground()) return START_NOT_STICKY;

        scheduleTimer(intent.getDoubleExtra("timerSeconds", -1));
        applyRequestedTimer();
        playAudio();

        return START_NOT_STICKY;
    }

    private MediaPlayer currentPlayer = null;
    private MediaPlayer nextPlayer = null;
    private int playerRevision = 0;

    private void playAudio() {
        if (!SafetyNotice.isAcknowledged(this)) {
            stopAudio();
            updatePlaybackState(PlaybackStateCompat.STATE_STOPPED);
            NativeAudioServicePlugin.onNotificationAction(ACTION_STOP);
            stopForeground(true);
            stopSelf();
            return;
        }
        if (currentSoundFile == null) return;
        
        try {
            if (NanappVoicePlugin.VOICE_FILE.equals(currentSoundFile) && !NanappVoicePlugin.playbackReady(this,voiceId)) throw new java.io.IOException("Prepared voice no longer matches selection");
            if (!requestFocus()) {
                pausedSelection = true;
                NativeAudioServicePlugin.onNotificationAction(ACTION_PAUSE);
                updatePlaybackState(PlaybackStateCompat.STATE_PAUSED);
                updateNotification(currentLabel, false);
                stopForeground(false);
                return;
            }
            if (playing) {
                // Repeated media commands must not restart an already playing phrase.
                beginHistory();
                updatePlaybackState(PlaybackStateCompat.STATE_PLAYING);
                NativeAudioServicePlugin.onNotificationAction(ACTION_PLAY);
                return;
            }
            if (pausedPlayer != null) {
                pausedPlayer.setVolume(0f, 0f);
                pausedPlayer.start();
                pausedPlayer = null;
                playing = true;
                pausedSelection = false;
                rampInVolume();
                beginHistory();
                updatePlaybackState(PlaybackStateCompat.STATE_PLAYING);
                if (wakeLock != null && !wakeLock.isHeld()) wakeLock.acquire();
                resumeTimer();
                NativeAudioServicePlugin.onNotificationAction(ACTION_PLAY);
                return;
            }
            stopAudio();
            
            currentPlayer = createPlayer();
            nextPlayer = createPlayer();
            
            if (currentPlayer != null && nextPlayer != null) {
                currentPlayer.setNextMediaPlayer(nextPlayer);
                setupPingPong(currentPlayer, nextPlayer);
                setupPingPong(nextPlayer, currentPlayer);
                currentPlayer.setVolume(0f, 0f);
                nextPlayer.setVolume(0f, 0f);
                currentPlayer.start();
                playing = true;
                pausedSelection = false;
                rampInVolume();
                beginHistory();
                updatePlaybackState(PlaybackStateCompat.STATE_PLAYING);
                if (wakeLock != null && !wakeLock.isHeld()) {
                    wakeLock.acquire();
                }
                resumeTimer();
                NativeAudioServicePlugin.onNotificationAction(ACTION_PLAY);
            }
        } catch (Exception e) {
            Log.e(TAG, "Error playing gapless audio: " + e.getMessage());
            stopSelf();
        }
    }

    private void setupPingPong(final MediaPlayer primary, final MediaPlayer secondary) {
        final int revision = playerRevision;
        final String soundFile = currentSoundFile;
        primary.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
            @Override
            public void onCompletion(MediaPlayer mp) {
                if (revision != playerRevision) return;
                try {
                    primary.reset();
                    setPlayerSource(primary,soundFile);
                    primary.setVolume(outputVolume * timerGain, outputVolume * timerGain);
                    primary.prepare();
                    secondary.setNextMediaPlayer(primary);
                } catch (Exception e) {
                    Log.e(TAG, "Error in gapless loop: " + e.getMessage());
                    stopSelf();
                }
            }
        });
    }

    private void setPlayerSource(MediaPlayer player,String soundFile)throws Exception{
        if(NanappVoicePlugin.VOICE_FILE.equals(soundFile)){if(!NanappVoicePlugin.playbackReady(this,voiceId))throw new java.io.IOException("Prepared voice no longer matches selection");player.setDataSource(NanappVoicePlugin.playbackFile(this).getAbsolutePath());return;}
        try(AssetFileDescriptor afd=getAssets().openFd("public/sounds/"+soundFile)){player.setDataSource(afd.getFileDescriptor(),afd.getStartOffset(),afd.getLength());}
    }
    private MediaPlayer createPlayer() throws Exception {
        MediaPlayer player=new MediaPlayer();
        player.setOnErrorListener((failed,what,extra)->{
            if(failed!=currentPlayer&&failed!=nextPlayer)return true;
            Log.e(TAG,"Playback failed: "+what+"/"+extra);
            stopAudio();
            stopForeground(true);
            stopSelf();
            return true;
        });
        try{setPlayerSource(player,currentSoundFile);player.setVolume(currentVolume,currentVolume);player.prepare();return player;}catch(Exception error){player.release();throw error;}
    }

    private void pauseAudio() {
        volumeRampRevision++;
        timerGainRevision++;
        checkpointHistory(false);
        playing = false;
        if (timerDeadline > 0) pausedTimerMs = Math.max(0, timerDeadline - SystemClock.elapsedRealtime());
        timerDeadline = 0;
        timerHandler.removeCallbacks(expireTimer);
        timerHandler.removeCallbacks(fadeTimer);
        releaseWakeLock();
        if (currentPlayer != null && currentPlayer.isPlaying()) {
            pausedPlayer = currentPlayer;
            currentPlayer.pause();
        }
        if (nextPlayer != null && nextPlayer.isPlaying()) {
            pausedPlayer = nextPlayer;
            nextPlayer.pause();
        }
        if (audioManager != null) {
            if (Build.VERSION.SDK_INT >= 26 && focusRequest != null) audioManager.abandonAudioFocusRequest(focusRequest);
            else audioManager.abandonAudioFocus(focusListener);
        }
        NativeAudioServicePlugin.onNotificationAction(ACTION_PAUSE);
    }

    private void stopAudio() {
        playerRevision++;
        volumeRampRevision++;
        timerGainRevision++;
        timerHandler.removeCallbacks(fadeTimer);
        timerGain = 1f;
        checkpointHistory(false);
        playing = false;
        pausedPlayer = null;
        pausedSelection = false;
        releaseWakeLock();
        MediaPlayer first = currentPlayer, second = nextPlayer;
        currentPlayer = null;
        nextPlayer = null;
        releasePlayer(first);
        if (second != first) releasePlayer(second);
    }

    private void releasePlayer(MediaPlayer player) {
        if (player == null) return;
        try { player.stop(); }
        catch (IllegalStateException error) { Log.w(TAG,"Player was already stopped or failed",error); }
        finally { try { player.release(); } catch (RuntimeException error) { Log.w(TAG,"Cannot release player",error); } }
    }

    private void updateNotification(String content, boolean isPlaying) {
        NanappWidget.updateAll(this);
        Notification notification = buildNotification(content, isPlaying);
        notificationManager.notify(1, notification);
    }

    private Notification buildNotification(String content, boolean isPlaying) {
        int pendingFlags = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent pendingIntent = openAppIntent();

        Intent pauseIntent = new Intent(ACTION_PAUSE).setPackage(getPackageName());
        Intent playIntent = new Intent(ACTION_PLAY).setPackage(getPackageName());
        Intent stopIntent = new Intent(ACTION_STOP).setPackage(getPackageName());
        Intent dismissIntent = new Intent(ACTION_DISMISS).setPackage(getPackageName());

        PendingIntent pendingPause = PendingIntent.getBroadcast(this, 1, pauseIntent, pendingFlags);
        PendingIntent pendingPlay = PendingIntent.getBroadcast(this, 2, playIntent, pendingFlags);
        PendingIntent pendingStop = PendingIntent.getBroadcast(this, 3, stopIntent, pendingFlags);
        PendingIntent pendingDismiss = PendingIntent.getBroadcast(this, 4, dismissIntent, pendingFlags);

        PendingIntent previous = PendingIntent.getBroadcast(this, 5, new Intent(ACTION_PREVIOUS).setPackage(getPackageName()), pendingFlags);
        PendingIntent next = PendingIntent.getBroadcast(this, 6, new Intent(ACTION_NEXT).setPackage(getPackageName()), pendingFlags);
        PendingIntent timer = PendingIntent.getBroadcast(this, 7, new Intent(ACTION_TIMER_15).setPackage(getPackageName()), pendingFlags);
        Bitmap art = loadArtBitmap();

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle(content)
                .setContentText(timerSummary())
                .setSubText("Nanapp · Un ratito de calma")
                .setShowWhen(false)
                .setOnlyAlertOnce(true)
                .setSmallIcon(R.drawable.ic_notification)
                .setLargeIcon(art)
                .setContentIntent(pendingIntent)
                .setDeleteIntent(pendingDismiss)
                .setOngoing(isPlaying)
                .setColor(0xFFFDBA74) // Oro Nanapp
                .setColorized(true)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_TRANSPORT);

        boolean canSkip = soundQueue.size() > 1;
        if (canSkip) builder.addAction(R.drawable.ic_previous_white, "Nana anterior", previous);
        if (isPlaying) {
            builder.addAction(R.drawable.ic_pause_white, "Pausa", pendingPause);
        } else {
            builder.addAction(R.drawable.ic_play_white, "Reproducir", pendingPlay);
        }
        if (canSkip) builder.addAction(R.drawable.ic_next_white, "Nana siguiente", next);
        builder.addAction(R.drawable.ic_stop_white, "Finalizar nana", pendingStop);
        builder.addAction(R.drawable.ic_timer_white, "Apagar en 15 minutos", timer);

        builder.setStyle(new androidx.media.app.NotificationCompat.MediaStyle()
                .setMediaSession(mediaSession.getSessionToken())
                .setShowActionsInCompactView(0, 1, 2));

        return builder.build();
    }

    @Override
    public void onDestroy() {
        checkpointHistory(false);
        playing = false;
        pausedPlayer = null;
        stopForeground(true);
        if (notificationManager != null) notificationManager.cancel(1);
        timerHandler.removeCallbacks(expireTimer);
        timerHandler.removeCallbacks(refreshMedia);
        timerDeadline = 0;
        running = false;
        instance = null;
        requestedDeadline = 0;
        timerRequested = false;
        stopAudio();
        // Publish only after every paused selection/player has been cleared.
        NativeAudioServicePlugin.onNotificationAction(ACTION_STOP);
        NanappWidget.updateAll(this);
        if (mediaSession != null) {
            updatePlaybackState(PlaybackStateCompat.STATE_STOPPED);
            mediaSession.setActive(false);
            mediaSession.release();
        }
        releaseWakeLock();
        try { unregisterReceiver(buttonReceiver); } catch (Exception e) {}
        try { unregisterReceiver(noisyReceiver); } catch (Exception e) {}
        if (audioManager != null) {
            if (Build.VERSION.SDK_INT >= 26 && focusRequest != null) audioManager.abandonAudioFocusRequest(focusRequest);
            else audioManager.abandonAudioFocus(focusListener);
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel serviceChannel = new NotificationChannel(
                    CHANNEL_ID,
                    "Nanapp Audio",
                    NotificationManager.IMPORTANCE_LOW
            );
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(serviceChannel);
            }
        }
    }

    private boolean requestFocus() {
        if (audioManager == null) return false;
        int result;
        if (Build.VERSION.SDK_INT >= 26) {
            if (focusRequest == null) focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                .setOnAudioFocusChangeListener(focusListener).build();
            result = audioManager.requestAudioFocus(focusRequest);
        } else result = audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        return result == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
    }

    private void resumeTimer() {
        timerHandler.removeCallbacks(expireTimer);
        if (pausedTimerMs >= 0) {
            timerDeadline = SystemClock.elapsedRealtime() + pausedTimerMs;
            timerHandler.postDelayed(expireTimer, pausedTimerMs);
        }
        scheduleTimerFade();
    }

    private void applyRequestedTimer() {
        if (!timerRequested) return;
        timerRequested = false;
        timerHandler.removeCallbacks(expireTimer);
        timerDeadline = requestedDeadline;
        pausedTimerMs = timerDeadline > 0 ? Math.max(0, timerDeadline - SystemClock.elapsedRealtime()) : -1;
        if (playing && timerDeadline > 0) timerHandler.postDelayed(expireTimer, pausedTimerMs);
        else timerDeadline = 0;
        scheduleTimerFade();
        if (playing || pausedPlayer != null || pausedSelection) updatePlaybackState(playing ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED);
    }

    static JSObject playbackState() {
        AudioForegroundService target = instance;
        JSObject state = new JSObject();
        state.put("label",target==null?"Tus nanas":target.currentLabel);
        if(target!=null&&NanappVoicePlugin.VOICE_FILE.equals(target.currentSoundFile)){state.put("voiceId",target.voiceId);state.put("voiceName",target.currentLabel);}
        state.put("volume", target == null ? JSONObjectNull() : target.currentVolume);
        state.put("playing", target != null && target.playing);
        state.put("paused", target != null && (target.pausedPlayer != null || target.pausedSelection));
        state.put("sound", target == null || (!target.playing && target.pausedPlayer == null && !target.pausedSelection) || target.currentSoundFile == null ? JSONObjectNull() : target.currentSoundFile.replace(".wav", "").toUpperCase(Locale.ROOT));
        long remaining = target == null ? -1 : target.playing && target.timerDeadline > 0
            ? Math.max(0, target.timerDeadline - SystemClock.elapsedRealtime()) : target.pausedTimerMs;
        state.put("remaining", remaining < 0 ? JSONObjectNull() : Math.ceil(remaining / 1000.0));
        return state;
    }
    private static Object JSONObjectNull() { return org.json.JSONObject.NULL; }
    private void beginHistory() {
        if (sessionId != null) return;
        sessionId = UUID.randomUUID().toString();
        sessionStartedAt = System.currentTimeMillis();
        sessionElapsedAt = SystemClock.elapsedRealtime();
        checkpointHistory(true);
        timerHandler.removeCallbacks(historyCheckpoint);
        timerHandler.postDelayed(historyCheckpoint, 15000);
    }
    private void checkpointHistory(boolean active) {
        if (sessionId == null) return;
        try {
            NativeSoundHistory.get(this).checkpoint(sessionId, sessionStartedAt,
                Math.max(0, SystemClock.elapsedRealtime() - sessionElapsedAt) / 1000.0,
                currentSoundFile.replace(".wav", "").toUpperCase(Locale.ROOT), babyId, active);
        } catch (Exception error) { Log.e(TAG, "Cannot checkpoint sound history", error); }
        if (!active) { sessionId = null; timerHandler.removeCallbacks(historyCheckpoint); }
    }
}
