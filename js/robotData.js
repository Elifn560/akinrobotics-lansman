/* =====================================================================
   AKINROBOTICS – Lansman Showroom
   MERKEZİ İÇERİK VE MODEL AYARLARI

   Bu dosya, sitedeki bütün robotların ve etkinlik bilgilerinin tek
   kaynağıdır. Model yolu, robot adı veya panel içeriği değiştirmek için
   yalnızca bu dosyayı düzenlemeniz yeterlidir.

   Yollar her zaman GÖRECELİ yazılmalıdır (başında "/" olmadan).
   Böylece site GitHub Pages alt dizininde de
   (kullanici.github.io/akinrobotics-lansman/) sorunsuz çalışır.
   ===================================================================== */

export const SITE = {
  brand: 'AKINROBOTICS',
  slogan: 'insana değer…',
  logo: 'assets/logo/akinrobotics-logo-white.png',

  hero: {
    eyebrow: '24 ARALIK 2026 · LANSMAN ETKİNLİĞİ',
    title: 'HOŞ GELDİNİZ',
    subtitle: 'Geleceğin robotik teknolojilerini keşfedin. İncelemek istediğiniz robota dokunun.',
  },

  about: {
    title: 'Lansman Hakkında',
    // Paragrafları dilediğiniz gibi değiştirin, ekleyin veya silin.
    paragraphs: [
      'AKINROBOTICS, yeni nesil robotlarını 24 Aralık lansman etkinliğinde ziyaretçileriyle buluşturuyor.',
      'Bu dijital showroom üzerinden robotları gerçek 3D modelleriyle 360 derece inceleyebilir, her robotun genel bakış, teknik özellikler, yetenekler ve kullanım alanları bölümlerine ulaşabilirsiniz.',
    ],
  },

  event: {
    title: 'Etkinlik Bilgileri',
    // Boş bırakılan ("") alanlar sitede otomatik olarak gizlenir.
    items: [
      { label: 'Tarih', value: '24 Aralık 2026' },
      { label: 'Etkinlik', value: 'AKINROBOTICS Lansman Etkinliği' },
      { label: 'Saat', value: '' },
      { label: 'Yer', value: '' },
    ],
    qr: {
      image: 'assets/images/etkinlik-qr.png',
      caption: 'ETKİNLİK AKIŞI İÇİN OKUTUNUZ',
      url: 'https://chipper-bienenstitch-5a1792.netlify.app/',
    },
  },

  website: 'https://www.akinrobotics.com',
};

/* ---------------------------------------------------------------------
   ROBOTLAR
   Sahneye eklenme sırası bu dizideki sıradır. İlk robot ortada durur,
   diğerleri sağa ve sola yerleşir.

   Alanlar:
   id            : Benzersiz kısa ad (adres çubuğunda #akinci-5 gibi kullanılır)
   name          : Ekranda görünen ad
   category      : Kısa kategori etiketi
   model         : GLB dosyasının göreceli yolu
   frontAxis     : Modelin ön yüzünün baktığı eksen ('+x', '-x', '+z', '-z').
                   Robot sahnede ters duruyorsa yalnızca bunu değiştirin.
   displayHeight : Sahnedeki görünen yükseklik (metre benzeri birim).
                   Model oranları korunur; yalnızca bütün model eşit
                   ölçeklenir.
   accent        : Seçim ışığının rengi
   officialUrl   : Resmî ürün sayfası (boş bırakılırsa bağlantı gizlenir)

   content       : Bilgi paneli içerikleri. Henüz içerik girilmeyen
                   bölümlerde panel "İçerik yakında eklenecek" gösterir.
     overview     : { paragraphs: ['...', '...'] }
     specs        : [ { label: 'Boy', value: '...' }, ... ]
     capabilities : [ 'Madde 1', 'Madde 2', ... ]
     useCases     : [ 'Madde 1', 'Madde 2', ... ]
   --------------------------------------------------------------------- */

export const ROBOTS = [
  {
    id: 'akinci-5',
    name: 'AKINCI-5',
    category: 'İnsansı Robot',
    model: 'assets/models/akinci-5.glb',
    frontAxis: '+x',
    displayHeight: 1.85,
    accent: '#2fd0ff',
    officialUrl: 'https://www.akinrobotics.com/insansi-robot-akinci',
    content: {
      overview: { paragraphs: [] },
      specs: [],
      capabilities: [],
      useCases: [],
    },
  },
  {
    id: 'mida',
    name: 'MİDA',
    category: 'Kişisel Asistan',
    model: 'assets/models/mida.glb',
    frontAxis: '+x',
    displayHeight: 1.15,
    accent: '#a06bff',
    officialUrl: 'https://www.akinrobotics.com/kisisel-asistan-mida',
    content: {
      overview: { paragraphs: [] },
      specs: [],
      capabilities: [],
      useCases: [],
    },
  },
  {
    id: 'my-ada',
    name: 'MY ADA',
    category: 'Sosyal Robot',
    model: 'assets/models/my-ada.glb',
    frontAxis: '+z',
    displayHeight: 1.6,
    accent: '#ff9a3c',
    officialUrl: 'https://www.akinrobotics.com/sosyal-robot-my-ada',
    content: {
      overview: { paragraphs: [] },
      specs: [],
      capabilities: [],
      useCases: [],
    },
  },
];

/* Bilgi paneli sekmeleri – başlıkları buradan değiştirebilirsiniz. */
export const PANEL_TABS = [
  { key: 'overview', label: 'GENEL BAKIŞ' },
  { key: 'specs', label: 'TEKNİK ÖZELLİKLER' },
  { key: 'capabilities', label: 'YETENEKLERİ' },
  { key: 'useCases', label: 'KULLANIM ALANLARI' },
];

export const EMPTY_SECTION_TEXT = 'Bu bölümün içeriği yakında eklenecektir.';
