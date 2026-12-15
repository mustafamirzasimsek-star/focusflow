# Butino

[![CI](https://github.com/mustafamirzasimsek/focusflow/actions/workflows/ci.yml/badge.svg)](https://github.com/mustafamirzasimsek/focusflow/actions/workflows/ci.yml)
[![Live Web Demo](https://img.shields.io/badge/demo-live%20web-264AD4)](https://mustafamirzasimsek.github.io/focusflow/)
[![License: MIT](https://img.shields.io/badge/License-MIT-4CC38A.svg)](./LICENSE)
[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-111315)](https://expo.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6)](https://www.typescriptlang.org/)

[English](#english) · [Türkçe](#türkçe)

---

<a name="english"></a>

## English

**Butino** is an open-source, offline-first **Task Manager, 24-Segment Pomodoro Timer & Lap Stopwatch** built with **React Native**, **Expo (SDK 58)**, **Reanimated 4**, **Gesture Handler 3**, **TypeScript**, and **Supabase (PostgreSQL 17 + RLS)**.

It also serves as a clean, production-structured reference architecture for developers building mobile-first Expo Router apps with UI-thread finger-tracking gestures, zero-dependency bilingual `EN`/`TR` i18n, multi-theme design tokens, and deterministic offline-to-cloud UUID sync.

### Why Butino? (Problem & Solution)

Most productivity apps force users to juggle separate to-do, Pomodoro, and stopwatch tools while overwhelming screens with visual noise — and most open-source mobile starters stop at a toy counter without real gesture conflict handling, RLS security, or offline merge tests.

Butino solves both:
- **Single calm workflow:** Tasks with subtasks and a `Today` filter, a 24-segment Pomodoro timer (`1–180 min` custom durations), a lap stopwatch, Quick Capture, and 7-day focus insights in one unified interface.
- **Reproducible open-source foundation:** Strict TypeScript, 38 unit tests (`node --test`), zero-secret offline fallback, and a one-paste `supabase/schema.sql` with Row Level Security on all tables.

### Screenshots

| Tasks (Graphite Dark) | 24-Segment Pomodoro (Warm Ivory) | Free Stopwatch & Laps | Profile & 7-Day Rhythm |
| :---: | :---: | :---: | :---: |
| <img src="./docs/screenshots/tasks-dark.png" width="185" alt="Butino Tasks Dark Theme" /> | <img src="./docs/screenshots/pomodoro-light.png" width="185" alt="Butino Pomodoro Light Theme" /> | <img src="./docs/screenshots/stopwatch-dark.png" width="185" alt="Butino Stopwatch Laps" /> | <img src="./docs/screenshots/profile-insights.png" width="185" alt="Butino Profile 7-Day Insights" /> |

*(Switch instantly between **English** (default) and **Turkish** from the Onboarding header or **Settings**.)*

---

### Try Butino — Two Ways

#### Option 1: Live Web Demo (Instant · No Setup)

Try Butino directly in your browser without cloning or installing anything:

👉 **[Launch Live Web Demo](https://mustafamirzasimsek.github.io/focusflow/)**

> [!NOTE]
> **Privacy & Demo Mode:** Tasks, timers and focus history stay in your browser; signing out does not clear these records. When optional web accounts are enabled, Supabase handles email sign-in and stores account profiles. Using an account does not upload your tasks or focus history. See [web account privacy](docs/web-account-privacy.md). For the best touch experience, open the demo on a phone or use **Expo Go** in Option 2.

> **New in the 1.1 release candidate:** Device-local countdowns, a swipe-first 2048 break game, a new Buti onboarding finale, and starter tasks that follow the selected language. When email accounts are enabled, use **Profile** to register, sign in, or reset your password.

#### Option 2: Run Locally from Source (Mobile & Web)

```bash
git clone https://github.com/mustafamirzasimsek/focusflow.git
cd focusflow
npm install
npx expo start
```

- **Mobile (iOS / Android):** Install **Expo Go** and scan the QR code in your terminal (use `npx expo start --tunnel` across different networks).
- **Web:** Press `w` in the Expo terminal to open locally in your browser.
- **Zero-config local mode:** Without `.env.local`, Butino runs seamlessly in full offline mode.

---

### Core Features

- **Countdowns:** Open **Countdowns** from the bottom navigation to name an exam, deadline, or custom event and select a date from the calendar and enter a time in 24-hour or AM/PM format. Events stay on this device; the timer follows the device clock.

- **Bilingual UI (`EN` / `TR`):** Opens in **English** by default with instant one-tap switching from Onboarding or Settings (zero external i18n dependencies).
- **Smart Task List (`Tasks` / `Liste`):** Subtasks with progress tracking, category filters (`General`, `Work`, `Personal`, `Urgent`), 3-level priority indicators, `Today` filter, search/sort, and UI-thread swipe gestures (swipe right to complete, swipe left to delete with Undo).
- **24-Segment Pomodoro & Free Stopwatch (`Focus` / `Odak`):** Drift-free timestamp countdown (`Focus`, `Short`, `Long`), quick presets (`15`, `25`, `50 min`), custom duration (`1–180 min`), **Quick Capture** bottom sheet, completion ritual modal, and **Free Stopwatch** with fastest/slowest lap highlighting.
- **Profile, Insights & Offline-First Sync (`Profile` / `Profil`):** Unified **7-Day Rhythm** chart, streak counter, session log, local **JSON Backup**, and optional Supabase Auth + RFC4122 UUID sync merge.
- **4 Hardware Themes & Mascot Onboarding:** **Warm Ivory** (Light), **Graphite Dark**, **Obsidian Amber**, and **Studio Sage**, plus a 6-scene interactive onboarding story guided by **Buti** (custom vector mascot).

---

### Optional: Connect Your Own Supabase Backend

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and execute **[`supabase/schema.sql`](./supabase/schema.sql)** — this provisions `profiles`, `todos`, `pomodoro_sessions`, the `handle_new_user()` sign-up trigger, indexes, and 10 strict `authenticated` Row Level Security (RLS) policies.
3. Copy `.env.example` to `.env.local` and fill in your project URL and publishable key:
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

### Architecture & Project Structure

```text
.github/
├── ISSUE_TEMPLATE/     # Structured Bug Report & Feature Request templates
├── PULL_REQUEST_TEMPLATE.md
└── workflows/          # ci.yml (PR/push verify) & deploy-web.yml (GitHub Pages)
supabase/
└── schema.sql          # Reproducible PostgreSQL 17 DDL, trigger & RLS policies
src/
├── app/                # Expo Router entry & swipeable 3-tab horizontal pager
├── components/         # Modular HUD, onboarding mascot, todo, focus & profile UI
├── context/            # AuthContext, AppDataContext, OnboardingContext
├── i18n/               # Zero-dependency EN/TR localization core & hook
├── lib/                # Supabase client with graceful offline null fallback
├── storage/            # AsyncStorage persistence & cloudSync.ts UUID upsert
├── theme/              # Design tokens, 4 hardware palettes & spring presets
├── types/              # Strict TypeScript domain models
└── utils/              # Pure testable helpers (sync merge, timers, filtering)
tests/                  # 38 unit tests (node --test)
```

---

### Verification Commands

```bash
npx tsc --noEmit               # TypeScript strict typecheck
npx eslint . --max-warnings=0  # ESLint zero-warning check
npm test                       # Run 38 unit tests (tests/*.test.mjs)
```

---

### Roadmap

- [ ] **Co-Working Focus Rooms:** Real-time synchronized Pomodoro sessions via Supabase Realtime.
- [ ] **OS Widgets & Live Activities:** Lock-screen countdown timer and quick-capture home widgets.
- [ ] **Background Focus Notifications:** Local scheduled alerts for phase and break transitions.
- [ ] **Ambient Focus Audio:** Optional brown noise / soft rain / mechanical tick soundscapes.

---

### Community & Governance

- [Contributing Guide](./CONTRIBUTING.md)
- [Changelog](./CHANGELOG.md)
- [Security Policy](./SECURITY.md)
- [MIT License](./LICENSE)

---

<a name="türkçe"></a>

## Türkçe

**Butino**; **React Native**, **Expo (SDK 58)**, **Reanimated 4**, **Gesture Handler 3**, **TypeScript** ve **Supabase (PostgreSQL 17 + RLS)** ile geliştirilmiş, açık kaynaklı ve çevrimdışı öncelikli bir **Görev Yönetimi, 24 Segmentli Pomodoro & Kronometre** uygulamasıdır.

Aynı zamanda UI-thread parmak takipli kaydırma jestleri, ek paketsiz `EN`/`TR` dil altyapısı, 4 donanım teması ve deterministik çevrimdışı-bulut UUID senkronizasyonu arayan geliştiriciler için temiz bir açık kaynak Expo Router referans mimarisidir.

### Butino'yu Denemenin İki Yolu

#### Seçenek 1: Canlı Web Demosu (Anında · Kurulumsuz)

👉 **[Canlı Web Demosunu Aç](https://mustafamirzasimsek.github.io/focusflow/)**

> [!NOTE]
> **Gizlilik ve Demo Modu:** Görevler, sayaçlar ve odak geçmişi tarayıcında kalır; çıkış yapmak bu kayıtları silmez. İsteğe bağlı web hesapları açıldığında e-postayla girişi ve hesap profillerini Supabase yönetir. Giriş yapmak görevlerini veya odak geçmişini buluta yüklemez. [Web hesapları ve gizlilik](docs/web-account-privacy.md). En iyi dokunmatik deneyim için demoyu telefonda aç veya Seçenek 2 ile **Expo Go** kullan.

> **1.1 sürüm adayındaki yenilikler:** Cihazda saklanan geri sayımlar, kaydırarak oynanan 2048 mola oyunu, Buti’nin yeni tanıtım finali ve dil seçimine uyan hazır görevler. E-posta hesapları açıldığında **Profil** üzerinden kayıt olabilir, giriş yapabilir veya şifreni yenileyebilirsin.

#### Seçenek 2: Kaynak Koddan Yerelde Çalıştırma (Mobil & Web)

```bash
git clone https://github.com/mustafamirzasimsek/focusflow.git
cd focusflow
npm install
npx expo start
```

- **Telefonda:** Ücretsiz **Expo Go** uygulamasını indirip terminaldeki QR kodu okut (farklı ağlar için `npx expo start --tunnel`).
- **Tarayıcıda:** Expo terminalinde `w` tuşuna bas.
- **Kendi Supabase projeni bağlamak için:** Supabase SQL Editor'da [`supabase/schema.sql`](./supabase/schema.sql) dosyasını çalıştır, `.env.example` dosyasını `.env.local` olarak kopyalayıp kendi proje URL ve Publishable Key bilgilerini gir.

### Öne Çıkan Özellikler

- **Geri Sayım:** Alt menüden sınav, teslim veya kendi etkinliğin için takvimden gün seçip 24 saat veya AM/PM biçiminde saat ve dakika belirle. Kayıtlar bu cihazda kalır; sayaç cihazın saatini kullanır.

- **Çift Dil (`EN` / `TR`):** Varsayılan İngilizce açılır; Onboarding üstünden veya Ayarlar'dan tek dokunuşla **Türkçe ↔ English** geçişi yapılabilir.
- **Akıllı Görev Listesi (`Liste`):** Alt adımlar, kategori/öncelik filtreleri, **`Bugün`** filtresi ve parmak takipli kaydırma jestleri (sağa tamamla, sola Geri Al destekli sil).
- **24 Segmentli Pomodoro & Kronometre (`Odak`):** `15 / 25 / 50 dk` + özel süre (`1–180 dk`), **Hızlı Yakala** alt çekmecesi ve en hızlı/en yavaş tur işaretli **Serbest Kronometre**.
- **Profil & Analiz (`Profil`):** 7 Günlük Ritim grafiği, seri takibi, oturum günlüğü, JSON yedekleme ve isteğe bağlı RLS korumalı Supabase senkronizasyonu.
- **4 Donanım Teması & Buti Onboarding:** Fildişi Açık, Grafit Gece, Obsidyen Kehribar ve Stüdyo Adaçayı temaları + 6 sahnelik maskotlu tanıtım hikâyesi.

### Doğrulama & Katkı

```bash
npx tsc --noEmit
npx eslint . --max-warnings=0
npm test
```

Katkı kuralları için [CONTRIBUTING.md](./CONTRIBUTING.md), sürüm geçmişi için [CHANGELOG.md](./CHANGELOG.md) ve güvenlik politikası için [SECURITY.md](./SECURITY.md) dosyalarına göz atabilirsin.
