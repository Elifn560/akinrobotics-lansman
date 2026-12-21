/* =====================================================================
   AKINROBOTICS – Lansman Dijital Platformu
   MERKEZİ İÇERİK DOSYASI

   Sitedeki bütün metinler, etkinlik akışı ve robot bilgileri buradadır.
   Bir şeyi değiştirmek için yalnızca bu dosyayı düzenlemeniz yeterlidir.

   Yollar her zaman GÖRECELİ yazılmalıdır (başında "/" olmadan); böylece
   site GitHub Pages alt dizininde de çalışır.

   Robot bilgilerinin kaynağı: akinrobotics.com resmî ürün sayfaları
   (Aralık 2026). Bilgiler değişirse aşağıdaki alanları güncelleyin.
   ===================================================================== */

export const SITE = {
  brand: 'AKINROBOTICS',

  // Not: Karşılama alanındaki metinler, sayfanın anında açılması için
  // doğrudan index.html içindedir ("KARŞILAMA" yorumunun altında).

  /* ---------------------------------------------------------------
     ETKİNLİK AKIŞI
     Programı aşağıdaki diziye ekleyin. Dizi boş olduğu sürece sitede
     "Program yakında" bilgisi ve etkinlik akışı bağlantısı görünür.

     Örnek kayıt:
       { time: '19:00', title: 'Açılış Konuşması', speaker: 'Ad Soyad', description: 'Kısa açıklama', type: 'sunum' },
     type: 'sunum' | 'tanitim' | 'ara' | 'diger'  (yalnızca küçük etiket rengini belirler)
     --------------------------------------------------------------- */
  schedule: {
    title: 'Etkinlik Akışı',
    date: '24 Aralık',
    venue: '',              // ör. 'Konya'  (boşsa gizlenir)
    /* time   : Büyük gösterilen saat (ör. '13.00'). Saat yoksa '' bırakın.
       end    : Bitiş saati (varsa) → '14.00 – 15.00' olarak gösterilir
       when   : Saatin yanındaki/yerindeki kısa ifade (ör. 'sonrası')
       icon   : door | flag | mic | glass | tour | star                   */
    items: [
      { time: '13.00', title: 'Kapı Açılışı', icon: 'door' },
      { time: '14.00', title: 'Etkinlik Başlangıcı', icon: 'flag' },
      { time: '14.00', end: '15.00', title: 'Giriş Konuşması', icon: 'mic' },
      { time: '15.00', when: 'sonrası', title: 'Kokteyl', icon: 'glass' },
      { time: '', when: 'Kokteyl sonrası', title: 'İRM Gezisi', icon: 'tour' },
    ],
    // Ayrı bir etkinlik akışı sayfası bağlantısı (gerekmiyorsa '' bırakın)
    externalUrl: '',
  },

  /* ---------------------------------------------------------------
     ETKİNLİK DEĞERLENDİRME ANKETİ
     Mevcut Roboliza anketi yeni sekmede açılır; anketin kendisine
     müdahale edilmez. Bağlantı değişirse yalnızca url'yi güncelleyin.
     --------------------------------------------------------------- */
  survey: {
    url: 'https://survey.roboliza.com/survey/6b2928ca660dec71fe5462ec',
    title: 'Etkinliği Değerlendirin',
    text: 'Görüşleriniz bizim için çok değerli. Kısa anketimize katılarak lansman deneyiminizi değerlendirebilirsiniz.',
    button: 'Ankete Katıl',
  },

  /* ---------------------------------------------------------------
     HAKKIMIZDA
     --------------------------------------------------------------- */
  about: {
    title: 'AKINROBOTICS',
    lead: 'Robotik teknolojilerle insan hayatını kolaylaştırmak ve daha iyi bir dünya için çalışmak.',
    paragraphs: [
      'Konya merkezli AKINROBOTICS, AKINSOFT\'un öz sermayesiyle kurulan insansı robot fabrikasıdır. Sosyal, hizmet, endüstriyel ve dört ayaklı robotlarını tasarımdan üretime kendi bünyesinde geliştirir.',
      'Motorlar, redüktörler, devre ve güç kartları ile yapay zekâ eğitimleri şirket içinde üretilir. Bu yerli altyapı, robotların farklı sektörlerin ihtiyaçlarına göre uyarlanabilmesini sağlar.',
    ],
    highlights: [
      { title: 'Yerli üretim', text: 'Motor, redüktör, devre ve güç kartları kendi bünyemizde üretilir.' },
      { title: 'Yapay zekâ', text: 'Doğal konuşma, yüz tanıma ve 15\'ten fazla dilde etkileşim.' },
      { title: 'Robot aileleri', text: 'Sosyal, hizmet, endüstriyel ve dört ayaklı robotlar.' },
      { title: 'Yazılım ekosistemi', text: 'Robot yönetimi, içerik tasarımı ve mobil kontrol yazılımları.' },
    ],
  },

  website: 'https://www.akinrobotics.com',
};

/* ---------------------------------------------------------------------
   ROBOTLAR
   id            : Adres çubuğunda kullanılır (#robot/akinci-5)
   models        : desktop → masaüstü / güçlü cihazlar
                   mobile  → telefonlar ve yavaş bağlantılar (daha hafif)
   frontAxis     : Modelin ön yüzünün baktığı eksen ('+x','-x','+z','-z')
   heightM       : Gerçek boy (metre) – sahne ölçeği ve kamera kadrajı için
   image         : Kart görseli (WebP)
   --------------------------------------------------------------------- */
export const ROBOTS = [
  {
    id: 'akinci-5',
    name: 'AKINCI-5',
    category: 'İnsansı Robot',
    accent: '#0a5bd7',
    models: { desktop: 'assets/models/akinci-5.glb', mobile: 'assets/models/akinci-5-mobile.glb' },
    frontAxis: '+x',
    heightM: 1.29,
    image: 'assets/images/robot-akinci-5.webp',
    imageSmall: 'assets/images/robot-akinci-5-400.webp',
    officialUrl: 'https://www.akinrobotics.com/insansi-robot-akinci',
    summary: 'Yapay zekâyı insansı hareket kabiliyetiyle birleştiren, yerli olarak geliştirilmiş insansı robot. Yürür, konuşur ve çalışma ortamlarında insanlarla etkileşim kurar.',
    highlights: ['15+ dilde doğal konuşma', 'Gerçek zamanlı denge kontrolü', 'VR ile uzaktan kontrol', 'Derinlik kamerasıyla algılama'],
    content: {
      overview: {
        paragraphs: [
          'AKINCI-5, yapay zekâ ile insansı hareket kabiliyetini bir araya getiren, yerli olarak geliştirilmiş bir insansı robottur.',
          'Yürüyebilir, konuşabilir ve iş ya da sosyal ortamlarda insanlarla etkileşim kurabilir. Belirli sektörlerin, şirketlerin veya kişilerin ihtiyaçlarına göre uyarlanabilir.',
        ],
      },
      specs: [
        { label: 'Ağırlık', value: '42 kg' },
        { label: 'Boyutlar', value: '52,5 × 27,5 × 129 cm' },
        { label: 'Batarya', value: 'Lityum-iyon' },
        { label: 'Çalışma süresi', value: '1,5 saat (kullanıma göre değişir)' },
        { label: 'Şarj süresi', value: '30 dakika' },
        { label: 'Maksimum hız', value: '2,5 m/s' },
        { label: 'Dil seçeneği', value: '15+' },
        { label: 'Kontrol', value: 'AKINCI UI, VR teleoperasyon' },
        { label: 'Sensörler', value: 'Derinlik kamerası' },
        { label: 'Acil durdurma', value: 'Var' },
        { label: 'Proje başlangıcı', value: '10.02.2025' },
        { label: 'Proje durumu', value: 'Devam ediyor' },
      ],
      capabilities: [
        'Doğal konuşma: Konuşmaları algılar, yapay zekâ ile birden fazla dilde sesli yanıt verir.',
        'Uyarlanabilir yapı: Bir partner veya iş arkadaşı olarak özelleştirilebilir.',
        'İnsansı hareket: Üç eksenli kol yapısı ve hareketli bacaklarıyla insana benzer hareket eder.',
        'Uzaktan kontrol: Hareketleri ve temel işlevleri uzaktan yönetilebilir.',
        'Denge kontrolü: Gerçek zamanlı kinematik hesaplamalarla hareketini ortama uyarlar.',
        'Akıllı algılama: Görüntüleme ve algılama sistemleriyle çevresindeki insanları ve nesneleri tanır.',
      ],
      useCases: [
        'Fabrika ve üretim: Saha kontrolleri, devriye ve operasyonel destek.',
        'Depo ve lojistik: Ürün takibi, yerinde kontroller ve operasyonel destek.',
        'Etkinlik, fuar ve organizasyonlar: Ziyaretçilerle etkileşim, sohbet, oyun ve dans.',
        'Perakende: Müşteri bilgilendirme ve yönlendirme.',
        'Hizmet alanları ve ofisler: Ziyaretçi karşılama, yönlendirme, evrak ve malzeme taşıma.',
      ],
    },
  },
  {
    id: 'my-ada',
    name: 'MyAda',
    category: 'Sosyal Robot',
    accent: '#e8730c',
    models: { desktop: 'assets/models/my-ada.glb', mobile: 'assets/models/my-ada-mobile.glb' },
    frontAxis: '+z',
    heightM: 1.17,
    image: 'assets/images/robot-my-ada.webp',
    imageSmall: 'assets/images/robot-my-ada-400.webp',
    officialUrl: 'https://www.akinrobotics.com/sosyal-robot-my-ada',
    summary: 'Dokunmatik ekranı, yüz tanıma ve LiDAR teknolojisiyle ziyaretçileri karşılayan, bilgi veren ve personele destek olan sosyal robot.',
    highlights: ['LiDAR ile otonom navigasyon', 'Otonom şarj', '15+ dil desteği', '8 saate kadar kullanım'],
    content: {
      overview: {
        paragraphs: [
          'MyAda; dokunmatik ekranı, yüz tanıma özelliği ve LiDAR teknolojisiyle pek çok sektörde hizmet veren bir sosyal robottur.',
          'Sıcak ve uyarlanabilir yapısıyla ziyaretçileri karşılar, bilgi verir ve çalışanlara destek olur.',
        ],
      },
      specs: [
        { label: 'Ağırlık', value: '45 kg' },
        { label: 'Boyutlar', value: '55 × 60 × 117 cm' },
        { label: 'Batarya', value: 'Lityum-iyon' },
        { label: 'Kullanım süresi', value: '8 saat (kullanıma göre değişir); otonom şarj desteğiyle 24 saat' },
        { label: 'Şarj süresi', value: '2,5 saat (hızlı şarj)' },
        { label: 'Otonom şarj', value: 'Var' },
        { label: 'Maksimum hız', value: '0,6 m/s' },
        { label: 'Ekran', value: '10,1 inç' },
        { label: 'Yüz yapısı', value: 'LCD panel' },
        { label: 'Dil seçeneği', value: '15+' },
        { label: 'Kontrol', value: 'ADA UI, AR-GUI, AR-DESIGNER, AR-Mobile' },
        { label: 'Sensörler', value: 'Düşme koruma, LiDAR, sevme sensörü' },
        { label: 'Acil durdurma', value: 'Var' },
        { label: 'Proje başlangıcı', value: '14.01.2026' },
        { label: 'Proje durumu', value: 'Devam ediyor' },
      ],
      capabilities: [
        'Akıllı algılama: Kamera sistemiyle insanları algılar ve tanır.',
        'Dinamik yüz: Yüz ekranında ifadeler ve animasyonlar gösterir.',
        'Doğal konuşma: Yapay zekâ destekli sesli iletişimle çok dilli yanıtlar verir.',
        'Çevik hareket: Tekerlek mekanizmasıyla 360° hareket edebilir.',
        'İnsansı hareket: Üç eksenli kol yapısı ve robotik elleriyle fiziksel etkileşim kurar.',
        'Otonom navigasyon: LiDAR, derinlik kamerası ve engel algılamayla kendi başına hareket eder.',
        'Uzaktan kontrol: Dokunmatik ekran ve mobil uygulamalarla kontrol, görüntülü görüşme ve içerik yönetimi.',
        'Uyarlanabilir yapı: Belirli sektörlere veya kullanıcılara göre özelleştirilebilir.',
      ],
      useCases: [
        'Eğitim: Görsel ve işitsel içeriklerle etkileşimli dersler.',
        'Sağlık: Hastane ve kliniklerde karşılama, yönlendirme ve bilgilendirme.',
        'Turizm: Otel, müze ve turistik alanlarda ziyaretçi rehberliği.',
        'Etkinlik, fuar ve organizasyonlar: Konser, açılış ve fuarlarda ziyaretçilerle etkileşim.',
        'TV, film, tiyatro ve reklam: Barkod okuma ve kampanya videosu oynatma.',
        'Perakende: Müşteri etkileşimi, satış desteği ve dijital müşteri deneyimi.',
      ],
    },
  },
  {
    id: 'mida',
    name: 'MIDA',
    category: 'Kişisel Asistan',
    accent: '#7b3fe4',
    models: { desktop: 'assets/models/mida.glb', mobile: 'assets/models/mida-mobile.glb' },
    frontAxis: '+x',
    heightM: 0.37,
    image: 'assets/images/robot-mida.webp',
    imageSmall: 'assets/images/robot-mida-400.webp',
    officialUrl: 'https://www.akinrobotics.com/kisisel-asistan-mida',
    summary: 'Konuşan, soruları yanıtlayan ve kullanıcılarıyla birebir etkileşim kuran yapay zekâ destekli masaüstü kişisel asistan robot.',
    highlights: ['Kompakt masaüstü tasarım', 'Yüz takibi', '15+ dil desteği', 'Ekranda dinamik yüz ifadeleri'],
    content: {
      overview: {
        paragraphs: [
          'MIDA, yapay zekâ destekli bir masaüstü kişisel asistan ve yardımcı robottur.',
          'Konuşabilir, soruları yanıtlayabilir; ev, eğitim, sağlık, restoran ve iş ortamlarında kullanılmak üzere tasarlanmıştır.',
        ],
      },
      specs: [
        { label: 'Ağırlık', value: '2,6 kg' },
        { label: 'Boyutlar', value: '26 × 23 × 37 cm' },
        { label: 'Batarya', value: '3 × 18650 lityum pil' },
        { label: 'Kullanım süresi', value: '1 saat' },
        { label: 'Şarj süresi', value: '2 saat' },
        { label: 'Dil seçeneği', value: '15+' },
        { label: 'Sesli etkileşim', value: 'SR-TTS' },
        { label: 'Hareket', value: '2 eksen' },
        { label: 'Ekran', value: '7 inç' },
        { label: 'Kontrol', value: 'MIDA UI' },
        { label: 'Sensörler', value: 'Kamera, mikrofon' },
        { label: 'Proje başlangıcı', value: '08.09.2026' },
        { label: 'Proje durumu', value: 'Devam ediyor' },
      ],
      capabilities: [
        'Doğal sohbet: Yapay zekâ destekli sesli iletişim.',
        'Özelleştirilebilir tasarım: Kişisel ve kurumsal kullanıma uyarlanabilir.',
        'Etkileşimli iletişim: Dahili motorlarıyla kullanıcının yüz hareketlerini takip eder.',
        'Akıllı asistan: Bilgiye erişim ve günlük işlerde yardım.',
        'Kompakt tasarım: Masaüstünde kolayca konumlanır.',
        'Dinamik yüz ifadeleri: Ekranında duygu ifadeleri gösterir.',
        'Esnek kullanım: Batarya ile ya da güç kaynağına bağlı çalışabilir.',
      ],
      useCases: [
        'Eğitim: Çocuklara öğrenme süreçlerinde eşlik eder.',
        'Sağlık: Hasta ve ziyaretçilerin sorularını yanıtlar, genel bilgi verir.',
        'Restoran: Menü ve ürün bilgisi verir, soruları yanıtlar, sipariş alır.',
        'Kurumsal: Masalarda soruları yanıtlar, günlük iş süreçlerini destekler.',
        'Ev: Evde kişisel asistan ve fikir ortağı olur.',
      ],
    },
  },
];

export const PANEL_TABS = [
  { key: 'overview', label: 'Genel Bakış' },
  { key: 'specs', label: 'Teknik Özellikler' },
  { key: 'capabilities', label: 'Yetenekleri' },
  { key: 'useCases', label: 'Kullanım Alanları' },
];

export const EMPTY_SECTION_TEXT = 'Bu bölümün içeriği yakında eklenecektir.';
