import type { ExpoConfig } from 'expo/config';

const variant = process.env.APP_VARIANT ?? 'development';
const production = variant === 'production';
const staging = variant === 'staging';

// Google Maps SDK key (Google Cloud Console → Maps SDK for Android / iOS). Never commit the real key.
const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';

export default <ExpoConfig>{
  name: production ? 'Teraz' : staging ? 'Teraz (Staging)' : 'Teraz (Dev)',
  slug: 'teraz',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  splash: { image: './assets/splash-logo.png', resizeMode: 'contain', backgroundColor: '#0E1424' },
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: true,
    bundleIdentifier: production ? 'com.teraz.app' : `com.teraz.app.${variant}`,
    config: { googleMapsApiKey },
    infoPlist: {
      NSLocationWhenInUseUsageDescription: 'Teraz uses your location to fill in your delivery address and show it on the map.',
    },
  },
  android: {
    package: production ? 'com.teraz.app' : `com.teraz.app.${variant}`,
    permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION'],
    config: { googleMaps: { apiKey: googleMapsApiKey } },
    adaptiveIcon: {
      backgroundColor: '#FAF8F5',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  web: { bundler: 'metro', favicon: './assets/favicon.png', name: 'Teraz — Ties, Belts & Styling', shortName: 'Teraz', themeColor: '#0E1424', backgroundColor: '#0E1424' },
  plugins: [
    'expo-sqlite',
    [
      'expo-location',
      { locationWhenInUsePermission: 'Teraz uses your location to fill in your delivery address and show it on the map.' },
    ],
  ],
};
