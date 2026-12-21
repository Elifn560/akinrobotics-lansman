# AKINROBOTICS – Lansman Dijital Platformu

Statik bir web sitesidir ve GitHub Pages üzerinde sunucu gerektirmeden çalışır.

Ziyaretçinin akışı: **Karşılama → Hakkımızda → Etkinlik Akışı → Değerlendirme Anketi → Robotlarımız → 3D inceleme**

Sitede QR kod bulunmaz; etkinlikteki QR kod ziyaretçiyi doğrudan bu siteye getirir.

## Performans ilkeleri

- İlk açılışta yalnızca yaklaşık 200–250 KB indirilir: HTML, CSS, iki küçük JS, bir font, logo ve WebP görseller.
- Three.js ve GLB modelleri ilk açılışta **indirilmez**. Ziyaretçi bir robotun "Detayları İncele"
  butonuna bastığında yalnızca **o robotun** modeli yüklenir.
- Telefonlarda ve yavaş bağlantılarda modelin hafif sürümü (`*-mobile.glb`) yüklenir.
- 3D sahne yalnızca hareket varken çizilir. Detay ekranı kapatılınca tüm GPU kaynakları serbest bırakılır.

## Klasör yapısı

```
akinrobotics-lansman/
├── index.html                 ← Karşılama metinleri burada ("KARŞILAMA" yorumu)
├── .nojekyll                  ← silmeyin
├── css/style.css
├── js/
│   ├── main.js                ← sayfa başlatma (Three.js yüklemez)
│   ├── robotData.js           ← TÜM İÇERİK: etkinlik akışı, hakkımızda, robot bilgileri
│   ├── robotInteraction.js    ← robot detay ekranı (istek üzerine yüklenir)
│   ├── scene.js               ← 3D görüntüleyici (istek üzerine yüklenir)
│   └── vendor/three/          ← Three.js (sıkıştırılmış) + Draco çözücü
├── assets/
│   ├── models/                ← sitenin kullandığı GLB'ler
│   │   └── original/          ← optimize edilmeden önceki orijinal dosyalar (sitede kullanılmaz)
│   ├── images/                ← WebP robot görselleri
│   ├── logo/
│   └── fonts/
└── tools/optimize-models.mjs  ← modelleri yeniden optimize etmek için (sitede kullanılmaz)
```

## Etkinlik akışını doldurma

`js/robotData.js` → `SITE.schedule.items` dizisine ekleyin:

```js
items: [
  { time: '19:00', title: 'Açılış', speaker: 'Ad Soyad', description: 'Kısa açıklama', type: 'sunum' },
  { time: '19:30', title: 'Robot tanıtımları', type: 'tanitim' },
  { time: '20:15', title: 'Ara', type: 'ara' },
],
```

Dizi boşken sitede "Program akışı yakında burada" kartı ve (doluysa) `externalUrl` bağlantısı görünür.
`venue` alanını doldurursanız yer bilgisi başlığın üstünde görünür.

## Değerlendirme anketi

"Ankete Katıl" butonu hem üst menüde (her zaman görünür) hem de "Etkinliği Değerlendirin"
bölümünde bulunur. Anket yeni sekmede açılır, lansman sayfası kapanmaz.
Bağlantıyı değiştirmek için `js/robotData.js` → `SITE.survey.url` alanını düzenleyin.

## Robot modelleri

| Robot | Masaüstü | Telefon |
|---|---|---|
| AKINCI-5 | `akinci-5.glb` (2,1 MB) | `akinci-5-mobile.glb` (1,0 MB) |
| MyAda | `my-ada.glb` (orijinal, 11,8 MB) | `my-ada-mobile.glb` (1,6 MB) |
| MIDA | `mida.glb` (1,1 MB) | `mida-mobile.glb` (0,5 MB) |

Optimize edilmiş dosyalarda modelin tasarımı, renkleri ve oranları korunur. Yalnızca gereksiz
üçgen yoğunluğu azaltılmış ve Draco ile sıkıştırılmıştır. Orijinal dosyalar `assets/models/original/` klasöründedir.

## GitHub'a yükleme

1. ZIP'i açın. `akinrobotics-lansman` klasörünün **içindekileri** repository'nin köküne kopyalayın
   ve aynı adlı dosyaların üzerine yazın.
2. Önceki sürümden kalan ve artık kullanılmayan şu dosyaları repository'den silin:
   - `js/vendor/gsap.min.js`
   - `js/vendor/three/three.module.js`
   - `js/vendor/three/draco/draco_decoder.js`
   - `assets/fonts/` içindeki `rajdhani-*` dosyaları ile `exo-2-*-600-*` ve `exo-2-*-800-*` dosyaları
   - `assets/logo/akinrobotics-logo-white.png`
   - `assets/images/etkinlik-qr.png`
3. GitHub web arayüzü tek seferde 100 dosya ve dosya başına 25 MB sınırı koyar. Bu proje bu sınırların altındadır.
4. Settings → Pages: kaynak `main` dalı, klasör `/ (root)`.

## Yerelde test

Dosyayı çift tıklayarak açmayın. Klasörde `python -m http.server 8000` çalıştırıp `http://localhost:8000` adresini açın.

## Doğrudan bağlantılar

- `…/#hakkimizda`, `…/#akis`, `…/#anket`, `…/#robotlar`
- `…/#robot/akinci-5`, `…/#robot/my-ada`, `…/#robot/mida` → ilgili robotun 3D detayını doğrudan açar.
  Telefonun "geri" tuşu detay ekranını kapatır.

## Lisanslar

Three.js (MIT), Exo 2 (SIL Open Font License).
