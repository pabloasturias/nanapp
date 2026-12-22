package com.pabloasturias.nanapp;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** Shared boundary checks for app and widget commands. No Android dependencies. */
final class NativePlaybackPolicy {
    static final double MAX_TIMER_SECONDS = 12 * 60 * 60;
    static final int MAX_VOICE_BYTES = 500000;

    static void requireVolume(float value) {
        if (!Float.isFinite(value) || value < 0 || value > 1) throw new IllegalArgumentException("Invalid volume");
    }

    static void requireTimer(Double seconds) {
        if (seconds != null && (!Double.isFinite(seconds) || seconds < 0 || seconds > MAX_TIMER_SECONDS)) {
            throw new IllegalArgumentException("Invalid timer");
        }
    }

    static void requireSound(String file) {
        if (file == null || !file.endsWith(".wav") || !file.equals(SoundCatalog.file(file.substring(0, file.length() - 4).toUpperCase(java.util.Locale.ROOT)))) {
            throw new IllegalArgumentException("Invalid sound file");
        }
    }

    private static File identity(File audio) { return new File(audio.getPath() + ".id"); }
    private static boolean validId(String id) { return id != null && id.matches("[a-zA-Z0-9-]{1,80}"); }

    static synchronized boolean preparedVoiceMatches(File audio, String id) {
        if (!validId(id) || !audio.isFile() || audio.length() <= 0 || audio.length() > MAX_VOICE_BYTES) return false;
        try (FileInputStream input = new FileInputStream(identity(audio))) {
            byte[] bytes = new byte[81];
            int size = 0, count;
            while (size < bytes.length && (count = input.read(bytes, size, bytes.length - size)) != -1) size += count;
            return id.equals(new String(bytes, 0, size, StandardCharsets.US_ASCII));
        } catch (IOException error) { return false; }
    }

    static synchronized void prepareVoice(File audio, String id, byte[] bytes) throws IOException {
        if (!validId(id) || bytes == null || bytes.length == 0 || bytes.length > MAX_VOICE_BYTES) throw new IOException("Invalid voice");
        File staged = new File(audio.getPath() + ".tmp"), marker = identity(audio), stagedMarker = new File(marker.getPath() + ".tmp");
        try {
            try (FileOutputStream output = new FileOutputStream(staged)) { output.write(bytes); output.getFD().sync(); }
            try (FileOutputStream output = new FileOutputStream(stagedMarker)) { output.write(id.getBytes(StandardCharsets.US_ASCII)); output.getFD().sync(); }
            // A crash between replacements must never leave a new audio file labelled as the old voice.
            clearVoiceIdentity(audio);
            if (!staged.renameTo(audio) || !stagedMarker.renameTo(marker)) throw new IOException("Cannot prepare voice");
        } finally { staged.delete(); stagedMarker.delete(); }
    }

    static synchronized void clearVoiceIdentity(File audio) throws IOException {
        File marker = identity(audio);
        if (marker.exists() && !marker.delete()) throw new IOException("Cannot clear voice identity");
    }
}
