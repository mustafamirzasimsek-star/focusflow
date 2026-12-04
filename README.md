# FocusFlow — Görev Kartı PS-01

[English](#english) · [Türkçe](#türkçe)

---

<a name="english"></a>

## English

A nostalgic **PlayStation 1 & Retro PC** inspired **To-Do List + Pomodoro** mobile application built with **React Native**, **Expo (SDK 58)**, **TypeScript**, and **Supabase**.

Designed to be clean, airy, and tactile without visual clutter — combining 2px 3D-beveled console panels, custom pixel/low-poly SVG icons, 60fps Reanimated micro-animations, subtle retro WAV sound effects, and offline-first cloud sync.

### Features

- **Tasks (`GÖREVLER`)**:
  - 15-block PS1 Memory Card capacity HUD (`BELLEK BLOĞU`).
  - Category slots (`Genel`, `İş`, `Kişisel`, `Acil`), 3-level priority bars, search, and `ÖNCELİK` / `EN YENİ` sorting.
  - One-tap **Focus (`▶`)** shortcut on active tasks to jump directly into a linked Pomodoro session.
  - Undo support (`GERİ AL`) on task deletion and clearing completed items.
- **Pomodoro (`POMODORO`)**:
  - Retro PC (`ODAK.EXE`) + PS1 LCD timer window with drift-free timestamp countdown.
  - Phases (`ODAK`, `KISA MOLA`, `UZUN MOLA`) and quick presets (`25/5`, `50/10`, `15/3`).
  - 15-block progress bar, 4-session cycle tracker, active task linking, and daily focus totals.
- **Profile & Cloud Sync (`PROFİL`)**:
  - Works seamlessly offline via `AsyncStorage`; signing in automatically merges local tasks to Supabase Postgres with Row Level Security (`profiles`, `todos`, `pomodoro_sessions`).
  - Email/Password Sign In & Sign Up terminal (`OTURUM_AÇ.EXE` / `YENİ_KAYIT.EXE`).
  - Selectable pixel console badges, editable display name/username, and customizable daily focus goal (`1–12` sessions).
- **Themes, Audio & Feel**:
  - Instant dual-theme switching: **Klasik Gri** (PS1 Shell Light) and **Gece BIOS** (Midnight Dark).
  - Toggleable CRT scanline overlay, haptic feedback (`expo-haptics`), and bundled retro WAV chimes (`expo-audio`).

### Setup & Running

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables (optional for local-only mode)**:
   Copy `.env.example` to `.env.local` and set your Supabase project credentials:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
   ```
   > `.env.local` is gitignored so your project keys stay private. Without `.env.local`, the app runs in local Memory Card mode.
3. **Start the Expo dev server**:
   ```bash
   npx expo start
   ```

### Verification Commands

```bash
npx tsc --noEmit   # TypeScript check
npx eslint .       # ESLint check
npm test           # Unit tests (tests/*.test.mjs)
```

---

<a name="türkçe"></a>

## Türkçe

**React Native**, **Expo (SDK 58)**, **TypeScript** ve **Supabase** ile geliştirilmiş; **PlayStation 1 ve Eski PC** estetiğinden ilham alan, ferah ve akıcı bir **To-Do List + Pomodoro** mobil uygulaması.

2px kabartmalı konsol pencereleri, özel piksel/low-poly SVG ikonlar, 60fps Reanimated animasyonları, dengeli retro WAV ses efektleri ve çevrimdışı + bulut senkronizasyonuyla boğucu olmayan nostaljik bir deneyim sunar.

### Özellikler

- **Görevler (`GÖREVLER`)**:
  - 15 bloklu PS1 Bellek Kartı doluluk göstergesi (`BELLEK BLOĞU`).
  - Kategori slotları (`Genel`, `İş`, `Kişisel`, `Acil`), 3 kademeli öncelik çubuğu, Türkçe uyumlu arama ve `ÖNCELİK` / `EN YENİ` sıralama.
  - Aktif görevlerde tek dokunuşla Pomodoro başlatan **Odaklan (`▶`)** kısayolu.
  - Silme ve tamamlananları temizleme işlemlerinde **`GERİ AL`** desteği.
- **Pomodoro (`POMODORO`)**:
  - Eski PC (`ODAK.EXE`) + PS1 LCD sayaç penceresi ve zaman kayması yapmayan timestamp tabanlı geri sayım.
  - Faz sekmeleri (`ODAK`, `KISA MOLA`, `UZUN MOLA`) ve hızlı süre önayarları (`25/5`, `50/10`, `15/3`).
  - 15 bloklu ilerleme çubuğu, 4 oturumluk döngü göstergesi, görev bağlama ve günlük odak istatistikleri.
- **Profil & Bulut Senkronizasyonu (`PROFİL`)**:
  - Oturum açmadan yerel `AsyncStorage` modunda kesintisiz çalışır; giriş yapıldığında yerel görevler RLS korumalı Supabase Postgres (`profiles`, `todos`, `pomodoro_sessions`) hesabına aktarılır.
  - E-posta ve şifre ile **Giriş Yap / Kayıt Ol** ekranı (`OTURUM_AÇ.EXE` / `YENİ_KAYIT.EXE`).
  - Seçilebilir piksel konsol rozetleri, görünen ad / kullanıcı adı düzenleme ve günlük odak hedefi (`1–12` oturum).
- **Tema, Ses ve Hissiyat**:
  - Tek dokunuşla **Klasik Gri (PS1 Kasa)** ve **Gece BIOS (Lacivert)** tema geçişi.
  - Ayarlardan açılıp kapatılabilen hafif CRT tarama çizgileri, dokunsal titreşim (`expo-haptics`) ve yerel retro WAV ses efektleri (`expo-audio`).

### Kurulum ve Çalıştırma

1. **Bağımlılıkları yükleyin**:
   ```bash
   npm install
   ```
2. **Ortam değişkenlerini ayarlayın (yerel mod için isteğe bağlı)**:
   `.env.example` dosyasını `.env.local` olarak kopyalayıp Supabase bilgilerinizi girin:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
   ```
   > `.env.local` dosyası `.gitignore` ile korunur. `.env.local` olmadan da uygulama yerel bellek kartı modunda çalışır.
3. **Geliştirme sunucusunu başlatın**:
   ```bash
   npx expo start
   ```

### Doğrulama Komutları

```bash
npx tsc --noEmit   # TypeScript kontrolü
npx eslint .       # ESLint denetimi
npm test           # Birim testleri (tests/*.test.mjs)
```
