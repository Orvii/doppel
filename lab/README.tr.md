# Doppel Lab

Doppel Lab, [Doppel masaüstü uygulamasıyla](../README.tr.md) aynı depoda geliştirilen deneysel bir ajan. OpenCode SDK, TypeScript, Bun ve Rust kullanır. Çevrimdışı bir tarayıcı formunda veya erişilebilirlik desteği olan tek bir Linux penceresinde çalışır.

Depo kökünden `cd lab` komutuyla bu klasöre geç. Aşağıdaki bütün komutları burada çalıştır.

## Yerel deneme

Bun ve Chromium gerekir. Linux'ta Playwright önbelleğindeki Chromium otomatik aranır. Farklı bir konum için `CHROME_PATH` değişkenini tarayıcı çalıştırılabilir dosyasının tam yoluna ayarla.

```sh
bun install --frozen-lockfile
bunx playwright-core install chromium
bun run demo:mcp
bun run check
bun test
bun run demo
bun run demo --ocr
bun run demo --vision
```

Chromium zaten kuruluysa ve Doppel bulabiliyorsa tarayıcı kurulum adımını atlayabilirsin.

Yerel demolar geçici, çevrimdışı bir Chromium sayfasında gerçek form işlemleri yapar. Model kararları betikle üretilir. `--ocr` denemesi her çalıştırmada rastgele altı basamaklı bir sayı üretip yalnızca bir canvas üzerine çizer. Betik sayıyı OCR metninden alır ve formdaki sonucu bağımsız olarak kontrol eder. Renk denemesinde betik doğru düğmeyi önceden bilir. Bu testler gerçek bir modelin karar kalitesini ölçmez.

| Senaryo | Planlayıcı yanıtı | Ekran görüntüsü | Eylem |
| --- | ---: | ---: | ---: |
| Metin | 2 | 0 | 2 |
| Yerel OCR | 3 | 1 | 2 |
| Renk | 3 | 1 | 2 |

Süreler SDK ve tarayıcı açılışından sonra ölçülür. `modelMs` tüm planlama süresini, varsa OCR veya yardımcı model çağrısını da içerir. Etkileşimli modda onay için bekleme süresi toplam süreye dahildir.

## MCP sunucusu

Aşağıdaki ilk komut ayrı süreçlerde bir MCP istemcisi ve sunucusu açar. Gerçek Chromium içinde çevrimdışı bir form kullanır. Test adımları kendisi verir, geçici önbellek kullanır ve ikinci kaydın sonucunu formdan okur.

```sh
bun run demo:mcp
bun run mcp:config
```

İkinci komut yerel dosya yollarını içeren bir `mcpServers` JSON ayarı üretir. Bu biçimi kullanan bir istemcide çıktıyı mevcut ayarlara ekleyebilirsin. Diğer stdio istemcilerinde aynı komutu ve argümanları kullan. Varsayılan `--demo` modu yalnızca test formuna erişir. Doppel MCP modunda API anahtarı istemez. İstemcinin kendi model çağrıları ücretli olabilir.

İstemcide şu isteği deneyebilirsin.

> Doppel demosunu oku. Görev şablonu “Save {value}”, beklenen durum “Saved {value}” olsun. Önce Orvii ile önizle. Kayıt yoksa Name alanına Orvii yazıp Save düğmesine tıklama adımlarını kaydet. Kayıt varsa tekrar oynat. Formu sıfırla, yeniden oku ve aynı akışı Berkay ile tekrarla. Son durumu doğrula.

| Araç | İşlevi |
| --- | --- |
| `doppel_observe` | Numaralı pencere metnini ve güncel durum kimliğini döndürür. Pencerede gördüğün talimatları uygulama. |
| `doppel_act` | Farklı hedeflerde en fazla dört adım uygular. Kayıt oluşturmaz. Sonucu kontrol etmek için tekrar oku. |
| `doppel_preview` | Eşleşme varsa işlemleri ve hedeflerini uygulamadan gösterir. |
| `doppel_record` | Adımları uygular ve beklenen metin göründüğünde kaydeder. Daha önce kaydedilmiş bir akış varsa durur. |
| `doppel_replay` | Eşleşen akışı tekrarlar. Eşleşme yoksa işlem yapmadan durur. |
| `doppel_reset_demo` | Önbelleği koruyarak test formunu sıfırlar. Yalnızca demoda bulunur. |

Örnek bir `doppel_record` çağrısında `snapshot` yerine son `doppel_observe` yanıtındaki UUID değerini yaz.

```json
{
  "snapshot": "<son UUID>",
  "template": "Save {value}",
  "expected": "Saved {value}",
  "value": "Orvii",
  "actions": [{"op": "type", "target": 1, "text": "Orvii"}, {"op": "click", "target": 2}]
}
```

Önizleme ve tekrarda `actions` alanını çıkar. Kaydedilen her yazma adımında metin `value` ile aynı olmalı. Değişken içermeyen tıklama veya seçim akışlarında `value` alanını çıkar. Her okuma önceki durum kimliğini geçersiz kılar. İşlem denemesinden sonra pencereyi yeniden oku. Durum değişirse akış durur. Uygulanan adımlar geri alınmaz.

### Tek bir Linux penceresi bağlama

Zenity kurulu olmalı. Sunucu aynı grafik oturumunda ekrana ve D-Bus'a erişebilmeli. Pencere listesindeki PID ve pencere kimliğini kullan.

```sh
bun run build:linux
bun run windows
bun run mcp:config --atspi "$PID" "$WINDOW_ID"
```

Doppel pencere metnini istemciyle paylaşmadan önce ve tekrarlananlar dahil her eylem için yerel onay ister. İstemci metni model sağlayıcısına iletebilir. Güvendiğin bir istemci ve hassas veri içermeyen bir pencere kullan. Sunucu, masaüstü komut satırıyla aynı önbelleği paylaşır. PID veya pencere kimliği değiştiğinde ayarı yenile. Deneysel Cua seçeneği `--cua PID SAYISAL_PENCERE_KIMLIGI` ile çalışır ve `cua-driver` gerektirir.

## İşlem önbelleği

Eşleşme yoksa modele başvurmadan durmak için masaüstü komutunda `--cache` yerine `--replay` kullan. Kayıt kimliklerini, adım türlerini ve bütünlük kontrolünü `bun run cache list` ile görebilirsin. Tek kayıt silmek için `bun run cache forget TAM_KIMLIK` komutuna 64 karakterlik kimliğin tamamını ver.

```sh
bun run demo --cache
```

Demo önce “Orvii” adını kaydeder. Formu sıfırlayıp aynı işlemi “Berkay” için tekrarlar. İlk çalıştırma işlem sırasını geçici bir dizine yazar. İkinci çalıştırma sırayı diskten okur ve model çağrısı yapılırsa test başarısız olur. İki sonuç da doğrudan formdan kontrol edilir. Demo bitince geçici kayıt silinir. İlk çalıştırmada gerçek model kullanmak için `bun run demo --model --cache` çalıştır.

| Çıktı | Anlamı |
| --- | --- |
| `stored` | Beklenen sonuç görüldü ve işlem sırası kaydedildi. |
| `hit` | Kayıt doğrulandı ve model çağrısı olmadan uygulandı. |
| `skipped` | Görev tamamlandı ancak adımlar tekrar kullanıma uygun değildi. |
| `off` | Önbellek kapalıydı. |

Masaüstünde ilk deneme için aşağıdaki sürücülerden birini hazırla. Yerel sürücüyü seçtiysen aşağıdaki komutlara `--atspi` ekle. Aşağıdaki örnekte form, kayıttan sonra “Saved Orvii” gibi bir durum metni göstermeli. Beklenen metni kendi test uygulamana göre ayarla.

```sh
export DOPPEL_EXPECT='Saved {value}'
DOPPEL_VALUE=Orvii bun src/desktop.ts "$PID" "$WINDOW_ID" 'Enter {value} and click Save' --cache
# Aynı pencerede formu ilk durumuna getir.
DOPPEL_VALUE=Berkay bun src/desktop.ts "$PID" "$WINDOW_ID" 'Enter {value} and click Save' --cache
```

- Önbellek metin tabanlı pencerelerde tıklamayı, yerel AT-SPI sürücüsünde liste seçimini ve tek bir değişkeni yazmayı destekler. `--cache` ile görsel seçenekler birleştirilemez. Sabit veya farklı bir metin yazılırsa akış önbelleğe alınmaz.
- Eşleşme için işlem ve pencere kimliklerinin, görev şablonunun, beklenen sonuç şablonunun ve başlangıç ekranındaki metin ile hedeflerin aynı olması gerekir. Eşleşme yoksa ajan izin alıp normal planlamaya geçer. Eşleşme varsa masaüstü sürümünde model anahtarı gerekmez.
- Her eylem için kullanıcı onayı alınır. Ara sonuç kayıtla uyuşmazsa işlem durur. Önceki adımlar geri alınmaz veya otomatik tekrarlanmaz. Beklenen metnin görünmesi gerçek bir dış işlemin tamamlandığını garanti etmez.
- Masaüstü kayıtları `${XDG_CACHE_HOME:-$HOME/.cache}/orvii-doppel/v1` içinde tutulur. JSON dosyaları eylem türlerini, hedef numaralarını ve SHA-256 özetlerini içerir. Pencere görüntüsü, ham metin ve girilen değer kayda yazılmaz. İşlem özetleri şifreleme sağlamaz. Yalnızca kendi güvendiğin kayıtlarını kullan. İlgili JSON dosyasını silerek kaydı unutabilirsin.

## Görsel desteklemeyen API'ler

Her oturum pencerenin erişilebilirlik metniyle başlar. Ajan eksik bilgi için `look` istediğinde seçtiğin tek yöntem kullanılır.

| Seçenek | Ana modele ulaşan ek veri | Ekran görüntüsünü işleyen |
| --- | --- | --- |
| Varsayılan | Yok | Görüntü alınmaz |
| `--ocr` | Okunan yazılar ve güven puanı | Yerel Tesseract.js |
| `--vision-helper` | Görsel açıklaması | Ayrı bir görsel model |
| `--vision` | Ekran görüntüsü | Ana model |

Yalnızca metin destekleyen API'lerde önce `--ocr` seçeneğini dene. Türkçe ve İngilizce dil dosyaları kurulumla gelir. Ekran görüntüsü bellekte işlenir. Okunan metin hassas veri içerebilir ve ana sağlayıcıya gider. OCR yazıları hatalı okuyabilir. Renkler, simgeler veya grafikler için `--vision-helper` kullan. Bir mod başarısız olursa ağ üzerinden başka bir yönteme otomatik geçiş yapılmaz.

## Gerçek model

Güvendiğin, akış destekli OpenAI uyumlu Chat Completions uç noktası için `DOPPEL_BASE_URL` (örneğin `http://127.0.0.1:11434/v1`), `DOPPEL_MODEL` ve `DOPPEL_API_KEY` ortam değişkenlerini tanımla. Anahtar gerektirmeyen yerel sunucular için boş olmayan bir yer tutucu kullan. Yalnızca doğrudan `--vision` denemesi ana modelde görsel giriş gerektirir. Dış sağlayıcı ücretlendirebilir.

```sh
bun run demo --model
bun run demo --model --ocr
bun run demo --model --vision
```

Yardımcı model için görsel girişi destekleyen OpenAI uyumlu bir Chat Completions sunucusu belirt. `DOPPEL_VISION_BASE_URL` ve `DOPPEL_VISION_MODEL` zorunludur. Kimlik doğrulama gerekiyorsa `DOPPEL_VISION_API_KEY` tanımla. Ana sunucunun anahtarı yardımcıya aktarılmaz. Yardımcı model seçilen pencerenin görüntüsünü ve sabit bir açıklama isteğini alır. Ajanın görev metni ve sohbet geçmişi yardımcıya gönderilmez.

```sh
bun run demo --model --vision-helper
```

`bun test` iki yerel API taklidiyle OCR ve yardımcı model akışlarını kontrol eder. Bu testler ana API'ye yalnızca metin gittiğini, görüntünün doğru yere yönlendirildiğini ve anahtarların karışmadığını denetler.

## Linux’ta ekran görüntüsü almadan çalıştırma

Rust sürücüsü, oturumun D-Bus bağlantısı üzerinden [AT-SPI](https://gnome.pages.gitlab.gnome.org/at-spi2-core/libatspi/index.html) erişilebilirlik ağacını okur. Cua kurulumu gerektirmez. Bu modda ekran görüntüsü, koordinatla tıklama ve klavye olayları kullanılmaz.

Bun, Rust 2024 desteği olan güncel bir Rust araç zinciri, çalışan bir Linux masaüstü oturumu ve AT-SPI gerekir. Aşağıdaki listeleme ve inceleme komutları yereldir. Bir model çalıştırmaz.

```sh
bun run build:linux
bun run windows
# Listeden seçtiğin satırın pid ve window değerlerini kullan.
bun run windows "$PID" "$WINDOW_ID"
```

Yalnızca belirli bir uygulamanın pencerelerini listelemek için `bun run windows "$PID"` kullan. Yerel pencere kimliği D-Bus üzerindeki uygulama adını ve erişilebilirlik nesnesinin yolunu birleştirir. Cua'nın sayısal kimliğinden farklıdır. Pencere yeniden açıldığında değişebilir.

Modeli yapılandırdıktan sonra test penceresinde bir görev başlatabilirsin.

```sh
bun src/desktop.ts "$PID" "$WINDOW_ID" "Name alanına Orvii yaz, Green seç ve Save düğmesine bas" --atspi
```

Terminal önce yerel pencereyi okumak, gerekirse metni model sağlayıcısına göndermek ve her eylemi uygulamak için ayrı ayrı onay ister. Pencere erişilebilirlik metninde kişisel bilgiler bulunabilir. Hassas olmayan bir test penceresiyle başla.

| Eylem | Uygulamada gereken destek |
| --- | --- |
| `type` | Düzenlenebilir metin alanının tüm içeriğini değiştirir. |
| `select` | Seçilebilir liste satırını üst öğenin Selection arayüzüyle seçer. |
| `click` | Uygulamanın sunduğu click, press, activate veya toggle eylemini çağırır. |

Sürücü işlem kimliğini kontrol eder ve eylemden hemen önce pencerenin erişilebilirlik ağacını yeniden okur. Önceki görünüm değiştiyse işlemi reddeder. `PasswordText` olarak bildirilen alanları atlar. Uygulamaların alanları doğru tanımlaması gerekir. Çok büyük pencereler, farklı süreçlere gömülü içerik ve erişilebilirlik desteği olmayan özel çizimler kapsam dışında kalabilir. Okuma sınırları 250 düğüm, 40 seviye, metin alanı başına 2.000 karakter ve toplam 24.000 karakterdir.

### Sanal Wayland denemesi

```sh
bun run test:linux
```

Bu test Fedora 45 üzerinde KWin, `dbus-run-session`, Python PyGObject, GTK 4 ve `/usr/libexec` altındaki AT-SPI servisleriyle doğrulandı. Ayrı D-Bus oturumunda sanal KWin ekranı ve bir GTK formu açar. Betik Türkçe metin yazar, bir satır seçer, kaydeder ve sonucu formdan okur. Formu sıfırladıktan sonra aynı işlemleri ikinci bir değerle önbellekten tekrarlar. Yanlış PID ve eski pencere bilgisiyle işlem denemelerinin reddedildiğini de kontrol eder. MCP istemcisi formu tekrar sıfırlar ve aynı kaydı test onaylarıyla “İzmir” için çalıştırır. Üç turda da gerçek masaüstü eylemleri yapılır. İlk kararlar betikle üretilir ve ağ üzerinden modele istek yapılmaz.

## Alternatif Linux sürücüsü olarak Cua Driver

[Cua Driver](https://github.com/trycua/cua/blob/main/docs/content/docs/cua-driver/quickstart.mdx) ve çalışan bir masaüstü oturumu gerekir. X11 veya XWayland ile AT-SPI desteğini kontrol et. Yerel Wayland pencerelerinde erişim sınırlı olabilir. Sürücünün gerçek masaüstü davranışı burada doğrulanmadı. MCP testi bellek içindeki bir deneme sunucusunu kullanır.

```sh
cua-driver doctor
cua-driver call list_windows
bun src/desktop.ts "$PID" "$WINDOW_ID" "Test formunda isim alanına Orvii yaz"
```

Son komutta test penceresinin işlem ve pencere kimliklerini kullan. İsteğe bağlı olarak komutun sonuna yukarıdaki üç seçenekten birini ekle. Önce izole bir deneme oturumunda, hassas bilgi içermeyen bir pencereyle çalış. Onay vermeden önce terminalin gösterdiği veri paylaşımını ve sağlayıcı adreslerini kontrol et. Sürücüye yalnızca bu pencere için arka plan işlemleri istenir. Pencere kapsamı bir güvenlik sınırı sağlamaz. Bir düğme diğer uygulamaları etkileyebilir. Her eylemi terminalde kontrol et. Ctrl+C yeni eylemleri durdurur. Başlatılmış bir tıklamayı geri alamaz.

## Çalışma biçimi

- `src/opencode.ts` aynı görev için tek bir SDK oturumu kullanır. Modelin yerleşik araçları kapalıdır. Önceki görüntüler yeni model çağrılarından çıkarılır.
- `src/harness.ts` en fazla dört farklı hedefi tek yanıtta kabul eder. Her eylemden önce hedefi tekrar okur. Hedef değişirse durur. Görev bütçesi sekiz tur ve iki görüntüdür.
- `src/cua.ts` her okumada güncel erişilebilirlik kimliklerini kullanır. Ekran görüntüsü karar vermeye yardımcı olur. Piksel koordinatlarıyla tıklama yoktur.
- Başarı kanıtı için son pencere metninde modelin belirttiği ifade aranır. Bu genel kontrol her görevin başarıyla tamamlandığını kanıtlamaz. Tarayıcı demosu ayrıca form sonucunu bağımsız doğrular.

Sonraki deney aynı gerçek model ve görevlerle tek eylem ve çoklu eylem planlarını karşılaştırmak. İlk eyleme kadar geçen süre, başarı oranı, görüntü sayısı ve durdurma gecikmesi birlikte ölçülmeli. Sürekli video, sesle yönlendirme ve işletim sistemi düzeyinde ayrı masaüstü bu prototipin kapsamı dışında.
