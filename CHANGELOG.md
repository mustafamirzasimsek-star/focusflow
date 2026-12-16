# Changelog

All notable changes to **Butino** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-16


- **Geri Sayım:** Sınavlar, teslimler ve etkinlikler için ayrı bir sekme; gün, saat ve dakika görünümü.
- **Ultra Liquid Glass:** Açık ve Koyu iki seçenek; klasik temalardaki Mat ve Cam yüzeyler de duruyor.
- **Dört maskot ve rehberli tur:** Buti, Luma, Miso veya Orbit'i seç; temaları tanıtımda önizle.
- **Odak:** 24 dilimli Pomodoro ve turlu kronometre korunuyor. Odak ekranına kısa 2048 molası eklendi.
- **Profil:** Yedi günlük odak grafiği ve oturum geçmişi.
- **Arayüz:** Daha yumuşak alt menü geçişleri, görev kaydırma geri bildirimi ve ayarlanabilir ses/titreşim.
- **Hesap:** İsteğe bağlı e-posta giriş, kayıt ve kurtarma akışı kodda bulunuyor. Herkese açık demo bu sürümde misafir modunda; cihazındaki görev ve odak kayıtları girişte kendiliğinden buluta gönderilmez.

[Web demosu](https://mustafamirzasimsek.github.io/focusflow/)

## [Unreleased]

### Fixed
- **Web demo:** The Pomodoro timer now continues after a page reload. Paused timers keep their remaining time in the same tab. ([#1](https://github.com/mustafamirzasimsek/focusflow/pull/1))

- **Tests:** Added three regression tests for restoring web Pomodoro timers after reload, bringing the total on `main` to **38** (up from 35 in v1.0.0).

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
