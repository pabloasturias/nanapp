package com.pabloasturias.nanapp;

import android.os.Bundle;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Registro manual del plugin nativo para asegurar que Android lo reconozca
        registerPlugin(NativeAudioServicePlugin.class);
        registerPlugin(NanappFilesPlugin.class);
        
        androidx.core.splashscreen.SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    }
}
