package com.pabloasturias.nanapp;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;

@CapacitorPlugin(name = "NanappFiles")
public class NanappFilesPlugin extends Plugin {
    @PluginMethod
    public void saveFile(PluginCall call) {
        String name = call.getString("name");
        String mime = call.getString("mime");
        String data = call.getString("base64");
        if (name == null || mime == null || data == null || data.length() > 40000000) { call.reject("Invalid file"); return; }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(mime);
        intent.putExtra(Intent.EXTRA_TITLE, name.replaceAll("[\\\\/]", "_"));
        startActivityForResult(call, intent, "fileCreated");
    }

    @ActivityCallback
    private void fileCreated(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject response = new JSObject(); response.put("cancelled", true); call.resolve(response); return;
        }
        Uri uri = result.getData().getData();
        try (OutputStream stream = getContext().getContentResolver().openOutputStream(uri, "w")) {
            if (stream == null) throw new Exception("No output stream");
            stream.write(Base64.decode(call.getString("base64"), Base64.DEFAULT));
            stream.flush();
            JSObject response = new JSObject(); response.put("cancelled", false); call.resolve(response);
        } catch (Exception error) { call.reject("No se ha podido guardar el archivo", error); }
    }
}
