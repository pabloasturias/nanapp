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
        
        androidx.core.splashscreen.SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        // SystemBars applies system bar, cutout and keyboard insets to the WebView.
        // viewport-fit=contain keeps every fixed modal inside the usable window.
        EdgeToEdge.enable(this);
    }
}
