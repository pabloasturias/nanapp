package com.pabloasturias.nanapp;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Registro manual del plugin nativo para asegurar que Android lo reconozca
        registerPlugin(NativeAudioServicePlugin.class);
        registerPlugin(NanappFilesPlugin.class);
        registerPlugin(NanappVoicePlugin.class);
        
        androidx.core.splashscreen.SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        // WebView text must follow Android accessibility settings as well as the app preference.
        getBridge().getWebView().getSettings().setTextZoom(Math.max(1, Math.round(100 * getResources().getConfiguration().fontScale)));
        // Draw the app behind the system bars. SystemBars exposes their insets;
        // CSS keeps controls clear while the backgrounds cover the full screen.
        EdgeToEdge.enable(this);
    }
}
