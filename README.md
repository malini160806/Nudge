# Nudge

Nudge is an AI-powered, conversational task manager. Instead of filling out task
forms, you talk to it — "I have to complete the assignment within 12pm",
"Naalaiku 10 maniku meeting iruku" — and it creates, updates, reschedules and
completes tasks, schedules reminders, and keeps a home-screen widget in sync.

This is a monorepo with three packages:

```
apps/backend    NestJS API — auth, tasks, chat, AI extraction, sync
apps/mobile     Expo (React Native) app — chat UI, dashboard, calendar, widgets
packages/shared Zod schemas, DTOs and enums shared by both apps
```

## Tech stack

| Layer          | Choices                                                              |
| -------------- | --------------------------------------------------------------------- |
| Mobile         | Expo (dev client), React Native, TypeScript, NativeWind, Expo Router, Zustand, TanStack Query, Reanimated, Expo SQLite |
| Backend        | NestJS, TypeScript, PostgreSQL, Prisma ORM, JWT auth, Google OAuth    |
| AI             | Fully local — chrono-node + rule-based extraction, no external AI call or API key, validated end-to-end with Zod |
| Notifications  | Expo Notifications backed by Android AlarmManager (no JS timers)      |
| Widget         | `react-native-android-widget` — real Android home-screen widgets (small/medium/large) |
| Deployment     | EAS Build (mobile), Render (API), Supabase Postgres (database)        |

## Architecture at a glance

**Fully local extraction pipeline** (`apps/backend/src/modules/ai`): no external
AI call, no API key, no usage limits. `LocalExtractionService` handles every
message type with chrono-node + regex rules: single and multi-task creation,
recurrence ("every day/morning/2 hours/Monday"), reference commands (complete/
delete/reschedule/priority/reminder-adjust) resolved against recent chat
history when the message says "it"/"this" instead of naming a task, quick
query chips (summary/overdue), small talk, and a best-effort Tanglish
normalization layer for the product spec's code-mixed examples (not
exhaustive — arbitrary Tanglish phrasing still falls back to "couldn't
understand"). Output is always validated against `ExtractionResponseSchema`
(`packages/shared/src/ai-schema.ts`) before anything touches the database.
`ExtractionPipelineService` then resolves any `referencedTaskQuery` against the
user's own tasks and asks for clarification when a reference is ambiguous or a
time is unclear (see `TaskExecutorService` for how validated operations become
Prisma writes).

**Offline-first mobile**: `apps/mobile/src/db` mirrors tasks/chat into Expo
SQLite so the dashboard, chat and task list work with no network. Local writes
are queued in `syncQueueRepository` and flushed by `offline/syncManager.ts`
once connectivity returns, using idempotency keys to avoid duplicate records
on retry.

**Reliable notifications**: `apps/mobile/src/notifications/scheduler.ts`
schedules through `expo-notifications`, which delivers via Android's
AlarmManager (exact alarms when granted, best-effort otherwise) — not
`setTimeout`/`setInterval` — so reminders still fire after the app is killed
or the device reboots.

**Real widgets**: the three widget sizes in `apps/mobile/app.json`
(`react-native-android-widget` plugin) render actual native
`AppWidgetProvider`s from React components in `src/widgets/components`, backed
by cached data in `widgetData.ts` so they still render offline.

## Prerequisites

- Node.js 20+
- A PostgreSQL database (Supabase works out of the box — see `apps/backend/.env.example`)
- A Google OAuth client ID (web + Android)
- Android Studio or a physical Android device for the dev build, widget and notification testing (widgets and exact alarms are Android-only features)

## Setup

Install both apps (each has its own `node_modules`, they are not npm workspaces):

```bash
npm run install:all
```

### Backend

```bash
cd apps/backend
cp .env.example .env   # fill in DATABASE_URL, JWT secrets, GOOGLE_CLIENT_ID*
npm run prisma:migrate # creates tables from prisma/schema.prisma
npm run prisma:seed    # default categories
npm run start:dev      # http://localhost:3000
```

Run `npm test` / `npm run test:e2e` from `apps/backend` to run the suite
(vitest). `npm run prisma:studio` opens a DB browser.

### Mobile

```bash
cd apps/mobile
cp .env.example .env   # EXPO_PUBLIC_API_URL + Google client IDs
npx expo install        # not plain npm install — resolves SDK-compatible native versions
npx expo run:android    # builds and installs a dev client (Expo Go can't run widgets/notifications-with-native-code)
```

Widgets, exact-alarm notifications and voice input all use native modules, so
the app must run from a **development build**, not Expo Go. Once you have a
dev client installed, `npx expo start` reconnects to it for fast refresh.

## Deployment

- **Database**: provision a Supabase Postgres project, put its pooled
  connection string in `DATABASE_URL` (port 6543) and the direct one in
  `DIRECT_URL` (port 5432, used for migrations).
- **API**: deploy `apps/backend` to Render as a Node web service
  (`npm run build && npm run start:prod`), with the same env vars as
  `.env.example` set in the Render dashboard. Run
  `npm run prisma:deploy` against production once after the first deploy.
- **Mobile**: `eas build --profile preview --platform android` for an
  installable APK, or `--profile production` for a Play Store `.aab`.
  `apps/mobile/eas.json` defines the profiles; set a real `extra.eas.projectId`
  in `app.json` after running `eas init`.

## Repository status

Both apps compile cleanly (`nest build`, `tsc --noEmit`) and the backend test
suite passes (`npm test`, 110+ cases covering local AI extraction across
English, Tanglish, informal and edge-case messages). See each app's own
`AGENTS.md`/`CLAUDE.md` for framework-specific conventions used in this repo.
