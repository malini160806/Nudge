# Nudge — mobile

Expo (React Native) client for Nudge: a WhatsApp-style chat is the primary
interface for creating and managing tasks, backed by a bottom-tab dashboard,
calendar, task list and profile.

See the [root README](../../README.md) for the overall architecture. This
file covers mobile-specific setup and structure.

## Run it

```bash
cp .env.example .env     # EXPO_PUBLIC_API_URL + Google OAuth client IDs
npx expo install         # installs/repairs SDK-compatible native deps
npx expo run:android     # builds a development client and installs it
npx expo start           # subsequent fast-refresh sessions
```

This app uses native modules (SQLite, notifications with action buttons,
Android widgets, speech recognition), so it will **not** run inside Expo Go —
you need the development build above. On a device without Android Studio,
build a development client in the cloud instead:

```bash
npx eas-cli build --profile development --platform android
```

## Structure

```
app/                 Expo Router routes — one file per screen, _layout.tsx per navigator
  (tabs)/            Dashboard, Calendar, Chat, Tasks, Profile
  auth/               Login (Google OAuth)
  task/[id].tsx       Task detail
src/
  api/                Backend HTTP client + per-resource functions
  components/         UI grouped by screen (chat/, dashboard/, tasks/, calendar/, nav/, ui/)
  db/                 Expo SQLite repositories (offline-first local store)
  hooks/              React Query hooks (useTasks, useChat, useDashboard, ...)
  notifications/       Scheduling, channels, permissions, notification-action handlers
  offline/            Local chrono-node extraction fallback + sync queue manager
  store/              Zustand stores (auth, settings)
  theme/              Design tokens (colors, typography)
  widgets/            Home-screen widget components + the headless task handler
widgets/              (native widget config lives in app.json; this folder is reserved for
                       any widget-only native assets, e.g. preview images)
```

## Notifications

`src/notifications/scheduler.ts` schedules reminders through
`expo-notifications`, which Android delivers via `AlarmManager` — exact alarms
when the user has granted `SCHEDULE_EXACT_ALARM`, best-effort otherwise — so
reminders survive the app being killed. Notification action buttons (complete,
snooze 5/10/30, reschedule, open) are wired in `src/notifications/handlers.ts`
and `channels.ts` defines the Android notification channels (reminder vs.
deadline, so quiet-hours and importance can differ).

## Widgets

Three Android widget sizes are declared in `app.json` under the
`react-native-android-widget` plugin and rendered from
`src/widgets/components/*`. `src/widgets/widgetTaskHandler.ts` is registered
at the JS entry point (`index.js`), not inside a component, so Android can
invoke it headlessly to redraw a widget even when the app isn't running — e.g.
after a task is completed from the widget itself. `widgetData.ts` reads from
the same local SQLite store the app uses, so widgets keep showing the last
known state when the device is offline.

After adding or changing a widget, run `npx expo prebuild --clean` (or a new
dev-client build) — widget definitions are native Android resources generated
from `app.json`, not something that hot-reloads.

## Testing on a device

Widgets, exact alarms, and notification delivery while the app is force-closed
can only be verified on a real Android device or emulator with Google Play
services — not in a simulator-only workflow. Before shipping:

1. Schedule a reminder, force-stop the app, confirm the notification still fires.
2. Reboot the device, confirm scheduled reminders survive (`RECEIVE_BOOT_COMPLETED`).
3. Add each widget size to the home screen, complete a task from the widget, confirm the app's dashboard reflects it without opening the app first.
4. Deny notification/exact-alarm permissions and confirm the app degrades to best-effort scheduling instead of crashing.
