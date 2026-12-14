# Butino

[English](#english) · [Türkçe](#türkçe)

---

<a name="english"></a>

## English

A calm, hardware-inspired **Task Management & Focus Timer** mobile application built with **React Native**, **Expo (SDK 58)**, **TypeScript**, and **Supabase**.

Butino pairs tactile retro hardware character with modern mobile ergonomics — bringing tasks, subtasks, Pomodoro focus sessions, a lap stopwatch, and 7-day focus analytics together in one fast, distraction-free workflow. Available in **English** (default) and **Turkish (`TR`)** with instant switching.

### Try Butino — Two Ways

#### Option 1: Live Web Demo (Instant · No Setup)

Try Butino directly in your browser without cloning or installing anything:

👉 **[Launch Live Web Demo](https://mustafamirzasimsek-star.github.io/focusflow/)**

> [!NOTE]
> **Privacy & Demo Mode Notice:** The live web demo runs **100% locally in your browser** (`localStorage`) with **no backend credentials or external server sync**. All tasks, timers, and stats stay strictly on your own device. Because Butino is designed mobile-first (touch swipe gestures, haptics, and native animations), for the best experience open the link on a phone or run Option 2 with **Expo Go**.

#### Option 2: Run Locally from Source (Mobile & Web)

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

### Features

- **Bilingual UI (`EN` / `TR`):** Opens in **English** by default with instant one-tap switching between **English** and **Turkish** from the Onboarding header or **Settings**.
- **Smart Task List (`Tasks` / `Liste`):** Subtasks with progress tracking, category filters (`General`, `Work`, `Personal`, `Urgent`), 3-level priority indicators, a focused **`Today`** filter, and finger-tracking swipe gestures (swipe right to complete, swipe left to delete with Undo).
- **24-Segment Pomodoro & Free Stopwatch (`Focus` / `Odak`):** Tactile 24-segment circular focus dial with drift-free countdown (`Focus`, `Short`, `Long`), quick presets (`15`, `25`, `50 min`), **custom duration input (`1–180 min`)**, **Quick Capture**, and a **Free Stopwatch** with fastest/slowest lap highlighting.
- **Profile, Focus Insights & Cloud Sync (`Profile` / `Profil`):** Unified **7-Day Rhythm** bar chart, active streak counter, recent session log, local **JSON Backup**, and optional offline-first **Supabase** sync.
- **Interactive Onboarding & 4 Hardware Themes:** 6-scene animated onboarding story guided by **Buti** (custom SVG mascot), swipeable 3-tab horizontal pager, haptics, subtle retro WAV audio cues, and 4 themes: **Warm Ivory**, **Graphite Dark**, **Obsidian Amber**, and **Studio Sage**.

### Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React Native `0.88` · Expo SDK `58` · Expo Router |
| Language | TypeScript `6` |
| Motion & Gestures | `react-native-reanimated` `4` · `react-native-gesture-handler` `3` |
| Graphics & Typography | `react-native-svg` · `IBM Plex Mono` · `Pixelify Sans` |
| Local Persistence | `@react-native-async-storage/async-storage` |
| Backend & Auth (Optional) | Supabase (`@supabase/supabase-js`, PostgreSQL 17, Row Level Security) |
| Testing & Linting | Node built-in test runner (`node --test`) · ESLint `9` (`eslint-config-expo`) |

### Optional: Connect Your Own Supabase Project

To enable cloud sync and authentication in your local copy, copy `.env.example` to `.env.local` and add your own Supabase project credentials:

```bash
cp .env.example .env.local
```

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

> [!IMPORTANT]
> `.env.local` is gitignored. Never commit real credentials or Supabase `service_role` keys to a public repository. All database tables (`profiles`, `todos`, `pomodoro_sessions`) enforce strict **Row Level Security (RLS)** on `auth.uid()`.

### Verification Commands

```bash
npx tsc --noEmit   # TypeScript type check
npx eslint .       # ESLint check
npm test           # Run unit tests (tests/*.test.mjs)
```

---

<a name="türkçe"></a>

## Türkçe

**React Native**, **Expo (SDK 58)**, **TypeScript** ve **Supabase** ile geliştirilmiş; retro donanım ruhunu modern mobil ergonomiyle birleştiren sade ve dokunsal bir **Görev Yönetimi & Odak Zamanlayıcı** mobil uygulaması.

Butino; görevleri, alt adımları, 24 segmentli Pomodoro sayacını, turlu kronometreyi ve 7 günlük odak analizini tek bir dikkat dağıtmayan akışta toplar. **İngilizce** (varsayılan) ve **Türkçe (`TR`)** dilleri arasında tek dokunuşla anında geçiş yapılabilir.

### Butino'yu Denemenin İki Yolu

#### Seçenek 1: Canlı Web Demosu (Anında · Kurulumsuz)

Hiçbir kod indirmeden veya paket kurmadan doğrudan tarayıcıda dene:

👉 **[Canlı Web Demosunu Aç](https://mustafamirzasimsek-star.github.io/focusflow/)**

> [!NOTE]
> **Gizlilik ve Demo Modu Uyarısı:** Canlı web demosu **%100 yerel olarak kendi tarayıcında** (`localStorage`) çalışır; hiçbir sunucu anahtarı veya harici veritabanı bağlantısı içermez. Eklediğin tüm görevler ve odak kayıtları yalnızca kendi cihazında saklanır. Butino mobil öncelikli (parmak takipli kaydırma jestleri, titreşim ve yerel animasyonlar) tasarlandığı için en iyi deneyim adına linki telefondan açabilir veya Seçenek 2 ile **Expo Go** üzerinden çalıştırabilirsin.

#### Seçenek 2: Kaynak Koddan Yerelde Çalıştırma (Mobil & Web)

Projeyi bilgisayarına indirip telefonunda **Expo Go** ile veya tarayıcıda çalıştırabilirsin:

```bash
git clone https://github.com/mustafamirzasimsek-star/focusflow.git
cd focusflow
npm install
npx expo start
```

- **Telefonda:** Ücretsiz **Expo Go** uygulamasını indirip terminaldeki **QR kodu** okut.
- **Tarayıcıda:** Expo terminalinde `w` tuşuna bas.
- **Sıfır ayar çevrimdışı mod:** `.env.local` dosyası olmadan da uygulama tüm özellikleriyle çevrimdışı modda sorunsuz çalışır.

### Özellikler

- **Çift Dil Desteği (`EN` / `TR`):** Varsayılan olarak **İngilizce** açılır; Onboarding üst çubuğundan veya **Ayarlar** içinden tek dokunuşla **Türkçe / English** geçişi yapılır.
- **Akıllı Görev Listesi (`Liste`):** Alt adımlar ve ilerleme takibi, kategori filtreleri (`Genel`, `İş`, `Kişisel`, `Acil`), 3 kademeli öncelik çizgileri, **`Bugün`** filtresi ve parmak takipli kaydırma jestleri (sağa kaydır: tamamla, sola kaydır: Geri Al destekli sil).
- **24 Segmentli Pomodoro & Serbest Kronometre (`Odak`):** Zaman kayması yapmayan 24 segmentli dairesel kadran (`Odak`, `Kısa`, `Uzun`), hızlı önayarlar (`15`, `25`, `50 dk`), **özel süre girişi (`1–180 dk`)**, **Hızlı Yakala** alt çekmecesi ve en hızlı/en yavaş tur işaretli **Serbest Kronometre**.
- **Profil, Odak Analizi & Bulut Eşitleme (`Profil`):** Birleşik **7 Günlük Ritim** grafiği, seri sayacı, son oturum günlüğü, yerel **JSON Yedekleme** ve isteğe bağlı çevrimdışı öncelikli **Supabase** senkronizasyonu.
- **İnteraktif Karşılama & 4 Donanım Teması:** Özel vektör maskot **Buti** eşliğinde 6 sahnelik tanıtım hikâyesi, sağa-sola kaydırılabilen 3 sekmeli ekran yapısı, dokunsal titreşim, hafif retro WAV ses efektleri ve 4 tema: **Fildişi Açık**, **Grafit Gece**, **Obsidyen Kehribar** ve **Stüdyo Adaçayı**.

### İsteğe Bağlı: Kendi Supabase Projeni Bağla

Yerel kopyanda bulut eşitleme ve hesap girişini açmak için `.env.example` dosyasını `.env.local` olarak kopyalayıp kendi Supabase bilgilerini gir:

```bash
cp .env.example .env.local
```

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

> [!IMPORTANT]
> `.env.local` dosyası `.gitignore` ile korunur. Gerçek anahtarları veya Supabase `service_role` anahtarını asla public depoya ekleme. Tüm veritabanı tabloları (`profiles`, `todos`, `pomodoro_sessions`) `auth.uid()` üzerinde sıkı **Row Level Security (RLS)** kurallarıyla korunur.

### Doğrulama Komutları

```bash
npx tsc --noEmit   # TypeScript kontrolü
npx eslint .       # ESLint denetimi
npm test           # Birim testleri (tests/*.test.mjs)
```

---

## License / Lisans

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
