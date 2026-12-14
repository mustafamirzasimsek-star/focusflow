# Butino

A calm, hardware-inspired **Task Management & Focus Timer** mobile application built with **React Native**, **Expo (SDK 58)**, **TypeScript**, and **Supabase**.

Butino pairs tactile retro hardware character with modern mobile ergonomics — bringing tasks, subtasks, Pomodoro focus sessions, a lap stopwatch, and 7-day focus analytics together in one fast, distraction-free workflow.

---

## Try Butino — Two Ways

### Option 1: Live Web Demo (Instant · No Setup)

Try Butino directly in your browser without cloning or installing anything:

👉 **[Launch Live Web Demo](https://mustafamirzasimsek-star.github.io/focusflow/)**

> [!NOTE]
> **Privacy & Demo Mode Notice:** The live web demo runs **100% locally in your browser** (`localStorage`) with **no backend credentials or external server sync**. All tasks, timers, and stats stay strictly on your own device. Because Butino is designed mobile-first (touch swipe gestures, haptics, and native animations), for the best experience open the link on a phone or run Option 2 with **Expo Go**.

### Option 2: Run Locally from Source (Mobile & Web)

Clone the repository and run the full app on your phone via **Expo Go** or in your desktop browser:

```bash
git clone https://github.com/mustafamirzasimsek-star/focusflow.git
cd focusflow
npm install
npx expo start
```

- **On Mobile:** Install **Expo Go** (iOS / Android) and scan the QR code shown in your terminal.
- **On Web:** Press `w` in the Expo terminal to open locally in your browser.
- **Zero-config local mode:** Without a `.env.local` file, Butino runs seamlessly in full offline mode.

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
- **Environment Hygiene:** The app only requires client-safe `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` variables. No `service_role` keys or server secrets exist in the client bundle or GitHub Actions workflow.

---

## Optional: Connect Your Own Supabase Project

To enable cloud sync and authentication in your local copy, copy `.env.example` to `.env.local` and add your own Supabase project credentials:

```bash
cp .env.example .env.local
```

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

> [!IMPORTANT]
> `.env.local` is gitignored. Never commit real credentials or Supabase `service_role` keys to a public repository.

---

## Project Structure

```text
.github/workflows/      # Automated GitHub Pages static web demo deployment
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

## Verification Commands

```bash
npx tsc --noEmit   # TypeScript type check
npx eslint .       # ESLint check
npm test           # Run unit tests (tests/*.test.mjs)
```

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
