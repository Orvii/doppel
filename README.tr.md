<p align="center">
  <img src="assets/brand/logo-animated.svg" width="64" height="64" alt="Doppel">
</p>

<h1 align="center">Doppel</h1>

<p align="center">
  <b>Tauri 2 · Rust · MCP</b><br>
  Linux veya Windows penceresini metinle yönet. Doğrulanmış bir görevi yeni bir değerle tekrarla.
</p>
<p align="center">
  <a href="README.md">English</a> ·
  <a href="#kurulum-ve-deneme">Kurulum</a> ·
  <a href="#mcp">MCP</a> ·
  <a href="#geliştirme">Geliştirme</a>
</p>

<img src="assets/animations/text-only.svg" width="100%" alt="Form alanları ve numaralı erişilebilirlik ağacı">

## Kurulum ve deneme

Arka uç [src-tauri](src-tauri/) altında tamamen Rust ile çalışır. [Arayüz](ui/) için yerel HTML, CSS ve JavaScript kullanılır. Masaüstü uygulaması, MCP sunucusu ve demo tek bir çalıştırılabilir dosyadan açılır.

Rust ve Cargo kur. Linux’ta GTK 3 ve WebKitGTK 4.1 geliştirme paketleri (gerçek pencere kontrolü için AT-SPI ve oturum veri yolu) gerekir. Windows’ta Rust (`msvc`), Visual Studio C++ Build Tools ve WebView2 Runtime yeterlidir (gerçek pencere kontrolü Windows UI Automation ve yerel Win32 onay penceresiyle çalışır).

```sh
git clone https://github.com/Orvii/doppel.git
cd doppel/src-tauri
cargo build --locked
./target/debug/doppel --demo
./target/debug/doppel
```

Windows PowerShell üzerinden depo kökünden `./Doppel.ps1 --demo` veya `./Doppel.ps1` komutlarını da kullanabilirsin.

Komut satırı demosu geçici önbellek ve Rust içinde çalışan bir form kullanır. Önce **Orvii** yazar, **Green** seçer ve **Save** düğmesine basar. Ardından aynı adımları **Berkay** ile tekrarlar. İki çalıştırmada da adımlar önceden belirlenmiştir. Masaüstünde **Run demo** ile oluşturduğun kayıt uygulama kapansa da saklanır.

<details>
<summary>Kurulum ve çevrimdışı demo animasyonu</summary>

<img src="assets/animations/installation.svg" width="100%" alt="Cargo ile derleme, test ve demo adımları">

</details>

## MCP

```sh
./target/debug/doppel --mcp-config
./target/debug/doppel --windows
./target/debug/doppel --mcp-config --atspi "$PID" "$WINDOW_ID"   # Linux
./target/debug/doppel --mcp-config --uia "$PID" "$WINDOW_ID"     # Windows
```

İlk komut demo ayarını üretir. Gerçek pencere için ikinci komutun çıktısından bir PID ve pencere kimliği seçip üçüncü komutta kullan. Masaüstünde **MCP** sekmesi seçili pencerenin ayarını üretir. İstemci aynı Rust programını `--mcp` ile başlatıp stdio üzerinden konuşur.

1. `doppel_observe` ile numaralı pencere metnini ve tek kullanımlık durum kimliğini al.
2. `doppel_preview` ile önbelleği kontrol et. Bu işlem durum kimliğini tüketmez.
3. Eşleşme yoksa `doppel_record` ile en fazla dört farklı hedefte işlem yap. Beklenen durum görülürse akış kaydedilir.
4. Demoda `doppel_reset_demo` ile formu sıfırla ve yeniden oku. Gerçek pencerede başlangıç durumunu kendin geri getir.
5. `doppel_replay` ile aynı şablonu ve yeni bir değeri gönder. Eşleşme yoksa hiçbir adım uygulanmaz.

Tek seferlik işlemler için `doppel_act` kullanılabilir. [Örnek JSON](README.md#connect-an-mcp-client) yerleşik formu kullanır.

## İşlem önbelleği

<img src="assets/animations/action-cache.svg" width="100%" alt="Temsili planlama ve önbellekten tekrar">

Pencere, süreç, başlangıç durumu, görev şablonu ve beklenen sonuç eşleşmelidir. Her adımdan sonra durum kontrol edilir. Beklenmeyen bir değişiklikte akış durur. Önceki adımlar geri alınmaz. Animasyondaki süreler temsilidir. MCP istemcisinin kendi model çağrıları olabilir.

Sistem önbelleğindeki `orvii-doppel/rust-v1` klasörü işlem türlerini, hedef numaralarını ve özetleri tutar. Kayıtları **Action cache** sekmesinden veya `--cache-list` ve `--cache-forget TAM_KIMLIK` ile yönetebilirsin.

## İsteğe bağlı model

Gerçek pencerede **Run workflow** kullanmadan önce uygulamayı başlattığın ortamda `DOPPEL_BASE_URL`, `DOPPEL_MODEL` ve `DOPPEL_API_KEY` tanımla. Rust istemcisi önbellekte eşleşme bulamazsa OpenAI uyumlu bir Chat Completions adresinden (veya `http://127.0.0.1:8787/v1` üzerinde çalışan isteğe bağlı [ai-gateway](ai-gateway/) Go yönlendiricisinden) tek bir işlem grubu isteyebilir. HTTPS veya yerel bağlantı için HTTP kullan. **Replay** sağlayıcıya istek göndermez.

Hassas veri içermeyen bir test penceresi seç. Metin paylaşımı ve her eylem için yerel onay penceresini kontrol et. Beklenen etiketin görünmesi, harici bir işlemin başarıyla tamamlandığını tek başına kanıtlamaz.

## Geliştirme

Sürücüler erişilebilirlik desteği olan tek bir Linux (AT-SPI) veya Windows (UI Automation) penceresini yönetir. Bir kayıtta tek bir değişken ve en fazla dört farklı hedef kullanabilirsin. Bağımsız masaüstleri, OCR ve uzak kontrol bu sürümde bulunmuyor.

Aşağıdaki denetimleri `src-tauri/` içinde çalıştır. Çevrimdışı demoyu depo kökünden `./Doppel.sh --demo` (Linux) veya `./Doppel.ps1 --demo` (Windows) ile başlatabilir, Docker içinde `docker compose --profile build up --build rust-linux-check` ile doğrulayabilirsin.

```sh
cargo fmt --check
cargo test --locked
cargo clippy --locked --all-targets -- -D warnings
```

<details>
<summary><b>Doppel işlemleri nasıl doğrular ve tekrarlar?</b></summary>

<img src="assets/animations/agent-harness.svg" width="100%" alt="Rust işlem motoru">

<img src="assets/animations/workflow-replay.svg" width="100%" alt="Yerel önbellek kaydı">

<img src="assets/animations/safety.svg" width="100%" alt="Düğme değiştiğinde akış durur">

</details>

### Tasarım galerisi

Aşağıdaki animasyonlar bu sürümün ötesindeki tasarım fikirlerini gösteriyor. Tüm sahneleri tekrar oynatmak için [galeriyi](assets/preview.html) yerel olarak açabilirsin.

<details>
<summary><b>Kavramlar ve örnek istemler</b></summary>

<img src="assets/animations/hero.svg" width="100%" alt="Belgeleri düzenleme">

<img src="assets/animations/prompt-demo.svg" width="100%" alt="Örnek istemler">

<img src="assets/animations/perception.svg" width="100%" alt="Görsel girdi fikirleri">

<img src="assets/animations/parallel-desktops.svg" width="100%" alt="Ayrı çalışma alanları">

</details>

<details>
<summary>Ajanın yüz ifadeleri</summary>

<img src="varliklar/onizleme/ajan.gif" width="100%" alt="Doppel">

</details>

<img src="assets/animations/footer.svg" width="100%" alt="Doppel · Orvii">

[MIT lisansı](LICENSE)
