import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { loadWidgetData } from './widgetData';

// react-native-android-widget isn't part of Expo Go's bundled module set, and
// merely importing it (even just its FlexWidget/TextWidget building blocks)
// evaluates the package's `index.ts`, which re-exports modules that call
// `TurboModuleRegistry.getEnforcing('AndroidWidget')` at module scope — that
// throws immediately when the native module isn't linked. So every import
// that touches this package, including the three widget components below,
// must stay inside this lazy require(), never hoisted to a static import.
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** Call after any task create/update/complete/delete so the home-screen widgets stay in sync. */
export async function refreshAllWidgets() {
  if (Platform.OS !== 'android' || isExpoGo) return;

  const { requestWidgetUpdate } = require('react-native-android-widget') as typeof import('react-native-android-widget');
  const { SmallNextTaskWidget } = require('./components/SmallNextTaskWidget') as typeof import('./components/SmallNextTaskWidget');
  const { MediumTodayWidget } = require('./components/MediumTodayWidget') as typeof import('./components/MediumTodayWidget');
  const { LargeDashboardWidget } = require('./components/LargeDashboardWidget') as typeof import('./components/LargeDashboardWidget');

  const data = await loadWidgetData();
  await Promise.all([
    requestWidgetUpdate({ widgetName: 'NextTask', renderWidget: () => SmallNextTaskWidget({ task: data.nextTask }) }),
    requestWidgetUpdate({ widgetName: 'TodayTasks', renderWidget: () => MediumTodayWidget({ data }) }),
    requestWidgetUpdate({ widgetName: 'DashboardWidget', renderWidget: () => LargeDashboardWidget({ data }) }),
  ]);
}
