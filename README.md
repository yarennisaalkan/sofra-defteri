# Sofra Defteri — Türk Mutfağı Tarif Sitesi

- **Canlı site:** https://yarennisaalkan.github.io/sofra-defteri/
- **GitHub deposu:** https://github.com/yarennisaalkan/sofra-defteri
- **Hazırlayan:** Yaren Nisa ALKAN · Öğrenci No: 231401025
- **Ders:** CEN303 Web Mobil Programlama — Final Projesi

---

## Sitenin amacı

Sofra Defteri, Türk mutfağının sevilen 35 tarifini (çorbalar, ana yemekler, zeytinyağlılar, hamur işleri, tatlılar ve kahvaltılıklar) ölçüleri, püf noktaları ve gerçek fotoğraflarıyla sunan bir tarif sitesidir. Kullanıcı tarifleri ada ya da malzemeye göre arayabilir, kategori / süre / zorluğa göre süzebilir, porsiyon sayısını değiştirerek malzeme ölçülerini yeniden hesaplatabilir ve beğendiği tarifleri favorilerine kaydedebilir.

Site **hiçbir çerçeve veya kütüphane kullanılmadan**, yalnızca HTML, CSS ve JavaScript ile yazılmıştır. Dışarıdan yalnızca Google Fonts (başlıklarda Baloo 2, metinlerde Nunito, el yazısı notlarda Caveat) kullanılmıştır; ikonlar hazır bir ikon kütüphanesi kullanılmadan SVG sembolleri olarak çizilmiştir ve site dosyadan açıldığında da görünmeleri için her sayfanın sonuna gömülüdür.

## Sayfalar

| Sayfa | İçerik |
|---|---|
| `index.html` — Ana Sayfa | Arama kutusu, sık arananlar, istatistikler, 6 kategori, günün tarifi (her gün değişir), tatlı köşesi, 30 dakikada hazır tarifler, son baktığınız tarifler |
| `tarifler.html` — Tarifler | Arama, kategori / süre / zorluk filtreleri, sıralama, etkin filtre etiketleri; seçimler adres çubuğuna yazılır (ör. `tarifler.html?kategori=tatlilar&sure=30`) |
| `tarif.html?id=...` — Tarif detayı | Fotoğraf ve lisansı, süre / porsiyon / zorluk / yöre, porsiyona göre değişen malzeme listesi, işaretlenebilir adımlar, püf noktası, Vikipedi'den canlı bilgi, benzer tarifler, favori / yazdır / bağlantı kopyala |
| `favoriler.html` — Favorilerim | localStorage'da saklanan favori tarifler |
| `iletisim.html` — İletişim | JavaScript ile doğrulanan iletişim / tarif önerisi formu, sık sorulan sorular |

## Gereksinimlerin karşılandığı yerler

### HTML

| Gereksinim | Dosya ve satır |
|---|---|
| En az 3 ayrı sayfa | 5 sayfa: `index.html`, `tarifler.html`, `tarif.html`, `favoriler.html`, `iletisim.html` |
| Ortak gezinme menüsü | Her sayfada aynı `<header>` ve `<nav>`: ör. `index.html`, 19–45. satırlar |
| Anlamsal etiketler | `header` (index.html:19), `nav` (index.html:26), `main` (index.html:47), `section` (ana sayfadaki her bölüm), `article` (tarif.html:50, kartlar js/app.js:261), `aside` (tarifler.html:77, iletisim.html:115), `footer` (index.html:161), ayrıca `figure`, `figcaption`, `dl`, `fieldset`, `legend`, `details` |
| meta viewport | Her sayfanın 5. satırı |
| Doğrulama nitelikli form | iletisim.html:65 (`required minlength="3"`), :70 (`type="email" required`), :93 (`required minlength="20" maxlength="600"`), ayrıca `select required` ve onay kutusu `required` |
| Görsellerde anlamlı alt metin | Her tarif fotoğrafının `data.json` içinde ayrı `imageAlt` açıklaması vardır (ör. "Kulplu sahanda domatesli menemen"); JS'de js/app.js:261 `createRecipeCard`. Ana sayfadaki kategori fotoğrafları da ait oldukları tarifin açıklamasını alır (js/home.js:28); logoların alt metni "Sofra Defteri logosu: pembe zemin üzerinde buharı tüten bir çorba kâsesi"dir. Sitede alt metni boş olan görsel yoktur |

### CSS (`css/style.css`)

| Gereksinim | Satır |
|---|---|
| Tek harici stil dosyası | `css/style.css` (bütün sayfalarda tek `<link>`) |
| CSS değişkenleri | 24 (`:root`: renkler, pastel tonlar, kategori renkleri, yazı tipleri), 73 (`.dark` koyu tema değişkenleri) |
| Flexbox | 238 (`.header-inner`), 493 (`.hero-search`), 747 (`.meta-list`), ayrıca düğmeler, filtre etiketleri |
| CSS Grid | 525 (`.hero-collage`, `grid-row: span 2`), 591 (`.category-grid`), 685 (`.card-grid`), 807 (`.listing`), 904 (`.recipe-facts`) |
| En az iki kırılma noktası | Mobil öncelikli: temel kurallar telefon; 1246 (600px, tablet), 1261 (960px, masaüstü), 1309 (1200px, geniş ekran); ayrıca 1315 (360px altı çok dar telefonlarda kutu yazıları kesilmesin diye) |
| Mobilde açılıp kapanan menü | 295 (`.main-nav` gizli), 308 (`.main-nav.is-open`), masaüstünde 1261. satırdan sonra her zaman görünür; JS: js/app.js:387 |
| transition / animation | 111, 368 (transition); 1218–1221 (`@keyframes` spin, shimmer, fade-up, pop) |
| :hover ve :focus | 135 (`:focus-visible`), 330, 370, 407 (`.input:focus`), 703 (`.recipe-card:hover`, `:focus-within`) |
| Ek | Yazı renkleri açık ve koyu temada WCAG AA kontrast oranını (en az 4,5:1) sağlar (`--color-primary-text`, `--color-on-primary`); `prefers-reduced-motion` desteği, yazdırma stili (`@media print`), `[hidden]` kuralı (117); süslemeler sözde öğelerle (`::before`) yapıldı: fotoğraf bantları 550, defter spirali 952, tırtıklı alt bilgi kenarı 1160 |

### JavaScript: DOM ve olaylar

| Gereksinim | Dosya ve satır |
|---|---|
| Harici .js, satır içi olay yok | HTML'lerde hiç `onclick` / `onsubmit` vb. yoktur; tüm olaylar `addEventListener` ile bağlanır |
| En az 3 farklı olay | `click` (js/recipes.js:212, js/recipe.js:256), `input` (js/recipes.js:176, js/contact.js:167), `submit` (js/contact.js:191), `change` (js/recipes.js:185), `reset` (js/recipes.js:196), `blur` (js/contact.js:185), `keydown` (js/app.js:404), `scroll` (js/app.js:441), `storage` (js/app.js:455) |
| JSON verisinden createElement ile dinamik öğe | js/app.js:29 (`createElement` yardımcısı), :261 (`createRecipeCard`), :294 (`renderCards`); kategori kutuları, filtre seçenekleri, malzeme listesi, adımlar ve formdaki tarif listesi de JSON'dan üretilir |
| Arama veya filtreleme | js/recipes.js:62 (`matchesSearch`: Türkçe karakterden bağımsız, çok kelimeli arama), :80 (`getFilteredRecipes`: kategori + süre + zorluk + sıralama) |
| classList ile görünüm değiştirme | Koyu tema js/app.js:412; mobil menü js/app.js:387; filtre paneli js/recipes.js:213; tamamlanan adım js/recipe.js:119; favori kalbi js/app.js:226; form alanı hata durumu js/contact.js:74 |

### JavaScript: veri

| Gereksinim | Dosya ve satır |
|---|---|
| fetch ve async/await | js/app.js:62 (`data.json`), js/recipe.js:151 (Vikipedi API) |
| Yükleniyor ve hata durumları | js/app.js:303 (iskelet kartlar), :312 (dönen simge), :321 (`renderStatus`: hata + "Tekrar dene"); tarif bulunamazsa ayrı hata ekranı |
| localStorage | Favoriler js/app.js:141–179, son bakılan tarifler js/app.js:186, tema tercihi js/app.js:424, form taslağı js/contact.js:111–144 |

### JavaScript: form

| Gereksinim | Dosya ve satır |
|---|---|
| preventDefault ile doğrulama | js/contact.js:191–192 |
| Hata mesajı ilgili alanın yanında | js/contact.js:74 (`showFieldState`), her alanın altındaki `<p class="field-error">` |
| Başarılı gönderimde geri bildirim | js/contact.js:201–203 (yeşil `#form-success` kutusunda teşekkür mesajı), ardından form ve taslak temizlenir |

### Güvenli kodlama

- Projede **hiç `innerHTML` kullanılmamıştır.** Kullanıcı girdisi ve API'den gelen metin dahil bütün metinler `textContent` ile yazılır (js/app.js:29 `createElement`). Örneğin ad alanına `<img src=x onerror=alert(1)>` yazıldığında yalnızca düz metin olarak görünür.
- Dışarıdan gelen bağlantılar (Vikipedi, Commons) yalnızca `https://` ile başlıyorsa kullanılır (`isSafeUrl`).
- API anahtarı gerektiren servis kullanılmamıştır.

### Doğrulama ve test

- Beş sayfa, stil dosyası ve logo, W3C'nin resmî HTML/CSS doğrulayıcısında (Nu Html Checker) hatasız ve uyarısız geçer; JavaScript ile oluşturulan içerik (kartlar, tarif sayfası, form hataları) de ayrıca doğrulanmıştır.
- Lighthouse'ta beş sayfanın tamamı erişilebilirlik, en iyi uygulamalar ve SEO'da 100 puan alır; axe-core erişilebilirlik taramasında ihlal yoktur.
- Klavyeyle gezinme (sayfanın başında "İçeriğe geç" bağlantısı, görünür odak çerçevesi), 320 px genişliğe kadar telefon görünümü, koyu tema, yazdırma görünümü ve "hareketi azalt" ayarı denenmiştir.

### Kod yönetimi

- `css/`, `js/`, `img/` klasörleri; her JS dosyası tek bir sayfadan ya da ortak işten sorumludur.
- Proje GitHub deposuna, her biri tek bir işi anlatan commit'lerle birkaç gün içinde gönderildi (sayfalar, stil dosyası, veri ve fotoğraflar, ortak JS, arama/filtre, tarif sayfası, form, README); commit geçmişi depodaki **Commits** sayfasında görülebilir.
- Fonksiyon ve değişken adları açıklayıcıdır (`getFilteredRecipes`, `changeServings`, `renderDataError` ...); dosyaların başında ve önemli bölümlerde Türkçe açıklamalar vardır.

## Kullanılan veri kaynakları ve API

1. **`data.json` (projenin kendi veri dosyası):** Tüm tarifler, `fetch` + `async/await` ile bu dosyadan okunur (`js/app.js`, `fetchData` fonksiyonu).
2. **Vikipedi REST API'si** — `https://tr.wikipedia.org/api/rest_v1/page/summary/{başlık}`: Ücretsiz, herkese açık ve **anahtar gerektirmez**. Tarif sayfasındaki "Bu yemek hakkında" kutusu bu API'den canlı olarak doldurulur (`js/recipe.js`, `loadWikipedia`). Yüklenirken dönen simge, hata olursa "Tekrar dene" düğmesi gösterilir.

Projede hiçbir API anahtarı yoktur.

## Ekran görüntüleri

| Masaüstü | Telefon |
|---|---|
| ![Ana sayfa, masaüstü](img/screenshots/anasayfa-masaustu.jpg) | ![Ana sayfa, telefon](img/screenshots/anasayfa-telefon.jpg) |
| ![Tarifler, tatlılar filtresi](img/screenshots/tarifler-masaustu.jpg) | ![Tarifler, açık mobil menü](img/screenshots/tarifler-telefon-menu.jpg) |
| ![Tarif detayı](img/screenshots/tarif-masaustu.jpg) | ![Tarif detayı, telefon](img/screenshots/tarif-telefon.jpg) |
| ![İletişim formu](img/screenshots/iletisim-masaustu.jpg) | ![İletişim formu, hata mesajları](img/screenshots/iletisim-telefon-hatalar.jpg) |
| ![Favoriler, boş durum](img/screenshots/favoriler-masaustu.jpg) | |

## Klasör yapısı

```
index.html  tarifler.html  tarif.html  favoriler.html  iletisim.html
data.json                 35 tarif ve 6 kategori (projenin veri dosyası)
css/style.css             tek stil dosyası
js/theme.js               kayıtlı temayı sayfa çizilmeden uygular
js/app.js                 ortak kod: veri çekme, kart oluşturma, favoriler, menü, tema
js/home.js                ana sayfa
js/recipes.js             tarifler sayfası (arama / filtre / sıralama)
js/recipe.js              tarif detay sayfası (porsiyon, adımlar, Vikipedi API)
js/favorites.js           favoriler sayfası
js/contact.js             iletişim formu
img/logo.svg              site logosu
img/tarifler/             35 yemek fotoğrafı (Wikimedia Commons)
img/screenshots/          README ekran görüntüleri
```

## Fotoğraf kaynakları

35 yemek fotoğrafının tamamı **Wikimedia Commons**'tan, sahiplerinin belirttiği özgür lisanslarla (CC BY, CC BY-SA, CC0, kamu malı) alınmıştır. Her fotoğrafın sahibi, lisansı ve kaynak bağlantısı `data.json` içindeki `imageCredit` alanında kayıtlıdır ve tarif sayfasında fotoğrafın altında gösterilir. Fotoğraflar sitede hızlı yüklenmeleri için küçültülüp JPEG olarak yeniden sıkıştırılmıştır; lisansları bu değişikliğe izin verir ve değişiklik burada belirtilmiştir.

## Yerelde çalıştırma

`fetch` ile `data.json` okunduğu için dosyaya çift tıklayarak açmak yerine bir yerel sunucu kullanın:

- VS Code'da **Live Server** eklentisi: `index.html` → sağ tık → *Open with Live Server*
- ya da proje klasöründe: `python -m http.server 8000` → tarayıcıda `http://localhost:8000`

Sayfa dosyaya çift tıklanarak açılırsa tarifler yüklenemez; bu durumda site, sebebini açıklayan bir mesaj ve aynı sayfayı yayındaki sitede açan bir düğme gösterir (`js/app.js`, `renderDataError`).

## Yapay zekâ kullanımı beyanı

Bu projede **Claude (Anthropic) yapay zekâ asistanından** yararlanılmıştır. Nerede ve nasıl kullanıldığı:

- **Planlama:** Ödev yönergesi asistana verildi; asistan gereksinimleri madde madde bir kontrol listesine dönüştürdü; README'deki gereksinim tabloları bu listeye göre hazırlandı.
- **Kod:** HTML, CSS ve JavaScript kodu asistan tarafından yazıldı; logo ve ikonlar da asistan tarafından SVG kodu olarak çizildi. Ben konuyu seçtim, renk ve tasarım isteklerini belirledim, örnek tasarımlar gösterdim ve siteyi gezerek bulduğum hataları bildirdim (İngilizce içerik, kategori ve tarif sayılarındaki tutarsızlıklar, eksik süreler, yanlış fotoğraf, arama düğmesinin yanlış yere götürmesi vb.); asistan bunları düzeltti. İlk sürüm İngilizce bir API kullanıyordu; bu sorunlar üzerine site kendi `data.json` dosyasıyla baştan yazıldı, ardından gösterdiğim örneklerden ilham alınarak pastel renkli bir "tarif defteri" tasarımına geçildi.
- **İçerik:** 35 tarifin metinleri (malzemeler, adımlar, püf noktaları) asistan tarafından yazıldı. Ölçüleri en çok şaşabilecek 12 tarifin (tatlılar, hamur işleri, mantı, yayla çorbası, kuymak) ölçüleri internetteki yaygın tariflerle (yemek.com, Arçelik, Milliyet) karşılaştırılıp gerekli yerlerde düzeltildi; diğer tarifler genel mutfak bilgisine dayanır.
- **Fotoğraflar:** Asistan, Wikimedia Commons'ta özgür lisanslı fotoğrafları buldu ve lisans bilgilerini kaydetti; yemeğe uymayan fotoğraflar (ör. "Menemen" araması sonucu gelen ilçe fotoğrafı) elenip değiştirildi.
- **Test:** Asistan siteyi tarayıcıda telefon ve masaüstü boyutlarında açarak menü, arama, filtreler, porsiyon hesabı, favoriler, form doğrulaması ve koyu temayı denedi; W3C doğrulayıcısı, Lighthouse ve axe-core ile denetledi ve bulunan hataları düzeltti. README'deki ekran görüntülerini de asistan aldı.
- **README:** Bu README metni asistan tarafından yazıldı; dosya ve satır numaraları koddan kontrol edilerek eklendi. README'yi ben de okuyup kontrol ettim; fotoğraf kaynaklarının doğruluğunu sorgulamam üzerine yeniden incelendi ve iki eksik tamamlandı: fotoğrafların küçültülüp sıkıştırıldığı notu ve bu beyana logo, ikonlar, ekran görüntüleri ve README'nin de asistan tarafından hazırlandığı bilgisi.

Site yerel sunucuda ve tarayıcıda çalıştırılarak tarafımdan denendi. Hazır şablon kullanılmamış, başka bir öğrencinin ya da internetteki bir projenin kodu kopyalanmamıştır.
