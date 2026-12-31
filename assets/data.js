/* Data contoh (mock) untuk wireframe. Semua nama & angka fiktif. */
(function (g) {
  'use strict';
  const DAY = 864e5;
  const ago = (d, h = 0) => new Date(Date.now() - d * DAY - h * 36e5).toISOString();
  const photos = (n, caps) =>
    Array.from({ length: n }, (_, i) => ({ cap: (caps && caps[i]) || 'Dokumentasi ' + (i + 1), cover: i === 0, hidden: false }));

  function base(o) {
    return Object.assign({
      start: '08:00', end: '11:00', pj: '', scope: 'rayon', areas: [], areaCities: '',
      locType: 'luring', locName: '', address: '', city: '', prov: 'Jawa Timur', link: '',
      bg: '', desc: '', results: '', obstacles: '', followUp: '',
      total: 0, pc: {}, breakdown: [], attendance: false, pic: { name: '', pos: '', contact: '' },
      photos: [], video: '', involved: [], approvals: [], versions: [], version: 1,
      pub: { request: true, summary: '', hideBreakdown: false, hideAddress: false, slug: '' },
      step: 0, chain: null, status: 'draft', createdAt: ago(10),
    }, o);
  }

  function makeSeed() {
    const units = [
      { id: 'P', name: 'Pusat', level: 'Pusat', parent: null, prov: '—', city: '—', status: 'Aktif', pelapor: 'Nur Hidayah', approver: null },
      { id: 'W1', name: 'Wilayah Jawa Timur', level: 'Wilayah', parent: 'P', prov: 'Jawa Timur', city: '—', status: 'Aktif', pelapor: 'Hasan Basri', approver: 'Mahfudz Ridwan' },
      { id: 'W2', name: 'Wilayah Jawa Barat', level: 'Wilayah', parent: 'P', prov: 'Jawa Barat', city: '—', status: 'Aktif', pelapor: 'Dedi Kurnia', approver: 'Asep Saepudin' },
      { id: 'C1', name: 'Cabang Pasuruan', level: 'Cabang', parent: 'W1', prov: 'Jawa Timur', city: 'Kab. Pasuruan', status: 'Aktif', pelapor: 'M. Rizal', approver: 'Zainal Abidin' },
      { id: 'C2', name: 'Cabang Probolinggo', level: 'Cabang', parent: 'W1', prov: 'Jawa Timur', city: 'Kab. Probolinggo', status: 'Aktif', pelapor: 'Lutfi Hakim', approver: 'Syamsul Arifin' },
      { id: 'C3', name: 'Cabang Bandung', level: 'Cabang', parent: 'W2', prov: 'Jawa Barat', city: 'Kab. Bandung', status: 'Aktif', pelapor: 'Yayan Sopyan', approver: 'Ujang Rahmat' },
      { id: 'R1', name: 'Ranting Kraton', level: 'Ranting', parent: 'C1', prov: 'Jawa Timur', city: 'Kab. Pasuruan', status: 'Aktif', pelapor: 'Siti Aminah', approver: "Imam Syafi'i" },
      { id: 'R2', name: 'Ranting Bangil', level: 'Ranting', parent: 'C1', prov: 'Jawa Timur', city: 'Kab. Pasuruan', status: 'Aktif', pelapor: 'Rofiq Ali', approver: 'Khoirul Anam' },
      { id: 'R3', name: 'Ranting Kraksaan', level: 'Ranting', parent: 'C2', prov: 'Jawa Timur', city: 'Kab. Probolinggo', status: 'Aktif', pelapor: 'Ainun Jariyah', approver: 'Badrus Sholeh' },
      { id: 'Y1', name: 'Rayon Kalirejo', level: 'Rayon', parent: 'R1', prov: 'Jawa Timur', city: 'Kab. Pasuruan', status: 'Aktif', pelapor: 'Ahmad Fauzi', approver: 'Abdul Karim' },
      { id: 'Y2', name: 'Rayon Ngempit', level: 'Rayon', parent: 'R1', prov: 'Jawa Timur', city: 'Kab. Pasuruan', status: 'Aktif', pelapor: 'Mustofa', approver: 'Hamdan' },
      { id: 'Y3', name: 'Rayon Kalianyar', level: 'Rayon', parent: 'R2', prov: 'Jawa Timur', city: 'Kab. Pasuruan', status: 'Aktif', pelapor: 'Faizah', approver: 'Nasrullah' },
      // contoh unit tanpa approver yang berlaku, dan unit nonaktif
      { id: 'R4', name: 'Ranting Gempol', level: 'Ranting', parent: 'C1', prov: 'Jawa Timur', city: 'Kab. Pasuruan', status: 'Aktif', pelapor: 'Wahyudi Santoso', approver: null },
      { id: 'Y4', name: 'Rayon Tambakan', level: 'Rayon', parent: 'R2', prov: 'Jawa Timur', city: 'Kab. Pasuruan', status: 'Nonaktif', pelapor: null, approver: null },
    ];
    const U = id => units.find(u => u.id === id);
    const chainOf = id => { const a = []; let u = id; while (u) { a.push(u); u = U(u).parent; } return a; };
    const T = { Rayon: 'Ketua Rayon', Ranting: 'Ketua Ranting', Cabang: 'Ketua Cabang', Wilayah: 'Ketua Wilayah' };
    const ap = (seq, unit, decision, notes, at) => ({
      seq, unit, decision, notes, at,
      user: unit === 'P' ? 'Ali Murtadho' : U(unit).approver,
      role: unit === 'P' ? 'Ketua Umum' : T[U(unit).level],
    });

    const reports = [
      base({
        id: 'r1', no: 'LPR/2026/12/0041', title: 'Pengajian Rutin Bulanan Alumni Rayon Kalirejo', cat: 'k1',
        date: '2026-12-20', start: '19:30', end: '21:30', orgUnit: 'Y1', reporter: 'Ahmad Fauzi', pj: 'Abdul Karim', scope: 'rayon',
        locName: 'Musholla Al-Hikmah', address: 'Dusun Krajan RT 02', city: 'Kab. Pasuruan',
        bg: 'Menjaga silaturahmi dan kajian rutin alumni di tingkat desa.',
        desc: 'Pembacaan tahlil, kajian kitab, dan musyawarah singkat program bulan depan.',
        results: 'Jadwal pengajian Januari disepakati dan kas sosial rayon dibentuk.',
        obstacles: 'Hujan deras membuat sebagian peserta terlambat.', followUp: 'Pengajian berikutnya 17 Januari 2027.',
        total: 45, pc: { Alumni: 38, Pengurus: 5, Undangan: 2 },
        pic: { name: 'Ahmad Fauzi', pos: 'Sekretaris Rayon', contact: '0812-xxxx-1101' },
        photos: photos(4, ['Suasana kajian', 'Peserta putra', 'Musyawarah program', 'Foto bersama']),
        status: 'menunggu', step: 1, submittedAt: ago(2, 3), waitingSince: ago(2, 1),
        approvals: [ap(0, 'Y1', 'setujui', 'Laporan lengkap, diteruskan ke Ranting.', ago(2, 1))],
        versions: [{ v: 1, by: 'Ahmad Fauzi', summary: 'Pengiriman awal', at: ago(2, 3) }],
      }),
      base({
        id: 'r2', no: 'LPR/2026/12/0037', title: 'Halal Bihalal & Reuni Alumni Ranting Kraton', cat: 'k2',
        date: '2026-12-14', start: '08:00', end: '12:00', orgUnit: 'R1', reporter: 'Siti Aminah', pj: "Imam Syafi'i", scope: 'ranting',
        locName: 'Aula Balai Desa Kraton', address: 'Jl. Raya Kraton No. 5', city: 'Kab. Pasuruan',
        bg: 'Mempererat hubungan alumni lintas angkatan di Kecamatan Kraton.',
        desc: 'Sambutan, mauidhoh hasanah, ramah tamah, dan pendataan ulang alumni.',
        results: '120 alumni hadir dan 34 data alumni baru tercatat.',
        total: 120, pc: { Alumni: 100, Pengurus: 12, Keluarga: 20 },
        pic: { name: 'Siti Aminah', pos: 'Sekretaris Ranting', contact: '0813-xxxx-2202' },
        photos: photos(2, ['Sambutan ketua', 'Peserta']),
        status: 'revisi', step: 1, submittedAt: ago(6), revisionStep: 1, revisionMode: 'same',
        revisionBy: 'Ketua Cabang — Zainal Abidin',
        revisionNotes: 'Foto dokumentasi kurang jelas. Jumlah peserta per kategori (132) melebihi total peserta (120). Mohon diperbaiki.',
        approvals: [
          ap(0, 'R1', 'setujui', 'Sesuai, diteruskan.', ago(5)),
          ap(1, 'C1', 'revisi', 'Foto dokumentasi kurang jelas. Jumlah peserta per kategori (132) melebihi total peserta (120). Mohon diperbaiki.', ago(1, 4)),
        ],
        versions: [{ v: 1, by: 'Siti Aminah', summary: 'Pengiriman awal', at: ago(6) }],
      }),
      base({
        id: 'r3', no: 'LPR/2026/12/0044', title: 'Bakti Sosial Alumni Cabang Pasuruan', cat: 'k3',
        date: '2026-12-22', orgUnit: 'C1', reporter: 'M. Rizal', pj: 'Zainal Abidin', scope: 'cabang',
        locName: 'Lapangan Desa Kalianyar', address: 'Kec. Bangil', city: 'Kab. Pasuruan',
        bg: 'Kepedulian alumni kepada warga terdampak banjir.',
        desc: 'Pembagian 300 paket sembako, layanan cek kesehatan gratis, dan kerja bakti.',
        results: '300 paket tersalurkan dan 85 warga mendapat layanan cek kesehatan.',
        total: 150, pc: { Alumni: 110, Pengurus: 25, Undangan: 15 },
        pic: { name: 'M. Rizal', pos: 'Sekretaris Cabang', contact: '0814-xxxx-3303' },
        photos: photos(6, ['Pembagian sembako', 'Cek kesehatan', 'Kerja bakti', 'Relawan', 'Penerima manfaat', 'Foto bersama']),
        involved: [
          { unit: 'R1', type: 'pendukung', contrib: 'Konsumsi & tenaga relawan (25 orang)', pic: 'Siti Aminah', confirmed: true, note: '' },
          { unit: 'R2', type: 'tuan_rumah', contrib: 'Tempat & koordinasi dengan pemerintah desa', pic: 'Rofiq Ali', confirmed: null, note: '' },
        ],
        status: 'konfirmasi', submittedAt: ago(1, 2), waitingSince: ago(1, 2),
        versions: [{ v: 1, by: 'M. Rizal', summary: 'Pengiriman awal', at: ago(1, 2) }],
      }),
      base({
        id: 'r4', no: 'LPR/2026/12/0035', title: 'Silaturahmi Alumni se-Jawa Timur', cat: 'k2',
        date: '2026-12-13', start: '08:00', end: '15:00', orgUnit: 'W1', reporter: 'Hasan Basri', pj: 'Mahfudz Ridwan', scope: 'wilayah',
        locName: 'Gedung Serbaguna Pasuruan', address: 'Jl. Pahlawan 12', city: 'Kota Pasuruan', areaCities: 'Kab. Pasuruan, Kab. Probolinggo, Kota Surabaya',
        bg: 'Konsolidasi alumni antar-cabang di Jawa Timur.',
        desc: 'Temu kangen, seminar ekonomi umat, dan pembentukan forum usaha alumni.',
        results: 'Forum Usaha Alumni Jatim terbentuk dan 3 program kerja disepakati.',
        total: 245, pc: { Alumni: 200, Pengurus: 30, Narasumber: 3, Undangan: 12 },
        breakdown: [
          { prov: 'Jawa Timur', city: 'Kab. Pasuruan', count: 120 },
          { prov: 'Jawa Timur', city: 'Kab. Probolinggo', count: 85 },
          { prov: 'Jawa Timur', city: 'Kota Surabaya', count: 40 },
        ],
        pic: { name: 'Hasan Basri', pos: 'Sekretaris Wilayah', contact: '0815-xxxx-4404' },
        photos: photos(8),
        involved: [
          { unit: 'C1', type: 'bersama', contrib: 'Panitia & tempat', pic: 'M. Rizal', confirmed: true, note: '' },
          { unit: 'C2', type: 'pendukung', contrib: 'Peserta & transportasi', pic: 'Lutfi Hakim', confirmed: true, note: '' },
        ],
        status: 'menunggu', step: 1, submittedAt: ago(7), waitingSince: ago(6, 2),
        approvals: [ap(0, 'W1', 'setujui', 'Lengkap, teruskan ke Pusat.', ago(6, 2))],
        versions: [{ v: 1, by: 'Hasan Basri', summary: 'Pengiriman awal', at: ago(7) }],
      }),
      base({
        id: 'r5', no: 'LPR/2026/12/0046', title: 'Rapat Kerja Nasional Alumni Sunsal 2026', cat: 'k5',
        date: '2026-12-24', start: '09:00', end: '16:00', orgUnit: 'P', reporter: 'Umar Faruq', pj: 'Ali Murtadho', scope: 'nasional',
        areas: ['Jawa Timur', 'Jawa Barat', 'Jawa Tengah', 'DKI Jakarta', 'Kalimantan Selatan'],
        locType: 'hybrid', locName: 'Aula Utama Yayasan', address: 'Kompleks Yayasan', city: 'Kab. Pasuruan', link: 'Zoom untuk wilayah luar Jawa',
        bg: 'Evaluasi program 2026 dan penyusunan program kerja 2027.',
        desc: 'Laporan pengurus pusat, sidang komisi, dan pleno penetapan program.',
        results: 'Program kerja 2027 ditetapkan dan sistem pelaporan kegiatan online disepakati.',
        total: 180, pc: { Pengurus: 160, Undangan: 15, Narasumber: 5 },
        breakdown: [
          { prov: 'Jawa Timur', city: '', count: 90 }, { prov: 'Jawa Barat', city: '', count: 30 },
          { prov: 'Jawa Tengah', city: '', count: 25 }, { prov: 'DKI Jakarta', city: '', count: 20 },
          { prov: 'Kalimantan Selatan', city: '', count: 15 },
        ],
        pic: { name: 'Umar Faruq', pos: 'Sekretaris Jenderal', contact: '0816-xxxx-5505' },
        photos: photos(5),
        status: 'menunggu', step: 0, submittedAt: ago(1, 5), waitingSince: ago(1, 5),
        versions: [{ v: 1, by: 'Umar Faruq', summary: 'Pengiriman awal', at: ago(1, 5) }],
      }),
      base({
        id: 'r6', no: 'LPR/2026/11/0033', title: 'Khotmil Quran Alumni Rayon Kalianyar', cat: 'k1',
        date: '2026-11-28', orgUnit: 'Y3', reporter: 'Faizah', pj: 'Nasrullah', scope: 'rayon',
        locName: 'Masjid Baitur Rahman', city: 'Kab. Pasuruan',
        desc: 'Khotmil Quran dan doa bersama.', results: 'Khatam 3 kali.', total: 60, pc: { Alumni: 60 },
        photos: photos(2), status: 'ditolak', step: 1, submittedAt: ago(30),
        rejectReason: 'Kegiatan ini sudah dilaporkan oleh Ranting Bangil sebagai penyelenggara utama (LPR/2026/11/0031), dan Rayon Kalianyar tercatat sebagai pendukung. Satu kegiatan tidak boleh dilaporkan ganda.',
        approvals: [
          ap(0, 'Y3', 'setujui', 'Lanjut.', ago(29)),
          ap(1, 'R2', 'tolak', 'Kegiatan ini sudah dilaporkan oleh Ranting Bangil sebagai penyelenggara utama (LPR/2026/11/0031), dan Rayon Kalianyar tercatat sebagai pendukung. Satu kegiatan tidak boleh dilaporkan ganda.', ago(28)),
        ],
        versions: [{ v: 1, by: 'Faizah', summary: 'Pengiriman awal', at: ago(30) }],
      }),
      base({
        id: 'r7', no: 'LPR/2026/12/0029', title: 'Seminar Pendidikan Karakter Cabang Probolinggo', cat: 'k4',
        date: '2026-12-06', orgUnit: 'C2', reporter: 'Lutfi Hakim', pj: 'Syamsul Arifin', scope: 'cabang',
        locName: 'Gedung PGRI Kraksaan', city: 'Kab. Probolinggo',
        desc: 'Seminar untuk guru dan wali santri alumni.', results: '210 peserta, modul pendidikan karakter dibagikan.',
        total: 210, pc: { Alumni: 150, Undangan: 57, Narasumber: 3 }, photos: photos(5),
        involved: [{ unit: 'R3', type: 'tuan_rumah', contrib: 'Tempat & konsumsi', pic: 'Ainun Jariyah', confirmed: true, note: '' }],
        pub: { request: true, summary: 'Seminar pendidikan karakter bagi guru dan wali santri alumni di Kraksaan.', hideBreakdown: false, hideAddress: false, slug: '' },
        status: 'siap', step: 2, submittedAt: ago(20), approvedAt: ago(1),
        approvals: [ap(0, 'C2', 'setujui', 'Baik.', ago(19)), ap(1, 'W1', 'setujui', 'Lengkap.', ago(15)), ap(2, 'P', 'setujui', 'Disetujui. Layak dipublikasikan.', ago(1))],
        versions: [{ v: 1, by: 'Lutfi Hakim', summary: 'Pengiriman awal', at: ago(20) }],
      }),
      base({
        id: 'r8', no: 'LPR/2026/10/0012', title: 'Temu Alumni Nasional 2026', cat: 'k2',
        date: '2026-10-18', start: '07:00', end: '17:00', orgUnit: 'P', reporter: 'Nur Hidayah', pj: 'Ali Murtadho', scope: 'nasional',
        areas: ['Jawa Timur', 'Jawa Barat', 'Jawa Tengah', 'DKI Jakarta', 'Bali', 'Kalimantan Selatan', 'Sulawesi Selatan'],
        locName: 'Lapangan Utama Yayasan', address: 'Kompleks Yayasan', city: 'Kab. Pasuruan',
        desc: 'Upacara pembukaan, pengajian akbar, bazar UMKM alumni, dan pameran karya.',
        results: '3.200 alumni hadir dari 7 provinsi dan 60 UMKM alumni ikut bazar.',
        total: 3200, pc: { Alumni: 2800, Keluarga: 300, Pengurus: 80, Undangan: 20 },
        breakdown: [{ prov: 'Jawa Timur', city: '', count: 2100 }, { prov: 'Jawa Tengah', city: '', count: 400 }, { prov: 'Jawa Barat', city: '', count: 300 }, { prov: 'DKI Jakarta', city: '', count: 200 }, { prov: 'Bali', city: '', count: 60 }, { prov: 'Kalimantan Selatan', city: '', count: 90 }, { prov: 'Sulawesi Selatan', city: '', count: 50 }],
        photos: photos(10, ['Pembukaan', 'Pengajian akbar', 'Bazar UMKM', 'Pameran', 'Peserta', 'Panitia', 'Tamu undangan', 'Dokumentasi drone', 'Sesi foto', 'Penutupan']),
        involved: [{ unit: 'W1', type: 'pendukung', contrib: 'Panitia lokal', pic: 'Hasan Basri', confirmed: true, note: '' }],
        pub: { request: true, summary: 'Ribuan alumni dari tujuh provinsi berkumpul dalam Temu Alumni Nasional 2026.', hideBreakdown: false, hideAddress: false, slug: 'temu-alumni-nasional-2026' },
        status: 'publik', step: 0, submittedAt: ago(70), approvedAt: ago(66), publishedAt: ago(65),
        approvals: [ap(0, 'P', 'setujui', 'Disetujui.', ago(66))],
        versions: [{ v: 1, by: 'Nur Hidayah', summary: 'Pengiriman awal', at: ago(70) }],
      }),
      base({
        id: 'r9', no: 'LPR/2026/11/0024', title: 'Santunan Anak Yatim Ranting Kraton', cat: 'k3',
        date: '2026-11-15', orgUnit: 'R1', reporter: 'Siti Aminah', scope: 'ranting', locName: 'Masjid Jami Kraton', city: 'Kab. Pasuruan',
        desc: 'Santunan untuk 75 anak yatim.', results: '75 anak menerima santunan dan perlengkapan sekolah.',
        total: 140, pc: { Alumni: 60, Undangan: 80 }, photos: photos(4),
        pub: { request: true, summary: 'Alumni Ranting Kraton menyantuni 75 anak yatim.', hideBreakdown: false, hideAddress: true, slug: 'santunan-yatim-kraton' },
        status: 'publik', step: 3, submittedAt: ago(44), approvedAt: ago(36), publishedAt: ago(35),
        approvals: [ap(0, 'R1', 'setujui', 'OK', ago(43)), ap(1, 'C1', 'setujui', 'OK', ago(41)), ap(2, 'W1', 'setujui', 'OK', ago(39)), ap(3, 'P', 'setujui', 'Disetujui', ago(36))],
        versions: [{ v: 1, by: 'Siti Aminah', summary: 'Pengiriman awal', at: ago(44) }],
      }),
      base({
        id: 'r10', no: 'LPR/2026/12/0048', title: 'Kerja Bakti Masjid Alumni Rayon Kalirejo', cat: 'k3',
        date: '2026-12-27', orgUnit: 'Y1', reporter: 'Ahmad Fauzi', scope: 'rayon', locName: 'Masjid Kalirejo', city: 'Kab. Pasuruan',
        desc: 'Membersihkan masjid dan mengecat pagar.', total: 30, pc: { Alumni: 30 }, photos: photos(1), status: 'draft', version: 0,
      }),
      base({
        id: 'r11', no: 'LPR/2025/08/0007', title: 'Pelatihan Kewirausahaan Alumni Cabang Bandung', cat: 'k4',
        date: '2025-08-10', orgUnit: 'C3', reporter: 'Yayan Sopyan', scope: 'cabang', prov: 'Jawa Barat', locName: 'Balai Latihan Kerja', city: 'Kab. Bandung',
        desc: 'Pelatihan UMKM digital.', results: '40 alumni dilatih.', total: 40, pc: { Alumni: 40 }, photos: photos(3),
        pub: { request: true, summary: 'Pelatihan UMKM digital untuk alumni di Bandung.', hideBreakdown: false, hideAddress: false, slug: 'pelatihan-wirausaha-bandung' },
        status: 'arsip', step: 2, submittedAt: ago(500), approvedAt: ago(490), publishedAt: ago(489),
        approvals: [ap(0, 'C3', 'setujui', 'OK', ago(498)), ap(1, 'W2', 'setujui', 'OK', ago(495)), ap(2, 'P', 'setujui', 'OK', ago(490))],
        versions: [{ v: 1, by: 'Yayan Sopyan', summary: 'Pengiriman awal', at: ago(500) }],
      }),
      base({
        id: 'r12', no: 'LPR/2026/11/0031', title: 'Khotmil Quran & Doa Bersama Alumni Ranting Bangil', cat: 'k1',
        date: '2026-11-28', orgUnit: 'R2', reporter: 'Rofiq Ali', scope: 'ranting', locName: 'Masjid Baitur Rahman', city: 'Kab. Pasuruan',
        desc: 'Khotmil Quran dan doa bersama untuk keselamatan bangsa.', results: 'Khatam 3 kali, 90 alumni hadir.',
        total: 90, pc: { Alumni: 85, Pengurus: 5 }, photos: photos(4),
        involved: [{ unit: 'Y3', type: 'pendukung', contrib: 'Peserta & konsumsi', pic: 'Faizah', confirmed: true, note: '' }],
        pub: { request: true, summary: 'Ranting Bangil bersama Rayon Kalianyar menggelar khotmil Quran.', hideBreakdown: false, hideAddress: false, slug: 'khotmil-quran-bangil' },
        status: 'publik', step: 3, submittedAt: ago(31), approvedAt: ago(24), publishedAt: ago(23),
        approvals: [ap(0, 'R2', 'setujui', 'OK', ago(30)), ap(1, 'C1', 'setujui', 'OK', ago(28)), ap(2, 'W1', 'setujui', 'OK', ago(26)), ap(3, 'P', 'setujui', 'Disetujui', ago(24))],
        versions: [{ v: 1, by: 'Rofiq Ali', summary: 'Pengiriman awal', at: ago(31) }],
      }),
      base({
        id: 'r14', no: 'LPR/2026/12/0049', title: 'Santunan Dhuafa Alumni Ranting Gempol', cat: 'k3',
        date: '2026-12-26', orgUnit: 'R4', reporter: 'Wahyudi Santoso', pj: 'Wahyudi Santoso', scope: 'ranting', locName: 'Masjid Gempol', city: 'Kab. Pasuruan',
        desc: 'Penyaluran santunan untuk 40 warga dhuafa.', results: '40 paket tersalurkan.', total: 55, pc: { Alumni: 45, Pengurus: 10 }, photos: photos(3),
        status: 'menunggu', step: 1, submittedAt: ago(0, 20), waitingSince: ago(0, 20),
        approvals: [{ seq: 0, unit: 'R4', user: 'Sistem', role: 'otomatis', decision: 'lewati', notes: 'Belum ada approver yang berlaku.', at: ago(0, 20) }],
        versions: [{ v: 1, by: 'Wahyudi Santoso', summary: 'Pengiriman awal', at: ago(0, 20) }],
      }),
    ];
    reports.forEach(r => {
      if (r.status !== 'draft') r.chain = chainOf(r.orgUnit);
      if (r.submittedAt) r.createdAt = new Date(new Date(r.submittedAt) - DAY).toISOString();
    });
    // contoh data yang sudah di-soft delete
    reports.push(base({
      id: 'r13', no: 'LPR/2026/12/0042', title: 'Pengajian Rutin Bulanan Alumni Rayon Kalirejo (input ganda)', cat: 'k1',
      date: '2026-12-20', orgUnit: 'Y1', reporter: 'Ahmad Fauzi', scope: 'rayon', locName: 'Musholla Al-Hikmah', city: 'Kab. Pasuruan',
      total: 45, photos: photos(1), status: 'draft', version: 0, createdAt: ago(3), deletedAt: ago(2, 5), deletedBy: 'Ahmad Fauzi', deleteNote: 'Terinput dua kali',
    }));

    // Audit trail awal, dibangkitkan dari riwayat data contoh
    const audit = [];
    reports.forEach(r => {
      audit.push({ id: 'a' + audit.length, report: r.id, actor: r.reporter, role: 'Pelapor Unit', action: 'Buat draft', detail: '', at: r.createdAt, ip: '10.0.0.21' });
      r.versions.forEach(v => audit.push({ id: 'a' + audit.length, report: r.id, actor: v.by, role: 'Pelapor Unit', action: 'Kirim laporan', detail: 'v' + v.v + ': ' + v.summary, at: v.at, ip: '10.0.0.21' }));
      r.approvals.forEach(a => audit.push({ id: 'a' + audit.length, report: r.id, actor: a.user, role: a.role, action: 'Keputusan: ' + ({ setujui: 'Setujui', revisi: 'Minta revisi', tolak: 'Tolak', lewati: 'Dilewati' })[a.decision], detail: a.notes, at: a.at, ip: '10.0.0.35' }));
      if (r.publishedAt) audit.push({ id: 'a' + audit.length, report: r.id, actor: 'Fajar Shodiq', role: 'Admin Publikasi', action: 'Publikasikan', detail: '', at: r.publishedAt, ip: '10.0.0.40' });
      if (r.status === 'arsip') audit.push({ id: 'a' + audit.length, report: r.id, actor: 'Rina Marlina', role: 'Admin Pusat', action: 'Arsipkan', detail: '', at: ago(100), ip: '10.0.0.11' });
    });
    audit.sort((a, b) => b.at.localeCompare(a.at));

    const notifs = [
      { target: 'approver:R1', text: 'Laporan baru menunggu persetujuan Anda: Pengajian Rutin Bulanan Alumni Rayon Kalirejo', link: '#/laporan/r1', at: ago(2, 1) },
      { target: 'approver:R1', text: 'Pengingat: laporan "Pengajian Rutin Bulanan…" sudah menunggu lebih dari 48 jam.', link: '#/laporan/r1', at: ago(0, 1) },
      { target: 'pelapor:Y1', text: 'Laporan "Pengajian Rutin Bulanan…" disetujui Ketua Rayon dan diteruskan ke Ranting Kraton.', link: '#/laporan/r1', at: ago(2, 1) },
      { target: 'pelapor:R1', text: 'Perlu revisi: "Halal Bihalal & Reuni…" (catatan dari Ketua Cabang).', link: '#/laporan/r2', at: ago(1, 4) },
      { target: 'pelapor:R2', text: 'Cabang Pasuruan mencatat unit Anda sebagai tuan rumah pada "Bakti Sosial Alumni Cabang Pasuruan". Mohon konfirmasi.', link: '#/konfirmasi', at: ago(1, 2) },
      { target: 'pelapor:C1', text: 'Laporan "Bakti Sosial…" menunggu konfirmasi 1 unit pendukung.', link: '#/laporan/r3', at: ago(1, 2) },
      { target: 'pusat', text: 'Laporan baru menunggu persetujuan: Silaturahmi Alumni se-Jawa Timur', link: '#/laporan/r4', at: ago(6, 2) },
      { target: 'pusat', text: 'Laporan baru menunggu persetujuan: Rapat Kerja Nasional Alumni Sunsal 2026', link: '#/laporan/r5', at: ago(1, 5) },
      { target: 'publikasi:C2', text: 'Laporan siap dipublikasikan: Seminar Pendidikan Karakter Cabang Probolinggo', link: '#/laporan/r7', at: ago(1) },
      { target: 'pelapor:Y3', text: 'Laporan "Khotmil Quran Alumni Rayon Kalianyar" ditolak oleh Ketua Ranting Bangil.', link: '#/laporan/r6', at: ago(28) },
      { target: 'pelapor:C2', text: 'Laporan "Seminar Pendidikan Karakter…" disetujui final oleh Pusat.', link: '#/laporan/r7', at: ago(1) },
    ].map((n, i) => Object.assign({ id: 'n' + i, read: false }, n));

    /* ---------- acara, alumni, undangan ---------- */
    const P2 = n => String(n).padStart(2, '0');
    const local = d => d.getFullYear() + '-' + P2(d.getMonth() + 1) + '-' + P2(d.getDate()) + 'T' + P2(d.getHours()) + ':' + P2(d.getMinutes());
    const at = (days, hm) => local(new Date(Date.now() + days * DAY)).slice(0, 11) + hm;
    const hours = h => { const d = new Date(Date.now() + h * 36e5); d.setMinutes(0, 0, 0); return local(d); };
    const alumni = [
      ['Arif Rahmatullah', 2008, 'L', 'Jawa Timur', 'Kab. Pasuruan'], ['Nurul Fadhilah', 2010, 'P', 'Jawa Timur', 'Kab. Pasuruan'],
      ['Bagus Setiawan', 2010, 'L', 'Jawa Timur', 'Kab. Pasuruan'], ['Dewi Masruroh', 2012, 'P', 'Jawa Timur', 'Kota Pasuruan'],
      ['Eko Wahyudi', 2012, 'L', 'Jawa Timur', 'Kab. Pasuruan'], ['Fitri Handayani', 2015, 'P', 'Jawa Timur', 'Kab. Pasuruan'],
      ['Ghofur Maulana', 2005, 'L', 'Jawa Timur', 'Kab. Probolinggo'], ['Hanik Mufidah', 2015, 'P', 'Jawa Timur', 'Kab. Probolinggo'],
      ['Ilham Nugroho', 2008, 'L', 'Jawa Timur', 'Kab. Probolinggo'], ['Jamilah Azizah', 2018, 'P', 'Jawa Timur', 'Kota Surabaya'],
      ['Kholilur Rozi', 2018, 'L', 'Jawa Timur', 'Kota Surabaya'], ['Lina Marfuah', 2005, 'P', 'Jawa Timur', 'Kota Surabaya'],
      ['Miftah Farid', 2010, 'L', 'Jawa Timur', 'Kab. Pasuruan'], ['Novi Khoiriyah', 2020, 'P', 'Jawa Timur', 'Kab. Pasuruan'],
      ['Oki Prasetyo', 2020, 'L', 'Jawa Timur', 'Kota Pasuruan'], ['Qomariyah', 2008, 'P', 'Jawa Timur', 'Kab. Probolinggo'],
      ['Rahmat Hidayat', 2012, 'L', 'Jawa Barat', 'Kab. Bandung'], ['Silvi Nuraini', 2015, 'P', 'Jawa Barat', 'Kota Bandung'],
      ['Tono Suhartono', 2005, 'L', 'Jawa Barat', 'Kab. Bandung'], ['Ulfa Zahrotun', 2018, 'P', 'Jawa Tengah', 'Kota Semarang'],
      ['Vicky Ardiansyah', 2020, 'L', 'DKI Jakarta', 'Jakarta Selatan'], ['Wardah Salsabila', 2010, 'P', 'DKI Jakarta', 'Jakarta Timur'],
      ['Yusron Habibi', 2012, 'L', 'Bali', 'Kota Denpasar'], ['Zulfa Karimah', 2015, 'P', 'Kalimantan Selatan', 'Kota Banjarmasin'],
      ['Anisa Rohmah', 2021, 'P', 'Jawa Timur', 'Kab. Pasuruan', 'menunggu'], ['Bahrudin Yusuf', 2016, 'L', 'Jawa Timur', 'Kab. Probolinggo', 'ditolak'],
    ].map(([name, year, sex, prov, city, verif], i) => {
      const username = name.toLowerCase().replace(/ /g, '.');
      return { id: 'a' + (i + 1), name, year, sex, prov, city, username, email: username + '@contoh.test', phone: '08120000' + String(i + 1).padStart(4, '0'), verif: verif || 'disetujui', regNo: 'REG-2026-' + String(i + 1).padStart(4, '0'), rejectReason: verif === 'ditolak' ? 'Foto ijazah buram dan tahun lulus tidak terbaca.' : '' };
    });

    const events = [
      { id: 'e1', orgUnit: 'C1', cat: 'k2', title: 'Temu Alumni Cabang Pasuruan', desc: 'Silaturahmi, mauidhoh hasanah, dan pendataan alumni lintas angkatan.', start: hours(-1), end: hours(5), rsvp: hours(-3), loc: 'Aula Balai Desa Kraton, Kab. Pasuruan', status: 'dibuka' },
      { id: 'e2', orgUnit: 'W1', cat: 'k4', title: 'Seminar Ekonomi Umat Jawa Timur', desc: 'Seminar dan jejaring usaha alumni.', start: at(12, '08:00'), end: at(12, '14:00'), rsvp: at(9, '21:00'), loc: 'Gedung Serbaguna Pasuruan', status: 'dibuka' },
      { id: 'e6', orgUnit: 'R1', cat: 'k5', title: 'Musyawarah Alumni Ranting Kraton', desc: 'Penyusunan program kerja ranting.', start: at(2, '19:30'), end: at(2, '22:00'), rsvp: at(-1, '21:00'), loc: 'Musholla Al-Hikmah, Kraton', status: 'dibuka' },
      { id: 'e4', orgUnit: 'P', cat: 'k2', title: 'Temu Alumni Nasional 2027', desc: '', start: at(120, '07:00'), end: at(120, '17:00'), rsvp: at(100, '21:00'), loc: 'Lapangan Utama Yayasan', status: 'draft' },
      { id: 'e3', orgUnit: 'C2', cat: 'k1', title: 'Pengajian Akbar Alumni Probolinggo', desc: 'Pengajian akbar dan doa bersama.', start: at(-14, '08:00'), end: at(-14, '11:30'), rsvp: at(-16, '21:00'), loc: 'Masjid Agung Kraksaan', status: 'selesai' },
      { id: 'e5', orgUnit: 'C3', cat: 'k4', title: 'Pelatihan Pemasaran Digital Alumni Bandung', desc: '', start: at(6, '09:00'), end: at(6, '15:00'), rsvp: at(4, '21:00'), loc: 'Balai Latihan Kerja Bandung', status: 'batal', cancelNote: 'Tempat tidak tersedia. Jadwal pengganti diinformasikan kemudian.' },
    ];

    const CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const code = n => { let x = (n + 11) * 48271, c = ''; for (let i = 0; i < 6; i++) { x = x * 16807 % 2147483647; c += CH[x % CH.length]; } return 'SA-' + c; };
    const invites = [];
    // [no alumni, jawaban, menit masuk (e1: sekian menit lalu; e3: sekian menit setelah mulai), cara]
    const addInv = (ev, rows) => rows.forEach(([a, ans, min, via]) => {
      const e = events.find(x => x.id === ev);
      invites.push({
        id: 'i' + (invites.length + 1), ev, al: 'a' + a, code: code(invites.length), ans: ans || null, ansAt: ans ? ago(ev === 'e3' ? 18 : 2, a) : null,
        inAt: min == null ? null : new Date(ev === 'e3' ? +new Date(e.start) + min * 6e4 : Date.now() - min * 6e4).toISOString(), inBy: min == null ? null : ev === 'e3' ? 'Dimas Pratama' : 'Bahtiar Efendi', inVia: via || null,
      });
    });
    addInv('e1', [[1, 'ya'], [2, 'ya', 14, 'QR'], [3, 'ya', 9, 'Kode'], [4, 'ya'], [5, 'tidak'], [6, null], [7, 'ya'], [8, null], [9, 'tidak'], [13, null, 5, 'Manual'], [14, 'ya'], [15, null]]);
    addInv('e2', [[1, null], [2, 'ya'], [7, null], [10, 'ya'], [11, null], [12, 'tidak']]);
    addInv('e6', [[1, 'ya'], [2, null], [5, 'tidak'], [13, 'ya']]);
    addInv('e3', [[7, 'ya', -12, 'QR'], [8, 'ya', -5, 'QR'], [9, 'ya'], [16, 'ya', 4, 'Kode'], [1, 'tidak'], [3, 'ya', 10, 'QR'], [6, null, 15, 'Manual'], [10, null], [11, 'ya'], [12, 'tidak']]);
    addInv('e5', [[17, 'ya'], [18, null], [19, null]]);
    notifs.push(...[
      ['a1', 'Undangan acara: Seminar Ekonomi Umat Jawa Timur. Mohon jawab sebelum batas konfirmasi.', 'i13', 2], ['a6', 'Undangan acara: Temu Alumni Cabang Pasuruan. Mohon jawab sebelum batas konfirmasi.', 'i6', 5],
      ['a17', 'Acara dibatalkan: Pelatihan Pemasaran Digital Alumni Bandung.', 'i33', 1],
    ].map(([a, text, i, d], n) => ({ id: 'nu' + n, read: false, target: 'alumni:' + a, text, link: '#/undangan/' + i, at: ago(d) })));

    const DB = {
      v: 6,
      ctx: { role: 'pelapor', unit: 'Y1', person: 'k1', alumni: 'a1', approver: '', publikasi: '', teknis: '' },
      alumni, events, invites,
      ui: { filters: {}, tab: 'ringkas', tabFor: null, form: null, notes: true },
      units,
      central: [
        { id: 'k1', name: 'Ali Murtadho', type: 'Ketua Umum', basis: 'SK Musyawarah Alumni No. 01/2025', start: '2025-01-01', end: '' },
        { id: 'k2', name: 'Umar Faruq', type: 'Pejabat Ditunjuk', basis: 'SK Ketua Umum No. 12/2026', start: '2026-07-01', end: '2027-06-30' },
        { id: 'k3', name: 'Bahrul Ulum', type: 'Pejabat Ditunjuk', basis: 'SK Ketua Umum No. 04/2026', start: '2026-01-01', end: '2026-06-30' },
        { id: 'k4', name: 'Salman Alfarisi', type: 'Pejabat Ditunjuk', basis: 'SK Ketua Umum No. 21/2026', start: '2027-07-01', end: '2028-06-30' },
      ],
      categories: [
        { id: 'k1', name: 'Pengajian & Kajian', desc: 'Pengajian rutin, kajian kitab, khotmil Quran', active: true },
        { id: 'k2', name: 'Silaturahmi & Reuni', desc: 'Temu alumni, halal bihalal, reuni angkatan', active: true },
        { id: 'k3', name: 'Bakti Sosial', desc: 'Santunan, bantuan bencana, kerja bakti', active: true },
        { id: 'k4', name: 'Pendidikan & Pelatihan', desc: 'Seminar, workshop, pelatihan', active: true },
        { id: 'k5', name: 'Rapat & Organisasi', desc: 'Rapat kerja, musyawarah, pelantikan', active: true },
        { id: 'k6', name: 'Peringatan Hari Besar Islam', desc: 'Maulid, Isra Miraj, Muharram', active: true },
        { id: 'k7', name: 'Olahraga', desc: 'Turnamen dan jalan sehat', active: false },
      ],
      partCats: ['Alumni', 'Pengurus', 'Keluarga', 'Undangan', 'Narasumber'],
      settings: {
        publishMode: 'manual', publishDefault: 'semua', antiConflict: true,
        reminderHours: 48, revisionReminderHours: 72, slaHours: 120,
        maxPhotos: 10, maxPhotoMB: 5, photoFormats: 'JPG, PNG, WEBP', maxVideoMB: 50, videoFormats: 'MP4 atau tautan eksternal',
        attendanceUpload: true, attendanceAccess: ['Pelapor unit', 'Approver di jalur', 'Admin Pusat'],
        channels: { app: true, wa: false, email: true },
        approverTitles: { Rayon: 'Ketua Rayon', Ranting: 'Ketua Ranting', Cabang: 'Ketua Cabang', Wilayah: 'Ketua Wilayah' },
      },
      reports, audit, notifs,
    };
    postProcess(DB);
    return DB;
  }

  /* Metadata created/updated/deleted + akun pengguna */
  function postProcess(DB) {
    const M = (o, by, created, updated) => Object.assign(o, {
      createdBy: by, createdAt: created, updatedBy: by, updatedAt: updated || created,
      deletedBy: o.deletedBy || null, deletedAt: o.deletedAt || null,
    });
    DB.units.forEach((u, i) => M(u, 'Rina Marlina', ago(420 - i * 3), ago(60 - i * 2)));
    DB.categories.forEach((c, i) => M(c, 'Rina Marlina', ago(410 - i), i === 6 ? ago(20) : ago(400 - i)));
    DB.categories.push(M({ id: 'k8', name: 'Lomba (salah input)', desc: 'Duplikat kategori', active: false, deletedAt: ago(15), deletedBy: 'Rina Marlina', deleteNote: 'Duplikat' }, 'Rina Marlina', ago(16)));
    DB.partCats = DB.partCats.map((n, i) => M({ id: 'pc' + (i + 1), name: n, active: true }, 'Rina Marlina', ago(410 - i)));
    DB.central.forEach(c => { const t = c.start + 'T02:00:00.000Z'; M(c, 'Rina Marlina', t < ago(10) ? t : ago(10)); });
    DB.events.forEach((e, i) => M(e, 'Rina Marlina', ago(30 - i), ago(e.status === 'selesai' ? 13 : 4)));
    DB.invites.forEach(i => {
      M(i, 'Rina Marlina', ago(i.ev === 'e3' ? 25 : 5));
      if (i.ans) { i.updatedBy = DB.alumni.find(a => a.id === i.al).name; i.updatedAt = i.ansAt; }
      if (i.inAt) { i.updatedBy = i.inBy; i.updatedAt = i.inAt; }
    });

    const users = [];
    const add = (name, unit, role, from, until) => users.push(M({ id: 'us' + (users.length + 1), name, unit, role, from, until }, 'Rina Marlina', ago(400 - users.length)));
    DB.units.forEach(u => {
      if (u.pelapor) add(u.pelapor, u.id, 'Pelapor Unit', '2026-01-01', '');
      if (u.approver) add(u.approver, u.id, 'Approver Unit', '2025-01-01', '');
    });
    // satu unit boleh punya beberapa approver; penugasan bisa terjadwal atau sudah berakhir
    add('Mukhlis Anwar', 'C1', 'Approver Unit', '2026-06-01', '2027-12-31');
    add('Taufiqur Rohman', 'R4', 'Approver Unit', '2027-07-01', '');
    add('Hamid Zarkasyi', 'R4', 'Approver Unit', '2025-01-01', '2026-11-30');
    add('Rina Marlina', 'P', 'Super Admin', '2025-01-01', '');
    add('Fajar Shodiq', 'P', 'Admin Publikasi', '2025-01-01', '');
    add('Dimas Pratama', 'P', 'Admin Teknis', '2025-01-01', '');
    add('Rofiatul Jannah', 'C1', 'Admin Publikasi', '2026-01-01', '');
    add('Bahtiar Efendi', 'C1', 'Admin Teknis', '2026-01-01', '');
    DB.users = users;
    DB.ctx.publikasi = users.find(x => x.role === 'Admin Publikasi').id;
    DB.ctx.teknis = users.find(x => x.role === 'Admin Teknis').id;

    DB.reports.forEach(r => {
      const last = DB.audit.find(a => a.report === r.id);
      Object.assign(r, {
        createdBy: r.reporter, updatedBy: last ? last.actor : r.reporter, updatedAt: last ? last.at : r.createdAt,
        deletedBy: r.deletedBy || null, deletedAt: r.deletedAt || null,
      });
    });
    DB.notifs.forEach(n => Object.assign(n, { createdBy: 'Sistem', readAt: null, deletedAt: null, deletedBy: null }));
  }

  g.makeSeed = makeSeed;
})(typeof window !== 'undefined' ? window : globalThis);
