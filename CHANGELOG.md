# Changelog

All notable changes to **Butino** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.2] - 2026-12-17

### Türkçe

- **Hesabı sil artık çalışıyor:** Sunucudaki silme işlevi açıldı. Profil’deki Hesabı sil, hesabı, profili ve hesaba bağlı kayıtları kalıcı olarak siler; cihazdaki veriler kalır.
- **Güvenlik:** Veritabanının iç yardımcı işlevi artık uygulama üzerinden çağrılamıyor.
- **Uygulama simgesi:** Expo’nun hazır simgesi yerine yedi noktalı Butino simgesi; Android uyarlanabilir simgesi, tek renkli simge, açılış ekranı ve koyu açılış ekranı da aynı işareti kullanır.
- **Mağaza hazırlığı:** EAS derleme profilleri (geliştirme, önizleme, yayın) ve iOS şifreleme beyanı eklendi.
- **Odak geçmişi korunuyor:** Odak geçmişi veya oturum kaydı okunamazsa uygulama artık üzerine boş kayıt yazmaz; bozuk kayıt önce yedeklenir.
- **Sıfırla onayı:** Süren bir odak oturumunda Sıfırla düğmesi önce uyarır, ikinci dokunuşta sıfırlar.
- **Gece yarısı:** Uygulama gece yarısını açık geçirirse “bugün” sayaçları yeni güne geçer.
- **Şifremi unuttum (telefon):** Giriş kartında web sayfasında aynı hesapla şifre yenileme bağlantısı var.
- **Giriş kartı:** Hesap sunucusu tanımlı olmayan derlemelerde yalnızca hata verebilecek giriş formu gösterilmez.
- **Tanıtım turu:** Tur, artık yalnızca geliştirici araçlarında olan “turu yeniden aç” seçeneğini vaat etmiyor.
- **Hız:** Kısa bildirimler artık tüm ekranları yeniden çizdirmiyor.
- **Yedek dışa aktarma:** Görev listesi okunamazken yedek almak çökme yerine hata mesajı gösterir.
- **Aydınlatma Metni:** Veri sorumlusu (Mustafa Mirza Şimşek) ve iletişim e-postası (Butinnooo@gmail.com) eklendi; talepler artık GitHub yerine e-postayla iletilir.

### English

- **Delete account now works:** The server-side deletion function is live. Delete account in Profile permanently removes the account, profile and linked records; data on the device stays.
- **Security:** The database's internal helper function can no longer be called through the app API.
- **App icon:** The seven-dot Butino mark replaces Expo’s template icon, including the Android adaptive and monochrome icons, the splash screen and a dark splash screen.
- **Store readiness:** EAS build profiles (development, preview, production) and the iOS encryption declaration.
- **Focus history protected:** If focus history or the session log cannot be read, the app no longer writes an empty record over it; unreadable data is backed up first.
- **Reset confirmation:** During a focus session, Reset asks first and resets on the second tap.
- **Midnight:** If the app stays open past midnight, today’s counters move to the new day.
- **Forgot password (phone):** The sign-in card links to the web page, where the same account can reset its password.
- **Sign-in card:** Builds without an account server no longer show a sign-in form that can only fail.
- **Guided tour:** The tour no longer promises a replay that is only in developer tools.
- **Speed:** Short notices no longer re-render every screen.
- **Backup export:** Exporting while the task list is unreadable shows an error instead of crashing.
- **Privacy Notice:** Added the data controller (Mustafa Mirza Şimşek) and contact email (Butinnooo@gmail.com); requests now go by email instead of GitHub.

## [2.0.1] - 2026-12-16

### Türkçe

- **Hesabı sil:** Profil’in altından hesabını, profilini ve sunucudaki hesap kayıtlarını iki adımlı onayla kalıcı olarak silebilirsin. Cihazdaki görevler, geri sayımlar ve odak geçmişi silinmez. Sunucuda silme henüz açık değilse uygulama bunu açıkça söyler ve hiçbir şeyi değiştirmez.
- **Aydınlatma Metni:** KVKK’ya uygun Türkçe ve İngilizce aydınlatma metni eklendi. Kayıt formunda ve Ayarlar’da bağlantısı var.
- **Dürüst giriş metni:** Uygulamadaki giriş ekranı artık bulut eşitlemesi vaat etmiyor; görevlerin cihazda kaldığını söylüyor. Şifre ipucu sekiz karakter alt sınırıyla uyumlu.
- **Sürüm bilgisi:** Ayarlar’daki sürüm numarası uygulamanın gerçek sürümünden okunur.
- **Yayın korumaları:** Satın alma ekranı ve ödeme akışı gizli kaldığı sürece yalnızca deneme modunda çalışabilir; bu bir testle korunuyor.

### English

- **Delete account:** Permanently delete your account, profile and server-side account records from the bottom of Profile, with a two-step confirmation. Tasks, countdowns and focus history on the device are kept. If the server has not enabled deletion yet, the app says so and changes nothing.
- **Privacy Notice:** Added a KVKK privacy notice in Turkish and English, linked from the sign-up form and Settings.
- **Honest sign-in copy:** The in-app sign-in screen no longer promises cloud sync and says that tasks stay on the device. The password hint matches the eight-character minimum.
- **Version label:** Settings reads the version from the app itself.
- **Release guards:** While the paywall is hidden, purchases can only run in sandbox mode, and a test keeps it that way.

## 2.0 düzeltmeleri / 2.0 fixes · 2026-12-16

### Türkçe

- **Bitiş sesleri:** Odak, mola ve geri sayım için birbirinden ayrılan 2,65–3,85 saniyelik ezgiler. Tuş sesleri ve ses tercihi değişmedi.
- **Dil geçişi:** EN/TR düğmesi yalnızca ilk maskot seçiminde görünür; dil daha sonra Ayarlar’dan değiştirilebilir.
- **Tema seçimi:** Tanıtımda Ultra Liquid Glass Açık ve Koyu, diğer temalarla aynı sırada gezilir.
- **Ana ekran simgesi:** iPhone’da Safari’den ve Android’de Chrome’dan ana ekrana eklerken aynı yedi noktalı Butino simgesi kullanılır.
- **Ultra Cam:** Kaydırma sırasında gereksiz zamanlayıcılar ve cam yüzeyi güncellemeleri azaltıldı; efektler ve iki görünüm korundu.
- **Web güvenliği:** Tarayıcının yükleyebileceği betikler ve bağlantı kurabileceği adresler sınırlandı; hesap sayfaları gezinti adresini dış sitelere iletmez.
- **Şifre:** Yeni kayıt ve şifre yenileme için alt sınır sekiz karakter.
- **Web hesabı:** Profil’den isteğe bağlı e-posta kaydı, giriş ve şifre yenileme. Yerel görev ve odak kayıtları girişte buluta aktarılmaz.
- **Ayarlar:** Ses önizlemesi ve tanıtım turunu tekrar açma yalnızca geliştirici araçlarında. İlk açılış tanıtımı ve normal tercihler korunuyor.
- **Belgeler:** Tam Türkçe ve İngilizce README; güncel ekran görüntüleri, kurulum ve gizlilik bağlantıları.

### English

- **Timer sounds:** Distinct 2.65–3.85 second melodies for focus, breaks, and countdowns. Button sounds and sound preferences are unchanged.
- **Language switch:** An EN/TR button appears only on the first-launch mascot picker. The language can also be changed in Settings.
- **Theme picker:** Ultra Liquid Glass Light and Dark use the same carousel as the other themes.
- **Home Screen icon:** Adding Butino to the Home Screen from Safari on iPhone or Chrome on Android uses its original seven-dot mark.
- **Ultra Glass:** Reduced redundant timer and surface updates while scrolling, with both variants and effects preserved.
- **Web security:** Restricted script and connection origins and suppressed referrers from account pages.
- **Password:** Registration and password recovery require at least eight characters.
- **Web accounts:** Optional email registration, sign-in, and password recovery from Profile. Signing in does not upload local tasks or focus records.
- **Settings:** Sound previews and tour replay are developer-only. First-launch onboarding and normal preferences are unchanged.
- **Documentation:** Full Turkish and English READMEs with current screenshots, setup instructions, and privacy links.

## [2.0.0] - 2026-12-16

### Türkçe

- Sınav, teslim ve etkinlikler için Geri Sayım sekmesi.
- Açık ve Koyu Ultra Liquid Glass; standart paletlerde Mat ve Cam yüzeyler.
- Dört maskot, tema önizlemesi ve ilk açılışta rehberli tur.
- 24 dilimli Pomodoro, turlu kronometre ve yeni 2048 molası.
- Yedi günlük odak grafiği, oturum geçmişi ve daha akıcı gezinme.
- Sayfa yenilenince çalışan veya duraklatılan Pomodoro'nun kaldığı yerden devam etmesi ([#1](https://github.com/mustafamirzasimsek/focusflow/pull/1)).

### English

- A dedicated Countdowns tab for exams, deadlines, and events.
- Ultra Liquid Glass in Light and Dark, plus Matte and Glass finishes for the standard palettes.
- Four mascots, theme previews, and a guided first-launch tour.
- A 24-segment Pomodoro, lap stopwatch, and a new 2048 break.
- A seven-day focus chart, session history, and smoother navigation.
- Running and paused Pomodoro timers retain their state after refreshing the web app ([#1](https://github.com/mustafamirzasimsek/focusflow/pull/1)).

[Web demosu / Web demo](https://mustafamirzasimsek.github.io/focusflow/)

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
