package com.pabloasturias.nanapp;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

/** Independent outbox: Android can checkpoint while the WebView is suspended. */
final class NativeSoundHistory {
    private static NativeSoundHistory instance;
    private final SharedPreferences preferences;
    private final JSONArray entries;
    private String activeId;

    static synchronized NativeSoundHistory get(Context context) throws Exception {
        if (instance == null) instance = new NativeSoundHistory(context);
        return instance;
    }
    private NativeSoundHistory(Context context) throws Exception {
        preferences = context.getSharedPreferences("NanappAudioHistory", Context.MODE_PRIVATE);
        entries = new JSONArray(preferences.getString("sessions", "[]"));
    }
    static synchronized void erase(Context context) throws Exception {
        if (!context.getSharedPreferences("NanappAudioHistory", Context.MODE_PRIVATE).edit().clear().commit()) throw new Exception("Cannot erase audio history");
        instance = null;
    }
    synchronized void checkpoint(String id, long timestamp, double seconds, String sound, String babyId, boolean active) throws Exception {
        JSONObject entry = new JSONObject().put("id", id).put("timestamp", timestamp)
            .put("durationSeconds", seconds).put("sound", sound);
        if (babyId != null) entry.put("babyId", babyId);
        int index = -1;
        for (int i = 0; i < entries.length(); i++) if (entries.getJSONObject(i).getString("id").equals(id)) { index = i; break; }
        if (index >= 0) entries.put(index, entry); else entries.put(entry);
        activeId = active ? id : null;
        persist();
    }
    synchronized JSONArray snapshot() throws Exception { return new JSONArray(entries.toString()); }
    synchronized void acknowledge(JSONArray imported) throws Exception {
        for (int i = entries.length() - 1; i >= 0; i--) {
            JSONObject entry = entries.getJSONObject(i);
            if (entry.getString("id").equals(activeId)) continue;
            for (int j = 0; j < imported.length(); j++) {
                JSONObject acknowledged = imported.getJSONObject(j);
                if (entry.getString("id").equals(acknowledged.getString("id"))
                    && entry.getDouble("durationSeconds") <= acknowledged.getDouble("durationSeconds")) {
                    entries.remove(i); break;
                }
            }
        }
        persist();
    }
    private void persist() throws Exception {
        if (!preferences.edit().putString("sessions", entries.toString()).commit()) throw new Exception("Cannot persist audio history");
    }
}
