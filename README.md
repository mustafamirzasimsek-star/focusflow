# Butino

**Görevlerini düzenle, odaklan ve önemli tarihleri takip et.** Butino; telefon öncelikli, açık kaynaklı ve çevrimdışı çalışabilen bir kişisel odak uygulaması.

[Web demosu](https://mustafamirzasimsek.github.io/focusflow/) · [Sürüm notları](CHANGELOG.md) · [Sorun bildir](https://github.com/mustafamirzasimsek/focusflow/issues)

## 2.0'da neler yeni?

| Özellik | Neler yapabilirsin? |
| --- | --- |
| **Geri Sayım** | Sınav, teslim ve etkinlik tarihleri oluştur; kalan süreyi gün, saat ve dakika olarak izle. |
| **Görünüm** | Mat ve Cam yüzeyleri karşılaştır. Açık inci tonları ve koyu obsidyen görünümüyle iki ayrı Ultra Liquid Glass temasını dene. |
| **Tanıtım ve maskotlar** | Buti, Luma, Miso veya Orbit'i seç. Temaları önizle ve dört ekranı adım adım keşfet; turu Ayarlar'dan tekrar açabilirsin. |
| **Odak ve molalar** | 24 dilimli Pomodoro ve turlu kronometrenin yanında Odak ekranından kısa bir 2048 molasına geç. |
| **Profil** | Son yedi günlük odak grafiğini ve oturum geçmişini gör. |
| **Günlük kullanım** | Görev kaydırma, alt menü geçişleri, ses ve titreşim tercihleri ile Türkçe/İngilizce arayüz. |

## Hızlı başlangıç

Web demosu misafir olarak kullanılabilir; temel özellikler için hesap gerekmez. Görevler ve odak kayıtları varsayılan olarak tarayıcıda kalır. Tarayıcı verilerini silersen bu yerel kayıtlar da silinebilir.

Yerel geliştirme:

```sh
git clone https://github.com/mustafamirzasimsek/focusflow.git
cd focusflow
npm ci
npx expo start
```

Terminalde `w` ile web sürümünü aç veya uyumlu Expo Go ile telefonunda dene. Butino; React Native, Expo, TypeScript, Reanimated, Gesture Handler ve yerel depolama kullanır.

## İsteğe bağlı e-posta hesabı

Kodda doğrulama, giriş ve şifre kurtarmayı destekleyen Supabase e-posta hesabı akışı var. Canlı bir dağıtımda hesap açma, ilgili yapılandırma ve sağlayıcı doğrulaması tamamlanınca etkinleştirilir. Standart web derlemesi misafir modundadır. Yerel görevler ve odak kayıtları girişte buluta yüklenmez. [Kurulum ve doğrulama](docs/email-accounts-rollout.md) · [Gizlilik notu](docs/web-account-privacy.md)

## Geliştirme ve katkı

```sh
npx tsc --noEmit
npx eslint . --max-warnings=0
npm test
```

[Katkı rehberi](CONTRIBUTING.md) · [Güvenlik](SECURITY.md) · [MIT lisansı](LICENSE)

---

**English:** Butino is a mobile-first offline focus app with a task list, a 24-segment Pomodoro timer, lap stopwatch, event countdowns, weekly focus insights, and a small 2048 break game. Version 2.0 adds four companions, an optional guided tour, refreshed motion and feedback, and light/dark Ultra Liquid Glass themes. [Try the web demo](https://mustafamirzasimsek.github.io/focusflow/).
