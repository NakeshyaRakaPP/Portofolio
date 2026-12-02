import { assets } from './assets';

const shots = {
  jokirif: {
    hero: new URL('../img/logo-projects/jokirif/01-hero.webp', import.meta.url).href,
    applicationA: new URL('../img/logo-projects/jokirif/02-application-a.webp', import.meta.url).href,
    applicationB: new URL('../img/logo-projects/jokirif/03-application-b.webp', import.meta.url).href,
    applicationC: new URL('../img/logo-projects/jokirif/04-application-c.webp', import.meta.url).href
  },
  rajaIblis: {
    hero: new URL('../img/logo-projects/raja-iblis/01-hero.webp', import.meta.url).href,
    applicationA: new URL('../img/logo-projects/raja-iblis/02-application-a.webp', import.meta.url).href,
    applicationB: new URL('../img/logo-projects/raja-iblis/03-application-b.webp', import.meta.url).href,
    applicationC: new URL('../img/logo-projects/raja-iblis/04-application-c.webp', import.meta.url).href
  },
  minara: {
    hero: new URL('../img/logo-projects/minara/01-hero.webp', import.meta.url).href,
    applicationA: new URL('../img/logo-projects/minara/02-application-a.webp', import.meta.url).href,
    applicationB: new URL('../img/logo-projects/minara/03-application-b.webp', import.meta.url).href,
    applicationC: new URL('../img/logo-projects/minara/04-application-c.webp', import.meta.url).href
  },
  relaska: {
    hero: new URL('../img/logo-projects/relaska/01-hero.webp', import.meta.url).href,
    applicationA: new URL('../img/logo-projects/relaska/02-application-a.webp', import.meta.url).href,
    applicationB: new URL('../img/logo-projects/relaska/03-application-b.webp', import.meta.url).href,
    applicationC: new URL('../img/logo-projects/relaska/04-application-c.webp', import.meta.url).href
  },
  ptm: {
    hero: new URL('../img/logo-projects/ptm/01-hero.webp', import.meta.url).href,
    applicationA: new URL('../img/logo-projects/ptm/02-application-a.webp', import.meta.url).href,
    applicationB: new URL('../img/logo-projects/ptm/03-application-b.webp', import.meta.url).href,
    applicationC: new URL('../img/logo-projects/ptm/04-application-c.webp', import.meta.url).href
  }
};

export const logoProjects = [
  {
    id: 'jokirif',
    name: 'JOKI RIF',
    image: assets.logos.jokirif,
    hoverColor: '#007bff',
    subtitle: 'Digital Gaming Identity',
    category: 'Visual Identity',
    year: '2026',
    role: 'Logo Designer',
    description:
      'A bold identity exploration for JOKI RIF, designed to stay recognizable across compact digital touchpoints and gaming-oriented promotional media.',
    deliverables: ['Logo Design', 'Digital Identity', 'Brand Applications'],
    caseStudyHref: 'logo-jokirif.html',
    gallery: [
      { src: shots.jokirif.hero, label: 'Hero Application', alt: 'JOKI RIF hero brand application' },
      { src: assets.logos.jokirif, label: 'Logo Mark', alt: 'JOKI RIF logo mark', fit: 'contain' },
      { src: shots.jokirif.applicationA, label: 'Digital Profile', alt: 'JOKI RIF digital profile application' },
      { src: shots.jokirif.applicationB, label: 'Promo Asset', alt: 'JOKI RIF promotional application' },
      { src: shots.jokirif.applicationC, label: 'Merch Detail', alt: 'JOKI RIF merchandise application' }
    ],
    caseStudy: {
      eyebrow: 'Visual Identity — 01 // Gaming',
      intro:
        'JOKI RIF is presented as a compact digital identity system: the logo needs to remain readable at small sizes while still carrying enough personality for promotional and gaming-related applications.',
      story: [
        {
          number: '01 // CONTEXT',
          title: 'Built for Fast Digital Recognition',
          paragraphs: [
            'The identity is treated as a mark that frequently appears in small digital spaces, where clarity and instant recognition matter more than decorative complexity.',
            'The visual system therefore prioritizes a strong silhouette, controlled contrast, and flexible placement across profile assets, promotional graphics, and merchandise.'
          ]
        },
        {
          number: '02 // DIRECTION',
          title: 'Bold, Compact, and Easy to Repeat',
          paragraphs: [
            'The design direction keeps the logo as the main visual anchor. Supporting applications are intentionally simple so the identity can be repeated consistently without losing impact.',
            'This case study focuses on showing how the same mark behaves across several formats rather than changing the logo itself for every medium.'
          ]
        }
      ]
    }
  },
  {
    id: 'raja-iblis',
    name: 'RAJA 1BLIS E-Sport',
    image: assets.logos.rajaIblis,
    hoverColor: '#ff4d4d',
    subtitle: 'E-Sports Team Identity',
    category: 'Visual Identity',
    year: '2026',
    role: 'Logo Designer',
    description:
      'An assertive identity for an e-sports brand, developed to feel energetic across team apparel, tournament graphics, and digital competitive content.',
    deliverables: ['Logo Design', 'E-Sports Identity', 'Team Applications'],
    caseStudyHref: 'logo-raja-1blis.html',
    gallery: [
      { src: shots.rajaIblis.hero, label: 'Hero Application', alt: 'Raja 1blis E-Sport hero brand application' },
      { src: assets.logos.rajaIblis, label: 'Logo Mark', alt: 'Raja 1blis E-Sport logo mark', fit: 'contain' },
      { src: shots.rajaIblis.applicationA, label: 'Team Jersey', alt: 'Raja 1blis E-Sport jersey application' },
      { src: shots.rajaIblis.applicationB, label: 'Tournament Graphic', alt: 'Raja 1blis E-Sport tournament graphic' },
      { src: shots.rajaIblis.applicationC, label: 'Team Asset', alt: 'Raja 1blis E-Sport team application' }
    ],
    caseStudy: {
      eyebrow: 'Visual Identity — 02 // E-Sports',
      intro:
        'RAJA 1BLIS E-Sport is framed as a competitive identity that must work both as a standalone emblem and as a strong visual anchor across team-facing media.',
      story: [
        {
          number: '01 // CONTEXT',
          title: 'An Identity That Has to Compete Visually',
          paragraphs: [
            'E-sports branding often appears beside other aggressive visual identities, so the logo needs enough presence to remain distinct on jerseys, tournament layouts, and social graphics.',
            'The project is presented around consistency: one recognizable mark, repeated confidently across different competitive applications.'
          ]
        },
        {
          number: '02 // DIRECTION',
          title: 'Energy Without Visual Noise',
          paragraphs: [
            'The application system keeps supporting graphics secondary to the logo, allowing the mark to remain the strongest element in the composition.',
            'The result is a visual identity that can feel energetic without relying on excessive effects or overly complex layouts.'
          ]
        }
      ]
    }
  },
  {
    id: 'minara',
    name: 'MINARA',
    image: assets.logos.minara,
    hoverColor: '#ffb400',
    subtitle: 'Visual Identity for a Mukena Brand',
    category: 'Brand Identity',
    year: '2026',
    role: 'Logo Designer',
    description:
      'A visual identity for a mukena brand, designed to feel calm, refined, and flexible across the product itself, packaging, labels, and supporting brand materials.',
    deliverables: ['Logo Design', 'Brand Identity', 'Packaging Direction'],
    caseStudyHref: 'logo-minara.html',
    gallery: [
      { src: shots.minara.hero, label: 'Hero Application', alt: 'MINARA mukena and packaging hero application' },
      { src: assets.logos.minara, label: 'Logo Mark', alt: 'MINARA logo mark', fit: 'contain' },
      { src: shots.minara.applicationA, label: 'Packaging Box', alt: 'MINARA packaging box application' },
      { src: shots.minara.applicationB, label: 'Fabric Detail', alt: 'MINARA logo applied to mukena fabric' },
      { src: shots.minara.applicationC, label: 'Product Tag', alt: 'MINARA product tag or shopping bag application' }
    ],
    caseStudy: {
      eyebrow: 'Visual Identity — 03 // Modest Fashion',
      intro:
        'MINARA is a mukena brand identity designed to feel elegant and calm while remaining practical enough to live across fabric, packaging, tags, and promotional material.',
      story: [
        {
          number: '01 // CONTEXT',
          title: 'A Logo That Lives on the Product',
          paragraphs: [
            'Unlike an identity that only appears on a screen, MINARA needs to work directly on physical products. The mark has to remain graceful when printed or embroidered on fabric while still feeling premium on packaging.',
            'That makes consistency across scale and material an important part of the identity, not just the appearance of the standalone logo.'
          ]
        },
        {
          number: '02 // DIRECTION',
          title: 'Calm, Refined, and Product-Friendly',
          paragraphs: [
            'The visual direction keeps the identity soft and controlled so it can support the product instead of competing with it.',
            'Applications focus on the moments where customers actually meet the brand: the mukena itself, the box, the product tag, and the unboxing experience.'
          ]
        }
      ]
    }
  },
  {
    id: 'relaska',
    name: 'RELASKA COMPUTER',
    image: assets.logos.relaska,
    hoverColor: '#9b59b6',
    subtitle: 'Computer Store Identity',
    category: 'Brand Identity',
    year: '2026',
    role: 'Logo Designer',
    description:
      'The visual identity behind RELASKA COMPUTER, built to support a technology-focused store experience across digital storefronts, packaging, and branded customer touchpoints.',
    deliverables: ['Logo Design', 'Retail Identity', 'Digital Applications'],
    caseStudyHref: 'logo-relaska.html',
    gallery: [
      { src: shots.relaska.hero, label: 'Hero Application', alt: 'RELASKA COMPUTER hero brand application' },
      { src: assets.logos.relaska, label: 'Logo Mark', alt: 'RELASKA COMPUTER logo mark', fit: 'contain' },
      { src: shots.relaska.applicationA, label: 'Storefront / Web', alt: 'RELASKA COMPUTER storefront or website application' },
      { src: shots.relaska.applicationB, label: 'Packaging', alt: 'RELASKA COMPUTER packaging application' },
      { src: shots.relaska.applicationC, label: 'Retail Detail', alt: 'RELASKA COMPUTER retail identity application' }
    ],
    caseStudy: {
      eyebrow: 'Visual Identity — 04 // Technology Retail',
      intro:
        'RELASKA COMPUTER extends the store project into a visual identity system that can move between digital interfaces and physical retail applications without feeling disconnected.',
      story: [
        {
          number: '01 // CONTEXT',
          title: 'Connecting the Store and the Brand',
          paragraphs: [
            'The logo sits inside a broader e-commerce experience, so it needs to work just as comfortably in navigation bars and product pages as it does on packaging or printed retail material.',
            'The identity is therefore presented as a flexible system rather than a single isolated mark.'
          ]
        },
        {
          number: '02 // DIRECTION',
          title: 'Technical, Clear, and Retail-Ready',
          paragraphs: [
            'The brand applications use the logo as a consistent anchor while allowing the surrounding interface or product photography to carry the detail.',
            'This keeps the identity recognizable without overwhelming the functional nature of a computer retail experience.'
          ]
        }
      ]
    }
  },
  {
    id: 'ptm',
    name: 'PTM LUMBA-LUMBA PISANGAN BARU',
    image: assets.logos.ptm,
    hoverColor: '#00d4ff',
    subtitle: 'Table Tennis Community Identity',
    category: 'Community Identity',
    year: '2026',
    role: 'Logo Designer',
    description:
      'A community identity for PTM Lumba-Lumba Pisangan Baru, prepared to work across team apparel, event material, equipment accessories, and local table-tennis activities.',
    deliverables: ['Logo Design', 'Community Identity', 'Event Applications'],
    caseStudyHref: 'logo-ptm-lumba-lumba.html',
    gallery: [
      { src: shots.ptm.hero, label: 'Hero Application', alt: 'PTM Lumba-Lumba Pisangan Baru hero application' },
      { src: assets.logos.ptm, label: 'Logo Mark', alt: 'PTM Lumba-Lumba Pisangan Baru logo mark', fit: 'contain' },
      { src: shots.ptm.applicationA, label: 'Team Jersey', alt: 'PTM Lumba-Lumba Pisangan Baru jersey application' },
      { src: shots.ptm.applicationB, label: 'Event Banner', alt: 'PTM Lumba-Lumba Pisangan Baru event banner application' },
      { src: shots.ptm.applicationC, label: 'Equipment Detail', alt: 'PTM Lumba-Lumba Pisangan Baru equipment application' }
    ],
    caseStudy: {
      eyebrow: 'Visual Identity — 05 // Table Tennis Community',
      intro:
        'PTM Lumba-Lumba Pisangan Baru is shown as a community identity: recognizable enough for jerseys and events, but flexible enough to appear on equipment, signage, and everyday club material.',
      story: [
        {
          number: '01 // CONTEXT',
          title: 'A Mark for a Real Community',
          paragraphs: [
            'Community identities are seen repeatedly in practical settings: on shirts, banners, tournament material, and equipment. The logo needs to feel familiar and readable rather than overly precious.',
            'The showcase therefore emphasizes repeatability and visibility across the places members are most likely to encounter the identity.'
          ]
        },
        {
          number: '02 // DIRECTION',
          title: 'Recognizable Across Team and Event Media',
          paragraphs: [
            'The applications keep the logo prominent and easy to identify from a distance, especially on team apparel and event graphics.',
            'The identity can then scale down into smaller equipment and accessory placements without changing its core character.'
          ]
        }
      ]
    }
  }
];

export const softwareProjects = [
  {
    id: 'kamela',
    href: 'case-study-kamela.html',
    title: 'KAMELA — POS Multi-Lokasi',
    description: 'POS CodeIgniter 4 + MySQL yang di-upgrade jadi multi-lokasi: 2 gudang + 1 gerai, dengan transfer stok maker-checker, PO per lokasi, dan rekomendasi restock otomatis.',
    descriptionEn: 'A CodeIgniter 4 + MySQL point-of-sale upgraded to multi-location: 2 warehouses + 1 store, with maker-checker stock transfers, per-location purchase orders, and automatic restock recommendations.',
    tags: ['CodeIgniter 4', '2026', 'Multi-location Inventory'],
    image: assets.kamelaThumb,
    imageAlt: 'KAMELA multi-location POS dashboard with stock per location'
  },
  {
    id: 'conspack',
    href: 'case-study-conspack.html',
    title: 'Conspack — Asset Reporting System',
    description: 'Sistem pelaporan aset Laravel untuk Telkom Infrastruktur Indonesia: membaca data dari data warehouse dan mengekspor ke template Excel resmi Conspack (48 sheet), laporan F-9.1 & F-11.',
    descriptionEn: 'A Laravel asset reporting system for Telkom Infrastruktur Indonesia: reads warehouse data and exports it into the official Conspack Excel templates (48 sheets), reports F-9.1 & F-11.',
    tags: ['Laravel', '2026', 'Data Warehouse'],
    image: assets.conspackThumb,
    imageAlt: 'Conspack asset reporting workflow from warehouse data to Excel templates'
  },
  {
    id: 'relaska',
    href: 'case-study-relaska.html',
    title: 'RELASKA — PC Builder & Smart Store',
    description: 'Toko komputer Laravel dengan Price Trend Radar berbasis Regresi Linear: arah harga tiap komponen diprediksi dari riwayat 6 bulan, lengkap dengan katalog dan alur checkout. PC Builder interaktif sedang dalam pengembangan.',
    descriptionEn: 'A Laravel computer store with a Linear Regression Price Trend Radar: each component price direction is predicted from 6 months of history, complete with catalog and checkout flow. The interactive PC Builder is in development.',
    tags: ['Laravel', '2026', 'Linear Regression'],
    image: assets.relaskaThumb,
    imageAlt: 'RELASKA computer store catalog with PC price trend radar'
  },
  {
    id: 'companion',
    href: 'case-study-companion.html',
    title: 'Herta Companion — Desktop App',
    description: 'Aplikasi pendamping desktop Windows (WinForms + WebView2): fan-out launcher, rak file & riwayat clipboard, pemutar musik dengan lirik, dan notifikasi — antarmuka HTML/CSS yang dibangun pixel-faithful dari desain Figma.',
    descriptionEn: 'A Windows desktop companion (WinForms + WebView2): fan-out launcher, file shelf & clipboard history, a music player with lyrics, and notifications — an HTML/CSS interface built pixel-faithful from Figma designs.',
    tags: ['C# WinForms', '2026', 'WebView2'],
    image: assets.companionThumb,
    imageAlt: 'Herta Companion desktop app with shelf, music, lyrics, and notifications'
  },
  {
    id: 'registrasi',
    href: 'case-study-registrasi.html',
    title: 'Aplikasi Registrasi Pasien RS',
    titleEn: 'Hospital Patient Registration App',
    description: 'Pendaftaran pasien rumah sakit yang patient-first: lihat jadwal dokter, booking online, check-in dengan QR atau kode booking, dan kartu antrean aktif yang selalu tampil di Beranda. Project UTS Sistem Informasi Manajemen.',
    descriptionEn: 'A patient-first hospital registration app: view doctor schedules, book online, check in with a QR or booking code, and keep an active queue card on the home screen. A Management Information Systems midterm project.',
    tags: ['CodeIgniter 4', '2026', 'Queue System'],
    image: assets.registrasiThumb,
    imageAlt: 'Hospital patient registration app with online queue and booking'
  },
  {
    id: 'alur',
    href: 'case-study-alur.html',
    title: 'ALUR — System-Flow Puzzle',
    description: 'Game puzzle merakit alur sistem: pasang mesin, sambungkan belt, jalankan flow, dan capai target output persis. 24 level dalam 5 dunia sistem nyata — bakery, parcel hub, warehouse, assembly plant, dan airport — lengkap dengan tutorial Pio dan Systems Notes.',
    descriptionEn: 'A puzzle game about assembling system flows: place machines, connect belts, run the flow, and hit the target output exactly. 24 levels across 5 real-system worlds — bakery, parcel hub, warehouse, assembly plant, and airport — complete with Pio tutorial and Systems Notes.',
    tags: ['React + TypeScript', '2026', 'Playable Game'],
    image: assets.alurThumb,
    imageAlt: 'ALUR system-flow puzzle gameplay board with machines and belts',
    game: true
  },
  {
    id: 'khitanan',
    href: 'case-study-khitanan.html',
    title: 'Walimatul Khitan Rasya — Digital Invitation',
    description: 'Undangan digital interaktif yang dibangun sendiri dan menjadi cikal bakal Seikarsa: amplop digital, musik, countdown, galeri, rangkaian acara, peta, dan tanda kasih dalam satu pengalaman mobile-first.',
    descriptionEn: 'An interactive digital invitation built end to end and the origin of Seikarsa: a digital envelope, music, countdown, gallery, event schedule, maps, and gift actions in one mobile-first experience.',
    tags: ['HTML/CSS/JS', '2026', 'Digital Invitation'],
    image: assets.khitananThumb,
    imageAlt: 'Digital invitation with envelope opening and mobile invitation hero'
  }
];

export const featuredProject = {
  id: 'bem-lp3i',
  href: 'case-study-bem.html',
  title: 'Website BEM LP3I Kampus Pusat',
  description:
    'The official website of the Student Executive Board (BEM) of Politeknik LP3I Jakarta, Kampus Pusat — designed and built end to end, from the public information pages to the internal systems the board actually runs on.',
  descriptionId:
    'Website resmi Badan Eksekutif Mahasiswa (BEM) Politeknik LP3I Jakarta, Kampus Pusat — dirancang dan dibangun dari ujung ke ujung, dari halaman informasi publik sampai sistem internal yang benar-benar dipakai pengurus.',
  points: [
    'PSDM Care Hub — two-level branching forms that route aspirations and reports to the right desk, with a confidential channel for sensitive cases.',
    'Layered admin security — a hidden login route, rate limiting, and activity logging, built on the assumption that a published site will be probed.',
    'Public pages for work programs, announcements, and campus events, managed through a role-based admin panel.'
  ],
  pointsId: [
    'PSDM Care Hub — form bercabang dua tingkat yang mengarahkan aspirasi dan laporan ke meja yang tepat, dengan kanal rahasia untuk kasus sensitif.',
    'Keamanan admin berlapis — rute login tersembunyi, rate limiting, dan logging aktivitas, dibangun dengan asumsi situs yang terbit pasti akan dicoba.',
    'Halaman publik untuk program kerja, pengumuman, dan acara kampus, dikelola lewat panel admin berbasis peran.'
  ],
  tags: ['Laravel', 'MySQL', 'Role-Based Admin', '2026'],
  role: 'Built as IT Minister of BEM — design, development, and deployment.',
  roleId: 'Dibangun sebagai Menteri IT BEM — desain, pengembangan, dan deployment.',
  frameLabel: 'bem portal — system demo',
  video: 'videos/bem-demo.mp4',
  videoAlt: 'Screen recording demo of the BEM LP3I Kampus Pusat website'
};
