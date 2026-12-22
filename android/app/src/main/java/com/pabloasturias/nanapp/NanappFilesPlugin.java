package com.pabloasturias.nanapp;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.Context;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.UUID;

@CapacitorPlugin(name = "NanappFiles")
public class NanappFilesPlugin extends Plugin {
    private static final int MAX_FILE_BYTES = 32 * 1024 * 1024;
    private static final int MAX_CHUNK_BASE64 = 128 * 1024;
    private volatile boolean documentPickerOpen = false;

    static void erasePrivateFiles(Context context) throws IOException {
        File root = new File(context.getCacheDir(), "keepsakes").getCanonicalFile();
        File[] files = root.listFiles();
        if (files == null) { if (root.exists()) throw new IOException("Cannot read private exports"); return; }
        for (File file : files) {
            if (!root.equals(file.getCanonicalFile().getParentFile()) || !file.isFile() || !file.delete()) throw new IOException("Cannot erase private export");
        }
    }

    private File directory() throws IOException {
        File directory = new File(getContext().getCacheDir(), "keepsakes");
        if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("Cache unavailable");
        return directory;
    }

    private File stagedFile(String token) throws IOException {
        if (token == null || !token.matches("[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}")) throw new IOException("Invalid file token");
        return new File(directory(), token + ".part");
    }

    private File readyFile(PluginCall call) throws IOException {
        String mime = call.getString("mime");
        Integer size = call.getInt("size");
        if (call.getString("name") == null || !("image/png".equals(mime) || "application/pdf".equals(mime) || "text/calendar".equals(mime) || "application/octet-stream".equals(mime)) || size == null || size <= 0 || size > MAX_FILE_BYTES) throw new IOException("Invalid file");
        File file = stagedFile(call.getString("token"));
        if (!file.isFile() || file.length() != size) throw new IOException("Incomplete file");
        return file;
    }

    private String safeName(PluginCall call) {
        String name = call.getString("name", "nanapp").replaceAll("[^a-zA-Z0-9._-]", "_");
        return name.substring(0, Math.min(name.length(), 120));
    }

    @PluginMethod
    public void beginFile(PluginCall call) {
        Integer size = call.getInt("size");
        if (size == null || size <= 0 || size > MAX_FILE_BYTES) { call.reject("Archivo no válido"); return; }
        try {
            File[] older = directory().listFiles();
            if (older != null) for (File file : older) if (file.isFile() && file.lastModified() < System.currentTimeMillis() - 86400000L) file.delete();
            String token = UUID.randomUUID().toString();
            if (!stagedFile(token).createNewFile()) throw new IOException("Cannot create file");
            JSObject response = new JSObject(); response.put("token", token); call.resolve(response);
        } catch (Exception error) { call.reject("No se pudo preparar el archivo", error); }
    }

    @PluginMethod
    public void appendFile(PluginCall call) {
        String data = call.getString("base64");
        Integer offset = call.getInt("offset");
        if (data == null || data.isEmpty() || data.length() > MAX_CHUNK_BASE64 || offset == null || offset < 0) { call.reject("Bloque no válido"); return; }
        try {
            File file = stagedFile(call.getString("token"));
            if (!file.isFile() || file.length() != offset) throw new IOException("Unexpected file offset");
            byte[] bytes = Base64.decode(data, Base64.NO_WRAP);
            if (file.length() + bytes.length > MAX_FILE_BYTES) throw new IOException("File too large");
            try (OutputStream stream = new FileOutputStream(file, true)) { stream.write(bytes); }
            call.resolve();
        } catch (Exception error) { call.reject("No se pudo preparar el recuerdo", error); }
    }

    @PluginMethod
    public void discardFile(PluginCall call) {
        try { stagedFile(call.getString("token")).delete(); call.resolve(); }
        catch (Exception error) { call.reject("No se pudo limpiar el archivo temporal", error); }
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        try {
            File file = readyFile(call);
            File output = new File(directory(), call.getString("token") + "-" + safeName(call));
            if (!file.renameTo(output)) throw new IOException("Cannot prepare shared file");
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", output);
            Intent intent = new Intent(Intent.ACTION_SEND).setType(call.getString("mime")).putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            intent.setClipData(ClipData.newRawUri("Recuerdo de Nanapp", uri));
            getBridge().executeOnMainThread(() -> {
                try { getActivity().startActivity(Intent.createChooser(intent, "Compartir recuerdo")); call.resolve(); }
                catch (Exception error) { output.delete(); call.reject("No se pudo abrir el selector para compartir", error); }
            });
            // Recipients may read after the chooser closes; expire shared files after 24 hours.
        } catch (Exception error) { call.reject("No se pudo preparar el recuerdo", error); }
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        if (documentPickerOpen) { call.reject("Ya hay un guardado en curso"); return; }
        try {
            readyFile(call);
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType(call.getString("mime"));
            intent.putExtra(Intent.EXTRA_TITLE, safeName(call));
            documentPickerOpen = true;
            // Only token, size, name and MIME enter Capacitor's saved activity state.
            getBridge().executeOnMainThread(() -> {
                try { startActivityForResult(call, intent, "fileCreated"); }
                catch (Exception error) { documentPickerOpen = false; call.reject("No se pudo abrir el selector de archivos", error); }
            });
        } catch (Exception error) { documentPickerOpen = false; call.reject("No se pudo abrir el selector de archivos", error); }
    }

    @ActivityCallback
    private void fileCreated(PluginCall call, ActivityResult result) {
        if (call == null) { documentPickerOpen = false; return; }
        // Document providers can be slow. Do not copy on the activity's UI thread.
        getBridge().execute(() -> {
            try {
                if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
                    JSObject response = new JSObject(); response.put("cancelled", true); call.resolve(response); return;
                }
                Uri uri = result.getData().getData();
                if (uri == null || !FileExportPolicy.acceptsDestination(uri.getScheme(), uri.getAuthority(), getContext().getPackageName())) {
                    throw new IOException("Invalid document destination");
                }
                File file = readyFile(call);
                try (FileInputStream input = new FileInputStream(file);
                     OutputStream output = getContext().getContentResolver().openOutputStream(uri, "wt")) {
                    if (output == null) throw new IOException("No output stream");
                    byte[] buffer = new byte[32 * 1024];
                    int count;
                    while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
                    output.flush();
                }
                JSObject response = new JSObject(); response.put("cancelled", false); call.resolve(response);
            } catch (Exception error) { call.reject("No se ha podido guardar el archivo. Vuelve a intentarlo.", error); }
            finally {
                try { stagedFile(call.getString("token")).delete(); } catch (IOException ignored) {}
                documentPickerOpen = false;
            }
        });
    }
}
