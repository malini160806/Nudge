import { Platform } from 'react-native';
import { loadWidgetData } from './widgetData';

// react-native-android-widget isn't part of Expo Go's bundled module set, and
// merely importing it (even just its FlexWidget/TextWidget building blocks)
// evaluates the package's `index.ts`, which re-exports modules that call
// `TurboModuleRegistry.getEnforcing('AndroidWidget')` at module scope — that
// throws immediately when the native module isn't linked. So every import
// that touches this package, including the three widget components below,
// must stay inside this lazy require() wrapped in try/catch (not an
// environment-flag check — expo-constants' executionEnvironment can itself be
// unpopulated this early, so trusting it can go wrong in exactly the way
// catching the real failure can't), never hoisted to a static import.

/** Call after any task create/update/complete/delete so the home-screen widgets stay in sync. */
export async function refreshAllWidgets() {
  if (Platform.OS !== 'android') return;

  let widgetModule: typeof import('react-native-android-widget');
  let SmallNextTaskWidget: typeof import('./components/SmallNextTaskWidget')['SmallNextTaskWidget'];
  let MediumTodayWidget: typeof import('./components/MediumTodayWidget')['MediumTodayWidget'];
  let LargeDashboardWidget: typeof import('./components/LargeDashboardWidget')['LargeDashboardWidget'];
  try {
    widgetModule = require('react-native-android-widget');
    ({ SmallNextTaskWidget } = require('./components/SmallNextTaskWidget'));
    ({ MediumTodayWidget } = require('./components/MediumTodayWidget'));
    ({ LargeDashboardWidget } = require('./components/LargeDashboardWidget'));
  } catch {
    return; // Expo Go (or any environment without this native module) — nothing to refresh.
  }

  const { requestWidgetUpdate } = widgetModule;
  const data = await loadWidgetData();
  await Promise.all([
    requestWidgetUpdate({ widgetName: 'NextTask', renderWidget: () => SmallNextTaskWidget({ task: data.nextTask }) }),
    requestWidgetUpdate({ widgetName: 'TodayTasks', renderWidget: () => MediumTodayWidget({ data }) }),
    requestWidgetUpdate({ widgetName: 'DashboardWidget', renderWidget: () => LargeDashboardWidget({ data }) }),
  ]);
}
