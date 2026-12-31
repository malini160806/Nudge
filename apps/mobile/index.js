import 'expo-router/entry';
import { Platform } from 'react-native';

// react-native-android-widget is a custom native module, not part of Expo
// Go's bundled module set — only require() it on a real Android build.
// try/catch (not an environment-flag check): expo-constants'
// executionEnvironment can itself be unpopulated this early in module load,
// so trusting it can go wrong in exactly the way catching the real failure can't.
if (Platform.OS === 'android') {
  try {
    // Registered at the entry point (not inside a component) so Android can invoke it
    // headlessly to redraw widgets even when the app isn't running.
    const { registerWidgetTaskHandler } = require('react-native-android-widget');
    const { widgetTaskHandler } = require('./src/widgets/widgetTaskHandler');
    registerWidgetTaskHandler(widgetTaskHandler);
  } catch {
    // Expo Go (or any environment without this native module) — nothing to register.
  }
}
