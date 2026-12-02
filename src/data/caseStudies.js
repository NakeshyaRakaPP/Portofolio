import bemCase1 from '../img/case/bem-1.webp';
import bemCase2 from '../img/case/bem-2.webp';
import bemCase3 from '../img/case/bem-3.webp';
import bemCase4 from '../img/case/bem-4.webp';
import kamelaCase1 from '../img/case/kamela-1.webp';
import kamelaCase2 from '../img/case/kamela-2.webp';
import kamelaCase3 from '../img/case/kamela-3.webp';
import kamelaCase4 from '../img/case/kamela-4.webp';
import conspackCase1 from '../img/case/conspack-1.webp';
import conspackCase2 from '../img/case/conspack-2.webp';
import conspackCase3 from '../img/case/conspack-3.webp';
import conspackCase4 from '../img/case/conspack-4.webp';
import companionCase1 from '../img/case/companion-1.webp';
import companionCase2 from '../img/case/companion-2.webp';
import companionCase3 from '../img/case/companion-3.webp';
import companionCase4 from '../img/case/companion-4.webp';
import rsCase1 from '../img/case/rs-1.webp';
import rsCase2 from '../img/case/rs-2.webp';
import rsCase3 from '../img/case/rs-3.webp';
import rsCase4 from '../img/case/rs-4.webp';

import alurCase1 from '../img/case/alur-1.webp';
import alurCase2 from '../img/case/alur-2.webp';
import alurCase3 from '../img/case/alur-3.webp';
import alurCase4 from '../img/case/alur-4.webp';
import relaskaCase1 from '../img/case/relaska-1.webp';
import relaskaCase2 from '../img/case/relaska-2.webp';
import relaskaCase3 from '../img/case/relaska-3.webp';
import relaskaCase4 from '../img/case/relaska-4.webp';
import khitananCase1 from '../img/case/khitanan-1.webp';
import khitananCase2 from '../img/case/khitanan-2.webp';
import khitananCase3 from '../img/case/khitanan-3.webp';
import khitananCase4 from '../img/case/khitanan-4.webp';

export const caseStudies = {
  bem: {
    eyebrow: 'Case Study — 03 // Featured System',
    title: 'Website BEM LP3I Kampus Pusat',
    meta: [
      ['Role', 'IT Minister — Designer & Fullstack Dev'],
      ['Timeline', '2026'],
      ['Focus', 'Public Portal, Internal Systems, Security'],
      ['Tools', 'Laravel, MySQL, Role-Based Admin'],
      ['Repository', 'Private — organization project']
    ],
    sections: [
      {
        number: '01 // PROBLEM',
        title: 'One Organization, Too Many Loose Channels',
        paragraphs: [
          'Sebelum website ini ada, aspirasi dan laporan mahasiswa tersebar di chat dan formulir lepas: susah dilacak siapa menangani apa, dan mahasiswa tidak pernah tahu laporannya sudah sampai mana. Di sisi lain, informasi publik BEM — program kerja, pengumuman, prestasi — tidak punya rumah resmi.',
          'Kebutuhannya bukan sekadar halaman profil organisasi, melainkan satu sistem: kanal publik yang rapi untuk informasi, dan kanal internal yang serius untuk aspirasi, laporan, dan publikasi pengurus.'
        ],
        visual: 'Map — Aspirasi, Publikasi & Panel Admin',
        image: bemCase1,
      },
      {
        number: '02 // PROCESS',
        title: 'Designing the Branching Before the Forms',
        reverse: true,
        paragraphs: [
          'Bagian tersulitnya adalah PSDM Care Hub. Satu formulir datar tidak akan cukup: kebutuhan mahasiswa bercabang — dari aspirasi umum sampai laporan sensitif yang tidak boleh tercampur dengan jalur biasa. Care Hub dirancang sebagai wizard dua tingkat: pilih kategori, lalu jalur, lalu field yang muncul dinamis mengikuti jalur yang dipilih.',
          'Untuk kasus sensitif tersedia jalur Ruang Aman dengan identitas yang bersifat confidential. Setiap pengiriman menghasilkan receipt code, supaya mahasiswa bisa mengecek status laporannya sendiri tanpa perlu membuat akun.'
        ],
        visual: 'Flow — Two-Level Branching & Receipt Codes',
        image: bemCase2,
      },
      {
        number: '03 // SOLUTION',
        title: 'PSDM Care Hub & the Public Portal',
        paragraphs: [
          'Hasilnya adalah portal lengkap: wizard Care Hub lima langkah (layanan, data mahasiswa, jalur, detail, review) dengan kirim yang aman, halaman cek status berbasis receipt code, dan halaman publik untuk program kerja, pengumuman, acara, dan prestasi mahasiswa.',
          'Di belakangnya, pengurus bekerja lewat panel admin berbasis peran: inbox PSDM untuk menindaklanjuti laporan per jalur, dan modul publikasi untuk mengelola konten yang tampil di halaman publik.'
        ],
        visual: 'Screens — Care Hub Wizard, Status Check, Admin Inbox',
        image: bemCase3,
      },
      {
        number: '04 // IMPLEMENTATION',
        title: 'Security That Assumes It Will Be Probed',
        full: true,
        paragraphs: [
          'Karena situs organisasi kampus yang sudah publish pasti akan dicoba-coba — termasuk oleh mahasiswa sendiri — keamanannya dibangun berlapis sejak awal: rute login admin disembunyikan (rute /login yang terlihat justru honeypot), rate limiting pada percobaan masuk, autentikasi dengan 2FA, dan pencatatan aktivitas admin.',
          'Seluruh sistem dibangun dengan Laravel dan MySQL, dengan pembagian peran admin yang jelas agar setiap kementerian hanya mengelola bagiannya.'
        ],
        visual: 'Layers — Hidden Route, Rate Limit, Auth, Logging',
        image: bemCase4,
      }
    ],
    result: {
      number: '05 // RESULT',
      title: 'Ready to Publish, Verified End to End',
      paragraphs: [
        'Website selesai dibangun dan terverifikasi ujung ke ujung lewat rekaman demo: mahasiswa mengisi Care Hub sampai review, mengecek status dengan receipt code, admin membuka detail laporan di inbox, dan publikasi prestasi baru tampil di halaman publik dengan statistik yang bertambah.',
        'Insight: untuk sistem organisasi, fitur yang paling menentukan bukan yang paling terlihat — melainkan jalur tindak lanjut di belakangnya. Formulir yang bagus tanpa inbox dan status yang bisa dilacak hanya akan memindahkan kebingungan, bukan menyelesaikannya.'
      ],
      metrics: [
        ['5', 'Langkah Wizard Care Hub'],
        ['2', 'Tingkat Branching Jalur Layanan'],
        ['100%', 'Alur Terverifikasi via Demo']
      ]
    },
    next: { href: 'case-study-kamela.html', label: 'Next Case Study: KAMELA — POS Multi-Lokasi' }
  },

  kamela: {
    eyebrow: 'Case Study — 03 // Retail Systems',
    title: 'KAMELA — POS Multi-Lokasi',
    meta: [
      ['Role', 'Fullstack Developer — Team Project'],
      ['Timeline', '2026'],
      ['Focus', 'POS, Inventory, Multi-Location'],
      ['Tools', 'CodeIgniter 4, MySQL, Bootstrap 5'],
      ['Repository', 'Private — course project']
    ],
    sections: [
      {
        number: '01 // PROBLEM',
        title: 'One Stock Number Is Not Enough',
        paragraphs: [
          'KAMELA awalnya adalah aplikasi point-of-sale yang dibangun bersama tim sebagai project mata kuliah Sistem Informasi Manajemen, dengan stok tersimpan sebagai satu angka per barang. Model itu runtuh begitu diterapkan ke studi kasus Toko Ritel Makmur — bisnis dengan 2 gudang dan 1 gerai.',
          'Stok gudang dan stok gerai tidak bisa dibedakan, perpindahan barang antar lokasi tidak tercatat, dan purchase order tidak bisa ditujukan ke lokasi tertentu. Satu angka stok tidak cukup untuk bisnis multi-lokasi.'
        ],
        visual: 'Diagram — Dari Satu Angka Stok ke Stok per Lokasi',
        image: kamelaCase1,
      },
      {
        number: '02 // PROCESS',
        title: 'Every Stock Movement Has an Official Path',
        reverse: true,
        paragraphs: [
          'Stok dipecah per lokasi — tabel stok per lokasi menjadi satu-satunya sumber kebenaran, dan angka total hanyalah agregat. Transfer antar lokasi memakai alur empat tahap dengan pemisahan tugas: request, approve (wajib admin/manager, dan approver tidak boleh orang yang sama dengan requester), ship, lalu receive.',
          'Gerai hanya bisa bertambah stoknya lewat penerimaan resmi — transfer yang diterima atau purchase order — tidak ada penambahan manual. Setiap tahap tercatat di audit trail, sehingga riwayat setiap barang bisa ditelusuri kembali.'
        ],
        visual: 'Flow — Request, Approve, Ship, Receive',
        image: kamelaCase2,
      },
      {
        number: '03 // SOLUTION',
        title: 'A Dashboard That Helps Decide, Not Just Record',
        paragraphs: [
          'Di sisi kasir dan gudang, informasi ditaruh tepat di titik keputusan: stok per lokasi terlihat langsung di pemilih barang saat membuat PO, status transfer terpantau per tahap, dan stok menipis ditandai sebelum benar-benar habis.',
          'Dashboard purchasing mendapat panel khusus berisi PO yang melewati target terima dan rekomendasi restock per lokasi, dihitung dari rumus: kebutuhan = rata-rata penjualan harian × hari target − stok lokasi − barang yang sedang dalam perjalanan.'
        ],
        visual: 'Screens — Dashboard, Stok per Lokasi, Panel Keputusan',
        image: kamelaCase3,
      },
      {
        number: '04 // IMPLEMENTATION',
        title: 'Extended, Not Rebuilt',
        full: true,
        paragraphs: [
          'Alih-alih membuat aplikasi baru, KAMELA yang sudah ada diperluas: skema stok dimigrasikan ke model per lokasi, modul transfer dan PO per lokasi ditambahkan, dan seluruh alur lama (penjualan, opname, laporan) disesuaikan agar membaca sumber data yang baru.',
          'Pendekatan ini menjaga semua yang sudah teruji tetap bekerja, sambil mengubah fondasi datanya — persis seperti yang terjadi pada sistem nyata yang tidak bisa berhenti beroperasi hanya karena kebutuhan bisnisnya bertambah.'
        ],
        visual: 'Schema — Migrasi Skema Stok ke Multi-Lokasi',
        image: kamelaCase4,
      }
    ],
    result: {
      number: '05 // RESULT',
      title: 'Demo-Ready and Fully Verified',
      paragraphs: [
        'Seluruh alur diuji live dari ujung ke ujung — login, transfer penuh empat tahap, restock, stock opname, sampai audit trail — dan dikemas sebagai paket siap demo lengkap dengan naskah presenter untuk dipresentasikan ke dosen.',
        'Insight: UX yang baik di sistem operasional bukanlah menambah fitur, melainkan menaruh informasi yang tepat di titik keputusan — stok terlihat saat membuat PO jauh lebih berharga daripada satu laporan tambahan yang tidak pernah dibuka.'
      ],
      metrics: [
        ['3', 'Lokasi — 2 Gudang + 1 Gerai'],
        ['4', 'Tahap Alur Transfer Stok'],
        ['100%', 'Alur Teruji Live']
      ]
    },
    next: { href: 'case-study-conspack.html', label: 'Next Case Study: Conspack — Asset Reporting' }
  },

  conspack: {
    eyebrow: 'Case Study — 03 // Enterprise Reporting',
    title: 'Conspack — Asset Reporting System',
    meta: [
      ['Role', 'IT Developer Intern — Telkom Infrastruktur Indonesia'],
      ['Timeline', '2026'],
      ['Focus', 'Reporting, Data Integrity, Excel Automation'],
      ['Tools', 'Laravel, PHP, Data Warehouse, PhpSpreadsheet'],
      ['Repository', 'Private — company project']
    ],
    sections: [
      {
        number: '01 // PROBLEM',
        title: 'An Official Report, Filled by Hand',
        paragraphs: [
          'Conspack adalah sistem pelaporan aset yang dikembangkan selama magang sebagai IT Developer di Telkom Infrastruktur Indonesia. Sistem ini membaca data aset dari data warehouse dan menghasilkan laporan bulanan sesuai template Excel resmi Conspack (±48 sheet), terutama F-9.1 (Mutasi Aset Tetap) dan F-11 (Aset Tak Berwujud), dalam tiga basis: IFRS, PSAK, dan TAX.',
          'Template Conspack adalah dokumen resmi dengan aturan mapping yang ketat — kode tipe aset, area depresiasi, rekonsiliasi GL. Mengisinya manual dari data warehouse itu lambat dan rawan salah: satu filter yang berubah (entitas, periode, basis) harus tercermin konsisten di semua angka.'
        ],
        visual: 'Document — Template Resmi & Aturan Mapping',
        image: conspackCase1,
      },
      {
        number: '02 // PROCESS',
        title: 'Correct Numbers Matter More Than Pretty Screens',
        reverse: true,
        paragraphs: [
          'Query dibangun setia pada hasil rekonsiliasi dengan tim finance: netting konstruksi, eksklusi ROU, tanpa data dummy. Setiap filter benar-benar mengubah angka — bukan sekadar terlihat fungsional — dan hasil export Excel diverifikasi sel per sel terhadap template resmi.',
          'Di sisi performa, caching komponen dan budget guard ditambahkan setelah query ledger sempat memakan memori berlebih, agar laporan periode besar tetap bisa dihasilkan tanpa mengorbankan ketepatan.'
        ],
        visual: 'Logic Flow — Dari Warehouse ke Template Excel',
        image: conspackCase2,
      },
      {
        number: '03 // SOLUTION',
        title: 'A Reporting Tool Finance Can Actually Read',
        paragraphs: [
          'Antarmuka ditulis ulang ke bahasa yang sederhana: kode akuntansi internal disembunyikan dari tampilan user (tetap hidup di query), ringkasan beban penyusutan disajikan sebagai ringkasan yang bisa diperluas per grup aset, dan tersedia fitur Penjelasan Selisih untuk menjelaskan perbedaan angka antar periode langsung di dalam sistem.',
          'Ketika template resmi direstrukturisasi untuk kuartal baru — grup aset dirombak dan seluruh akun berpindah baris — konfigurasi mapping export diperbarui mengikuti struktur baru dan diverifikasi ulang sampai kontrol selisihnya kembali nol.'
        ],
        visual: 'Screens — Ringkasan Laporan & Penjelasan Selisih',
        image: conspackCase3,
      },
      {
        number: '04 // IMPLEMENTATION',
        title: 'Built to Be Handed Over',
        full: true,
        paragraphs: [
          'Sistem dibangun dengan Laravel mengikuti SOP GitLab perusahaan: tidak ada push langsung ke branch utama, setiap perubahan lewat merge request dengan review. Export menghasilkan nilai statis yang aman dibuka ulang, dan perilaku sistem dikunci oleh automated test suite.',
          'Menjelang akhir magang, fokusnya bergeser dari menambah fitur ke mematangkan serah terima: dokumentasi, template bersih yang bisa dipakai clone baru, dan seluruh alur export dibuktikan ulang dari pemasangan segar — agar tim berikutnya bisa melanjutkan tanpa bergantung pada pembuatnya.'
        ],
        visual: 'Checklist — Test Suite, SOP GitLab, Serah Terima',
        image: conspackCase4,
      }
    ],
    result: {
      number: '05 // RESULT',
      title: 'Trusted by the Users Who Check the Numbers',
      paragraphs: [
        'Laporan hasil sistem diperiksa langsung oleh user dan tim finance; setiap selisih yang ditandai ditelusuri sampai ke sumber datanya dan dijawab dengan bukti — termasuk selisih yang ternyata berasal dari sisi worksheet user, yang dibuktikan tanpa mengubah satu baris kode pun.',
        'Insight: pada sistem pelaporan, kepercayaan tidak dibangun dari tampilan, melainkan dari kemampuan menjawab "angka ini datang dari mana" untuk setiap sel — dengan bukti, bukan keyakinan.'
      ],
      metrics: [
        ['±48', 'Sheet Template Resmi'],
        ['3', 'Basis — IFRS · PSAK · TAX'],
        ['41', 'Automated Tests Passing']
      ]
    },
    next: { href: 'case-study-relaska.html', label: 'Next Case Study: Proyek RELASKA' }
  },

  relaska: {
    eyebrow: 'Case Study — 02 // Fullstack & Predictive Analytics',
    title: 'Proyek RELASKA — Smart Computer Store',
    meta: [
      ['Role', 'System Architect & Fullstack Dev'],
      ['Timeline', '12 Weeks'],
      ['Focus', 'E-Commerce, Data Mining, UI/UX'],
      ['Tools', 'Laravel, PHP, Bootstrap 5, MySQL']
    ],
    links: [
      { label: 'View Source Code', href: 'https://github.com/NakeshyaRakaPP/relaska-computer' }
    ],
    sections: [
      {
        number: '01 // PROBLEM',
        title: 'The Guesswork in Building a PC',
        paragraphs: [
          'Membangun PC rakitan seringkali menjadi proses yang menakutkan bagi pemula. Mereka harus menghadapi masalah kompatibilitas hardware (seperti socket processor yang tidak cocok dengan motherboard) dan ketidakpastian harga komponen komputer yang sangat fluktuatif.',
          'Banyak pengguna merasa ragu untuk menekan tombol "Beli" karena takut harga komponen tersebut akan anjlok minggu depan. Tantangannya adalah menciptakan platform yang tidak hanya bisa menjual barang, tetapi juga bertindak sebagai penasihat finansial yang cerdas — dimulai dari hal yang paling bisa diverifikasi: arah harga.'
        ],
        visual: 'Document — Fluktuasi Harga Hardware & Isu Kompatibilitas',
        image: relaskaCase1,
      },
      {
        number: '02 // PROCESS',
        title: 'Modeling the Data Before the Screens',
        reverse: true,
        paragraphs: [
          'Pengembangan dimulai dengan merancang algoritma Linear Regression menggunakan metode Least Squares. Tujuannya adalah memproses riwayat harga 6 bulan terakhir dari setiap produk ke dalam sistem, guna menghitung slope (kemiringan tren) dan intercept.',
          'Alih-alih menggunakan library external berat seperti RapidMiner, seluruh formula matematika statistika ini ditanamkan langsung ke dalam controller PHP agar berjalan ringan secara real-time saat pengguna mengakses website.'
        ],
        visual: 'Logic Flow — Least Squares Method in PHP',
        image: relaskaCase2,
      },
      {
        number: '03 // SOLUTION',
        title: 'Price Trend Radar — A Clear Answer, Not Just a Price',
        paragraphs: [
          'Solusi utamanya adalah mengkonversi hasil rumit dari Regresi Linear menjadi visualisasi antarmuka (UI) yang bersahabat: Price Trend Radar. Berbentuk seperti Speedometer interaktif, fitur ini memberikan skor prediktif.',
          'Jarum akan menunjuk ke area hijau ("Beli Sekarang") jika harga diprediksi naik lebih dari 5%, atau ke area merah ("Tunda Dulu") jika harga akan turun. Radar ini hidup di toko yang lengkap — katalog produk, cart, dan alur checkout yang berfungsi penuh. Fitur PC Builder interaktif sedang dalam pengembangan sebagai tahap berikutnya.'
        ],
        visual: 'Mockup — Speedometer Indicator UI & Mobile Responsive Layout',
        image: relaskaCase3,
      },
      {
        number: '04 // IMPLEMENTATION',
        title: 'From Data Analytics to Live Experience',
        full: true,
        paragraphs: [
          'Sistem dibangun menggunakan framework Laravel. Desain antarmuka dirakit ulang (Reverse Engineering) untuk menyesuaikan poin pengujian kuesioner UX. Label prediksi dipisahkan dari animasi lingkaran agar responsif di smartphone, serta ditambahkan Trust Badge verifikasi untuk meningkatkan rasa percaya responden terhadap perhitungan sistem.'
        ],
        visual: 'Screenshot — Live E-Commerce RELASKA & Product Detail Page',
        image: relaskaCase4,
      }
    ],
    result: {
      number: '05 // RESULT',
      title: 'Smarter Purchases, Zero Bottlenecks',
      paragraphs: [
        'Menanamkan model data mining ke dalam web architecture berhasil menjembatani kesenjangan antara e-commerce konvensional dan konsultan harga yang cerdas. Pengguna tidak lagi berbelanja secara buta.',
        'Insight: Mengubah angka persentase prediktif menjadi aksi yang jelas ("Beli" atau "Tunda") dan menyajikannya secara mobile-first terbukti menjadi kunci utama meningkatnya rasa aman (trust) pembeli sebelum melakukan checkout hardware mahal.'
      ],
      metrics: [
        ['6 Bulan', 'Riwayat Harga Dianalisis'],
        ['Real-Time', 'Kalkulasi Regresi Linear'],
        ['Live', 'Katalog, Cart & Checkout']
      ]
    },
    next: { href: 'case-study-companion.html', label: 'Next Case Study: Herta Companion' }
  },

  companion: {
    eyebrow: 'Case Study — 03 // Desktop Experience',
    title: 'Herta Companion — Desktop App',
    meta: [
      ['Role', 'Designer & Developer'],
      ['Timeline', '2026'],
      ['Focus', 'Desktop UX, Motion Choreography'],
      ['Tools', 'C# WinForms, WebView2, HTML/CSS/JS'],
      ['Repository', 'Private — personal project']
    ],
    sections: [
      {
        number: '01 // PROBLEM',
        title: 'A Companion That Feels Alive, Not Bolted On',
        paragraphs: [
          'Widget desktop biasanya kaku: jendela utilitarian yang dibuka, dipakai, lalu dilupakan. Project ini mengejar sesuatu yang berbeda — pendamping desktop yang terasa seperti karakter: selalu hadir di sudut layar, membuka diri dengan gerakan, dan memberi akses cepat ke hal-hal kecil yang dipakai setiap hari.',
          'Tantangannya bersifat ganda: shell native Windows harus cukup ringan untuk selalu berjalan, sementara antarmukanya menuntut animasi sekelas web modern — fan-out, reveal melingkar, dan ikon yang terbang antar state.'
        ],
        visual: 'Concept — Pill, Fan-Out & Panel States',
        image: companionCase1,
      },
      {
        number: '02 // PROCESS',
        title: 'Designed in Figma, Measured in Pixels',
        reverse: true,
        paragraphs: [
          'Setiap komponen dirancang dulu di Figma, lalu diukur secara programatis — posisi, ukuran glyph, dan titik anchor per sub-state. Pratinjau dirender dari parameter kode yang sama persis dengan yang akan dibangun, disetujui, baru kemudian dirakit ke aplikasi.',
          'Koreografinya dispesifikasikan per sub-state: ikon tile yang diketuk terbang sendiri ke posisi header, panel muncul dengan circle reveal dari titik itu, dan menutup panel selalu kembali ke fan-out dulu — tidak pernah langsung menghilang. Layout dibekukan selama animasi keluar agar tidak ada morph internal yang bocor ke gerakan menyusut.'
        ],
        visual: 'Spec — Anchor Points per Sub-State',
        image: companionCase2,
      },
      {
        number: '03 // SOLUTION',
        title: 'Fan-Out Shell, Shelf, Music & Notifications',
        paragraphs: [
          'Dari pill kecil berisi nama dan status, companion membuka fan-out berisi tile: Shelf (rak file dengan 175 ekstensi terdaftar plus tab Clips untuk riwayat clipboard — item yang sedang aktif di clipboard ditandai centang persisten), Music dengan mode lirik, dan Timer dengan chibi yang menaiki ujung busur waktu.',
          'Notifikasi bersifat transient: kartu masuk dari kanan, yang terbaru paling dekat ke medallion, yang lama bergeser naik; balasan dan info hilang otomatis setelah 10 detik, sementara permintaan persetujuan menunggu keputusan.'
        ],
        visual: 'Screens — Fan-Out, Shelf & Clips, Music + Lyrics',
        image: companionCase3,
      },
      {
        number: '04 // IMPLEMENTATION',
        title: 'HTML Surfaces Inside a Native Shell',
        full: true,
        paragraphs: [
          'Shell-nya adalah aplikasi WinForms yang meng-host dua permukaan WebView2: satu untuk stage utama (fan-out dan panel) dan satu khusus notifikasi. State machine antarmuka ditulis dalam JavaScript di dalam overlay, sementara penyimpanan Shelf dijembatani ke C#.',
          'Transparansi jendela ditangani dengan kunci warna dan penguncian overflow yang ketat, agar permukaan overlay benar-benar menyatu dengan desktop — tanpa kotak latar dan tanpa scrollbar yang bocor.'
        ],
        visual: 'Architecture — WinForms Host & WebView2 Surfaces',
        image: companionCase4,
      }
    ],
    result: {
      number: '05 // RESULT',
      title: 'Integrated at v0.8, Verified State by State',
      paragraphs: [
        'Integrasi v0.8 menyatukan fan-out, Music, Lyrics, Shelf + Clips, dan Notifikasi ke dalam satu build yang lulus pemeriksaan otomatis 48/48 lewat CDP — setiap transisi state diverifikasi per anchor sub-state, bukan sekadar "kelihatan jalan".',
        'Insight: pada antarmuka beranimasi, "hampir sama" itu terlihat. Ikon yang mulai terbang dari ukuran yang salah dua piksel saja sudah terasa janggal — presisi harus diukur, bukan dikira-kira.'
      ],
      metrics: [
        ['48/48', 'Pemeriksaan CDP Lulus'],
        ['175', 'Ekstensi File di Shelf'],
        ['v0.8', 'Rilis Terintegrasi']
      ]
    },
    next: { href: 'case-study-registrasi.html', label: 'Next Case Study: Registrasi Pasien RS' }
  },

  registrasi: {
    eyebrow: 'Case Study — 03 // Health Information System',
    title: 'Aplikasi Registrasi Pasien RS',
    meta: [
      ['Role', 'Fullstack Developer — UTS SIM Coursework'],
      ['Timeline', '2026'],
      ['Focus', 'Patient Flow, Queue UX, Records'],
      ['Tools', 'CodeIgniter 4, MySQL, Bootstrap 5'],
      ['Repository', 'Private — course project']
    ],
    sections: [
      {
        number: '01 // PROBLEM',
        title: 'Registering at the Counter Is the Queue',
        paragraphs: [
          'Di alur konvensional, pasien harus datang dan antre di loket hanya untuk mendaftar — bahkan sebelum tahu jadwal dokter yang tersedia. Antrean pendaftaran dan antrean pemeriksaan menumpuk di tempat yang sama, dan pasien tidak punya cara memantau statusnya selain bertanya.',
          'Project UTS mata kuliah Sistem Informasi Manajemen ini merancang ulangnya: pendaftaran dipindah ke tangan pasien sendiri, dari rumah, sebelum mereka berangkat.'
        ],
        visual: 'Flow — Alur Lama di Loket vs Alur Online',
        image: rsCase1,
      },
      {
        number: '02 // PROCESS',
        title: 'Patient-First, Phone-First',
        reverse: true,
        paragraphs: [
          'Antarmukanya dirancang mengikuti pola patient-first: tanpa sidebar, header lengket di atas, navigasi bawah di ponsel dan navigasi pill di desktop. Semua yang penting harus terjangkau satu jempol dan terbaca sekilas.',
          'Aturan kontennya ketat: Beranda hanya menampilkan antrean yang aktif (menunggu dan terkonfirmasi) sebagai kartu besar, sementara riwayat lengkap tinggal di Antrean Saya. Pasien yang sedang menunggu tidak perlu menggali apa pun untuk tahu gilirannya.'
        ],
        visual: 'Pattern — Bottom Nav, Pill Nav, Queue Hero',
        image: rsCase2,
      },
      {
        number: '03 // SOLUTION',
        title: 'Book Online, Check In with QR',
        paragraphs: [
          'Pasien melihat jadwal dokter yang tersedia, memilih poli dan sesi, lalu booking secara online. Pada hari kunjungan, check-in di loket cukup dengan menunjukkan QR atau kode booking — admisi mengonfirmasi kehadiran dari sisinya.',
          'Setelah terkonfirmasi, kartu antrean tampil besar di Beranda dengan gradasi mencolok: nomor antrean, poli, tanggal, dan sesi — satu-satunya hal yang perlu dilihat pasien selama menunggu.'
        ],
        visual: 'Screens — Jadwal, Booking, Kartu Antrean U001',
        image: rsCase3,
      },
      {
        number: '04 // IMPLEMENTATION',
        title: 'Three Roles, One Record',
        full: true,
        paragraphs: [
          'Sistem dibangun dengan CodeIgniter 4 dan MySQL untuk tiga peran: pasien (registrasi, booking, antrean saya, profil), admisi (konfirmasi check-in, kelola jadwal dan dokter), dan dokter (pemeriksaan dan catatan rekam medis SOAP, dengan revisi yang tercatat).',
          'Nomor BPJS dijaga unik, nomor antrean diterbitkan per poli per hari, dan audit log mencatat peristiwa penting — login, registrasi, booking, check-in — agar alur akademiknya tetap bisa dipertanggungjawabkan seperti sistem sungguhan.'
        ],
        visual: 'Schema — Pasien, Jadwal, Antrean, Rekam Medis',
        image: rsCase4,
      }
    ],
    result: {
      number: '05 // RESULT',
      title: 'A Complete Patient Journey in One App',
      paragraphs: [
        'Hasilnya adalah perjalanan pasien yang utuh dalam satu aplikasi: daftar, booking, check-in QR, antrean aktif yang terpantau dari Beranda, sampai rekam medis yang dicatat dokter setelah pemeriksaan — dengan sisi admisi dan dokter yang bekerja dari data yang sama.',
        'Insight: untuk aplikasi layanan, keputusan UX terbesar seringkali adalah apa yang TIDAK ditampilkan. Beranda yang hanya berisi antrean aktif terasa jauh lebih menenangkan daripada dashboard penuh menu — pasien hanya peduli pada satu nomor: giliran mereka.'
      ],
      metrics: [
        ['3', 'Peran — Pasien, Admisi, Dokter'],
        ['QR', 'Check-In via Kode Booking'],
        ['1', 'Kartu Antrean Aktif di Beranda']
      ]
    },
    next: { href: 'case-study-alur.html', label: 'Next Case Study: ALUR — System-Flow Puzzle' }
  },

  alur: {
    eyebrow: 'Case Study — 03 // Playable Systems',
    title: 'ALUR — System-Flow Puzzle',
    meta: [
      ['Role', 'Solo Designer & Developer — SIM Course Project'],
      ['Timeline', '2026'],
      ['Focus', 'System Thinking, Puzzle Design, Learning UX'],
      ['Tools', 'React, Vite, TypeScript, SVG Board'],
      ['Playable', 'Live di GitHub Pages']
    ],
    links: [
      { label: 'Play ALUR', href: 'https://nakeshyarakaPP.github.io/alur/' }
    ],
    sections: [
      {
        number: '01 // PROBLEM',
        title: 'Systems Thinking Is Hard to See',
        paragraphs: [
          'Konsep sistem informasi — input, proses, output, validasi, routing, antrean, transformasi — mudah terdengar abstrak kalau hanya dijelaskan sebagai teks. Orang biasanya baru benar-benar paham ketika mereka menyusun alurnya sendiri lalu melihat apa yang terjadi saat alur itu salah.',
          'ALUR mengubah konsep itu menjadi puzzle yang bisa dimainkan: pemain memasang mesin, menyambungkan belt, menjalankan flow, dan harus mencapai target output persis. Token yang salah warna, tersangkut, atau tersisa bukan sekadar kesalahan visual — semuanya adalah umpan balik langsung tentang bagaimana sistem bekerja.'
        ],
        visual: 'Game — Main Menu & System-Building Puzzle',
        image: alurCase1,
      },
      {
        number: '02 // PROCESS',
        title: 'Teach by Letting the Board Speak',
        reverse: true,
        paragraphs: [
          'Versi awal game terlalu bergantung pada penjelasan teks, padahal fokus pemain ada pada papan. Karena itu pembelajaran dipindah ke papan itu sendiri: Pio memandu Level 1 langkah demi langkah, Guide Book menjelaskan perilaku mesin tanpa memberi solusi, dan level berikutnya membiarkan pemain membaca akibat dari susunannya sendiri.',
          'Aturan outputnya juga dibuat adil: target tercapai persis berarti menang, sedangkan token yang stuck atau tersisa menjadi leak yang membatasi bintang. Pemain tetap bisa menyelesaikan level, tetapi sistem yang bersih mendapat penghargaan lebih tinggi — persis seperti sistem nyata yang dinilai bukan hanya dari hasil, tetapi juga dari kebersihannya.'
        ],
        visual: 'Tutorial — Pio Guides the First System',
        image: alurCase2,
      },
      {
        number: '03 // SOLUTION',
        title: 'Real Systems, One Concept per Level',
        paragraphs: [
          'Setiap level adalah skenario sistem nyata: bakery yang menolak adonan buruk, parcel hub yang mengarahkan paket, warehouse yang menjaga kualitas, assembly plant yang menyatukan komponen, sampai airport yang mengatur arus penumpang dan bagasi. Satu level melatih satu konsep, lalu layar kemenangan menamai konsep itu.',
          'Systems Notes menjadi glosarium di dalam game: validasi, transformasi, sequence, routing, queue, dan konsep lain dijelaskan dalam bahasa sederhana lalu dihubungkan ke contoh dunia nyata. Dengan begitu, pemain tidak hanya menyelesaikan puzzle — mereka pulang membawa kosakata sistem yang bisa dikenali di dapur, kantor pos, rumah sakit, dan program.'
        ],
        visual: 'Systems Notes — Concepts Mapped to the Real World',
        image: alurCase3,
      },
      {
        number: '04 // IMPLEMENTATION',
        title: 'A Verified Puzzle Engine in the Browser',
        full: true,
        paragraphs: [
          'ALUR dibangun dengan React, Vite, dan TypeScript di atas papan SVG isometrik 2.5D. Simulasi token, routing SPLIT satu port satu warna, aturan paket, bintang dua sumbu, dan varian Expert dijaga oleh skrip verifikasi agar setiap level dan solusi alternatifnya benar-benar bisa diselesaikan.',
          'Progress tersimpan lokal di browser, sprite di-preload di balik loading screen, dan lima chapter memakai reskin visual tanpa mengubah mekanik inti. Codebase yang sama juga disiapkan untuk keluaran demo dan full, sehingga versi portfolio dan versi aplikasi penuh tidak perlu dirawat sebagai dua game terpisah.'
        ],
        visual: 'Level Select — 24 Levels Across Five Systems',
        image: alurCase4,
      }
    ],
    result: {
      number: '05 // RESULT',
      title: 'A Portfolio Piece You Can Actually Play',
      paragraphs: [
        'ALUR sudah live dan bisa dimainkan langsung di browser. Setelah tutorial Pio ditambahkan, Level 1 menjadi jauh lebih mudah dipahami; pemain baru tidak lagi harus menebak perilaku mesin dari teks, karena papan menunjukkan sendiri apa yang harus dilakukan dan apa akibatnya.',
        'Insight: sistem paling cepat dipahami ketika konsekuensinya terlihat. Token yang tersangkut, leak yang membatasi bintang, dan output yang meleset mengajarkan lebih banyak daripada satu paragraf definisi — karena pemain merasakan sendiri mengapa alur yang bersih itu penting.'
      ],
      metrics: [
        ['24', 'Level — 5 Chapter Sistem Nyata'],
        ['23', 'Konsep Sistem di Systems Notes'],
        ['Live', 'Playable di Browser']
      ]
    },
    next: { href: 'case-study-khitanan.html', label: 'Next Case Study: Walimatul Khitan Rasya' }
  },
  khitanan: {
    eyebrow: 'Case Study — 03 // Digital Invitation',
    title: 'Walimatul Khitan Rasya — Digital Invitation',
    meta: [
      ['Role', 'Designer & Developer — Built End to End'],
      ['Timeline', '2026'],
      ['Focus', 'Interactive Invitation, Mobile UX, Event Storytelling'],
      ['Tools', 'HTML, CSS, JavaScript, Bootstrap'],
      ['Repository', 'Public — Seikarsa origin project']
    ],
    sections: [
      {
        number: '01 // PROBLEM',
        title: 'A Printed Invitation Cannot Carry the Whole Event',
        paragraphs: [
          'Undangan acara keluarga sering berhenti sebagai gambar atau teks yang diteruskan dari chat ke chat. Informasi penting — waktu, lokasi, rangkaian acara, galeri, sampai tanda kasih — tercecer dan mudah terlewat.',
          'Walimatul Khitan Rasya membutuhkan satu halaman yang terasa personal sejak pertama dibuka: tamu disambut seperti menerima undangan sungguhan, lalu dipandu membuka isi acara tanpa harus mencari informasi di banyak tempat.'
        ],
        visual: 'Cover — Digital Envelope & Personal Greeting',
        image: khitananCase1,
      },
      {
        number: '02 // PROCESS',
        title: 'Opening the Invitation as an Experience',
        reverse: true,
        paragraphs: [
          'Pengalaman dimulai dari amplop digital. Tamu menekan segel, kertas undangan muncul, lalu tombol Buka Undangan membuka halaman utama dan memulai musik. Urutan kecil ini membuat undangan terasa hidup, bukan sekadar halaman informasi.',
          'Setelah terbuka, hero menampilkan nama Rasya dengan visual islami hijau-emas, foto berbingkai, dan identitas acara yang langsung terbaca di layar ponsel.'
        ],
        visual: 'Hero — Emerald, Gold & Event Identity',
        image: khitananCase2,
      },
      {
        number: '03 // SOLUTION',
        title: 'Every Guest Need in One Scroll',
        paragraphs: [
          'Seluruh kebutuhan tamu disusun dalam satu alur scroll: countdown menuju hari acara, rangkaian Prosesi Khitan dan Resepsi, tombol peta untuk lokasi, galeri foto, serta bagian tanda kasih dengan tombol salin rekening dan WhatsApp.',
          'Setiap bagian dibuat ringkas agar mudah dibaca di ponsel, karena undangan digital hampir selalu dibuka dari chat dan dibaca sambil bergerak.'
        ],
        visual: 'Sections — Countdown, Schedule, Maps & Gallery',
        image: khitananCase3,
      },
      {
        number: '04 // IMPLEMENTATION',
        title: 'The Origin of Seikarsa',
        full: true,
        paragraphs: [
          'Project ini dibangun sebagai undangan statis HTML, CSS, dan JavaScript dengan Bootstrap, audio latar, animasi scroll, countdown, dan interaksi salin rekening. Struktur ini kemudian menjadi cikal bakal Seikarsa, layanan template undangan digital yang sedang dikembangkan bersama tim.',
          'Versi showcase-nya dipoles lebih mewah: cover dan hero dibuat lebih berkelas, background halus dipasang di section lain, dan isi kertas amplop dirapikan agar tetap terbaca tanpa overlap di layar kecil.'
        ],
        visual: 'Showcase — Luxury Polish for Product Presentation',
        image: khitananCase4,
      }
    ],
    result: {
      number: '05 // RESULT',
      title: 'A Live Invitation That Became a Product Seed',
      paragraphs: [
        'Undangan ini live dan dapat dibuka langsung oleh tamu: amplop terbuka, musik berjalan, countdown tampil, peta dan WhatsApp dapat diakses, dan tombol salin rekening bekerja dari halaman yang sama.',
        'Insight: undangan digital yang baik bukan hanya memindahkan teks undangan ke web. Ia harus meniru rasa menerima undangan — dibuka, dibaca, lalu ditindaklanjuti — dalam satu pengalaman yang utuh.'
      ],
      metrics: [
        ['1', 'Halaman Undangan Utuh'],
        ['6+', 'Fitur Tamu Terintegrasi'],
        ['100%', 'Mobile-First Experience']
      ]
    },
    links: [
      { href: 'https://nakeshyarakapp.github.io/khitanan-rasya/', label: 'View Live Invitation' },
      { href: 'https://github.com/NakeshyaRakaPP/khitanan-rasya', label: 'View Source Code' }
    ],
    next: { href: 'case-study-bem.html', label: 'Next Case Study: Website BEM LP3I' }
  }

};
