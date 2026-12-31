import 'expo-router/entry';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';

// react-native-android-widget is a custom native module, not part of Expo
// Go's bundled module set — only require() it on a real Android build.
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

if (Platform.OS === 'android' && !isExpoGo) {
  // Registered at the entry point (not inside a component) so Android can invoke it
  // headlessly to redraw widgets even when the app isn't running.
  const { registerWidgetTaskHandler } = require('react-native-android-widget');
  const { widgetTaskHandler } = require('./src/widgets/widgetTaskHandler');
  registerWidgetTaskHandler(widgetTaskHandler);
}
