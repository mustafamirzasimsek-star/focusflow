# Changelog

All notable changes to **Butino** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **Countdowns:** A dedicated, offline bottom tab for exams, deadlines, and custom events with a calendar and local hour/minute input (24-hour or AM/PM). Add, edit, or delete multiple countdowns.
- **Web accounts:** Optional email/password registration, confirmation, sign-in, sign-out, and password reset. Guest mode stays available. Accounts are disabled until explicitly enabled for a deployment.
- **2048 break game:** A swipe-first mini-game opened from the four-tile icon beside the Focus controls. Moves, merges, and new tiles animate, with a reduced-motion option. Best scores are local, and the game does not stop the focus timer.
- **Buti's onboarding finale:** A seventh scene with a clear first-focus prompt and a single primary action.

### Changed
- Tab swipes keep their momentum, direct tab jumps skip intervening screens, Focus tools have a separate reveal, and the Countdown frame stays anchored when editing or saving.
- Responsive button feedback across the app, explicit countdown save/delete status, finite timer cues, and keyboard isolation for inactive tabs.
- Cohesive motion across screen switching, the focus instruments, settings and 2048 dialogs, the onboarding illustrations, and the session-complete card. The system's reduced-motion preference removes the new movement.
- Starter task titles, notes, and subtasks follow the app language. User-created or edited text and task progress are preserved.
- Completion gestures show green; deletion gestures show red. The optional account card is easier to find on mobile.
- Clarified the distinction between optional cloud accounts and local tasks and focus history.

### Fixed
- **Web demo:** The Pomodoro timer continues after a page reload. Paused timers keep their remaining time in the same tab. ([#1](https://github.com/mustafamirzasimsek/focusflow/pull/1))

### Tests
- Added coverage for timer restoration, 2048 movement and merge rules, starter-task localization, and the onboarding finale. The regression suite contains 48 unit tests.

## [1.0.0] - 2026-12-14

### Added
- **Bilingual UI (`EN` / `TR`):** English default on first launch with instant one-tap switching between English and Turkish from the Onboarding header and Settings (`src/i18n/`).
- **Live Web Demo & CI/CD:** Automated offline-safe GitHub Pages web demo deployment (`.github/workflows/deploy-web.yml`) and PR/push CI workflow (`.github/workflows/ci.yml`).
- **Reproducible Supabase Schema:** Added `supabase/schema.sql` with `profiles`, `todos`, and `pomodoro_sessions` tables, `handle_new_user()` trigger, indexes, and strict `authenticated` Row Level Security (RLS) policies.
- **Smart Task List (`Tasks` / `Liste`):** Subtasks with progress tracking, category filters, 3-level priority indicators, `Today` schedule filter, search/sort, and Reanimated 4 + Gesture Handler 3 finger-tracking swipe gestures with Undo.
- **24-Segment Pomodoro & Free Stopwatch (`Focus` / `Odak`):** Drift-free countdown timer (`15/25/50 min` presets + custom `1–180 min` duration), Quick Capture bottom sheet, focus completion ritual modal, and lap-tracking Stopwatch with fastest/slowest lap highlights.
- **Focus Insights & Local Backup (`Profile` / `Profil`):** Unified 7-Day Rhythm chart, streak counter, recent session log, JSON backup export, and offline-first Supabase Auth + UUID merge sync.
- **4 Hardware Themes & Mascot Onboarding:** Warm Ivory Light, Graphite Dark, Obsidian Amber, and Studio Sage themes, plus 6-scene interactive onboarding story guided by **Buti**.
- **Test Coverage:** 35 unit tests covering task helpers, Pomodoro/Stopwatch math, offline/cloud UUID sync merge, onboarding gating, and i18n.
