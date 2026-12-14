# Butino

A calm, hardware-inspired **Task Management & Focus Timer** mobile application built with **React Native**, **Expo (SDK 58)**, **TypeScript**, and **Supabase**.

Butino pairs tactile retro hardware character with modern mobile ergonomics — bringing tasks, subtasks, Pomodoro focus sessions, a lap stopwatch, and 7-day focus analytics together in one fast, distraction-free workflow.

---

## Features

- **Smart Task List (`Liste`)**
  - Subtasks with progress tracking, category filters (`Genel`, `İş`, `Kişisel`, `Acil`), 3-level priority indicators, and a focused **`Bugün` (Today)** schedule filter.
  - Real-time finger-tracking swipe gestures (swipe right to complete, swipe left to delete with Undo) powered by **Reanimated** & **Gesture Handler**.
  - Turkish-aware search, priority/date sorting, and one-tap **Focus (`▶`)** launch directly into the Pomodoro timer.
- **24-Segment Pomodoro & Free Stopwatch (`Odak`)**
  - Tactile 24-segment circular focus dial with drift-free timestamp countdown (`Odak`, `Kısa Mola`, `Uzun Mola`), quick presets (`15`, `25`, `50 min`), and **custom duration input (`1–180 min`)**.
  - **Quick Capture (`Hızlı Yakala`)** bottom sheet to jot down stray ideas without interrupting an active focus session.
  - **Free Stopwatch (`Kronometre`)** with live lap recording, automatic fastest/slowest lap highlighting, and one-tap logging into focus history.
- **Profile, Focus Insights & Cloud Sync (`Profil`)**
  - Unified **Focus Insights** (`7-Day Rhythm` bar chart, active streak counter, and recent session log) plus local **JSON Backup** export.
  - **Offline-First Architecture**: runs completely locally via `AsyncStorage` with zero latency; signing in with Supabase Auth merges local tasks seamlessly via RFC4122 UUID normalization.
- **Interactive Onboarding & 4 Hardware Themes**
  - 6-scene animated onboarding story guided by **Buti**, a custom vector mascot.
  - Swipeable 3-tab horizontal pager with synchronized tab bar feedback, haptic cues (`expo-haptics`), subtle retro WAV audio feedback (`expo-audio`), and optional fine CRT scanline texture.
  - Four crafted themes: **Fildişi Açık** (Warm Ivory Light), **Grafit Gece** (Matte Graphite Dark), **Obsidyen Kehribar** (Warm Amber Dark), and **Stüdyo Adaçayı** (Matte Sage Dark).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React Native `0.88` · Expo SDK `58` · Expo Router |
| Language | TypeScript `6` |
| Motion & Gestures | `react-native-reanimated` `4` · `react-native-gesture-handler` `3` |
| Graphics & Typography | `react-native-svg` · `IBM Plex Mono` · `Pixelify Sans` |
| Local Persistence | `@react-native-async-storage/async-storage` |
| Backend & Auth (Optional) | Supabase (`@supabase/supabase-js`, PostgreSQL 17, Row Level Security) |
| Testing & Linting | Node built-in test runner (`node --test`) · ESLint `9` (`eslint-config-expo`) |

---

## Architecture & Security

- **Offline-First Sync:** Mutations commit immediately to local `AsyncStorage` (`0 ms` UI feedback) and sync asynchronously to Supabase via `src/storage/cloudSync.ts` when authenticated.
- **Database Schema (`public`):**
  - `profiles` — user display name, unique username, avatar preset, and daily focus goal (auto-provisioned on sign-up via `handle_new_user()` trigger).
  - `todos` — user tasks linked via `user_id` (`auth.users`).
  - `pomodoro_sessions` — completed focus sessions linked via `user_id` and nullable `todo_id`.
- **Row Level Security (RLS):** Enabled on all three tables with strict `authenticated` policies (`(SELECT auth.uid()) = user_id` / `id`), ensuring users can only read and modify their own rows.
- **Environment Hygiene:** The app only requires client-safe `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` variables. No `service_role` keys or server secrets exist in the client bundle.

---

## Project Structure

```text
src/
├── app/                # Expo Router screens and swipeable tab layout
│   ├── _layout.tsx
│   └── (tabs)/         # index.tsx (Tasks), pomodoro.tsx (Focus), profile.tsx (Profile)
├── components/         # Modular UI, HUD, onboarding mascot, todo, pomodoro & profile components
├── context/            # AuthContext, AppDataContext, OnboardingContext, SubscriptionContext
├── lib/                # Supabase client initialization (graceful null fallback in local mode)
├── storage/            # AsyncStorage modules & cloudSync.ts
├── theme/              # Design tokens, 4 theme palettes, motion spring presets
├── types/              # TypeScript domain models
└── utils/              # Pure helpers (UUID, sync merge, filtering, Pomodoro & Stopwatch math)
tests/                  # Unit tests (*.test.mjs)
```

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables (optional)

Without Supabase credentials, Butino automatically runs in full **local offline mode**. To enable cloud sync and authentication, copy `.env.example` to `.env.local` and fill in your Supabase project values:

```bash
cp .env.example .env.local
```

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

> `.env.local` is gitignored. Never commit real credentials or `service_role` keys.

### 3. Run the development server

```bash
npx expo start
```

For testing on a physical device across different networks with Expo Go:

```bash
npx expo start --tunnel
```

---

## Verification

```bash
npx tsc --noEmit   # TypeScript type check
npx eslint .       # ESLint check
npm test           # Run unit tests (tests/*.test.mjs)
```

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
