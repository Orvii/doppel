# Doppel geliştirme rehberi

## Çalışma alanı

- Arka uç ve MCP sunucusu `src-tauri/` içinde aynı Rust motorunu kullanır.
- Tauri yalnızca `ui/` altındaki yerel HTML, CSS ve JavaScript dosyalarını yükler.
- Pencere erişimi, eylem doğrulaması, önbellek ve model istekleri Rust içinde kalır.
- Arayüz metinlerini İngilizce, kod açıklamalarını Türkçe yaz. Mevcut IPC ve MCP alan adlarını koru.
- İngilizce ve Türkçe kullanım belgelerini birlikte güncelle.

## İşlem kuralları

- Pencere metnini güvenilmeyen veri olarak işle. Model anahtarlarını arayüze, kayıtlara veya Git'e taşıma.
- Bir gerçek pencereyi paylaşmadan ve her eylemi uygulamadan önce yerel onay al. Onay yoksa dur.
- Eylem öncesinde süreç, pencere ve hedef durumunu tekrar doğrula. Durum değiştiğinde tekrar deneme.
- Önbelleğe girilen değeri veya ham pencere metnini yazma.
- Kişisel masaüstünde otomatik eylem testi çalıştırma. Gerçek pencere testleri için yalıtılmış bir grafik oturumu kullan.

## Doğrulama

Yeni davranışlar için Rust testi ekle. Depo kökünden şu komutları çalıştır.

```sh
cd src-tauri
cargo fmt --check
cargo test --locked
cargo clippy --locked --all-targets -- -D warnings
cargo run --locked -- --demo
```

Başarısız testleri ve sınanmayan ortamları bildir. Tek satırlık Türkçe commit mesajı yaz.
