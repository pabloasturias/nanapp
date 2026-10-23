import type { CapacitorConfig } from '@capacitor/cli';

// Supported by the installed Android SystemBars implementation; its config
// declaration does not yet expose the initial viewport hint.
const systemBars = {
  insetsHandling: 'css' as const,
  initialViewportFitValueHint: 'cover',
  style: 'DARK'
};

const config: CapacitorConfig = {
  appId: 'com.pabloasturias.nanapp',
  appName: 'Nanapp',
  webDir: 'dist',
  plugins: {
    SystemBars: systemBars,
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK'
    },
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: true,
      backgroundColor: "#0B0F19"
    }
  }
};

export default config;
