import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hawkins.strangerthings.upsidedown',
  appName: 'Stranger Things: The Upside Down',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#07070c',
    allowMixedContent: false,
  },
};

export default config;
