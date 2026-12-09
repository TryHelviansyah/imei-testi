export const LANDING_STATS = [
  { value: "2021+", label: "Berdiri Sejak" },
  { value: "1000+", label: "Customer Dilayani" },
  { value: "100%", label: "Garansi Layanan" },
  { value: "24/7", label: "Respons Cepat" },
];

export const LANDING_PROBLEMS = [
  {
    icon: "ph-duotone ph-warning-octagon",
    title: "Sinyal Hilang",
    desc: "Sinyal perangkat tiba-tiba hilang tanpa alasan yang jelas saat digunakan.",
    tag: "Kritis",
  },
  {
    icon: "ph-duotone ph-prohibit",
    title: "No Service",
    desc: 'Status bar menunjukkan "No Service" atau "Tidak Ada Layanan" secara permanen.',
    tag: "Paling Sering",
  },
  {
    icon: "ph-duotone ph-phone-disconnect",
    title: "Tidak Bisa Telepon",
    desc: "Panggilan masuk dan keluar ditolak atau otomatis terputus oleh sistem.",
    tag: "Suara",
  },
  {
    icon: "ph-duotone ph-chat-circle-slash",
    title: "Tidak Bisa SMS",
    desc: "Gagal mengirim atau menerima pesan teks OTP dari bank atau aplikasi penting.",
    tag: "OTP Bank",
  },
  {
    icon: "ph-duotone ph-airplane-landing",
    title: "Baru Pulang Dari Luar Negeri",
    desc: "Perangkat yang dibeli di luar negeri tidak bisa menggunakan SIM Card lokal.",
    tag: "Ex-Inter",
  },
  {
    icon: "ph-duotone ph-wifi-slash",
    title: "Data Seluler Mati",
    desc: "Sinyal bar muncul tetapi koneksi internet seluler (4G/5G) tidak dapat terhubung.",
    tag: "4G / 5G",
  },
];

export const PROCESS_STEPS = [
  {
    step: "01",
    icon: "ph-duotone ph-magnifying-glass",
    title: "Cek & Diagnosa Awal",
    desc: "Cek validitas IMEI dan sampaikan kronologi perangkat Anda secara gratis tanpa komitmen.",
    badge: "Gratis 100%",
  },
  {
    step: "02",
    icon: "ph-duotone ph-cpu",
    title: "Analisa Teknis",
    desc: "Tim memverifikasi status jaringan, tipe perangkat, serta estimasi waktu dan solusi terbaik.",
    badge: "Transparan",
  },
  {
    step: "03",
    icon: "ph-duotone ph-wrench",
    title: "Penanganan Profesional",
    desc: "Proses dikerjakan oleh teknisi berpengalaman dengan panduan jelas atau pengerjaan jarak jauh.",
    badge: "Aman & Teruji",
  },
  {
    step: "04",
    icon: "ph-duotone ph-shield-check",
    title: "Sinyal Aktif & Garansi",
    desc: "Perangkat kembali terhubung ke 4G/5G operator lokal disertai perlindungan garansi layanan.",
    badge: "Bergaransi",
  },
];

export const LANDING_FEATURES = [
  {
    icon: "ph-duotone ph-calendar-check",
    title: "Sejak 2021",
    desc: "Berpengalaman menangani berbagai jenis masalah jaringan perangkat dari berbagai merek.",
    highlight: true,
  },
  {
    icon: "ph-duotone ph-users-three",
    title: "Ribuan Customer",
    desc: "Telah dipercaya oleh ribuan pengguna di seluruh Indonesia dengan tingkat kepuasan tinggi.",
  },
  {
    icon: "ph-duotone ph-chats",
    title: "Konsultasi Gratis",
    desc: "Tanyakan masalah Anda tanpa biaya. Kami analisa dan berikan solusi transparan.",
  },
  {
    icon: "ph-duotone ph-shield-check",
    title: "Dukungan Profesional",
    desc: "Tim kami terdiri dari teknisi software berpengalaman yang bekerja dengan standar tinggi.",
  },
  {
    icon: "ph-duotone ph-book-open-text",
    title: "Proses Mudah",
    desc: "Penjelasan yang transparan, tidak ada istilah teknis yang membingungkan. Semua clear.",
  },
  {
    icon: "ph-duotone ph-medal",
    title: "Garansi 100%",
    desc: "Kami memberikan jaminan uang kembali atau perbaikan ulang jika masalah tidak teratasi.",
    highlight: true,
  },
];

export const LANDING_FAQS = [
  {
    q: "Apa itu IMEI dan kenapa penting?",
    a: "IMEI (International Mobile Equipment Identity) adalah nomor identitas unik untuk setiap perangkat ponsel. Di Indonesia, regulasi mewajibkan IMEI terdaftar agar perangkat dapat mengakses jaringan seluler operator lokal.",
  },
  {
    q: "Kenapa sinyal HP saya bisa tiba-tiba hilang?",
    a: "Sinyal bisa hilang karena beberapa faktor: pembaruan sistem yang gagal, kerusakan hardware antena, masalah dari provider, atau perangkat terkena pemblokiran akses jaringan karena belum terdaftar di database regulasi lokal.",
  },
  {
    q: "Apakah semua HP luar negeri bermasalah dengan sinyal?",
    a: "Ya, mayoritas HP yang dibeli dari luar negeri (handcarry/impor) wajib didaftarkan dan dibayar pajaknya setiba di Indonesia. Jika tidak, akses jaringan (sinyal) akan diblokir dalam waktu 90 hari.",
  },
  {
    q: 'Apa arti status "No Service"?',
    a: 'No Service berarti perangkat Anda mendeteksi SIM card, namun ditolak aksesnya oleh menara BTS (jaringan seluler) setempat. Ini berbeda dengan "No SIM" yang berarti SIM card tidak terbaca sama sekali.',
  },
  {
    q: "Apakah konsultasi benar-benar gratis?",
    a: "100% Gratis. Anda dapat menghubungi admin kami, menceritakan kronologi masalah HP Anda, dan tim kami akan melakukan pengecekan awal tanpa memungut biaya sepeserpun.",
  },
];

export const STATIC_REVIEWS = [
  {
    initials: "AD",
    name: "Andi Darmawan",
    device: "iPhone 14 Pro Max",
    text: "Awalnya panik banget beli HP dari luar pas pulang sinyal hilang. Ketemu KoneksiVibe, prosesnya cepat, admin ramah dan sekarang HP lancar jaya dipakai!",
  },
  {
    initials: "SR",
    name: "Siti Rahma",
    device: "Samsung S23 Ultra",
    text: "Sudah muter-muter counter ngga ada yang bisa benerin No Service. Untung ada KoneksiVibe, dikerjain profesional dan langsung on lagi sinyalnya. Recommended!",
  },
  {
    initials: "BP",
    name: "Budi Prakoso",
    device: "iPhone 13",
    text: "Konsultasinya beneran gratis dan dijelasin detail banget penyebabnya apa. Gak asal tembak harga. Garansinya juga beneran berlaku. Top banget pelayanannya.",
  },
  {
    initials: "MA",
    name: "M. Alif",
    device: "Google Pixel 7",
    text: "Susah banget cari jasa untuk HP Pixel, akhirnya nemu KoneksiVibe. Dikerjakan online, panduan jelas, dan sekarang sinyal 5G full bar. Makasih admin!",
  },
  {
    initials: "RN",
    name: "Rina N.",
    device: "iPhone 12 Pro",
    text: "Sinyal mati total setelah update iOS. Puji syukur dibantu team KoneksiVibe secara remote, ga sampe 1 jam sinyal kembali normal. Sukses selalu!",
  },
];

export const DIAGNOSTIC_OPTIONS = {
  devices: [
    { id: "iphone", label: "iPhone (iOS)", icon: "ph-fill ph-device-mobile" },
    { id: "android", label: "Android (Samsung / Pixel / Xiaomi)", icon: "ph-fill ph-android-logo" },
    { id: "ipad_modem", label: "iPad Cellular / Modem", icon: "ph-fill ph-tablet" },
  ],
  origins: [
    { id: "ex_inter", label: "Ex-Inter / Beli Bekas Luar" },
    { id: "handcarry", label: "Baru Pulang Luar Negeri" },
    { id: "resmi", label: "Unit Resmi Indonesia" },
  ],
  symptoms: [
    {
      id: "no_service_90d",
      label: "No Service / Diblokir Operator",
      cause: "Kemungkinan besar pembatasan akses jaringan regulasi (IMEI belum terdaftar di sistem operator lokal) atau pembatasan carrier.",
      chance: "Tinggi — Sangat Umum Ditangani",
      action: "Pengecekan status IMEI & penyesuaian profil aktivasi jaringan sesuai tipe perangkat.",
      eta: "Konsultasi instan, proses fleksibel (remote / terpandu)",
    },
    {
      id: "sudden_loss",
      label: "Sinyal Hilang Tiba-tiba",
      cause: "Dapat disebabkan sinkronisasi registrasi jaringan terputus, pemblokiran bertahap, atau konflik konfigurasi carrier.",
      chance: "Tinggi — Bisa Dipulihkan",
      action: "Analisa log jaringan & pengecekan status blokir bersama teknisi.",
      eta: "Pengecekan awal < 10 menit via Admin / KoneksiBot",
    },
    {
      id: "after_update",
      label: "Hilang Setelah Update OS / Reset",
      cause: "Pembaruan OS sering me-reset konfigurasi baseband/carrier atau memicu validasi ulang jaringan pada unit non-resmi.",
      chance: "Sangat Tinggi",
      action: "Re-konfigurasi jaringan dan pemulihan akses layanan seluler secara aman.",
      eta: "Umumnya selesai dalam hitungan jam",
    },
    {
      id: "data_otp_off",
      label: "SIM Terbaca tapi Data/OTP Mati",
      cause: "Pembatasan parsial pada APN/data seluler atau registrasi IMS/SMS tidak sinkron dengan operator lokal.",
      chance: "Sangat Tinggi",
      action: "Audit konfigurasi operator dan verifikasi status layanan penuh (Voice, SMS OTP, 4G/5G).",
      eta: "Diagnosa cepat & panduan langsung",
    },
  ],
};
