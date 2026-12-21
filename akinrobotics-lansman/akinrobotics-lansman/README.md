# AKINROBOTICS – Lansman Dijital Showroom

Statik bir web sitesidir. Three.js ile gerçek GLB robot modellerini gösterir.
GitHub Pages üzerinde, sunucu tarafı gerektirmeden çalışır.

## Klasör yapısı

```
akinrobotics-lansman/            ← repository'nin kök klasörü
├── index.html                   ← mevcut index.html dosyasının YERİNE gelir
├── .nojekyll                    ← GitHub Pages'in dosyaları olduğu gibi sunması için (silmeyin)
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── main.js                  ← başlatma, yükleme ekranı
│   ├── scene.js                 ← 3D sahne, kamera, ışık, platformlar
│   ├── robotInteraction.js      ← seçim, butonlar, bilgi paneli, geçişler
│   ├── robotData.js             ← TÜM İÇERİK ve MODEL YOLLARI (yalnızca bunu düzenleyin)
│   └── vendor/                  ← Three.js, Draco çözücü, GSAP (yerel kopyalar)
└── assets/
    ├── models/                  ← akinci-5.glb, mida.glb, my-ada.glb
    ├── logo/                    ← logo dosyaları
    ├── images/                  ← etkinlik QR kodu
    └── fonts/                   ← Exo 2 ve Rajdhani (Türkçe karakter destekli)
```

## GitHub'a yükleme

1. ZIP'i açın. İçindeki `akinrobotics-lansman` klasörünün **içindeki** her şeyi
   repository'nizin köküne kopyalayın. Mevcut `index.html` dosyasının üzerine yazılır.
2. `.nojekyll` gizli bir dosyadır. Yüklediğiniz dosyaların arasında olduğundan emin olun.
3. GitHub web arayüzü bir seferde en fazla 100 dosya ve dosya başına 25 MB kabul eder.
   Bu proje bu sınırların altındadır (en büyük model yaklaşık 13 MB).
   Yine de klasörleri birkaç parti hâlinde yüklemek daha güvenlidir.
4. Settings → Pages bölümünde kaynak olarak `main` dalı ve `/ (root)` klasörü seçili olmalıdır.
5. Birkaç dakika sonra site `https://KULLANICI-ADINIZ.github.io/akinrobotics-lansman/` adresinde açılır.

## İçerik nasıl doldurulur?

Yalnızca `js/robotData.js` dosyasını düzenleyin:

```js
content: {
  overview: { paragraphs: ['Birinci paragraf…', 'İkinci paragraf…'] },
  specs: [
    { label: 'Boy', value: '…' },
    { label: 'Ağırlık', value: '…' },
  ],
  capabilities: ['Yetenek 1', 'Yetenek 2'],
  useCases: ['Kullanım alanı 1', 'Kullanım alanı 2'],
},
```

Boş bırakılan bölümlerde panel "Bu bölümün içeriği yakında eklenecektir." mesajını gösterir.

## Yeni robot eklemek / model değiştirmek

1. GLB dosyasını `assets/models/` klasörüne koyun. Dosya adında Türkçe karakter ve boşluk
   kullanmayın (ör. `akinci-5.glb`). Türkçe karakterli dosya adları bazı tarayıcılarda ve
   GitHub Pages adreslerinde sorun çıkarabilir.
2. `robotData.js` içindeki `ROBOTS` dizisine yeni bir kayıt ekleyin ve `model` yolunu yazın.
3. Robot sahnede yan veya ters duruyorsa yalnızca `frontAxis` değerini değiştirin
   (`'+x'`, `'-x'`, `'+z'`, `'-z'`).
4. Robot çok büyük ya da küçük görünüyorsa `displayHeight` değerini değiştirin.
   Model eşit oranda ölçeklenir. Geometri ve renkler değişmez.

## Yerelde test

Sayfayı çift tıklayarak (`file://`) açmayın. Tarayıcılar bu durumda 3D modelleri güvenlik
nedeniyle engeller. Bunun yerine klasörde şu komutu çalıştırıp `http://localhost:8000` adresini açın:

```
python -m http.server 8000
```

## Notlar

- Kütüphaneler CDN yerine yerel kopyadır. Etkinlik alanındaki ağ kısıtlı olsa bile site çalışır.
- Adres çubuğuna `#akinci-5`, `#mida` veya `#my-ada` eklenirse sayfa doğrudan o robotla açılır.
- Klavye: `Esc` paneli kapatır veya ana sahneye döner. `←` ve `→` robotlar arasında geçiş yapar.
- Lisanslar: Three.js (MIT), GSAP (GreenSock standart lisansı), Exo 2 ve Rajdhani (SIL Open Font License).
