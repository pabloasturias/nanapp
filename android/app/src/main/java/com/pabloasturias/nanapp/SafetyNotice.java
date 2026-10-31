package com.pabloasturias.nanapp;

import android.content.Context;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

final class SafetyNotice {
    // Must match services/safetyNotice.ts. Not part of the exportable family backup.
    static final String KEY = "nanapp_safety_notice_version";
    static final String VERSION = "2026-10-31.1";
    private static File marker(Context context) {
        // An Android backup/device transfer must not acknowledge the notice for a new caregiver.
        return new File(context.getNoBackupFilesDir(), KEY);
    }
    static synchronized boolean isAcknowledged(Context context) {
        try (FileInputStream input = new FileInputStream(marker(context))) {
            byte[] expected = VERSION.getBytes(StandardCharsets.UTF_8);
            byte[] actual = new byte[expected.length + 1];
            int total = 0, read;
            while (total < actual.length && (read = input.read(actual, total, actual.length - total)) != -1) total += read;
            return total == expected.length && VERSION.equals(new String(actual, 0, total, StandardCharsets.UTF_8));
        } catch (IOException | RuntimeException error) { return false; }
    }
    static synchronized void acknowledge(Context context) throws IOException {
        File target = marker(context);
        File temporary = new File(target.getPath() + ".tmp");
        try (FileOutputStream output = new FileOutputStream(temporary)) {
            output.write(VERSION.getBytes(StandardCharsets.UTF_8));
            output.getFD().sync();
        }
        if (!temporary.renameTo(target)) throw new IOException("Cannot persist safety notice");
    }
    static synchronized void erase(Context context) throws IOException {
        File target = marker(context);
        File temporary = new File(target.getPath() + ".tmp");
        if (target.exists() && !target.delete()) throw new IOException("Cannot erase safety notice");
        if (temporary.exists() && !temporary.delete()) throw new IOException("Cannot erase temporary safety notice");
    }
}
