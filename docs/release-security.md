# Butino yayın öncesi güvenlik kontrolü

## Kod ve derleme

1. `npm ci`, `npm audit --audit-level=high`, `npx tsc --noEmit`, `npx eslint . --max-warnings=0` ve `npm test` çalıştır. Denetim ve testler geçmeden yayınlama.
2. Yerel ortam dosyalarını ve kimlik bilgilerini Git dışında tut. Expo istemci yapılandırmasına yalnızca proje URL'si ve `sb_publishable_` anahtarı gir. Sunucu anahtarı, veritabanı bağlantı dizesi veya SMTP kimlik bilgisi istemciye verilmez.
3. Yayımlanacak web çıktısını kontrol et: Expo uygulama betikleri aynı siteden yüklenmeli, çevrimiçi bağlantılar gerekli adreslerle sınırlı kalmalı ve tarayıcı referrer göndermemeli. Misafir ana ekranı, Profil, giriş ve parola yenileme arayüzü açılmalı. Hesap kaydını ürünün mevcut kararına aykırı biçimde açma.
4. Her yeni veri tablosu ve hassas işlem için sahiplik, rol izinleri ve sunucu tarafı veri sınırlarını kontrol et. Yerel veri, açık kullanıcı kararı olmadan buluta aktarılmaz. Yeni kontrolleri önce deneme ortamında doğrula.
5. Bilinmeyen servis hataları kullanıcıya ham metin, istek verisi veya yığın izi olarak verilmez. Yayında kimlik bilgilerini, kullanıcı verilerini veya doğrulama bağlantılarını loglama.

## Altyapıda ayrıca doğrulanacaklar

- Supabase: Auth istek ve e-posta gönderim limitleri, izinli dönüş URL'leri, oturum politikası ve canlı şemanın depodaki yetkilendirme kurallarıyla uyumu. İstemci uyarısı sunucudaki hız sınırının yerini tutmaz. [Auth limitleri](https://supabase.com/docs/guides/auth/rate-limits)
- Web: GitHub Pages HTTPS sağlar. HTML içine yazılan güvenlik politikası, `frame-ancestors` veya `X-Frame-Options` HTTP başlığının yerini tutmaz. Başlık veya birinci taraf HttpOnly oturum gereksinimi, ayrı sunucu/hosting kararıdır. [CSP frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors)
- CORS bir yetkilendirme mekanizması değildir. Statik Butino sunucusu API sunmuyor; Supabase erişimi asgari yetki ve sahiplik kurallarıyla kısıtlanır. Birinci taraf API eklenirse izinli origin, yöntem ve sunucu limitlerini ayrıca tanımla.
- Kullanıcı dosyası yükleme ve yapay zekâ uç noktası bu sürümün kapsamı dışında. Eklenirlerse sunucu tarafı dosya/istek doğrulaması, limitler ve ayrı gizli anahtar yönetimi yayın kriteridir.

Bu kontroller yasal uygunluk onayı değildir; veri aktarımı ve saklama kararları ayrıca değerlendirilir.
