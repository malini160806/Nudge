const { withAndroidManifest } = require('expo/config-plugins');

// Only the "local-testing" EAS build profile sets this (see eas.json), so
// cleartext HTTP is never permitted in preview/production builds, which
// always talk to the real HTTPS backend.
const allowCleartextForLocalTesting = process.env.NUDGE_LOCAL_TESTING === '1';

/** Sets android:usesCleartextTraffic="true" on the <application> tag so the
 * app can reach a plain-http LAN backend (e.g. http://192.168.x.x:3000) —
 * Android blocks cleartext network traffic by default since API 28. */
function withCleartextTraffic(config) {
  return withAndroidManifest(config, (mod) => {
    const application = mod.modResults.manifest.application?.[0];
    if (application) {
      application.$['android:usesCleartextTraffic'] = 'true';
    }
    return mod;
  });
}

/** @type {import('expo/config').ExpoConfig} */
const config = {
  name: 'Nudge',
  slug: 'nudge',
  scheme: 'nudge',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.nudge.app',
    infoPlist: {
      NSSpeechRecognitionUsageDescription: 'Allow Nudge to use speech recognition to turn your voice into tasks.',
      NSMicrophoneUsageDescription: 'Allow Nudge to use the microphone for voice input.',
    },
  },
  android: {
    package: 'com.nudge.app',
    adaptiveIcon: {
      backgroundColor: '#128C7E',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    permissions: ['RECEIVE_BOOT_COMPLETED', 'SCHEDULE_EXACT_ALARM', 'USE_EXACT_ALARM', 'POST_NOTIFICATIONS', 'VIBRATE', 'android.permission.RECORD_AUDIO'],
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-sqlite',
    'expo-secure-store',
    [
      'expo-notifications',
      {
        color: '#128C7E',
        mode: 'production',
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          minSdkVersion: 24,
        },
      },
    ],
    [
      'react-native-android-widget',
      {
        widgets: [
          {
            name: 'NextTask',
            label: 'Nudge · Next task',
            minWidth: '110dp',
            minHeight: '110dp',
            targetCellWidth: 2,
            targetCellHeight: 2,
            description: 'Shows your next upcoming task.',
            updatePeriodMillis: 1800000,
          },
          {
            name: 'TodayTasks',
            label: 'Nudge · Today',
            minWidth: '250dp',
            minHeight: '110dp',
            targetCellWidth: 4,
            targetCellHeight: 2,
            description: "Today's progress and next three tasks.",
            updatePeriodMillis: 1800000,
          },
          {
            name: 'DashboardWidget',
            label: 'Nudge · Dashboard',
            minWidth: '250dp',
            minHeight: '250dp',
            targetCellWidth: 4,
            targetCellHeight: 4,
            description: 'Full daily overview with quick actions.',
            updatePeriodMillis: 1800000,
          },
        ],
      },
    ],
    'expo-font',
    'expo-splash-screen',
    [
      'expo-speech-recognition',
      {
        microphonePermission: 'Allow Nudge to use the microphone for voice input.',
        speechRecognitionPermission: 'Allow Nudge to use speech recognition to turn your voice into tasks.',
      },
    ],
    '@react-native-community/datetimepicker',
    '@react-native-google-signin/google-signin',
  ],
  extra: {
    router: {
      asyncRoutes: {
        web: true,
      },
    },
    eas: {
      projectId: '0923acd4-f06e-4eaf-ae65-88b777a4a3e0',
    },
  },
  owner: 'malini_ravanan',
};

module.exports = () => ({
  expo: allowCleartextForLocalTesting ? { ...config, plugins: [...config.plugins, withCleartextTraffic] } : config,
});
