/* Wireframe klikabel — Sistem Pelaporan Kegiatan Alumni Sunsal */
(function (g) {
  'use strict';
  const LS = 'sunsal-wf-v6';
  let S;

  /* ================= util ================= */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const uid = () => Math.random().toString(36).slice(2, 9);
  const now = () => new Date().toISOString();
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const fd = d => { if (!d) return '-'; const x = new Date(d); return x.getDate() + ' ' + BLN[x.getMonth()] + ' ' + x.getFullYear(); };
  const fdt = d => { if (!d) return '-'; const x = new Date(d); return fd(d) + ', ' + pad(x.getHours()) + ':' + pad(x.getMinutes()); };
  const hoursSince = d => (Date.now() - new Date(d)) / 36e5;
  const dur = d => { const h = hoursSince(d); return h < 24 ? Math.max(1, Math.round(h)) + ' jam' : Math.floor(h / 24) + ' hari ' + Math.round(h % 24) + ' jam'; };
  const slugify = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  function setPath(o, path, v) {
    const k = path.split('.');
    let x = o;
    for (let i = 0; i < k.length - 1; i++) { if (x[k[i]] == null || typeof x[k[i]] !== 'object') x[k[i]] = {}; x = x[k[i]]; }
    x[k[k.length - 1]] = v;
  }

  function load() {
    try { const raw = localStorage.getItem(LS); if (raw) { const x = JSON.parse(raw); if (x && x.v === 6) { S = x; return; } } } catch (e) { /* abaikan */ }
    S = g.makeSeed();
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { /* abaikan */ } }

  /* ================= konstanta ================= */
  const STATUS = {
    draft: 'Draft', konfirmasi: 'Menunggu Konfirmasi Pendukung', menunggu: 'Menunggu Persetujuan', revisi: 'Perlu Revisi',
    ditolak: 'Ditolak', disetujui: 'Disetujui', siap: 'Siap Dipublikasikan', publik: 'Dipublikasikan', arsip: 'Diarsipkan',
  };
  const SCOPE = { rayon: 'Rayon / Desa-Kelurahan', ranting: 'Ranting / Kecamatan', cabang: 'Cabang / Kabupaten-Kota', wilayah: 'Wilayah / Provinsi', lintas: 'Lintas Wilayah', nasional: 'Nasional' };
  const INV = { bersama: 'Penyelenggara bersama', pendukung: 'Pendukung', tuan_rumah: 'Tuan rumah', narasumber: 'Narasumber', lain: 'Dukungan lain' };
  const LEVELS = ['Pusat', 'Wilayah', 'Cabang', 'Ranting', 'Rayon'];
  const PROVS = ['Jawa Timur', 'Jawa Barat', 'Jawa Tengah', 'DKI Jakarta', 'Banten', 'DI Yogyakarta', 'Bali', 'Kalimantan Selatan', 'Kalimantan Timur', 'Sulawesi Selatan', 'Sumatera Utara', 'Lampung'];
  const DEC = { setujui: 'Setujui', revisi: 'Minta revisi', tolak: 'Tolak', lewati: 'Dilewati' };
  // Urutan = tingkat akses, dari paling tinggi (Super Admin) sampai Pengunjung
  const ROLES = {
    admin: 'Super Admin (Admin Pusat)', pusat: 'Ketua Umum / Pejabat Pusat', publikasi: 'Admin Publikasi',
    approver: 'Approver Unit (Wilayah–Rayon)', pelapor: 'Pelapor Unit',
    teknis: 'Admin Teknis Unit', alumni: 'Alumni', publik: 'Publik / Pengunjung',
  };
  const ROLE_DESC = {
    admin: 'Menyiapkan seluruh konfigurasi (menu 1–5), lalu memantau rekap, statistik, ekspor, dan audit trail. Meloloskan laporan bila unit pendukung tidak merespons. Tidak otomatis menjadi approver.',
    pusat: 'Approver tingkat Pusat. Menyetujui laporan Pusat dan laporan berjenjang yang sampai ke Pusat. Wajib punya penugasan aktif.',
    publikasi: 'Untuk unitnya dan unit di bawahnya: menerbitkan laporan yang sudah disetujui final, mengatur ringkasan publik, privasi, dan foto, mengarsipkan, serta mengelola acara, undangan, dan laporan kehadiran.',
    approver: 'Approver tingkat unit. Memproses antrean sesuai tahap dan unitnya: setujui, minta revisi, atau tolak.',
    pelapor: 'Membuat laporan realisasi untuk unitnya, menanggapi revisi, dan mengonfirmasi keterlibatan sebagai unit pendukung.',
    teknis: 'Mencatat alumni yang masuk ke area acara lewat QR, kode, atau manual, untuk acara unitnya dan unit di bawahnya.',
    alumni: 'Masuk lewat halaman login. Menerima undangan acara, menjawab Bersedia / Tidak Bersedia, dan membawa QR ke acara.',
    publik: 'Hanya melihat kegiatan yang sudah dipublikasikan.',
  };
  const USER_ROLES = ['Super Admin', 'Admin Publikasi', 'Approver Unit', 'Pelapor Unit', 'Admin Teknis'];
  const ROLE_HOME = { publik: 'publik', teknis: 'scan', alumni: 'undangan' };
  const UNIT_ROLE = { publikasi: 'Admin Publikasi', teknis: 'Admin Teknis' };
  const unverified = () => S.ctx.role === 'alumni' && AL(S.ctx.alumni).verif !== 'disetujui';
  const homeOf = role => (role === 'alumni' && AL(S.ctx.alumni).verif !== 'disetujui' ? 'verifikasi' : ROLE_HOME[role] || 'dashboard');
  const APPROVED = ['disetujui', 'siap', 'publik', 'arsip'];

  const U = id => S.units.find(u => u.id === id) || { id, name: '?', level: '?', prov: '', city: '' };
  const RP = id => S.reports.find(r => r.id === id);
  const REP = () => S.reports.filter(r => !r.deletedAt);
  const UNITS = () => S.units.filter(u => !u.deletedAt);
  const CATS = () => S.categories.filter(c => !c.deletedAt);
  const PCN = () => S.partCats.filter(c => c.active && !c.deletedAt).map(c => c.name);
  const CAT = id => (S.categories.find(c => c.id === id) || {}).name || '-';
  const unitLabel = id => (id === 'P' ? 'Pusat (Ketua Umum / Pejabat Ditunjuk)' : U(id).name);

  /* ================= konteks peran ================= */
  // Status masa berlaku dihitung dari tanggal; tanggal berakhir inklusif (masih berlaku sampai akhir hari itu).
  const period = (start, end) => (start && start > today() ? 'Terjadwal' : end && end < today() ? 'Berakhir' : 'Aktif');
  const PERIODS = ['Aktif', 'Terjadwal', 'Berakhir'].map(x => [x, x]);
  const periodTag = (start, end) => { const p = period(start, end); return '<span class="tag' + ({ Aktif: ' ok', Terjadwal: ' wait', Berakhir: '' })[p] + '">' + (p === 'Terjadwal' ? '◷ ' : '') + p + '</span>' + (p === 'Aktif' && end === today() ? '<br><small class="muted">sampai akhir hari ini</small>' : ''); };
  const centralActive = p => !!p && !p.deletedAt && period(p.start, p.end) === 'Aktif';
  const centralWhy = p => (period(p.start, p.end) === 'Terjadwal' ? 'baru berlaku mulai ' + fd(p.start) : 'sudah berakhir ' + fd(p.end));
  // Penugasan role yang berlaku hari ini di sebuah unit. Satu unit boleh punya beberapa.
  const holders = (unit, role) => S.users.filter(x => x.unit === unit && x.role === role && !x.deletedAt && period(x.from, x.until) === 'Aktif');
  const holderNames = (unit, role) => holders(unit, role).map(x => x.name);
  // Peran yang dipakai lewat akun: role di sebuah unit berlaku untuk unit itu dan semua unit di bawahnya.
  const roleUsers = role => S.users.filter(x => x.role === UNIT_ROLE[role] && !x.deletedAt && period(x.from, x.until) === 'Aktif');
  const roleUser = () => (UNIT_ROLE[S.ctx.role] ? roleUsers(S.ctx.role).find(x => x.id === S.ctx[S.ctx.role]) : null);
  const inScope = unit => { const x = roleUser(); return S.ctx.role === 'admin' || (!!x && chainOf(unit).includes(x.unit)); };
  const noApprover = '<span class="tag wait">⚠ Belum ada approver</span>';
  const offTag = u => (u.status === 'Aktif' ? '' : ' <span class="tag wait">Nonaktif</span>');
  const person = () => S.central.find(x => x.id === S.ctx.person) || S.central[0];
  function me() {
    const c = S.ctx;
    if (c.role === 'pelapor') { const u = U(c.unit); return { name: holderNames(u.id, 'Pelapor Unit')[0] || 'Belum ada pelapor', title: 'Pelapor · ' + u.name }; }
    if (c.role === 'approver') { const u = U(c.unit), h = holders(u.id, 'Approver Unit'); return { name: (h.find(x => x.id === c.approver) || h[0] || {}).name || 'Belum ada approver', title: (S.settings.approverTitles[u.level] || 'Approver') + ' ' + u.name.replace(u.level + ' ', '') }; }
    if (c.role === 'pusat') { const p = person(); return { name: p.name, title: p.type + (centralActive(p) ? '' : ' (' + period(p.start, p.end).toLowerCase() + ')') }; }
    if (c.role === 'admin') return { name: 'Rina Marlina', title: 'Super Admin · Admin Pusat' };
    if (UNIT_ROLE[c.role]) { const x = roleUser(); return { name: x ? x.name : 'Belum ada akun', title: UNIT_ROLE[c.role] + (x ? ' · ' + U(x.unit).name : '') }; }
    if (c.role === 'alumni') { const a = AL(c.alumni); return { name: a.name, title: 'Alumni · Angkatan ' + a.year }; }
    return { name: 'Pengunjung', title: 'Publik' };
  }
  const myTarget = () => (S.ctx.role === 'pelapor' ? 'pelapor:' + S.ctx.unit : S.ctx.role === 'approver' ? 'approver:' + S.ctx.unit : S.ctx.role === 'alumni' ? 'alumni:' + S.ctx.alumni : S.ctx.role);
  // Notifikasi publikasi ditujukan ke unit penyelenggara, diterima Admin Publikasi unit itu dan unit di atasnya.
  const forMe = n => (S.ctx.role === 'publikasi' ? n.target.startsWith('publikasi:') && inScope(n.target.slice(10)) : n.target === myTarget());
  const myApproverUnit = () => (S.ctx.role === 'pusat' ? 'P' : S.ctx.role === 'approver' ? S.ctx.unit : null);
  const touch = o => { o.updatedBy = me().name; o.updatedAt = now(); return o; };
  const stamp = o => Object.assign(o, { createdBy: me().name, createdAt: now(), updatedBy: me().name, updatedAt: now(), deletedBy: null, deletedAt: null });

  /* ================= logika alur ================= */
  const chainOf = id => { const a = []; let u = id; while (u) { a.push(u); u = U(u).parent; } return a; };
  const curUnit = r => (r.status === 'menunggu' ? r.chain[r.step] : null);

  // ponytail: orang dicocokkan lewat nama karena data contoh tidak punya ID orang. Pakai ID akun di implementasi.
  const isReporter = (r, name) => r.reporter === name || (r.versions || []).some(v => v.by === name);
  const conflicted = (r, name) => S.settings.antiConflict && isReporter(r, name);
  // Yang boleh memutuskan laporan ini di sebuah unit hari ini.
  const deciders = (r, unit) => (unit === 'P' ? S.central.filter(centralActive) : holders(unit, 'Approver Unit')).filter(x => !conflicted(r, x.name));
  const skipWhy = (r, unit) => (unit === 'P' || deciders(r, unit).length ? '' : holders(unit, 'Approver Unit').length ? 'Satu-satunya approver adalah pelapor laporan ini.' : 'Belum ada approver yang berlaku.');
  const nextStep = (r, i) => { while (skipWhy(r, r.chain[i])) i++; return i; };

  function actState(r) {
    if (r.status !== 'menunggu' || r.deletedAt) return null;
    const c = S.ctx, cu = curUnit(r);
    if (c.role === 'approver' && cu === c.unit && cu !== 'P') { if (!holders(cu, 'Approver Unit').length) return null; }
    else if (c.role === 'pusat' && cu === 'P') { if (!centralActive(person())) return 'inactive'; }
    else return null;
    if (conflicted(r, me().name)) return 'conflict';
    return 'yes';
  }

  function canView(r) {
    const c = S.ctx;
    if (r.deletedAt) return c.role === 'admin' || (c.role === 'pelapor' && r.orgUnit === c.unit);
    switch (c.role) {
      case 'pelapor': return r.orgUnit === c.unit || r.involved.some(i => i.unit === c.unit);
      case 'approver': return r.status !== 'draft' && !!r.chain && r.chain.includes(c.unit);
      case 'pusat': return r.status !== 'draft' && !!r.chain && r.chain.includes('P');
      case 'admin': return true;
      case 'publikasi': return APPROVED.includes(r.status) && inScope(r.orgUnit);
      default: return false;
    }
  }

  // Siapa yang boleh membuka daftar hadir mengikuti Pengaturan. Admin Publikasi tidak pernah.
  function canAttend(r) {
    const c = S.ctx, who = c.role === 'admin' ? 'Admin Pusat' : c.role === 'approver' || c.role === 'pusat' ? 'Approver di jalur' : c.role === 'pelapor' ? (r.orgUnit === c.unit ? 'Pelapor unit' : 'Unit pendukung') : '';
    return S.settings.attendanceAccess.includes(who);
  }

  function auditSys(r, action, detail) {
    r.updatedBy = 'Sistem'; r.updatedAt = now();
    S.audit.unshift({ id: uid(), report: r.id, actor: 'Sistem', role: 'Sistem', action, detail, at: now(), ip: '–' });
  }
  function audit(r, action, detail) {
    if (r) touch(r);
    S.audit.unshift({ id: uid(), report: r ? r.id : null, actor: me().name, role: ROLES[S.ctx.role], action, detail: detail || '', at: now(), ip: '10.0.0.' + (10 + Math.floor(Math.random() * 80)) });
  }
  function notify(target, text, link) { S.notifs.unshift({ id: uid(), target, text, link, at: now(), read: false, readAt: null, createdBy: 'Sistem', deletedAt: null, deletedBy: null }); }
  function notifyApprover(r) {
    const cu = r.chain[r.step];
    notify(cu === 'P' ? 'pusat' : 'approver:' + cu, 'Laporan baru menunggu persetujuan Anda: ' + r.title, '#/laporan/' + r.id);
    if (cu === 'P' && !deciders(r, 'P').length) notify('admin', 'Tidak ada pejabat Pusat yang bisa memutuskan "' + r.title + '". Tunjuk pejabat lain di menu 4.', '#/laporan/' + r.id);
  }
  // Tingkat tanpa approver yang bisa memutuskan dilewati ke tingkat atasnya. Pusat tidak pernah dilewati.
  function enterStep(r) {
    let why;
    while ((why = skipWhy(r, r.chain[r.step]))) {
      const u = r.chain[r.step];
      r.approvals.push({ seq: r.step, unit: u, user: 'Sistem', role: 'otomatis', decision: 'lewati', notes: why, at: now() });
      r.step += 1;
      auditSys(r, 'Lewati tingkat', U(u).name + ': ' + why + ' Diteruskan ke ' + unitLabel(r.chain[r.step]) + '.');
      notify('pelapor:' + r.orgUnit, '"' + r.title + '" melewati ' + U(u).name + ' dan naik ke ' + unitLabel(r.chain[r.step]) + '. ' + why, '#/laporan/' + r.id);
    }
    r.waitingSince = now(); r.escalated = false; notifyApprover(r);
  }
  function startApproval(r) { r.status = 'menunggu'; enterStep(r); }
  // Dijalankan setiap render: approver bisa habis masa berlakunya saat laporan sudah menunggu, dan batas eskalasi bisa terlewati.
  function sweep() {
    REP().filter(r => r.status === 'menunggu').forEach(r => {
      if (skipWhy(r, curUnit(r))) enterStep(r);
      if (!r.escalated && hoursSince(r.waitingSince) > S.settings.slaHours) {
        r.escalated = true;
        notify('admin', 'Batas layanan terlewati: "' + r.title + '" menunggu di ' + unitLabel(curUnit(r)) + ' lebih dari ' + S.settings.slaHours + ' jam.', '#/laporan/' + r.id);
      }
    });
  }

  // Unit pendukung beres bila sudah konfirmasi atau diloloskan Super Admin.
  const invOk = i => i.confirmed === true || !!i.waived;
  // Konfirmasi hanya berlaku untuk peran & kontribusi yang dikonfirmasi. Bila diubah, unit harus konfirmasi ulang.
  function confOf(i, r) {
    const o = r && (r.involved || []).find(x => x.unit === i.unit);
    if (!o || o.type !== i.type || (o.contrib || '').trim() !== (i.contrib || '').trim() || !invOk(o)) return { confirmed: null, note: '' };
    return { confirmed: o.confirmed, waived: o.waived, note: o.note, confirmedAt: o.confirmedAt, confirmedBy: o.confirmedBy };
  }
  function waiveConfirm(r, why) {
    if (S.ctx.role !== 'admin' || r.status !== 'konfirmasi' || r.deletedAt || !why) return false;
    const left = r.involved.filter(i => !invOk(i)), names = left.map(i => U(i.unit).name).join(', ');
    left.forEach(i => {
      i.waived = { by: me().name, at: now(), note: why };
      notify('pelapor:' + i.unit, 'Super Admin meloloskan "' + r.title + '" tanpa konfirmasi unit Anda.', '#/laporan/' + r.id);
    });
    audit(r, 'Loloskan tanpa konfirmasi', names + ': ' + why);
    notify('pelapor:' + r.orgUnit, 'Super Admin meloloskan "' + r.title + '" tanpa konfirmasi ' + names + '.', '#/laporan/' + r.id);
    startApproval(r);
    return true;
  }

  function routeAfterConfirmations(r) {
    const pending = r.involved.filter(i => !invOk(i));
    if (pending.length) {
      r.status = 'konfirmasi'; r.waitingSince = now();
      pending.forEach(i => {
        i.confirmed = null;
        notify('pelapor:' + i.unit, U(r.orgUnit).name + ' mencatat unit Anda sebagai ' + INV[i.type].toLowerCase() + ' pada "' + r.title + '". Mohon konfirmasi.', '#/konfirmasi');
      });
    } else startApproval(r);
  }

  function submit(r) {
    r.chain = chainOf(r.orgUnit); r.step = 0; r.submittedAt = now();
    r.version = 1; r.versions = [{ v: 1, by: me().name, summary: 'Pengiriman awal', at: now() }];
    audit(r, 'Kirim laporan', 'v1');
    notify('pelapor:' + r.orgUnit, 'Laporan "' + r.title + '" berhasil dikirim.', '#/laporan/' + r.id);
    routeAfterConfirmations(r);
  }

  function resubmit(r, summary) {
    r.version += 1;
    r.versions.unshift({ v: r.version, by: me().name, summary, at: now() });
    r.step = r.revisionMode === 'restart' ? 0 : r.revisionStep || 0;
    r.revisionNotes = ''; r.revisionBy = '';
    audit(r, 'Kirim ulang revisi', 'v' + r.version + ': ' + summary + ' · lanjut di ' + (r.involved.some(i => !invOk(i)) ? 'konfirmasi pendukung' : unitLabel(r.chain[r.step])));
    routeAfterConfirmations(r);
  }

  function confirmInvolvement(r, unit, ok, note) {
    const i = r.involved.find(x => x.unit === unit);
    i.confirmed = ok; i.note = note; i.confirmedAt = now(); i.confirmedBy = me().name;
    audit(r, ok ? 'Konfirmasi keterlibatan' : 'Tolak keterlibatan', U(unit).name + (note ? ': ' + note : ''));
    if (!ok) {
      r.status = 'revisi'; r.revisionStep = 0; r.revisionMode = 'restart';
      r.revisionBy = U(unit).name + ' (unit pendukung)';
      r.revisionNotes = U(unit).name + ' menyatakan data keterlibatannya tidak sesuai: ' + (note || '-');
      notify('pelapor:' + r.orgUnit, 'Perlu revisi: ' + U(unit).name + ' menolak tercatat pada "' + r.title + '".', '#/laporan/' + r.id);
    } else if (r.involved.every(invOk)) {
      startApproval(r);
      notify('pelapor:' + r.orgUnit, 'Semua unit pendukung telah mengonfirmasi. "' + r.title + '" masuk antrean persetujuan.', '#/laporan/' + r.id);
    }
  }

  function decide(r, d, notes, mode) {
    const cu = curUnit(r);
    r.approvals.push({ seq: r.step, unit: cu, user: me().name, role: me().title, decision: d, notes, at: now() });
    audit(r, 'Keputusan: ' + DEC[d], notes + (d === 'revisi' ? ' · mode: ' + (mode === 'restart' ? 'ulang dari tingkat pertama' : 'kembali ke approver ini') : ''));
    if (d === 'setujui') {
      if (r.step < r.chain.length - 1) {
        r.step += 1; enterStep(r);
        notify('pelapor:' + r.orgUnit, '"' + r.title + '" disetujui ' + me().title + ', diteruskan ke ' + unitLabel(r.chain[r.step]) + '.', '#/laporan/' + r.id);
      } else finalize(r);
    } else if (d === 'revisi') {
      r.status = 'revisi'; r.revisionNotes = notes; r.revisionBy = me().title + ' — ' + me().name;
      r.revisionStep = r.step; r.revisionMode = mode;
      notify('pelapor:' + r.orgUnit, 'Perlu revisi: "' + r.title + '" (catatan dari ' + me().title + ').', '#/laporan/' + r.id);
    } else {
      r.status = 'ditolak'; r.rejectReason = notes;
      notify('pelapor:' + r.orgUnit, 'Laporan "' + r.title + '" ditolak oleh ' + me().title + '.', '#/laporan/' + r.id);
    }
  }

  function finalize(r) {
    r.approvedAt = now();
    notify('pelapor:' + r.orgUnit, 'Laporan "' + r.title + '" disetujui final.', '#/laporan/' + r.id);
    if (S.settings.publishDefault === 'permintaan' && !r.pub.request) { r.status = 'disetujui'; return; }
    if (S.settings.publishMode === 'otomatis') { publish(r, true); return; }
    r.status = 'siap';
    notify('publikasi:' + r.orgUnit, 'Laporan siap dipublikasikan: ' + r.title, '#/laporan/' + r.id);
  }

  function publish(r, auto) {
    r.status = 'publik'; r.publishedAt = now();
    if (!r.pub.slug) r.pub.slug = slugify(r.title);
    audit(r, auto ? 'Publikasi otomatis' : 'Publikasikan', r.pub.slug);
    notify('pelapor:' + r.orgUnit, '"' + r.title + '" kini tampil di halaman publik.', '#/publik/' + r.id);
  }

  function duplicate(r) {
    const c = JSON.parse(JSON.stringify(r));
    Object.assign(c, {
      id: 'r' + Date.now(), no: nextNo(), title: r.title + ' (salinan)', status: 'draft', approvals: [], versions: [], version: 0,
      chain: null, step: 0, submittedAt: null, approvedAt: null, publishedAt: null, rejectReason: '', revisionNotes: '',
      reporter: me().name, duplicatedFrom: r.no,
    });
    stamp(c);
    c.involved.forEach(i => { i.confirmed = null; i.waived = null; i.note = ''; });
    S.reports.unshift(c);
    audit(c, 'Duplikasi dari laporan ditolak', r.no);
    return c;
  }

  function nextNo() {
    const d = new Date();
    const n = S.reports.filter(r => r.no.startsWith('LPR/' + d.getFullYear())).length + 50;
    return 'LPR/' + d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + String(n).padStart(4, '0');
  }

  const words = s => new Set(String(s).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2));
  function titleSim(a, b) { const A = words(a), B = words(b); if (!A.size || !B.size) return 0; let n = 0; A.forEach(w => { if (B.has(w)) n++; }); return n / (A.size + B.size - n); }
  function similar(d, selfId, unit) {
    if (!d.date) return [];
    return REP().filter(r => r.id !== selfId && !['draft', 'ditolak'].includes(r.status) && r.date === d.date &&
      (r.orgUnit === unit || r.involved.some(i => i.unit === unit) || titleSim(r.title, d.title) >= 0.4));
  }

  /* ================= komponen UI ================= */
  const badge = s => '<span class="badge b-' + s + '">' + STATUS[s] + '</span>';
  const note = t => (S.ui.notes ? '<div class="anno"><b>Catatan wireframe</b><span>' + t + '</span></div>' : '');
  const empty = t => '<div class="empty">' + t + '</div>';
  const stat = (label, val, cls) => '<div class="stat ' + (cls || '') + '"><span>' + label + '</span><b>' + val + '</b></div>';
  const alertBox = (html, cls) => '<div class="alert ' + (cls || '') + '">' + html + '</div>';
  const pageHead = (title, sub, actions) => '<div class="ph"><div><h1>' + title + '</h1>' + (sub ? '<p class="muted">' + sub + '</p>' : '') + '</div>' + (actions ? '<div class="ph-act">' + actions + '</div>' : '') + '</div>';
  const sec = (t, v) => (v ? '<div class="sec"><h4>' + t + '</h4><p>' + esc(v) + '</p></div>' : '');
  const statusTag = (active, a, b) => (active ? '<span class="tag ok">' + (a || 'Aktif') + '</span>' : '<span class="tag wait">' + (b || 'Nonaktif') + '</span>');

  function position(r) {
    if (r.status === 'menunggu') return 'Di ' + unitLabel(curUnit(r));
    if (r.status === 'konfirmasi') return 'Menunggu ' + r.involved.filter(i => !invOk(i)).length + ' unit pendukung';
    if (r.status === 'revisi') return 'Di pelapor';
    if (r.status === 'siap') return 'Di Admin Publikasi';
    return '–';
  }
  function waitCell(r) {
    if (!['menunggu', 'konfirmasi'].includes(r.status)) return '–';
    const over = hoursSince(r.waitingSince) > S.settings.reminderHours;
    return (over ? '<b class="warn-txt">⚠ ' : '<span>') + dur(r.waitingSince) + (over ? '</b>' : '</span>');
  }
  const COLS = {
    no: ['No. Laporan', r => '<span class="mono">' + esc(r.no) + '</span>'],
    title: ['Judul', r => '<a href="#/laporan/' + r.id + '"><b>' + esc(r.title) + '</b></a>'],
    org: ['Penyelenggara', r => esc(U(r.orgUnit).name) + '<br><small class="muted">' + U(r.orgUnit).level + '</small>'],
    cat: ['Kategori', r => esc(CAT(r.cat))],
    date: ['Tgl. Kegiatan', r => fd(r.date)],
    scope: ['Cakupan', r => esc(SCOPE[r.scope] || '-')],
    status: ['Status', r => badge(r.status)],
    pos: ['Posisi', r => esc(position(r))],
    wait: ['Menunggu', r => waitCell(r)],
  };
  const C = keys => keys.map(k => COLS[k]);

  // tabel ringkas untuk widget dashboard
  function reportTable(rows, cols, actFn) {
    if (!rows.length) return empty('Tidak ada laporan.');
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + cols.map(c => '<th>' + COLS[c][0] + '</th>').join('') + (actFn ? '<th></th>' : '') + '</tr></thead><tbody>' +
      rows.map(r => '<tr>' + cols.map(c => '<td data-l="' + COLS[c][0] + '">' + COLS[c][1](r) + '</td>').join('') + (actFn ? '<td class="td-act">' + actFn(r) + '</td>' : '') + '</tr>').join('') + '</tbody></table></div>';
  }
  function table(heads, rows, emptyText) {
    if (!rows.length) return empty(emptyText || 'Tidak ada data.');
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + heads.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr>' + r.map((c, i) => '<td data-l="' + (heads[i] || '') + '"' + (heads[i] === '' ? ' class="td-act"' : heads[i] === 'No.' ? ' class="td-idx"' : '') + '>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  const opt = (pairs, v) => pairs.map(([k, l]) => '<option value="' + esc(k) + '"' + (String(k) === String(v == null ? '' : v) ? ' selected' : '') + '>' + esc(l) + '</option>').join('');
  const fsel = (key, v, pairs, label) => '<label class="fl"><span>' + label + '</span><select data-filter="' + key + '">' + opt(pairs, v) + '</select></label>';
  const F = (page) => (S.ui.filters[page] = S.ui.filters[page] || {});
  function bars(pairs) {
    const max = Math.max(1, ...pairs.map(p => p[1]));
    return '<div class="bars">' + pairs.map(([k, v]) => '<div class="bar-row"><span>' + esc(k) + '</span><div class="bar"><i style="width:' + (v / max * 100) + '%"></i></div><b>' + v + '</b></div>').join('') + '</div>';
  }
  const confirmTag = i => (i.waived ? '<span class="tag">Tanpa konfirmasi · diloloskan Super Admin</span>' : i.confirmed === true ? '<span class="tag ok">✓ Dikonfirmasi</span>' : i.confirmed === false ? '<span class="tag no">✕ Ditolak</span>' : '<span class="tag wait">◷ Belum dikonfirmasi</span>');
  function locText(r, pub) {
    if (r.locType === 'daring') return 'Daring' + (r.link && !pub ? ' · ' + esc(r.link) : '');
    const parts = pub && r.pub.hideAddress ? [r.city, r.prov] : [r.locName, r.address, r.city, r.prov];
    return esc(parts.filter(Boolean).join(', ')) + (r.locType === 'hybrid' ? ' (hybrid)' : '');
  }

  /* ---------- pagination ---------- */
  function pageOf(key, rows, def) {
    const st = F(key), total = rows.length, size = +st.size || def || 5;
    const pages = Math.max(1, Math.ceil(total / size)), page = Math.min(Math.max(1, +st.page || 1), pages);
    const start = (page - 1) * size;
    const b = (l, n, dis, on) => '<button class="pg' + (on ? ' on' : '') + '" data-act="setf" data-k="' + key + '.page" data-v="' + n + '"' + (dis ? ' disabled' : '') + ' aria-label="Halaman ' + n + '">' + l + '</button>';
    let nums = [];
    if (pages <= 7) { for (let i = 1; i <= pages; i++) nums.push(i); }
    else {
      nums = [1]; if (page > 3) nums.push('…');
      for (let i = Math.max(2, page - 1); i <= Math.min(pages - 1, page + 1); i++) nums.push(i);
      if (page < pages - 2) nums.push('…'); nums.push(pages);
    }
    const html = '<div class="pager"><span class="muted">Menampilkan ' + (total ? start + 1 : 0) + '–' + Math.min(start + size, total) + ' dari ' + total + ' data</span>' +
      '<div class="pg-btns">' + b('‹', page - 1, page === 1) + nums.map(n => (n === '…' ? '<span class="pg-gap">…</span>' : b(n, n, false, n === page))).join('') + b('›', page + 1, page === pages) + '</div>' +
      '<label class="pg-size">Per halaman <select data-filter="' + key + '.size">' + opt([5, 10, 25, 50].map(x => [x, x]), size) + '</select></label></div>';
    return { view: rows.slice(start, start + size), start, html };
  }

  /* ---------- tabel data standar ----------
     o.key      : kunci state filter/halaman
     o.rows     : semua baris (termasuk yang terhapus bila softDelete)
     o.cols     : [[label, fn(row)]]
     o.search   : fn(row) → teks yang dicari
     o.filters  : [{k, l, opts:[[v,label]], fn(row, v)}]
     o.ent      : nama koleksi untuk soft delete (reports, units, …)
     o.softDelete, o.canDelete(row), o.actions(row), o.metaOf(row), o.updated(false=tanpa kolom updated), o.extra(html toolbar) */
  function dataTable(o) {
    const st = F(o.key);
    const soft = !!o.softDelete, trash = soft && st.trash === '1';
    let rows = soft ? o.rows.filter(r => (trash ? !!r.deletedAt : !r.deletedAt)) : o.rows.slice();
    (o.filters || []).forEach(f => { const v = st[f.k]; if (v) rows = rows.filter(r => f.fn(r, v)); });
    if (st.q && o.search) { const q = st.q.toLowerCase(); rows = rows.filter(r => o.search(r).toLowerCase().includes(q)); }
    const pg = pageOf(o.key, rows, o.size);
    const showU = o.updated !== false;
    const mc = (by, at) => (at ? esc(by || '–') + '<br><small class="muted">' + fdt(at) + '</small>' : '<span class="muted">–</span>');
    const heads = ['No.', ...o.cols.map(c => c[0]), 'Created by / at', ...(showU ? ['Updated by / at'] : []), ...(trash ? ['Deleted by / at'] : []), ''];
    const body = pg.view.map((r, i) => {
      const m = o.metaOf ? o.metaOf(r) : r;
      const cells = ['<span class="idx">' + (pg.start + i + 1) + '</span>', ...o.cols.map(c => c[1](r)), mc(m.createdBy, m.createdAt)];
      if (showU) cells.push(mc(m.updatedBy, m.updatedAt));
      if (trash) cells.push(mc(r.deletedBy, r.deletedAt) + (r.deleteNote ? '<br><small>Alasan: ' + esc(r.deleteNote) + '</small>' : ''));
      let act = trash ? '' : (o.actions ? o.actions(r) : '');
      if (soft) {
        if (trash) act += '<button class="btn sm" data-act="srestore" data-ent="' + o.ent + '" data-id="' + r.id + '">↺ Pulihkan</button>';
        else if (!o.canDelete || o.canDelete(r)) act += '<button class="btn sm ghost" data-act="sdel" data-ent="' + o.ent + '" data-id="' + r.id + '">Hapus</button>';
      }
      cells.push('<span class="acts">' + act + '</span>');
      return cells;
    });
    const delCount = soft ? o.rows.filter(r => r.deletedAt).length : 0;
    const hasF = Object.keys(st).some(k => !['page', 'size', 'trash'].includes(k) && st[k]);
    return '<div class="dt">' +
      '<div class="dt-bar">' +
      (soft ? '<div class="seg"><button class="' + (trash ? '' : 'on') + '" data-act="setf" data-k="' + o.key + '.trash" data-v="">Aktif</button><button class="' + (trash ? 'on' : '') + '" data-act="setf" data-k="' + o.key + '.trash" data-v="1">🗑 Terhapus (' + delCount + ')</button></div>' : '') +
      (o.search ? '<label class="fl grow"><span>Cari</span><input type="search" data-filter="' + o.key + '.q" value="' + esc(st.q || '') + '" placeholder="' + (o.ph || 'Cari') + '… (Enter)"></label>' : '') +
      (o.filters || []).map(f => fsel(o.key + '.' + f.k, st[f.k], [['', 'Semua'], ...f.opts], f.l)).join('') + (o.extra || '') +
      (hasF ? '<button class="btn sm ghost" data-act="dt-reset" data-k="' + o.key + '">Reset filter</button>' : '') + '</div>' +
      (trash ? '<p class="trash-info">🗑 Data di tab ini sudah di-soft delete: tidak ikut proses dan tidak tampil di publik, tetapi masih tersimpan dan bisa dipulihkan.</p>' : '') +
      table(heads, body, trash ? 'Tidak ada data terhapus.' : (hasF ? 'Tidak ada data yang cocok dengan pencarian/filter.' : 'Belum ada data.')) +
      pg.html + '</div>';
  }

  /* ---------- soft delete ---------- */
  const COLL = { reports: () => S.reports, units: () => S.units, categories: () => S.categories, partCats: () => S.partCats, central: () => S.central, users: () => S.users, notifs: () => S.notifs, events: () => S.events, invites: () => S.invites };
  const ENT_LABEL = { reports: 'laporan', units: 'unit organisasi', categories: 'kategori kegiatan', partCats: 'kategori peserta', central: 'penunjukan pejabat', users: 'akun', notifs: 'notifikasi', events: 'acara', invites: 'undangan' };
  const labelOf = x => x.title || x.name || x.text || (x.al && AL(x.al).name) || x.id;
  function delGuard(ent, x) {
    if (ent === 'reports') {
      if (S.ctx.role === 'pelapor' && x.status !== 'draft') return 'Pelapor hanya dapat menghapus laporan berstatus Draft. Laporan yang sudah dikirim tetap tersimpan sebagai riwayat.';
      if (['menunggu', 'konfirmasi'].includes(x.status)) return 'Laporan sedang dalam proses. Tunggu keputusan approver atau minta revisi terlebih dahulu.';
    }
    if (ent === 'units') {
      if (!x.parent) return 'Unit Pusat tidak dapat dihapus.';
      const kids = UNITS().filter(u => u.parent === x.id).length;
      if (kids) return 'Unit ini masih memiliki ' + kids + ' sub-unit aktif. Hapus atau pindahkan sub-unit terlebih dahulu.';
      const proc = REP().filter(r => (r.orgUnit === x.id || (r.chain && r.chain.includes(x.id))) && ['menunggu', 'konfirmasi', 'revisi'].includes(r.status)).length;
      if (proc) return 'Masih ada ' + proc + ' laporan dalam proses yang melibatkan unit ini.';
      if (S.events.some(e => e.orgUnit === x.id && evLive(e))) return 'Masih ada acara Draft atau Dibuka yang diselenggarakan unit ini.';
    }
    if (ent === 'categories') { const n = REP().filter(r => r.cat === x.id).length; if (n) return 'Kategori ini dipakai ' + n + ' laporan. Nonaktifkan saja agar laporan lama dan statistik tetap utuh.'; if (S.events.some(e => e.cat === x.id && !e.deletedAt)) return 'Kategori ini dipakai acara. Nonaktifkan saja.'; }
    if (ent === 'events' && x.status !== 'draft') return 'Acara yang sudah dibuka tidak bisa dihapus. Batalkan acaranya agar alumni mendapat pemberitahuan.';
    if (ent === 'invites' && x.inAt) return 'Alumni ini sudah tercatat masuk.';
    if (ent === 'partCats') { const n = REP().filter(r => r.pc && r.pc[x.name]).length; if (n) return 'Kategori peserta ini dipakai ' + n + ' laporan. Nonaktifkan saja agar data lama tetap utuh.'; }
    if (ent === 'central' && x.type === 'Ketua Umum') return 'Ketua Umum tidak dapat dihapus. Ganti melalui penunjukan baru bila ada pergantian.';
    if (ent === 'users' && x.name === me().name) return 'Tidak dapat menghapus akun yang sedang Anda gunakan.';
    return '';
  }

  /* ================= modal & toast ================= */
  function openModal(html) { document.getElementById('modal-root').innerHTML = '<div class="modal-bg" data-act="close-bg"><div class="modal" role="dialog" aria-modal="true"><button class="x" data-act="close" aria-label="Tutup">✕</button>' + html + '</div></div>'; }
  function closeModal() { document.getElementById('modal-root').innerHTML = ''; }
  let toastT;
  function toast(t) { const el = document.getElementById('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  const mAct = (act, label, attrs) => '<div class="modal-act"><button class="btn" data-act="close">Batal</button><button class="btn primary" data-act="' + act + '" ' + (attrs || '') + '>' + label + '</button></div>';

  /* ================= navigasi ================= */
  // ['h', judul] = judul grup; [route, label, nomor urut]
  const NAV_APPROVER = [['h', 'Alur kerja — urut'], ['dashboard', 'Antrean Persetujuan', 1], ['riwayat', 'Riwayat Keputusan', 2], ['notifikasi', 'Notifikasi', 3], ['h', 'Lainnya'], ['peta', 'Peta Konfigurasi'], ['publik', 'Halaman Publik']];
  const NAV = {
    admin: [['h', 'Panduan'], ['peta', 'Peta Konfigurasi'],
      ['h', 'Konfigurasi awal — urut'], ['organisasi', 'Struktur Organisasi', 1], ['kategori', 'Kategori', 2], ['akun', 'Akun & Role', 3], ['penunjukan', 'Approver & Penunjukan', 4], ['pengaturan', 'Pengaturan', 5],
      ['h', 'Operasional'], ['dashboard', 'Dashboard & Statistik', 6], ['laporan', 'Semua Laporan', 7], ['audit', 'Audit Trail', 8], ['notifikasi', 'Notifikasi', 9],
      ['h', 'Acara'], ['acara', 'Acara & Undangan', 10], ['scan', 'Scan Kehadiran', 11],
      ['h', 'Lainnya'], ['publik', 'Halaman Publik']],
    pusat: NAV_APPROVER,
    publikasi: [['h', 'Alur kerja — urut'], ['dashboard', 'Antrean Publikasi', 1], ['terbit', 'Terbit & Arsip', 2], ['notifikasi', 'Notifikasi', 3], ['h', 'Acara'], ['acara', 'Acara & Undangan', 4], ['h', 'Lainnya'], ['peta', 'Peta Konfigurasi'], ['publik', 'Halaman Publik']],
    approver: NAV_APPROVER,
    pelapor: [['h', 'Alur kerja — urut'], ['dashboard', 'Dashboard', 1], ['laporan/baru', 'Buat Laporan', 2], ['laporan', 'Laporan Unit', 3], ['konfirmasi', 'Konfirmasi Keterlibatan', 4], ['notifikasi', 'Notifikasi', 5], ['h', 'Lainnya'], ['peta', 'Peta Konfigurasi'], ['publik', 'Halaman Publik']],
    teknis: [['h', 'Alur kerja'], ['scan', 'Scan Kehadiran', 1], ['notifikasi', 'Notifikasi', 2], ['h', 'Lainnya'], ['publik', 'Halaman Publik']],
    alumni: [['h', 'Menu alumni'], ['undangan', 'Undangan Saya', 1], ['notifikasi', 'Notifikasi', 2], ['h', 'Lainnya'], ['publik', 'Halaman Publik']],
    publik: [['publik', 'Kegiatan Alumni']],
  };
  const NAV_UNVERIFIED = [['h', 'Menu alumni'], ['verifikasi', 'Status Verifikasi', 1], ['h', 'Lainnya'], ['publik', 'Halaman Publik']];
  function navCount(key) {
    const c = S.ctx;
    if (key === 'konfirmasi') return pendingConfirm(c.unit).length;
    if (key === 'dashboard' && (c.role === 'approver' || c.role === 'pusat')) return queueFor().length;
    if (key === 'dashboard' && c.role === 'publikasi') return pubRows('siap').length;
    if (key === 'undangan') return myInvites().filter(i => !i.ans && canAnswer(i)).length;
    if (key === 'notifikasi') return myNotifs().filter(n => !n.read).length;
    return 0;
  }
  const myNotifsAll = () => S.notifs.filter(forMe);
  const myNotifs = () => myNotifsAll().filter(n => !n.deletedAt);

  function wfbar() {
    const c = S.ctx;
    let extra = '';
    if (c.role === 'pelapor' || c.role === 'approver') {
      const list = UNITS().filter(u => (c.role === 'pelapor' || u.id !== 'P') && (u.status === 'Aktif' || u.id === c.unit));
      extra = '<label>Unit <select data-ctx="unit">' + opt(list.map(u => [u.id, u.level + ' · ' + u.name]), c.unit) + '</select></label>';
    }
    if (c.role === 'approver' && holders(c.unit, 'Approver Unit').length > 1) extra += '<label>Sebagai <select data-ctx="approver">' + opt(holders(c.unit, 'Approver Unit').map(x => [x.id, x.name]), c.approver) + '</select></label>';
    if (c.role === 'pusat') extra = '<label>Sebagai <select data-ctx="person">' + opt(S.central.filter(p => !p.deletedAt).map(p => [p.id, p.name + ' — ' + p.type + (centralActive(p) ? '' : ' (' + period(p.start, p.end).toLowerCase() + ')')]), c.person) + '</select></label>';
    if (UNIT_ROLE[c.role]) extra = '<label>Sebagai <select data-ctx="' + c.role + '">' + opt(roleUsers(c.role).map(x => [x.id, x.name + ' — ' + U(x.unit).name]), c[c.role]) + '</select></label>';
    if (c.role === 'alumni') extra = '<label>Sebagai <select data-ctx="alumni">' + opt(S.alumni.map(a => [a.id, a.name + ' — ' + (a.verif === 'disetujui' ? a.year : a.verif)]), c.alumni) + '</select></label>';
    return '<div class="wfbar"><span class="wf-tag">WIREFRAME</span>' +
      '<label>Lihat sebagai <select data-ctx="role">' + opt(Object.entries(ROLES).map(([k, l], i) => [k, (i + 1) + '. ' + l]), c.role) + '</select></label>' + extra +
      '<span class="wf-sp"></span>' +
      '<a class="wf-btn" href="#/peta">Peta Konfigurasi</a>' +
      '<button class="wf-btn" data-act="scn">Skenario UAT</button>' +
      '<label class="wf-chk"><input type="checkbox" data-ctx="notes"' + (S.ui.notes ? ' checked' : '') + '> Catatan</label>' +
      '<button class="wf-btn" data-act="reset">Reset data</button></div>';
  }

  function header() {
    const m = me(), n = navCount('notifikasi');
    const right = S.ctx.role === 'publik'
      ? (parse()[0] === 'masuk' ? '' : '<button class="btn sm" data-act="login">Masuk</button>')
      : '<a class="bell" href="#/notifikasi" aria-label="Notifikasi">🔔' + (n ? '<i>' + n + '</i>' : '') + '</a><div class="who"><span class="avatar">' + esc(m.name[0]) + '</span><span><b>' + esc(m.name) + '</b><small>' + esc(m.title) + '</small></span></div>' + (S.ctx.role === 'alumni' ? '<button class="btn sm" data-act="logout">Keluar</button>' : '');
    return '<header class="top"><button class="burger" data-act="menu" aria-label="Menu">☰</button><a class="logo" href="#/"><span class="logo-box">LOGO</span><span><b>Sunsal Alumni</b><small>Pelaporan Kegiatan</small></span></a><div class="top-r">' + right + '</div></header>';
  }

  function sidebar(route) {
    const cur = route.join('/') || homeOf(S.ctx.role);
    const ri = Object.keys(ROLES).indexOf(S.ctx.role) + 1;
    return '<aside class="side"><div class="side-role">' + ri + '. ' + ROLES[S.ctx.role] + '</div><nav>' + (unverified() ? NAV_UNVERIFIED : NAV[S.ctx.role]).map(([k, l, num]) => {
      if (k === 'h') return '<div class="nav-h">' + l + '</div>';
      const on = cur === k || (k !== 'laporan/baru' && cur.startsWith(k + '/') && !(k === 'laporan' && cur === 'laporan/baru'));
      const n = navCount(k);
      return '<a href="#/' + k + '" class="' + (on ? 'on' : '') + '"><span class="nav-l">' + (num ? '<span class="nav-n">' + num + '</span>' : '<span class="nav-n blank"></span>') + l + '</span>' + (n ? '<i>' + n + '</i>' : '') + '</a>';
    }).join('') + '</nav></aside>';
  }

  /* ================= router ================= */
  const parse = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const HOME = { pelapor: () => pgPelaporDash(), approver: () => pgQueue(), pusat: () => pgQueue(), admin: () => pgAdminDash(), publikasi: () => pgPubQueue(), teknis: () => pgScan(), alumni: () => pgUndanganSaya() };
  function resolve(p) {
    const role = S.ctx.role;
    const a = p[0] || homeOf(role);
    const only = (roles, fn) => (roles.includes(role) ? fn() : denied());
    if (unverified() && !['publik', 'peta'].includes(a)) return pgVerifikasi();
    if (role === 'publik' && a === 'undangan') return pgLogin(p.join('/'));
    switch (a) {
      case 'masuk': return role === 'publik' ? pgLogin() : '<div class="blocked"><h2>Anda sudah masuk</h2><p>Sebagai ' + esc(me().name) + '.</p><a class="btn primary" href="#/' + homeOf(role) + '">Ke halaman utama</a></div>';
      case 'dashboard': return HOME[role] ? HOME[role]() : pgPublicList();
      case 'laporan':
        if (p[1] === 'baru') return only(['pelapor'], () => pgForm(null));
        if (p[1] && p[2] === 'edit') return only(['pelapor'], () => pgForm(p[1]));
        if (p[1]) return ['publik', 'alumni', 'teknis'].includes(role) ? denied() : pgDetail(p[1]);
        return role === 'pelapor' ? pgPelaporList() : role === 'admin' ? pgAdminList() : denied();
      case 'konfirmasi': return only(['pelapor'], pgKonfirmasi);
      case 'riwayat': return only(['approver', 'pusat'], pgRiwayat);
      case 'notifikasi': return role === 'publik' ? denied() : pgNotif();
      case 'organisasi': return only(['admin'], pgOrg);
      case 'kategori': return only(['admin'], pgKategori);
      case 'akun': return only(['admin'], pgAkun);
      case 'penunjukan': return only(['admin'], pgPenunjukan);
      case 'pengaturan': return only(['admin'], pgPengaturan);
      case 'audit': return only(['admin'], pgAudit);
      case 'acara': return only(['admin', 'publikasi'], () => (p[1] === 'baru' ? pgAcaraForm(null) : p[2] === 'edit' ? pgAcaraForm(p[1]) : p[2] === 'undang' ? pgUndang(p[1]) : p[1] ? pgAcara(p[1], p[2]) : pgAcaraList()));
      case 'scan': return only(['teknis', 'admin'], () => pgScan(p[1]));
      case 'undangan': return only(['alumni'], () => (p[1] ? pgUndangan(p[1]) : pgUndanganSaya()));
      case 'terbit': return only(['publikasi'], pgTerbit);
      case 'publik': return p[1] ? pgPublicDetail(p[1]) : pgPublicList();
      case 'peta': return pgPeta();
      default: return notFound();
    }
  }
  const denied = (msg) => '<div class="blocked"><h2>⛔ Tidak ada akses</h2><p>' + (msg || 'Halaman ini tidak tersedia untuk peran <b>' + ROLES[S.ctx.role] + '</b>.') + '</p>' + note('Hak akses berbasis role + scope unit. Ganti peran lewat bilah WIREFRAME di atas.') + '</div>';
  const notFound = () => '<div class="blocked"><h2>Halaman tidak ditemukan</h2><p><a href="#/">Kembali ke beranda</a></p></div>';

  function render() {
    sweep();
    const route = parse();
    const page = resolve(route);
    document.body.classList.toggle('no-notes', !S.ui.notes);
    document.getElementById('app').innerHTML = wfbar() + '<div class="shell' + (S.ctx.role === 'publik' ? ' is-public' : '') + '">' + header() + sidebar(route) + '<main class="main">' + page + '</main></div><div class="scrim" data-act="menu"></div>';
    save();
  }

  /* ================= PELAPOR ================= */
  const pendingConfirm = unit => REP().filter(r => r.status === 'konfirmasi' && r.involved.some(i => i.unit === unit && i.confirmed == null));
  const yearsOf = rows => [...new Set(rows.map(r => (r.date || '').slice(0, 4)).filter(Boolean))].sort().reverse().map(y => [y, y]);
  const catOpts = () => CATS().map(c => [c.id, c.name]);

  function pgPelaporDash() {
    const u = S.ctx.unit, mine = REP().filter(r => r.orgUnit === u);
    const cnt = s => mine.filter(r => s.includes(r.status)).length;
    const rev = mine.filter(r => r.status === 'revisi'), conf = pendingConfirm(u);
    return pageHead('Dashboard Pelapor', esc(U(u).name) + ' · tingkat ' + U(u).level, '<a class="btn primary" href="#/laporan/baru">+ Buat Laporan</a>') +
      '<div class="stats">' + stat('Draft', cnt(['draft'])) + stat('Menunggu Persetujuan', cnt(['konfirmasi', 'menunggu'])) + stat('Perlu Revisi', cnt(['revisi']), rev.length ? 'hl' : '') + stat('Disetujui', cnt(['disetujui', 'siap'])) + stat('Dipublikasikan', cnt(['publik'])) + '</div>' +
      rev.map(r => alertBox('<b>Perlu revisi:</b> ' + esc(r.title) + '<p>' + esc(r.revisionNotes) + '</p><a class="btn sm primary" href="#/laporan/' + r.id + '/edit">Perbaiki sekarang</a>')).join('') +
      (conf.length ? alertBox('<b>' + conf.length + ' permintaan konfirmasi keterlibatan</b> dari unit lain. <a href="#/konfirmasi">Lihat →</a>') : '') +
      '<div class="grid2"><section class="card"><h3>Laporan terbaru unit</h3>' + reportTable(mine.slice(0, 5), ['title', 'date', 'status', 'pos']) + '<a class="more" href="#/laporan">Lihat semua →</a></section>' +
      '<section class="card"><h3>Notifikasi</h3>' + notifList(myNotifs().slice(0, 5)) + '<a class="more" href="#/notifikasi">Lihat semua →</a></section></div>' +
      note('Widget dashboard hanya menampilkan 5 data terbaru. Daftar lengkap dengan pencarian, filter, dan pagination ada di menu masing-masing.');
  }

  function pgPelaporList() {
    const all = S.reports.filter(r => r.orgUnit === S.ctx.unit);
    return pageHead('Laporan Unit', esc(U(S.ctx.unit).name), '<a class="btn primary" href="#/laporan/baru">+ Buat Laporan</a>') +
      '<section class="card">' + dataTable({
        key: 'plist', ent: 'reports', softDelete: true, rows: all, ph: 'Judul / nomor laporan',
        search: r => r.title + ' ' + r.no,
        filters: [
          { k: 'status', l: 'Status', opts: Object.entries(STATUS), fn: (r, v) => r.status === v },
          { k: 'cat', l: 'Kategori', opts: catOpts(), fn: (r, v) => r.cat === v },
          { k: 'year', l: 'Tahun', opts: yearsOf(all), fn: (r, v) => (r.date || '').startsWith(v) },
        ],
        cols: C(['no', 'title', 'date', 'scope', 'status', 'pos']),
        canDelete: r => r.status === 'draft',
        actions: r => r.status === 'draft' ? '<a class="btn sm" href="#/laporan/' + r.id + '/edit">Edit</a>' :
          r.status === 'revisi' ? '<a class="btn sm primary" href="#/laporan/' + r.id + '/edit">Perbaiki</a>' :
            r.status === 'ditolak' ? '<button class="btn sm" data-act="dup" data-id="' + r.id + '">Duplikasi</button>' : '<a class="btn sm ghost" href="#/laporan/' + r.id + '">Lihat</a>',
      }) + '</section>' +
      note('Pelapor hanya bisa menghapus (soft delete) laporan berstatus <b>Draft</b>. Laporan tempat unit ini menjadi pendukung ada di menu 4. Konfirmasi Keterlibatan.');
  }

  function pgKonfirmasi() {
    const u = S.ctx.unit, pend = pendingConfirm(u);
    const hist = REP().filter(r => r.involved.some(i => i.unit === u && i.confirmed != null));
    const inv = r => r.involved.find(x => x.unit === u);
    return pageHead('Konfirmasi Keterlibatan', 'Kegiatan unit lain yang mencatat ' + esc(U(u).name) + ' sebagai pihak terlibat') +
      note('Unit pendukung tidak membuat laporan duplikat. Laporan utama baru masuk antrean persetujuan setelah <b>semua</b> unit pendukung mengonfirmasi. Jika ditolak, laporan kembali ke pelapor untuk direvisi. Jika tidak merespons, Super Admin bisa meloloskannya.') +
      '<h3 class="sec-t">Menunggu jawaban (' + pend.length + ')</h3>' +
      (pend.length ? pend.map(r => {
        const i = inv(r);
        return '<section class="card conf"><div class="conf-h"><div><small class="mono">' + r.no + '</small><h3><a href="#/laporan/' + r.id + '">' + esc(r.title) + '</a></h3><p class="muted">Penyelenggara utama: ' + esc(U(r.orgUnit).name) + ' · ' + fd(r.date) + '</p></div>' + badge(r.status) + '</div>' +
          '<dl class="kv"><dt>Dicatat sebagai</dt><dd>' + INV[i.type] + '</dd><dt>Kontribusi</dt><dd>' + esc(i.contrib || '-') + '</dd><dt>PIC unit</dt><dd>' + esc(i.pic || '-') + '</dd></dl>' +
          '<div class="row-act"><button class="btn" data-act="conf-open" data-id="' + r.id + '" data-ok="0">Tidak sesuai / Tolak</button><button class="btn primary" data-act="conf-open" data-id="' + r.id + '" data-ok="1">Konfirmasi keterlibatan</button></div></section>';
      }).join('') : empty('Tidak ada permintaan konfirmasi saat ini.')) +
      '<section class="card"><h3>Riwayat konfirmasi</h3>' + dataTable({
        key: 'konf', rows: hist, ph: 'Judul / penyelenggara',
        search: r => r.title + ' ' + U(r.orgUnit).name,
        filters: [{ k: 'ans', l: 'Jawaban', opts: [['1', 'Dikonfirmasi'], ['0', 'Ditolak']], fn: (r, v) => String(inv(r).confirmed ? 1 : 0) === v }],
        cols: [['Laporan', r => '<a href="#/laporan/' + r.id + '">' + esc(r.title) + '</a>'], ['Penyelenggara utama', r => esc(U(r.orgUnit).name)], ['Peran unit', r => INV[inv(r).type]], ['Jawaban', r => confirmTag(inv(r))]],
        metaOf: r => ({ createdBy: r.createdBy, createdAt: r.createdAt, updatedBy: inv(r).confirmedBy || inv(r).pic, updatedAt: inv(r).confirmedAt || r.updatedAt }),
      }) + note('Riwayat konfirmasi tidak bisa dihapus karena menjadi dasar alur persetujuan.') + '</section>';
  }

  /* ---------- formulir laporan ---------- */
  const STEPS = ['Identitas', 'Penyelenggara', 'Cakupan & Lokasi', 'Isi Laporan', 'Peserta & PIC', 'Dokumentasi', 'Tinjau & Kirim'];
  const defaultScope = lv => ({ Pusat: 'nasional', Wilayah: 'wilayah', Cabang: 'cabang', Ranting: 'ranting', Rayon: 'rayon' })[lv];
  function blankForm() {
    const u = U(S.ctx.unit);
    return {
      title: '', cat: '', date: '', start: '', end: '', pj: '', scope: defaultScope(u.level), areas: [], areaCities: '',
      locType: 'luring', locName: '', address: '', city: u.city !== '—' ? u.city : '', prov: u.prov !== '—' ? u.prov : '', link: '',
      bg: '', desc: '', results: '', obstacles: '', followUp: '', total: '', pc: {}, breakdown: [], attendance: false,
      pic: { name: me().name, pos: '', contact: '' }, photos: [], video: '', involved: [],
      pubRequest: S.settings.publishDefault === 'semua', pubSummary: '', hideBreakdown: false, hideAddress: false, changeSummary: '', dupOk: false,
    };
  }
  const FORM_KEYS = ['title', 'cat', 'date', 'start', 'end', 'pj', 'scope', 'areaCities', 'locType', 'locName', 'address', 'city', 'prov', 'link', 'bg', 'desc', 'results', 'obstacles', 'followUp', 'attendance', 'video'];
  function fromReport(r) {
    const d = blankForm();
    FORM_KEYS.forEach(k => { if (r[k] != null) d[k] = r[k]; });
    d.total = r.total;
    d.areas = (r.areas || []).slice(); d.pc = Object.assign({}, r.pc); d.breakdown = JSON.parse(JSON.stringify(r.breakdown || []));
    d.pic = Object.assign({}, r.pic); d.photos = JSON.parse(JSON.stringify(r.photos || [])); d.involved = JSON.parse(JSON.stringify(r.involved || []));
    d.pubRequest = r.pub.request; d.pubSummary = r.pub.summary || ''; d.hideBreakdown = !!r.pub.hideBreakdown; d.hideAddress = !!r.pub.hideAddress;
    return d;
  }
  function applyForm(r, d) {
    FORM_KEYS.forEach(k => { r[k] = d[k]; });
    r.total = Number(d.total) || 0;
    r.areas = ['lintas', 'nasional'].includes(d.scope) ? d.areas.slice() : [];
    r.pc = {}; Object.keys(d.pc).forEach(k => { if (Number(d.pc[k])) r.pc[k] = Number(d.pc[k]); });
    r.breakdown = d.breakdown.filter(b => b.prov || b.city).map(b => ({ prov: b.prov, city: b.city, count: Number(b.count) || 0 }));
    r.pic = Object.assign({}, d.pic); r.photos = JSON.parse(JSON.stringify(d.photos));
    r.involved = d.involved.filter(i => i.unit).map(i => ({ unit: i.unit, type: i.type, contrib: i.contrib, pic: i.pic, ...confOf(i, r) }));
    r.pub = Object.assign(r.pub || {}, { request: S.settings.publishDefault === 'semua' ? true : !!d.pubRequest, summary: d.pubSummary, hideBreakdown: d.hideBreakdown, hideAddress: d.hideAddress });
  }

  function validate(d, f) {
    const e = [], E = (step, msg) => e.push({ step, msg });
    if (!String(d.title || '').trim()) E(0, 'Judul kegiatan wajib diisi.');
    if (!d.cat) E(0, 'Kategori wajib dipilih.');
    if (!d.date) E(0, 'Tanggal kegiatan wajib diisi.');
    else if (d.date > today()) E(0, 'Tanggal kegiatan setelah hari ini. Modul ini hanya untuk laporan realisasi.');
    const units = d.involved.map(i => i.unit);
    if (units.some(x => !x)) E(1, 'Ada baris unit pendukung yang belum dipilih unitnya.');
    if (new Set(units.filter(Boolean)).size !== units.filter(Boolean).length) E(1, 'Unit pendukung tercatat lebih dari sekali.');
    if (['lintas', 'nasional'].includes(d.scope) && !d.areas.length) E(2, 'Cakupan lintas wilayah/nasional wajib mencantumkan provinsi yang terlibat.');
    if (d.locType !== 'daring' && !String(d.locName || '').trim()) E(2, 'Nama tempat wajib diisi untuk kegiatan luring/hybrid.');
    if (!String(d.desc || '').trim()) E(3, 'Uraian pelaksanaan wajib diisi.');
    if (!String(d.results || '').trim()) E(3, 'Hasil / capaian wajib diisi.');
    if (!Number(d.total)) E(4, 'Jumlah total peserta wajib diisi.');
    const sum = PCN().reduce((a, c) => a + (Number(d.pc[c]) || 0), 0);
    if (sum > Number(d.total || 0)) E(4, 'Jumlah per kategori (' + sum + ') melebihi total peserta (' + (d.total || 0) + ').');
    if (d.photos.length < 1) E(5, 'Minimal 1 foto kegiatan.');
    if (d.photos.length > S.settings.maxPhotos) E(5, 'Maksimal ' + S.settings.maxPhotos + ' foto.');
    const r = f.id && RP(f.id);
    if (r && r.status === 'revisi' && !String(d.changeSummary || '').trim()) E(6, 'Ringkasan perubahan wajib diisi saat mengirim ulang revisi.');
    return e;
  }

  const fld = (label, input, o) => { o = o || {}; return '<label class="field ' + (o.cls || '') + '"><span>' + label + (o.req ? ' <em>*</em>' : '') + '</span>' + input + (o.hint ? '<small class="hint">' + o.hint + '</small>' : '') + '</label>'; };
  const inp = (f, v, type, extra) => '<input type="' + (type || 'text') + '" data-f="' + f + '" value="' + esc(v) + '" ' + (extra || '') + '>';
  const ta = (f, v, rows) => '<textarea data-f="' + f + '" rows="' + (rows || 3) + '">' + esc(v) + '</textarea>';
  const sel = (f, v, pairs, rr) => '<select data-f="' + f + '"' + (rr ? ' data-rr' : '') + '>' + opt(pairs, v) + '</select>';
  const chk = (f, v, label, rr) => '<label class="chk"><input type="checkbox" data-f="' + f + '"' + (rr ? ' data-rr' : '') + (v ? ' checked' : '') + '> ' + label + '</label>';

  const STEPFN = [
    (f, d) => '<div class="fgrid">' +
      fld('Nomor laporan', '<input value="' + (f.id ? esc(RP(f.id).no) : 'Dibuat otomatis saat disimpan') + '" disabled>') +
      fld('Kategori', sel('cat', d.cat, [['', '— Pilih kategori —'], ...CATS().filter(c => c.active).map(c => [c.id, c.name])]), { req: 1 }) +
      fld('Judul kegiatan', inp('title', d.title, 'text', 'placeholder="mis. Pengajian Rutin Alumni…"'), { req: 1, cls: 'span2' }) +
      fld('Tanggal kegiatan', inp('date', d.date, 'date', 'max="' + today() + '"'), { req: 1, hint: 'Laporan realisasi: tidak boleh setelah hari ini.' }) +
      '<div class="fgrid2">' + fld('Waktu mulai', inp('start', d.start, 'time')) + fld('Waktu selesai', inp('end', d.end, 'time')) + '</div></div>',

    (f, d) => {
      const u = U(S.ctx.unit);
      return '<div class="fgrid">' +
        fld('Tingkat penyelenggara', '<input value="' + u.level + '" disabled>', { hint: 'Otomatis dari unit utama, dan inilah yang menentukan jalur persetujuan.' }) +
        fld('Unit penyelenggara utama', '<select disabled><option>' + esc(u.name) + '</option></select>', { req: 1, hint: 'Hanya unit dalam kewenangan Anda.' }) +
        fld('Penanggung jawab kegiatan', inp('pj', d.pj)) +
        fld('Nama pelapor', '<input value="' + esc(me().name) + '" disabled>') + '</div>' +
        '<div class="sub-h"><h4>Penyelenggara bersama / pendukung</h4><button class="btn sm" data-act="inv-add">+ Tambah unit</button></div>' +
        (d.involved.length ? d.involved.map((i, ix) => '<div class="rowcard"><div class="fgrid">' +
          fld('Unit / daerah', sel('involved.' + ix + '.unit', i.unit, [['', '— Pilih unit —'], ...UNITS().filter(x => x.id !== S.ctx.unit && (x.status === 'Aktif' || x.id === i.unit)).map(x => [x.id, x.level + ' · ' + x.name])], true), { req: 1 }) +
          fld('Jenis keterlibatan', sel('involved.' + ix + '.type', i.type, Object.entries(INV), true)) +
          fld('Deskripsi kontribusi', inp('involved.' + ix + '.contrib', i.contrib, 'text', 'placeholder="tempat, peserta, konsumsi, dana, perlengkapan, tenaga…"'), { cls: 'span2' }) +
          fld('PIC unit (opsional)', inp('involved.' + ix + '.pic', i.pic)) +
          '<div class="rc-foot">' + (i.unit ? confirmTag(confOf(i, f.id && RP(f.id))) : '') + '<button class="btn sm ghost" data-act="inv-del" data-i="' + ix + '">Hapus</button></div></div></div>').join('')
          : empty('Belum ada unit pendukung. Lewati jika kegiatan diselenggarakan sendiri.')) +
        note('Setelah laporan dikirim, setiap unit di atas menerima permintaan konfirmasi. Laporan <b>menunggu</b> sampai semua unit mengonfirmasi, baru masuk jalur persetujuan. Mengubah peran atau kontribusi unit yang sudah konfirmasi berarti unit itu harus konfirmasi ulang.');
    },

    (f, d) => {
      const need = ['lintas', 'nasional'].includes(d.scope);
      return '<div class="fgrid">' + fld('Cakupan kegiatan', sel('scope', d.scope, Object.entries(SCOPE), true), { req: 1, hint: 'Dipakai untuk filter, statistik & publikasi. <b>Tidak</b> mengubah jalur persetujuan.' }) + '</div>' +
        (need ? '<fieldset class="fs"><legend>Provinsi yang terlibat <em>*</em></legend><div class="chks">' + PROVS.map(p => '<label class="chk"><input type="checkbox" data-farr="areas" value="' + p + '"' + (d.areas.includes(p) ? ' checked' : '') + '> ' + p + '</label>').join('') + '</div>' +
          fld('Kabupaten/kota yang terlibat (opsional)', inp('areaCities', d.areaCities, 'text', 'placeholder="pisahkan dengan koma"')) + '</fieldset>' : '') +
        '<fieldset class="fs"><legend>Lokasi</legend><div class="radios">' + [['luring', 'Luring'], ['daring', 'Daring'], ['hybrid', 'Hybrid']].map(([k, l]) => '<label class="chk"><input type="radio" name="locType" data-f="locType" data-rr value="' + k + '"' + (d.locType === k ? ' checked' : '') + '> ' + l + '</label>').join('') + '</div><div class="fgrid">' +
        (d.locType !== 'daring' ? fld('Nama tempat', inp('locName', d.locName), { req: 1 }) + fld('Alamat', inp('address', d.address)) + fld('Kabupaten/Kota', inp('city', d.city)) + fld('Provinsi', sel('prov', d.prov, [['', '— Pilih —'], ...PROVS.map(p => [p, p])])) : '') +
        (d.locType !== 'luring' ? fld('Tautan / keterangan daring (opsional)', inp('link', d.link), { cls: 'span2' }) : '') + '</div></fieldset>';
    },

    (f, d) => '<div class="fgrid1">' + fld('Latar belakang / tujuan', ta('bg', d.bg)) + fld('Uraian pelaksanaan', ta('desc', d.desc, 4), { req: 1 }) +
      fld('Hasil / capaian', ta('results', d.results, 4), { req: 1 }) + fld('Kendala', ta('obstacles', d.obstacles, 2)) + fld('Tindak lanjut', ta('followUp', d.followUp, 2)) + '</div>',

    (f, d) => {
      const pcs = PCN(), sum = pcs.reduce((a, c) => a + (Number(d.pc[c]) || 0), 0);
      const lintas = ['lintas', 'nasional', 'wilayah'].includes(d.scope);
      return '<div class="fgrid">' + fld('Jumlah total peserta', inp('total', d.total, 'number', 'min="0" data-num data-rr'), { req: 1 }) + '</div>' +
        '<fieldset class="fs"><legend>Kategori peserta</legend><div class="fgrid4">' + pcs.map(c => fld(esc(c), inp('pc.' + c, d.pc[c] == null ? '' : d.pc[c], 'number', 'min="0" data-num data-rr'))).join('') + '</div>' +
        '<small class="hint ' + (sum > Number(d.total || 0) ? 'warn-txt' : '') + '">Jumlah per kategori: ' + sum + ' dari total ' + (d.total || 0) + '</small></fieldset>' +
        '<fieldset class="fs"><legend>Rincian asal peserta ' + (lintas ? '(dianjurkan)' : '(opsional)') + '</legend>' +
        d.breakdown.map((b, ix) => '<div class="bd-row">' + sel('breakdown.' + ix + '.prov', b.prov, [['', 'Provinsi'], ...PROVS.map(p => [p, p])]) + inp('breakdown.' + ix + '.city', b.city, 'text', 'placeholder="Kab/Kota"') + inp('breakdown.' + ix + '.count', b.count, 'number', 'min="0" placeholder="Jumlah" data-num') + '<button class="btn sm ghost" data-act="bd-del" data-i="' + ix + '">✕</button></div>').join('') +
        '<button class="btn sm" data-act="bd-add">+ Tambah baris</button></fieldset>' +
        (S.settings.attendanceUpload ? '<fieldset class="fs"><legend>Daftar hadir (opsional)</legend><div class="upload">' + (d.attendance ? '📄 daftar-hadir.pdf <button class="btn sm ghost" data-act="att-del">Hapus</button>' : '<button class="btn sm" data-act="att-add">Unggah daftar hadir</button>') + '</div><small class="hint">🔒 Akses terbatas: ' + S.settings.attendanceAccess.join(', ') + '. Tidak pernah tampil publik.</small></fieldset>' : '') +
        '<fieldset class="fs"><legend>PIC kegiatan</legend><div class="fgrid">' + fld('Nama PIC', inp('pic.name', d.pic.name)) + fld('Jabatan / posisi', inp('pic.pos', d.pic.pos)) + fld('Kontak internal', inp('pic.contact', d.pic.contact, 'tel'), { hint: 'Tidak ditampilkan ke publik.' }) + '</div></fieldset>';
    },

    (f, d) => '<p class="muted">Minimal 1 foto, maksimal ' + S.settings.maxPhotos + '. Format ' + esc(S.settings.photoFormats) + ', maks. ' + S.settings.maxPhotoMB + ' MB per foto.</p><div class="pgrid">' +
      d.photos.map((p, ix) => '<div class="pcell' + (p.cover ? ' is-cover' : '') + '"><div class="img-ph"><span>FOTO ' + (ix + 1) + '</span>' + (p.cover ? '<i class="ph-tag">SAMPUL</i>' : '') + '</div>' +
        inp('photos.' + ix + '.cap', p.cap, 'text', 'placeholder="Keterangan foto"') +
        '<div class="pc-act"><button class="btn sm' + (p.cover ? ' primary' : '') + '" data-act="ph-cover" data-i="' + ix + '">' + (p.cover ? '✓ Sampul' : 'Jadikan sampul') + '</button><button class="btn sm ghost" data-act="ph-del" data-i="' + ix + '">Hapus</button></div></div>').join('') +
      (d.photos.length < S.settings.maxPhotos ? '<button class="pcell add" data-act="ph-add"><span>＋<br>Unggah foto</span></button>' : '') + '</div>' +
      fld('Tautan video / dokumentasi eksternal (opsional)', inp('video', d.video, 'url', 'placeholder="https://"'), { hint: 'Video unggahan: ' + esc(S.settings.videoFormats) + ', maks. ' + S.settings.maxVideoMB + ' MB.' }) +
      note('Setiap unggahan divalidasi jenis & ukuran file, lalu dipindai sebelum disimpan.'),

    (f, d) => {
      const errs = validate(d, f), r = f.id && RP(f.id), isRev = r && r.status === 'revisi';
      const sims = similar(d, f.id, S.ctx.unit);
      const chain = chainOf(S.ctx.unit);
      const pend = d.involved.filter(i => i.unit && !invOk(confOf(i, r)));
      const who = r || { reporter: me().name };
      let out = '';
      out += '<div class="review-grid"><section class="rv"><h4>Ringkasan</h4><dl class="kv"><dt>Judul</dt><dd>' + esc(d.title || '–') + '</dd><dt>Tanggal</dt><dd>' + fd(d.date) + '</dd><dt>Kategori</dt><dd>' + esc(CAT(d.cat)) + '</dd><dt>Cakupan</dt><dd>' + SCOPE[d.scope] + '</dd><dt>Peserta</dt><dd>' + (d.total || 0) + ' orang</dd><dt>Foto</dt><dd>' + d.photos.length + '</dd><dt>Unit pendukung</dt><dd>' + (d.involved.filter(i => i.unit).map(i => esc(U(i.unit).name)).join(', ') || '–') + '</dd></dl></section>';
      out += '<section class="rv"><h4>Alur setelah dikirim</h4><ol class="flow">' + (pend.length ? '<li>Konfirmasi ' + pend.length + ' unit pendukung</li>' : '') + chain.map(c => '<li>' + esc(c === 'P' ? 'Pusat — Ketua Umum / Pejabat Ditunjuk' : (S.settings.approverTitles[U(c).level] || '') + ' · ' + U(c).name) + (skipWhy(who, c) ? ' <span class="tag wait">Dilewati</span><br><small>' + skipWhy(who, c) + '</small>' : '') + '</li>').join('') + '<li>' + (S.settings.publishMode === 'otomatis' ? 'Publikasi otomatis' : 'Admin Publikasi menerbitkan') + '</li></ol>' +
        (isRev ? '<p class="hint">Setelah dikirim ulang: <b>' + (r.revisionMode === 'restart' ? 'pemeriksaan diulang dari tingkat pertama' : 'kembali ke ' + esc(unitLabel(r.chain[r.revisionStep]))) + '</b>, sesuai pilihan approver.</p>' : '') + '</section></div>';
      out += '<fieldset class="fs"><legend>Publikasi</legend>' +
        (S.settings.publishDefault === 'permintaan' ? chk('pubRequest', d.pubRequest, 'Ajukan publikasi ke halaman publik setelah disetujui') : '<p class="hint">Sesuai pengaturan Admin Pusat, semua laporan yang disetujui final otomatis diajukan untuk publikasi.</p>') +
        fld('Ringkasan publik', ta('pubSummary', d.pubSummary, 2), { hint: 'Teks singkat untuk halaman publik.' }) +
        '<div class="chks">' + chk('hideBreakdown', d.hideBreakdown, 'Sembunyikan rincian asal peserta dari publik') + chk('hideAddress', d.hideAddress, 'Tampilkan lokasi hanya sampai kab/kota') + '</div></fieldset>';
      if (isRev) out += '<fieldset class="fs"><legend>Ringkasan perubahan <em>*</em></legend>' + ta('changeSummary', d.changeSummary, 2) + '<small class="hint">Tersimpan sebagai versi v' + (r.version + 1) + '. Versi lama tidak ditimpa.</small></fieldset>';
      if (sims.length) out += alertBox('<b>⚠ Kemungkinan laporan ganda</b><p>Ada laporan lain pada tanggal yang sama dengan penyelenggara/unit atau judul yang mirip:</p><ul>' + sims.map(s => '<li><a href="#/laporan/' + s.id + '" target="_blank">' + esc(s.no) + ' — ' + esc(s.title) + '</a> (' + esc(U(s.orgUnit).name) + ')</li>').join('') + '</ul>' + chk('dupOk', d.dupOk, 'Saya pastikan ini kegiatan berbeda, bukan laporan ganda', true), 'warn');
      if (errs.length) out += alertBox('<b>Belum bisa dikirim. Lengkapi dulu:</b><ul>' + errs.map(e => '<li><a href="#" data-act="gostep" data-i="' + e.step + '">' + STEPS[e.step] + '</a>: ' + e.msg + '</li>').join('') + '</ul>', 'warn');
      return out;
    },
  ];

  function pgForm(id) {
    let r = null;
    if (id) {
      r = RP(id);
      if (!r || r.deletedAt) return notFound();
      if (r.orgUnit !== S.ctx.unit) return denied('Hanya penyelenggara utama yang dapat mengedit laporan ini.');
      if (!['draft', 'revisi'].includes(r.status)) return denied('Laporan berstatus <b>' + STATUS[r.status] + '</b> tidak dapat diedit pelapor.');
    }
    const key = (id || 'new') + '@' + S.ctx.unit;
    if (!S.ui.form || S.ui.form.key !== key) S.ui.form = { key, id: id || null, step: 0, data: r ? fromReport(r) : blankForm() };
    const f = S.ui.form, d = f.data, errs = validate(d, f), isRev = r && r.status === 'revisi';
    const sims = similar(d, f.id, S.ctx.unit);
    const blocked = errs.length || (sims.length && !d.dupOk);
    const last = f.step === STEPS.length - 1;
    return '<a class="back" href="#/' + (id ? 'laporan/' + id : 'laporan') + '">← Kembali</a>' +
      pageHead(isRev ? 'Perbaiki Laporan' : id ? 'Edit Draft Laporan' : 'Buat Laporan Realisasi', esc(U(S.ctx.unit).name) + ' · hanya untuk kegiatan yang <b>sudah</b> dilaksanakan', '<button class="btn" data-act="save-draft">' + (isRev ? 'Simpan sementara' : 'Simpan draft') + '</button>') +
      (isRev ? alertBox('<b>Catatan revisi dari ' + esc(r.revisionBy) + '</b><p>' + esc(r.revisionNotes) + '</p>') : '') +
      '<ol class="stepper">' + STEPS.map((s, i) => '<li class="' + (i === f.step ? 'on' : '') + (errs.some(e => e.step === i) && i < f.step ? ' err' : '') + '"><button data-act="gostep" data-i="' + i + '"><b>' + (i + 1) + '</b><span>' + s + '</span></button></li>').join('') + '</ol>' +
      '<section class="card form"><h3>' + (f.step + 1) + '. ' + STEPS[f.step] + '</h3>' + STEPFN[f.step](f, d) + '</section>' +
      '<div class="form-nav">' + (f.step ? '<button class="btn" data-act="step" data-d="-1">← Sebelumnya</button>' : '<span></span>') +
      (last ? '<button class="btn primary" data-act="submit-form"' + (blocked ? ' disabled' : '') + '>' + (isRev ? 'Kirim Ulang' : 'Kirim Laporan') + '</button>' : '<button class="btn primary" data-act="step" data-d="1">Berikutnya →</button>') + '</div>';
  }

  /* ---------- detail laporan ---------- */
  function tracker(r) {
    if (!r.chain) return '';
    const items = [];
    if (r.involved.length) {
      const allOk = r.involved.every(invOk);
      items.push('<li class="t-' + (r.status === 'konfirmasi' ? 'now' : allOk ? 'done' : 'todo') + '"><span class="dot">' + (allOk ? '✓' : '◷') + '</span><b>Konfirmasi pendukung</b><small>' + r.involved.filter(invOk).length + '/' + r.involved.length + ' unit</small></li>');
    }
    r.chain.forEach((u, i) => {
      const ap = r.approvals.filter(a => a.seq === i).slice(-1)[0];
      let st = 'todo';
      if (APPROVED.includes(r.status)) st = 'done';
      else if (r.status === 'menunggu') st = i < r.step ? 'done' : i === r.step ? 'now' : 'todo';
      else if (r.status === 'revisi') st = i < r.revisionStep ? 'done' : i === r.revisionStep && ap && ap.decision === 'revisi' ? 'rev' : 'todo';
      else if (r.status === 'ditolak') st = i < r.step ? 'done' : i === r.step ? 'rej' : 'todo';
      else if (r.status === 'konfirmasi') st = i < r.step ? 'done' : 'todo';
      const skip = st === 'done' && ap && ap.decision === 'lewati';
      if (skip) st = 'todo';
      const small = skip ? 'Dilewati: ' + esc(ap.notes) : st === 'done' && ap ? esc(ap.user) + ' · ' + fd(ap.at) : st === 'now' ? 'Menunggu ' + dur(r.waitingSince) : st === 'rev' ? 'Minta revisi' : st === 'rej' ? 'Ditolak' : 'Belum';
      items.push('<li class="t-' + st + '"><span class="dot">' + (st === 'done' ? '✓' : st === 'rej' ? '✕' : st === 'rev' ? '!' : skip ? '–' : i + 1) + '</span><b>' + esc(u === 'P' ? 'Pusat' : U(u).name) + '</b><small>' + small + '</small></li>');
    });
    items.push('<li class="t-' + (r.status === 'publik' ? 'done' : r.status === 'siap' ? 'now' : 'todo') + '"><span class="dot">' + (r.status === 'publik' ? '✓' : '◎') + '</span><b>Publikasi</b><small>' + (r.status === 'publik' ? fd(r.publishedAt) : r.status === 'siap' ? 'Siap terbit' : '–') + '</small></li>');
    return '<ol class="track">' + items.join('') + '</ol>';
  }

  const TABS = [['ringkas', 'Ringkasan'], ['pihak', 'Penyelenggara'], ['peserta', 'Peserta'], ['dok', 'Dokumentasi'], ['riwayat', 'Riwayat Persetujuan'], ['versi', 'Versi & Audit'], ['pub', 'Publikasi']];

  function pgDetail(id) {
    const r = RP(id);
    if (!r) return notFound();
    if (!canView(r)) return r.deletedAt ? notFound() : denied('Laporan ini berada di luar kewenangan peran/unit Anda.');
    if (S.ui.tabFor !== id) { S.ui.tab = 'ringkas'; S.ui.tabFor = id; }
    const role = S.ctx.role, a = actState(r), own = role === 'pelapor' && r.orgUnit === S.ctx.unit;
    const myInv = role === 'pelapor' && !own ? r.involved.find(i => i.unit === S.ctx.unit) : null;
    const b = [];
    if (r.deletedAt) b.push('<button class="btn primary" data-act="srestore" data-ent="reports" data-id="' + id + '">↺ Pulihkan</button>');
    else {
      if (own && r.status === 'draft') b.push('<a class="btn primary" href="#/laporan/' + id + '/edit">Lanjutkan edit</a>');
      if (own && r.status === 'revisi') b.push('<a class="btn primary" href="#/laporan/' + id + '/edit">Perbaiki & kirim ulang</a>');
      if (own && r.status === 'ditolak') b.push('<button class="btn primary" data-act="dup" data-id="' + id + '">Duplikasi jadi draft baru</button>');
      if (a === 'yes') b.push('<button class="btn primary" data-act="decide" data-id="' + id + '">Ambil keputusan</button>');
      if (role === 'publikasi' && r.status === 'siap') b.push('<button class="btn primary" data-act="pub-open" data-id="' + id + '">Tinjau & publikasikan</button>');
      if (role === 'publikasi' && r.status === 'publik') b.push('<button class="btn" data-act="pub-open" data-id="' + id + '">Edit tampilan publikasi</button>');
      if ((role === 'publikasi' || role === 'admin') && r.status === 'publik') b.push('<button class="btn" data-act="archive" data-id="' + id + '">Arsipkan</button>');
      if ((role === 'publikasi' || role === 'admin') && r.status === 'arsip') b.push('<button class="btn" data-act="restore" data-id="' + id + '">Pulihkan dari arsip</button>');
      if (r.status === 'publik') b.push('<a class="btn" href="#/publik/' + id + '">Lihat di publik ↗</a>');
      if (role === 'admin' && r.status === 'konfirmasi') b.push('<button class="btn primary" data-act="waive" data-id="' + id + '">Loloskan tanpa konfirmasi</button>');
      if (role === 'admin') b.push('<button class="btn" data-act="export" data-t="PDF laporan">Ekspor PDF</button>');
      if ((own && r.status === 'draft') || role === 'admin') b.push('<button class="btn ghost" data-act="sdel" data-ent="reports" data-id="' + id + '">Hapus</button>');
    }

    const ban = [];
    if (r.deletedAt) ban.push(alertBox('<b>🗑 Laporan ini sudah dihapus (soft delete)</b> oleh ' + esc(r.deletedBy) + ' pada ' + fdt(r.deletedAt) + (r.deleteNote ? '. Alasan: ' + esc(r.deleteNote) : '') + '. Laporan tidak ikut proses apa pun sampai dipulihkan.', 'dark'));
    if (a === 'conflict') ban.push(alertBox('<b>Anda adalah pelapor laporan ini.</b> Kebijakan anti-konflik kepentingan aktif, jadi keputusan harus diambil approver lain pada tingkat yang sama.', 'warn'));
    if (a === 'inactive') ban.push(alertBox('<b>Penugasan Anda sebagai pejabat Pusat ' + centralWhy(person()) + '</b>. Tugas persetujuan dialihkan ke pejabat yang masih aktif.', 'warn'));
    if (r.status === 'menunggu' && !r.deletedAt && curUnit(r) === 'P' && !deciders(r, 'P').length) ban.push(alertBox('<b>Tidak ada pejabat Pusat yang bisa memutuskan laporan ini.</b> Tingkat Pusat tidak bisa dilewati, jadi laporan menunggu Super Admin menunjuk pejabat lain di menu 4.', 'warn'));
    const myU = myApproverUnit();
    if (myU && r.status === 'menunggu' && !a && r.chain.includes(myU)) {
      const idx = r.chain.indexOf(myU);
      ban.push(alertBox(idx > r.step ? 'Laporan belum sampai ke tingkat Anda. Saat ini di <b>' + esc(unitLabel(curUnit(r))) + '</b>.' : (r.approvals.some(x => x.unit === myU && x.decision !== 'lewati') ? 'Tingkat Anda sudah memproses laporan ini.' : 'Tingkat Anda dilewati.') + ' Saat ini di <b>' + esc(unitLabel(curUnit(r))) + '</b>.'));
    }
    if (r.status === 'revisi') ban.push(alertBox('<b>Perlu revisi</b> — dari ' + esc(r.revisionBy) + '<p>' + esc(r.revisionNotes) + '</p><small>Setelah diperbaiki: ' + (r.revisionMode === 'restart' ? 'pemeriksaan diulang dari tingkat pertama.' : 'kembali ke ' + esc(unitLabel(r.chain[r.revisionStep])) + '.') + '</small>'));
    if (r.status === 'ditolak') ban.push(alertBox('<b>Ditolak</b><p>' + esc(r.rejectReason) + '</p>' + (own ? '<small>Laporan yang ditolak bersifat final. Isinya bisa diduplikasi menjadi draft baru.</small>' : ''), 'dark'));
    if (r.status === 'konfirmasi') ban.push(alertBox('<b>Menunggu konfirmasi unit pendukung</b> sebelum masuk jalur persetujuan.<ul>' + r.involved.map(i => '<li>' + esc(U(i.unit).name) + ' — ' + confirmTag(i) + '</li>').join('') + '</ul>'));
    if (r.status === 'disetujui') ban.push(alertBox('Disetujui final. Pelapor tidak mengajukan publikasi, jadi laporan tidak tampil di halaman publik.'));
    if (r.duplicatedFrom) ban.push(alertBox('Diduplikasi dari laporan ditolak <b>' + esc(r.duplicatedFrom) + '</b>.'));
    if (myInv) ban.push(alertBox('<b>Unit Anda tercatat sebagai ' + INV[myInv.type].toLowerCase() + '.</b> Anda hanya bisa melihat laporan ini dan tidak membuat laporan duplikat. ' +
      (myInv.confirmed == null && r.status === 'konfirmasi' ? '<div class="row-act"><button class="btn sm" data-act="conf-open" data-id="' + id + '" data-ok="0">Tidak sesuai</button><button class="btn sm primary" data-act="conf-open" data-id="' + id + '" data-ok="1">Konfirmasi</button></div>' : confirmTag(myInv))));

    const t = S.ui.tab;
    const back = role === 'pelapor' || role === 'admin' ? 'laporan' : 'dashboard';
    return '<a class="back" href="#/' + back + '">← Kembali</a>' +
      '<div class="ph"><div><small class="mono">' + esc(r.no) + ' · v' + r.version + '</small><h1>' + esc(r.title) + '</h1><p class="muted">' + esc(U(r.orgUnit).name) + ' · ' + fd(r.date) + ' · ' + esc(CAT(r.cat)) + '</p>' + badge(r.status) +
      '<p class="meta-line">Created: ' + esc(r.createdBy) + ', ' + fdt(r.createdAt) + ' · Updated: ' + esc(r.updatedBy) + ', ' + fdt(r.updatedAt) + '</p></div><div class="ph-act">' + b.join('') + '</div></div>' +
      ban.join('') + '<section class="card"><h3>Jalur persetujuan</h3>' + (r.chain ? tracker(r) : '<p class="muted">Jalur ditentukan saat laporan dikirim: ' + chainOf(r.orgUnit).map(unitLabel).map(esc).join(' → ') + '</p>') +
      note('Jalur ditentukan oleh <b>tingkat penyelenggara utama</b> (' + U(r.orgUnit).level + '), bukan cakupan (' + SCOPE[r.scope] + '). Jika satu unit punya beberapa approver, keputusan pertama yang berlaku.') + '</section>' +
      '<div class="tabs">' + TABS.map(([k, l]) => '<button class="' + (t === k ? 'on' : '') + '" data-act="tab" data-tab="' + k + '">' + l + '</button>').join('') + '</div>' +
      '<section class="card tabbody">' + ({ ringkas: tabRingkas, pihak: tabPihak, peserta: tabPeserta, dok: tabDok, riwayat: tabRiwayat, versi: tabVersi, pub: tabPub })[t](r) + '</section>';
  }

  const tabRingkas = r => '<div class="grid2"><dl class="kv"><dt>Kategori</dt><dd>' + esc(CAT(r.cat)) + '</dd><dt>Tanggal & waktu</dt><dd>' + fd(r.date) + ' · ' + (r.start || '–') + '–' + (r.end || '–') + '</dd><dt>Tingkat penyelenggara</dt><dd>' + U(r.orgUnit).level + '</dd><dt>Penyelenggara utama</dt><dd>' + esc(U(r.orgUnit).name) + '</dd><dt>Penanggung jawab</dt><dd>' + esc(r.pj || '–') + '</dd><dt>Pelapor</dt><dd>' + esc(r.reporter) + '</dd></dl>' +
    '<dl class="kv"><dt>Cakupan</dt><dd>' + SCOPE[r.scope] + '</dd>' + (r.areas.length ? '<dt>Provinsi terlibat</dt><dd>' + r.areas.map(esc).join(', ') + '</dd>' : '') + (r.areaCities ? '<dt>Kab/kota terlibat</dt><dd>' + esc(r.areaCities) + '</dd>' : '') + '<dt>Lokasi</dt><dd>' + locText(r) + '</dd><dt>Peserta</dt><dd>' + r.total + ' orang</dd><dt>Dikirim</dt><dd>' + fdt(r.submittedAt) + '</dd></dl></div>' +
    sec('Latar belakang / tujuan', r.bg) + sec('Uraian pelaksanaan', r.desc) + sec('Hasil / capaian', r.results) + sec('Kendala', r.obstacles) + sec('Tindak lanjut', r.followUp);

  const tabPihak = r => table(['Unit', 'Tingkat', 'Peran', 'Kontribusi', 'PIC', 'Konfirmasi'],
    [['<b>' + esc(U(r.orgUnit).name) + '</b>', U(r.orgUnit).level, '<b>Penyelenggara utama</b>', '–', esc(r.pj || '–'), '–'], ...r.involved.map(i => [esc(U(i.unit).name), U(i.unit).level, INV[i.type], esc(i.contrib || '–'), esc(i.pic || '–'), confirmTag(i) + (i.note ? '<br><small>' + esc(i.note) + '</small>' : '')])]) +
    note('Satu kegiatan memiliki satu penyelenggara utama. Unit pendukung bisa melihat dan mengonfirmasi, tetapi tidak membuat laporan duplikat.');

  const tabPeserta = r => '<div class="grid2"><div><h4>Total: ' + r.total + ' orang</h4>' + bars(Object.entries(r.pc)) + '</div><div><h4>PIC kegiatan <span class="tag">🔒 internal</span></h4><dl class="kv"><dt>Nama</dt><dd>' + esc(r.pic.name || '–') + '</dd><dt>Jabatan</dt><dd>' + esc(r.pic.pos || '–') + '</dd><dt>Kontak</dt><dd>' + esc(r.pic.contact || '–') + '</dd></dl>' +
    '<h4>Daftar hadir <span class="tag">🔒 akses terbatas</span></h4>' + (r.attendance ? (canAttend(r) ? '<p>📄 daftar-hadir.pdf</p>' : '<p class="muted">Dilampirkan, tetapi Anda tidak punya akses.</p>') : '<p class="muted">Tidak dilampirkan.</p>') + '</div></div>' +
    '<h4>Rincian asal peserta</h4>' + table(['Provinsi', 'Kab/Kota', 'Jumlah'], r.breakdown.map(b => [esc(b.prov), esc(b.city || '–'), b.count]));

  function tabDok(r) {
    const mod = S.ctx.role === 'admin' || S.ctx.role === 'publikasi';
    return '<div class="pgrid">' + r.photos.map((p, i) => '<div class="pcell' + (p.cover ? ' is-cover' : '') + (p.hidden ? ' is-hidden' : '') + '"><div class="img-ph"><span>FOTO ' + (i + 1) + '</span>' + (p.cover ? '<i class="ph-tag">SAMPUL</i>' : '') + (p.hidden ? '<i class="ph-hid">Disembunyikan dari publik</i>' : '') + '</div><small>' + esc(p.cap) + '</small>' +
      (mod ? '<button class="btn sm ghost" data-act="hidephoto" data-id="' + r.id + '" data-i="' + i + '">' + (p.hidden ? 'Tampilkan' : 'Sembunyikan') + '</button>' : '') + '</div>').join('') + '</div>' +
      (r.video ? '<p>🎬 ' + esc(r.video) + '</p>' : '') + (mod ? note('Moderasi: foto yang tidak layak tayang disembunyikan dari publik <b>tanpa</b> dihapus dari arsip internal.') : '');
  }

  function tabRiwayat(r) {
    const ev = [];
    if (r.submittedAt) ev.push({ at: r.submittedAt, t: 'Dikirim', d: 'oleh ' + r.reporter });
    r.involved.forEach(i => { if (i.confirmed != null && i.confirmedAt) ev.push({ at: i.confirmedAt, t: (i.confirmed ? 'Dikonfirmasi ' : 'Ditolak ') + U(i.unit).name, d: i.note }); if (i.waived) ev.push({ at: i.waived.at, t: 'Diloloskan tanpa konfirmasi ' + U(i.unit).name, d: i.waived.by + ': ' + i.waived.note }); });
    r.approvals.forEach(a => ev.push({ at: a.at, t: DEC[a.decision] + ' — ' + unitLabel(a.unit), d: a.user + ' (' + a.role + '): ' + a.notes, k: a.decision }));
    r.versions.forEach(v => { if (v.v > 1) ev.push({ at: v.at, t: 'Dikirim ulang v' + v.v, d: v.summary }); });
    if (r.publishedAt) ev.push({ at: r.publishedAt, t: 'Dipublikasikan', d: '' });
    ev.sort((a, b) => b.at.localeCompare(a.at));
    return ev.length ? '<ul class="tl">' + ev.map(e => '<li class="' + (e.k || '') + '"><b>' + esc(e.t) + '</b><small>' + fdt(e.at) + '</small>' + (e.d ? '<p>' + esc(e.d) + '</p>' : '') + '</li>').join('') + '</ul>' : empty('Belum ada riwayat. Laporan masih draft.');
  }

  const tabVersi = r => '<h4>Versi laporan</h4>' + table(['Versi', 'Oleh', 'Ringkasan perubahan', 'Waktu', ''], r.versions.map(v => ['v' + v.v, esc(v.by), esc(v.summary), fdt(v.at), '<button class="btn sm ghost" data-act="export" data-t="snapshot v' + v.v + '">Lihat snapshot</button>'])) +
    '<h4>Audit trail laporan ini</h4>' + table(['Waktu', 'Aktor', 'Aksi', 'Detail'], S.audit.filter(x => x.report === r.id).map(x => [fdt(x.at), esc(x.actor) + '<br><small class="muted">' + esc(x.role) + '</small>', esc(x.action), esc(x.detail)])) +
    note('Versi yang disetujui dikunci; perubahan berikutnya membuat versi baru, bukan menimpa.');

  const tabPub = r => '<dl class="kv"><dt>Permintaan publikasi</dt><dd>' + (r.pub.request ? 'Ya' : 'Tidak') + '</dd><dt>Ringkasan publik</dt><dd>' + esc(r.pub.summary || '–') + '</dd><dt>Rincian peserta</dt><dd>' + (r.pub.hideBreakdown ? 'Disembunyikan' : 'Ditampilkan') + '</dd><dt>Lokasi</dt><dd>' + (r.pub.hideAddress ? 'Hanya kab/kota' : 'Lengkap') + '</dd><dt>Slug</dt><dd class="mono">' + esc(r.pub.slug || '–') + '</dd><dt>Terbit</dt><dd>' + fdt(r.publishedAt) + '</dd></dl>' +
    note('Yang tidak pernah tampil di publik: catatan persetujuan, kontak PIC, daftar hadir, dokumen privat.');

  /* ================= APPROVER ================= */
  function queueFor() {
    const u = myApproverUnit();
    if (!u) return [];
    if (S.ctx.role === 'pusat' && !centralActive(person())) return [];
    if (S.ctx.role === 'approver' && !holders(u, 'Approver Unit').length) return [];
    return REP().filter(r => r.status === 'menunggu' && curUnit(r) === u);
  }

  function pgQueue() {
    const isP = S.ctx.role === 'pusat', u = myApproverUnit(), p = person();
    const f = F('queue');
    const all = queueFor();
    let list = all;
    if (f.from) list = list.filter(r => r.date >= f.from);
    if (f.to) list = list.filter(r => r.date <= f.to);
    const over = all.filter(r => hoursSince(r.waitingSince) > S.settings.reminderHours);
    const coming = REP().filter(r => r.status === 'menunggu' && r.chain.indexOf(u) > r.step);
    const decided = REP().reduce((n, r) => n + r.approvals.filter(a => a.unit === u && a.decision !== 'lewati').length, 0);
    return pageHead('Antrean Persetujuan', isP ? 'Pusat · ' + esc(p.name) + ' (' + p.type + ')' : esc(me().title)) +
      (isP && !centralActive(p) ? alertBox('<b>Penugasan Anda tidak aktif</b> (' + esc(p.basis) + ', ' + centralWhy(p) + '). Sistem tidak mengirim tugas persetujuan kepada Anda. Laporan Pusat diarahkan ke pejabat yang masih aktif.', 'warn') : '') +
      '<div class="stats">' + stat('Perlu tindakan', all.length, all.length ? 'hl' : '') + stat('Lewat ' + S.settings.reminderHours + ' jam', over.length, over.length ? 'hl' : '') + stat('Sedang menuju unit Anda', coming.length) + stat('Sudah diputuskan', decided) + '</div>' +
      (over.length ? alertBox('⚠ <b>' + over.length + ' laporan</b> menunggu lebih dari ' + S.settings.reminderHours + ' jam. Pengingat sudah dikirim; laporan <b>tidak</b> disetujui otomatis.', 'warn') : '') +
      '<section class="card">' + dataTable({
        key: 'queue', rows: list, ph: 'Judul / nomor / penyelenggara',
        search: r => r.title + ' ' + r.no + ' ' + U(r.orgUnit).name,
        filters: [
          { k: 'level', l: 'Tingkat penyelenggara', opts: LEVELS.map(l => [l, l]), fn: (r, v) => U(r.orgUnit).level === v },
          { k: 'cat', l: 'Kategori', opts: catOpts(), fn: (r, v) => r.cat === v },
          { k: 'scope', l: 'Cakupan', opts: Object.entries(SCOPE), fn: (r, v) => r.scope === v },
        ],
        extra: '<label class="fl"><span>Dari tgl.</span><input type="date" data-filter="queue.from" value="' + esc(f.from || '') + '"></label><label class="fl"><span>Sampai</span><input type="date" data-filter="queue.to" value="' + esc(f.to || '') + '"></label>',
        cols: C(['no', 'title', 'org', 'scope', 'date', 'wait']),
        actions: r => '<a class="btn sm primary" href="#/laporan/' + r.id + '">Tinjau</a>',
      }) + '</section>' +
      note((isP ? 'Ketua Umum dan pejabat ditunjuk yang aktif melihat antrean yang sama.' : 'Semua approver di unit ini melihat antrean yang sama.') + ' Keputusan pertama yang berlaku. Approver tidak punya hak menghapus laporan, jadi tidak ada tab Terhapus.');
  }

  function pgRiwayat() {
    const u = myApproverUnit(), rows = [];
    REP().forEach(r => r.approvals.forEach((a, i) => { if (a.unit === u) rows.push({ id: r.id + '-' + i, r, a }); }));
    rows.sort((x, y) => y.a.at.localeCompare(x.a.at));
    return pageHead('Riwayat Keputusan', esc(unitLabel(u))) + '<section class="card">' + dataTable({
      key: 'riw', rows, ph: 'Judul / catatan', updated: false,
      search: x => x.r.title + ' ' + x.a.notes + ' ' + x.a.user,
      filters: [{ k: 'dec', l: 'Keputusan', opts: Object.entries(DEC), fn: (x, v) => x.a.decision === v }, { k: 'st', l: 'Status kini', opts: Object.entries(STATUS), fn: (x, v) => x.r.status === v }],
      cols: [['Laporan', x => '<a href="#/laporan/' + x.r.id + '">' + esc(x.r.title) + '</a>'], ['Keputusan', x => '<span class="dec d-' + x.a.decision + '">' + DEC[x.a.decision] + '</span>'], ['Catatan', x => esc(x.a.notes)], ['Status kini', x => badge(x.r.status)]],
      metaOf: x => ({ createdBy: x.a.user, createdAt: x.a.at }),
    }) + note('Keputusan persetujuan bersifat permanen (tanpa kolom Updated dan tanpa hapus) karena menjadi jejak resmi.') + '</section>';
  }

  /* ================= SUPER ADMIN ================= */
  function pgAdminDash() {
    const R = REP().filter(r => r.status !== 'draft');
    const cnt = s => R.filter(r => s.includes(r.status)).length;
    const waiting = R.filter(r => r.status === 'menunggu').sort((a, b) => a.waitingSince.localeCompare(b.waitingSince));
    const late = waiting.filter(r => hoursSince(r.waitingSince) > S.settings.slaHours).length;
    const conf = R.filter(r => r.status === 'konfirmasi').sort((a, b) => a.waitingSince.localeCompare(b.waitingSince));
    const group = fn => { const m = {}; R.forEach(r => { const k = fn(r); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    return pageHead('Dashboard Admin Pusat', 'Rekap seluruh tingkatan organisasi', '<button class="btn" data-act="export" data-t="Excel rekap">Ekspor Excel</button><button class="btn" data-act="export" data-t="PDF rekap">Ekspor PDF</button>') +
      '<div class="stats">' + stat('Total laporan', R.length) + stat('Dalam proses', cnt(['konfirmasi', 'menunggu'])) + stat('Perlu revisi', cnt(['revisi'])) + stat('Dipublikasikan', cnt(['publik'])) + stat('Lewat batas layanan (' + S.settings.slaHours + ' jam)', late, late ? 'hl' : '') + '</div>' +
      '<div class="grid2"><section class="card"><h3>Per kategori</h3>' + bars(group(r => CAT(r.cat))) + '</section><section class="card"><h3>Per tingkat penyelenggara</h3>' + bars(LEVELS.map(l => [l, R.filter(r => U(r.orgUnit).level === l).length])) + '</section>' +
      '<section class="card"><h3>Per tahun</h3>' + bars(group(r => r.date.slice(0, 4))) + '</section><section class="card"><h3>Per kabupaten/kota</h3>' + bars(group(r => r.city || '–')) + '</section></div>' +
      '<section class="card"><h3>Sebaran kegiatan</h3><div class="map"><span class="map-l">PETA INDONESIA</span>' + [['18%', '62%', 'Jawa Barat', 2], ['36%', '64%', 'Jawa Tengah', 1], ['48%', '66%', 'Jawa Timur', 9], ['30%', '58%', 'DKI', 1], ['60%', '50%', 'Kalsel', 1]].map(([x, y, l, n]) => '<i class="pin" style="left:' + x + ';top:' + y + '"><b>' + n + '</b>' + l + '</i>').join('') + '</div>' + note('Peta hanya ditampilkan bila data lokasi memadai.') + '</section>' +
      '<section class="card"><h3>Antrean persetujuan terlama</h3>' + reportTable(waiting.slice(0, 5), ['title', 'org', 'pos', 'wait']) + '</section>' +
      '<section class="card"><h3>Menunggu konfirmasi unit pendukung</h3>' + reportTable(conf.slice(0, 5), ['title', 'org', 'pos', 'wait']) + note('Jika unit pendukung tidak merespons, buka laporannya lalu pilih <b>Loloskan tanpa konfirmasi</b>. Alasan wajib diisi.') + '</section>';
  }

  function pgAdminList() {
    return pageHead('Semua Laporan', 'Seluruh tingkatan organisasi', '<button class="btn" data-act="export" data-t="Excel">Ekspor Excel</button><button class="btn" data-act="export" data-t="PDF">Ekspor PDF</button>') +
      '<section class="card">' + dataTable({
        key: 'alist', ent: 'reports', softDelete: true, rows: S.reports, ph: 'Judul / nomor / penyelenggara',
        search: r => r.title + ' ' + r.no + ' ' + U(r.orgUnit).name,
        filters: [
          { k: 'year', l: 'Tahun', opts: yearsOf(S.reports), fn: (r, v) => (r.date || '').startsWith(v) },
          { k: 'level', l: 'Tingkat', opts: LEVELS.map(l => [l, l]), fn: (r, v) => U(r.orgUnit).level === v },
          { k: 'status', l: 'Status', opts: Object.entries(STATUS), fn: (r, v) => r.status === v },
          { k: 'cat', l: 'Kategori', opts: catOpts(), fn: (r, v) => r.cat === v },
          { k: 'prov', l: 'Provinsi', opts: PROVS.map(p => [p, p]), fn: (r, v) => r.prov === v || (r.areas || []).includes(v) },
        ],
        cols: C(['no', 'title', 'org', 'date', 'status', 'pos']),
        canDelete: r => !['menunggu', 'konfirmasi'].includes(r.status),
        actions: r => '<a class="btn sm ghost" href="#/laporan/' + r.id + '">Lihat</a>',
      }) + '</section>' + note('Laporan yang sedang dalam proses persetujuan tidak dapat dihapus. Laporan terhapus hilang dari antrean, statistik, dan halaman publik sampai dipulihkan.');
  }

  function orgTree(parent, depth) {
    return UNITS().filter(u => u.parent === parent).map(u => '<div class="org-row" style="--d:' + depth + '"><span class="org-name"><span class="lvl">' + u.level + '</span>' + esc(u.name) + offTag(u) + '</span><span class="muted org-loc">' + esc(u.city !== '—' ? u.city : u.prov) + '</span><span class="org-act">' +
      (u.level !== 'Rayon' ? '<button class="btn sm" data-act="org-add" data-id="' + u.id + '">+ Sub-unit</button>' : '') + '<button class="btn sm ghost" data-act="org-edit" data-id="' + u.id + '">Edit</button></span></div>' + orgTree(u.id, depth + 1)).join('');
  }
  function pgOrg() {
    const view = F('org').view || 'tabel';
    const provs = [...new Set(S.units.map(u => u.prov).filter(p => p && p !== '—'))].map(p => [p, p]);
    return pageHead('1. Struktur Organisasi', 'Data master unit: Pusat → Wilayah → Cabang → Ranting → Rayon', '<button class="btn primary" data-act="org-add" data-id="P">+ Tambah Wilayah</button>') +
      '<div class="seg view-seg"><button class="' + (view === 'tabel' ? 'on' : '') + '" data-act="setf" data-k="org.view" data-v="tabel">☰ Tabel</button><button class="' + (view === 'pohon' ? 'on' : '') + '" data-act="setf" data-k="org.view" data-v="pohon">⌥ Pohon</button></div>' +
      (view === 'pohon' ? '<section class="card org">' + orgTree(null, 0) + '</section>'
        : '<section class="card">' + dataTable({
          key: 'org', ent: 'units', softDelete: true, rows: S.units, ph: 'Nama unit / pelapor / approver',
          search: u => [u.name, ...holderNames(u.id, 'Pelapor Unit'), ...holderNames(u.id, 'Approver Unit')].join(' '),
          filters: [{ k: 'level', l: 'Tingkat', opts: LEVELS.map(l => [l, l]), fn: (u, v) => u.level === v }, { k: 'prov', l: 'Provinsi', opts: provs, fn: (u, v) => u.prov === v }, { k: 'st', l: 'Status', opts: [['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif']], fn: (u, v) => u.status === v }],
          cols: [['Unit', u => '<b>' + esc(u.name) + '</b>'], ['Tingkat', u => '<span class="lvl-t">' + u.level + '</span>'], ['Induk', u => (u.parent ? esc(U(u.parent).name) : '–')], ['Lokasi', u => esc(u.city !== '—' ? u.city : u.prov)], ['Pelapor', u => holderNames(u.id, 'Pelapor Unit').map(esc).join('<br>') || '–'], ['Approver', u => (u.level === 'Pusat' ? 'Ketua Umum / Pejabat' : holderNames(u.id, 'Approver Unit').map(esc).join('<br>') || noApprover)], ['Status', u => statusTag(u.status === 'Aktif')]],
          canDelete: u => !!u.parent,
          actions: u => (u.level !== 'Rayon' ? '<button class="btn sm" data-act="org-add" data-id="' + u.id + '">+ Sub-unit</button>' : '') + '<button class="btn sm ghost" data-act="org-edit" data-id="' + u.id + '">Edit</button>',
        }) + '</section>') +
      note('Relasi induk menentukan jalur persetujuan berjenjang. Unit hanya bisa dihapus jika tidak punya sub-unit aktif dan tidak ada laporan yang sedang diproses. Unit <b>Nonaktif</b> tetap tersimpan beserta riwayatnya, tetapi tidak bisa dipilih untuk laporan, unit pendukung, atau acara baru. Pelapor & approver diambil dari penugasan di menu 3 dan 4.');
  }

  function pgKategori() {
    const used = c => REP().filter(r => r.cat === c.id).length;
    const usedP = c => REP().filter(r => r.pc && r.pc[c.name]).length;
    const stF = { k: 'st', l: 'Status', opts: [['1', 'Aktif'], ['0', 'Nonaktif']], fn: (c, v) => String(c.active ? 1 : 0) === v };
    return pageHead('2. Kategori', 'Kategori kegiatan & kategori peserta') +
      '<section class="card"><div class="sub-h"><h3>Kategori kegiatan</h3><button class="btn sm primary" data-act="cat-open">+ Kategori kegiatan</button></div>' + dataTable({
        key: 'cat', ent: 'categories', softDelete: true, rows: S.categories, ph: 'Nama / deskripsi',
        search: c => c.name + ' ' + c.desc, filters: [stF],
        cols: [['Nama', c => '<b>' + esc(c.name) + '</b>'], ['Deskripsi', c => esc(c.desc || '–')], ['Dipakai', c => used(c) + ' laporan'], ['Status', c => statusTag(c.active)]],
        actions: c => '<button class="btn sm" data-act="cat-open" data-id="' + c.id + '">Edit</button><button class="btn sm ghost" data-act="cat-toggle" data-id="' + c.id + '">' + (c.active ? 'Nonaktifkan' : 'Aktifkan') + '</button>',
      }) + '</section>' +
      '<section class="card"><div class="sub-h"><h3>Kategori peserta</h3><button class="btn sm primary" data-act="pc-open">+ Kategori peserta</button></div>' + dataTable({
        key: 'pcat', ent: 'partCats', softDelete: true, rows: S.partCats, ph: 'Nama kategori',
        search: c => c.name, filters: [stF],
        cols: [['Nama', c => '<b>' + esc(c.name) + '</b>'], ['Dipakai', c => usedP(c) + ' laporan'], ['Status', c => statusTag(c.active)]],
        actions: c => '<button class="btn sm" data-act="pc-open" data-id="' + c.id + '">Edit</button><button class="btn sm ghost" data-act="pc-toggle" data-id="' + c.id + '">' + (c.active ? 'Nonaktifkan' : 'Aktifkan') + '</button>',
      }) + '</section>' +
      note('<b>Edit</b> mengubah nama/deskripsi (ikut tampil di laporan lama, tercatat di audit). <b>Nonaktifkan</b> menyembunyikan dari formulir baru. <b>Hapus</b> (soft delete) hanya untuk kategori yang belum pernah dipakai laporan.');
  }

  function pgAkun() {
    const perms = ['Buat/edit draft', 'Kirim laporan', 'Konfirmasi keterlibatan', 'Setujui / revisi / tolak', 'Kelola master & role', 'Penunjukan approver Pusat', 'Publikasi & moderasi', 'Loloskan tanpa konfirmasi pendukung', 'Ekspor & statistik', 'Lihat audit trail', 'Kelola acara & undangan', 'Scan kehadiran', 'Batalkan kehadiran', 'Jawab undangan acara'];
    const roles = ['Super Admin', 'Ketum/Pejabat', 'Admin Publikasi', 'Approver unit', 'Pelapor', 'Admin Teknis', 'Alumni', 'Publik'];
    const M = [
      ['', '', '', '', 'unit', '', '', ''], ['', '', '', '', 'unit', '', '', ''], ['', '', '', '', 'unit', '', '', ''],
      ['', 'tahap Pusat', '', 'tahap unit', '', '', '', ''], ['✓', '', '', '', '', '', '', ''], ['✓', '', '', '', '', '', '', ''],
      ['✓', '', 'unit & bawahnya', '', '', '', '', ''], ['✓', '', '', '', '', '', '', ''], ['✓', 'semua', '', 'unit', '', '', '', ''], ['✓', 'semua', '', 'unit', '', '✓', '', ''],
      ['✓', '', 'unit & bawahnya', '', '', '', '', ''], ['✓', '', '', '', '', 'unit & bawahnya', '', ''], ['✓', '', 'unit & bawahnya', '', '', '', '', ''], ['', '', '', '', '', '', 'miliknya', ''],
    ];
    return pageHead('3. Akun & Role', 'RBAC + scope unit organisasi', '<button class="btn primary" data-act="user-open">+ Tambah akun</button>') +
      '<section class="card"><h3>Akun</h3>' + dataTable({
        key: 'akun', ent: 'users', softDelete: true, rows: S.users, ph: 'Nama / unit',
        search: x => x.name + ' ' + U(x.unit).name,
        filters: [
          { k: 'role', l: 'Role', opts: USER_ROLES.map(r => [r, r]), fn: (x, v) => x.role === v },
          { k: 'level', l: 'Tingkat unit', opts: LEVELS.map(l => [l, l]), fn: (x, v) => U(x.unit).level === v },
          { k: 'st', l: 'Status', opts: PERIODS, fn: (x, v) => period(x.from, x.until) === v },
        ],
        cols: [['Nama', x => '<b>' + esc(x.name) + '</b>'], ['Unit', x => esc(U(x.unit).name) + offTag(U(x.unit))], ['Role', x => esc(x.role)], ['Masa berlaku', x => fd(x.from) + ' – ' + (x.until ? fd(x.until) : '…')], ['Status', x => periodTag(x.from, x.until)]],
        actions: x => '<button class="btn sm" data-act="user-open" data-id="' + x.id + '">Edit</button>' + endBtn('users', x),
      }) + '</section>' +
      '<section class="card"><h3>Matriks hak akses</h3><div class="tbl-wrap"><table class="tbl matrix"><thead><tr><th>Izin</th>' + roles.map(r => '<th>' + r + '</th>').join('') + '</tr></thead><tbody>' +
      perms.map((p, i) => '<tr><td>' + p + '</td>' + M[i].map((v, j) => '<td data-l="' + roles[j] + '">' + (v ? (v === '✓' ? '✓' : '✓ <small>' + v + '</small>') : '<span class="muted">–</span>') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' +
      note('Admin Teknis dan Admin Publikasi <b>tidak otomatis</b> menjadi approver kebijakan. Akun yang dihapus (soft delete) tidak bisa login, tetapi namanya tetap tercatat di riwayat laporan. Status masa berlaku: <b>Terjadwal</b> (belum mulai), <b>Aktif</b>, <b>Berakhir</b>. Tanggal berakhir ikut dihitung, jadi <b>Akhiri</b> membuat role masih berlaku sampai akhir hari ini. Approver Pusat tidak diatur di sini, melainkan di menu 4.') +
      tanya('role di sebuah unit berlaku untuk unit itu dan semua unit di bawahnya; Super Admin tetap bisa mengelola acara dan scan.') + '</section>';
  }

  const canEnd = (start, end) => period(start, end) === 'Aktif' && end !== today();
  const endBtn = (ent, x) => (canEnd(x.from || x.start, x.from ? x.until : x.end) ? '<button class="btn sm ghost" data-act="end-open" data-ent="' + ent + '" data-id="' + x.id + '">Akhiri</button>' : '');

  // Perubahan pengaturan ditampung dulu dan baru berlaku setelah Simpan.
  const setDraft = () => (S.ui.set = S.ui.set || JSON.parse(JSON.stringify(S.settings)));
  const dirtyLine = () => '<p id="set-dirty" class="warn-txt"' + (S.ui.set ? '' : ' hidden') + '>Ada perubahan yang belum disimpan. Pindah halaman akan membatalkannya.</p>';
  function pgPenunjukan() {
    const T = S.settings.approverTitles, TD = (S.ui.set || S.settings).approverTitles;
    return pageHead('4. Approver & Penunjukan', 'Siapa yang berwenang menyetujui di setiap tingkat') +
      '<section class="card"><h3>Nama jabatan approver per tingkat</h3><div class="fgrid4">' + Object.keys(T).map(l => fld(l, '<input data-s="approverTitles.' + l + '" value="' + esc(TD[l]) + '">')).join('') + fld('Pusat', '<input value="Ketua Umum / Pejabat Ditunjuk" disabled>') + '</div>' + dirtyLine() + '<button class="btn" data-act="settings-save">Simpan</button></section>' +
      '<section class="card"><div class="sub-h"><h3>Otoritas persetujuan Pusat</h3><button class="btn sm primary" data-act="central-open">+ Tunjuk pejabat</button></div>' + dataTable({
        key: 'central', ent: 'central', softDelete: true, rows: S.central, ph: 'Nama / dasar penunjukan',
        search: c => c.name + ' ' + c.basis,
        filters: [{ k: 'type', l: 'Jenis', opts: [['Ketua Umum', 'Ketua Umum'], ['Pejabat Ditunjuk', 'Pejabat Ditunjuk']], fn: (c, v) => c.type === v }, { k: 'st', l: 'Status', opts: PERIODS, fn: (c, v) => period(c.start, c.end) === v }],
        cols: [['Nama', c => '<b>' + esc(c.name) + '</b>'], ['Jenis', c => c.type], ['Dasar penunjukan', c => esc(c.basis)], ['Mulai', c => fd(c.start)], ['Berakhir', c => (c.end ? fd(c.end) : '–')], ['Status', c => periodTag(c.start, c.end)]],
        canDelete: c => c.type !== 'Ketua Umum',
        actions: c => '<button class="btn sm" data-act="central-open" data-id="' + c.id + '">Edit</button>' + (c.type !== 'Ketua Umum' ? endBtn('central', c) : ''),
      }) + note('Pejabat yang masa berlakunya lewat otomatis tidak menerima tugas persetujuan (UAT #12). Pembuat laporan dan admin teknis tidak otomatis menjadi approver. Approver Pusat <b>hanya</b> berasal dari daftar ini, bukan dari role Approver Unit. Tanggal berakhir ikut dihitung: <b>Akhiri</b> berarti masih berlaku sampai akhir hari ini.') + '</section>' +
      '<section class="card"><h3>Approver per unit</h3>' + dataTable({
        key: 'apu', rows: UNITS().filter(u => u.level !== 'Pusat'), ph: 'Unit / approver',
        search: u => u.name + ' ' + holderNames(u.id, 'Approver Unit').join(' '),
        filters: [{ k: 'level', l: 'Tingkat', opts: LEVELS.slice(1).map(l => [l, l]), fn: (u, v) => u.level === v }, { k: 'none', l: 'Approver', opts: [['1', 'Belum ada approver']], fn: u => !holders(u.id, 'Approver Unit').length }],
        cols: [['Unit', u => esc(u.name) + offTag(u)], ['Tingkat', u => u.level], ['Jabatan', u => esc(T[u.level])], ['Approver', u => holderNames(u.id, 'Approver Unit').map(n => '<b>' + esc(n) + '</b>').join('<br>') || noApprover]],
        actions: u => '<button class="btn sm" data-act="user-open" data-unit="' + u.id + '">+ Tetapkan</button>' + holders(u.id, 'Approver Unit').map(x => '<button class="btn sm ghost" data-act="user-open" data-id="' + x.id + '">Ubah ' + esc(x.name) + '</button>').join(''),
      }) + note('Daftar ini berisi approver yang berlaku hari ini, diambil dari role Approver Unit (menu 3), jadi tidak ada hapus di sini. Satu unit boleh punya lebih dari satu approver; keputusan pertama yang berlaku, dan setiap approver diubah lewat tombolnya sendiri. Laporan yang sampai ke unit tanpa approver otomatis naik ke tingkat atasnya, dan alasannya tercatat.') + '</section>';
  }

  function pgPengaturan() {
    const s = S.ui.set || S.settings;
    const num = (k, v, suf) => '<span class="num-in"><input type="number" min="1" data-s="' + k + '" data-num value="' + v + '"><em>' + suf + '</em></span>';
    const radio = (k, v, pairs) => '<div class="radios col">' + pairs.map(([x, l, h]) => '<label class="chk"><input type="radio" name="' + k + '" data-s="' + k + '" value="' + x + '"' + (v === x ? ' checked' : '') + '> <span><b>' + l + '</b>' + (h ? '<small>' + h + '</small>' : '') + '</span></label>').join('') + '</div>';
    const tog = (k, v, l) => '<label class="chk"><input type="checkbox" data-s="' + k + '"' + (v ? ' checked' : '') + '> ' + l + '</label>';
    return pageHead('5. Pengaturan', 'Parameter operasional yang dapat diatur Super Admin', '<button class="btn primary" data-act="settings-save">Simpan pengaturan</button>') +
      '<p class="meta-line">Terakhir diubah: ' + esc(s.updatedBy || 'Rina Marlina') + ', ' + fdt(s.updatedAt || S.units[0].updatedAt) + '</p>' + dirtyLine() +
      '<div class="grid2">' +
      '<section class="card"><h3>Publikasi</h3><h4>Setelah persetujuan final Pusat</h4>' + radio('publishMode', s.publishMode, [['manual', 'Ditinjau Admin Publikasi', 'Status menjadi Siap Dipublikasikan'], ['otomatis', 'Langsung dipublikasikan', 'Tanpa tindakan admin publikasi']]) +
      '<h4>Default publikasi</h4>' + radio('publishDefault', s.publishDefault, [['semua', 'Semua kegiatan diajukan publikasi', ''], ['permintaan', 'Pelapor harus mengajukan permintaan', 'Muncul centang di formulir']]) + '</section>' +
      '<section class="card"><h3>Persetujuan & pengingat</h3>' + tog('antiConflict', s.antiConflict, 'Cegah pelapor menyetujui laporannya sendiri') +
      fld('Pengingat approver setelah', num('reminderHours', s.reminderHours, 'jam')) + fld('Pengingat revisi ke pelapor setelah', num('revisionReminderHours', s.revisionReminderHours, 'jam')) + fld('Eskalasi ke Super Admin setelah', num('slaHours', s.slaHours, 'jam')) +
      note('Jika tidak ada approver yang bisa memutuskan di suatu tingkat, laporan naik ke tingkat atasnya. Batas waktu hanya memicu pengingat, <b>bukan</b> persetujuan otomatis.') + '</section>' +
      '<section class="card"><h3>Dokumentasi</h3><div class="fgrid">' + fld('Maks. foto per laporan', num('maxPhotos', s.maxPhotos, 'foto')) + fld('Ukuran maks. foto', num('maxPhotoMB', s.maxPhotoMB, 'MB')) + fld('Format foto', '<input data-s="photoFormats" value="' + esc(s.photoFormats) + '">') + fld('Ukuran maks. video', num('maxVideoMB', s.maxVideoMB, 'MB')) + fld('Format video', '<input data-s="videoFormats" value="' + esc(s.videoFormats) + '">', { cls: 'span2' }) + '</div></section>' +
      '<section class="card"><h3>Daftar hadir</h3>' + tog('attendanceUpload', s.attendanceUpload, 'Izinkan unggah daftar hadir') + '<h4>Yang boleh mengakses</h4><div class="chks">' + ['Pelapor unit', 'Approver di jalur', 'Admin Pusat', 'Unit pendukung'].map(x => '<label class="chk"><input type="checkbox" data-sarr="attendanceAccess" value="' + x + '"' + (s.attendanceAccess.includes(x) ? ' checked' : '') + '> ' + x + '</label>').join('') + '</div></section>' +
      '<section class="card"><h3>Kanal notifikasi</h3><div class="chks">' + '<label class="chk"><input type="checkbox" checked disabled> Dalam aplikasi (selalu aktif)</label>' + tog('channels.wa', s.channels.wa, 'WhatsApp') + tog('channels.email', s.channels.email, 'Email') + '</div></section>' +
      '</div>';
  }

  function pgAudit() {
    const acts = [...new Set(S.audit.map(x => x.action.split(':')[0]))].map(a => [a, a]);
    const roles = [...new Set(S.audit.map(x => x.role))].map(a => [a, a]);
    return pageHead('8. Audit Trail', S.audit.length + ' entri', '<button class="btn" data-act="export" data-t="Excel audit">Ekspor</button>') +
      '<section class="card">' + dataTable({
        key: 'audit', rows: S.audit, ph: 'Aktor / laporan / detail', updated: false, size: 10,
        search: x => x.actor + ' ' + x.action + ' ' + x.detail + ' ' + ((RP(x.report) || {}).title || ''),
        filters: [{ k: 'action', l: 'Aksi', opts: acts, fn: (x, v) => x.action.startsWith(v) }, { k: 'role', l: 'Peran', opts: roles, fn: (x, v) => x.role === v }],
        cols: [['Aksi', x => '<b>' + esc(x.action) + '</b>'], ['Laporan', x => { const r = RP(x.report); return r ? '<a href="#/laporan/' + r.id + '">' + esc(r.no) + '</a>' : '–'; }], ['Detail', x => esc(x.detail)], ['Peran', x => esc(x.role)], ['IP', x => '<span class="mono">' + x.ip + '</span>']],
        metaOf: x => ({ createdBy: x.actor, createdAt: x.at }),
      }) + '</section>' + note('Audit trail bersifat <b>immutable</b>: tidak bisa diedit maupun dihapus. Karena itu di halaman ini tidak ada kolom Updated dan tidak ada Soft Delete.');
  }

  /* ================= ADMIN PUBLIKASI ================= */
  const pubRows = s => REP().filter(r => r.status === s && inScope(r.orgUnit));
  const noPub = () => denied('Akun ini tidak punya role Admin Publikasi yang berlaku.');
  function pgPubQueue() {
    if (!roleUser()) return noPub();
    const siap = pubRows('siap'), dis = pubRows('disetujui');
    return pageHead('Antrean Publikasi', 'Laporan yang sudah disetujui final · ' + esc(U(roleUser().unit).name) + ' dan unit di bawahnya') +
      '<div class="stats">' + stat('Siap dipublikasikan', siap.length, siap.length ? 'hl' : '') + stat('Dipublikasikan', pubRows('publik').length) + stat('Diarsipkan', pubRows('arsip').length) + '</div>' +
      '<section class="card"><h3>Siap dipublikasikan</h3>' + dataTable({
        key: 'pq', rows: siap, ph: 'Judul / penyelenggara', search: r => r.title + ' ' + U(r.orgUnit).name,
        filters: [{ k: 'level', l: 'Tingkat', opts: LEVELS.map(l => [l, l]), fn: (r, v) => U(r.orgUnit).level === v }, { k: 'cat', l: 'Kategori', opts: catOpts(), fn: (r, v) => r.cat === v }],
        cols: C(['title', 'org', 'date', 'scope']),
        actions: r => '<button class="btn sm primary" data-act="pub-open" data-id="' + r.id + '">Tinjau & publikasikan</button>',
      }) + '</section>' +
      (dis.length ? '<section class="card"><h3>Disetujui tanpa permintaan publikasi</h3>' + dataTable({ key: 'pq2', rows: dis, search: r => r.title, cols: C(['title', 'org', 'date']) }) + '</section>' : '') +
      note('Admin Publikasi hanya mengelola tampilan setelah persetujuan final dan <b>tidak</b> punya hak menyetujui laporan.');
  }

  function pgTerbit() {
    if (!roleUser()) return noPub();
    const f = F('terbit'), st = f.st || 'publik';
    const rows = pubRows(st);
    return pageHead('Terbit & Arsip', '') + '<div class="seg view-seg">' + [['publik', 'Dipublikasikan'], ['arsip', 'Diarsipkan']].map(([k, l]) => '<button class="' + (st === k ? 'on' : '') + '" data-act="setf" data-k="terbit.st" data-v="' + k + '">' + l + ' (' + pubRows(k).length + ')</button>').join('') + '</div>' +
      '<section class="card">' + dataTable({
        key: 'terbit', rows, ph: 'Judul / penyelenggara', search: r => (r.pub.title || r.title) + ' ' + U(r.orgUnit).name,
        filters: [{ k: 'year', l: 'Tahun', opts: yearsOf(rows), fn: (r, v) => r.date.startsWith(v) }, { k: 'cat', l: 'Kategori', opts: catOpts(), fn: (r, v) => r.cat === v }],
        cols: C(['title', 'org', 'date', 'scope']),
        actions: r => st === 'publik'
          ? '<button class="btn sm" data-act="pub-open" data-id="' + r.id + '">Edit</button><button class="btn sm ghost" data-act="archive" data-id="' + r.id + '">Arsipkan</button><a class="btn sm ghost" href="#/publik/' + r.id + '">Lihat ↗</a>'
          : '<button class="btn sm" data-act="restore" data-id="' + r.id + '">Pulihkan</button>',
      }) + '</section>' +
      note('Bagi Admin Publikasi, <b>Arsipkan</b> berfungsi sebagai penghapusan dari publik yang bisa dipulihkan. Soft delete laporan hanya dapat dilakukan Super Admin. Koreksi kecil pada laporan terbit bisa langsung dilakukan tanpa persetujuan ulang, dan tetap tercatat di audit trail.');
  }

  /* ================= PUBLIK ================= */
  function pgPublicList() {
    const f = F('pub');
    let rows = REP().filter(r => r.status === 'publik');
    const years = yearsOf(rows);
    const cities = [...new Set(rows.map(r => r.city).filter(Boolean))].sort();
    if (f.year) rows = rows.filter(r => r.date.startsWith(f.year));
    if (f.cat) rows = rows.filter(r => r.cat === f.cat);
    if (f.level) rows = rows.filter(r => U(r.orgUnit).level === f.level);
    if (f.prov) rows = rows.filter(r => r.prov === f.prov || r.areas.includes(f.prov));
    if (f.city) rows = rows.filter(r => r.city === f.city);
    if (f.scope) rows = rows.filter(r => r.scope === f.scope);
    if (f.q) rows = rows.filter(r => ((r.pub.title || r.title) + ' ' + (r.pub.summary || '')).toLowerCase().includes(f.q.toLowerCase()));
    rows.sort((a, b) => b.date.localeCompare(a.date));
    const pg = pageOf('pub', rows, 6);
    return '<div class="hero"><h1>Kegiatan Alumni Sunsal</h1><p>Dokumentasi kegiatan alumni dari Rayon hingga Pusat yang telah disetujui.</p><label class="hero-q"><input type="search" data-filter="pub.q" value="' + esc(f.q || '') + '" placeholder="Cari kegiatan… (Enter)"></label></div>' +
      '<div class="filters">' + fsel('pub.year', f.year, [['', 'Semua'], ...years], 'Tahun') + fsel('pub.cat', f.cat, [['', 'Semua'], ...catOpts()], 'Kategori') + fsel('pub.level', f.level, [['', 'Semua'], ...LEVELS.map(l => [l, l])], 'Tingkat') + fsel('pub.prov', f.prov, [['', 'Semua'], ...PROVS.map(p => [p, p])], 'Provinsi') + fsel('pub.city', f.city, [['', 'Semua'], ...cities.map(c => [c, c])], 'Kab/Kota') + fsel('pub.scope', f.scope, [['', 'Semua'], ...Object.entries(SCOPE)], 'Cakupan') + '</div>' +
      (rows.length ? '<div class="cards">' + pg.view.map(r => '<a class="pcard" href="#/publik/' + r.id + '"><div class="img-ph"><span>FOTO SAMPUL</span></div><div class="pc-b"><small>' + fd(r.date) + ' · ' + esc(r.city) + '</small><h3>' + esc(r.pub.title || r.title) + '</h3><p>' + esc(r.pub.summary || r.results) + '</p><div class="chips"><span class="chip">' + esc(U(r.orgUnit).name) + '</span><span class="chip">' + SCOPE[r.scope] + '</span><span class="chip">' + esc(CAT(r.cat)) + '</span></div></div></a>').join('') + '</div>' + pg.html : empty('Tidak ada kegiatan yang cocok dengan filter.')) +
      note('Hanya laporan berstatus <b>Dipublikasikan</b> yang muncul (UAT #9). Halaman publik memakai pencarian, filter, dan pagination, tetapi <b>tidak</b> menampilkan nomor index, Created/Updated, atau soft delete karena itu data internal.');
  }

  function pgPublicDetail(id) {
    const r = RP(id);
    if (!r || r.deletedAt || r.status !== 'publik') return '<div class="blocked"><h2>Kegiatan tidak ditemukan</h2><p>Kegiatan ini tidak ada atau belum dipublikasikan.</p><p><a href="#/publik">← Daftar kegiatan</a></p>' + note('Laporan yang belum melewati persetujuan final dan publikasi tidak bisa diakses dari halaman publik.') + '</div>';
    const ph = r.photos.filter(p => !p.hidden);
    const sup = r.involved.filter(i => i.confirmed === true);
    return '<a class="back" href="#/publik">← Semua kegiatan</a><div class="pub-hero img-ph"><span>FOTO SAMPUL</span></div>' +
      '<div class="pub-d"><div><div class="chips"><span class="chip">' + esc(CAT(r.cat)) + '</span><span class="chip">' + SCOPE[r.scope] + '</span></div><h1>' + esc(r.pub.title || r.title) + '</h1><p class="lead">' + esc(r.pub.summary) + '</p>' +
      sec('Hasil / capaian', r.pub.results || r.results) + sec('Uraian kegiatan', r.desc) +
      '<h4>Galeri</h4><div class="pgrid">' + ph.map((p, i) => '<div class="pcell"><div class="img-ph"><span>FOTO ' + (i + 1) + '</span></div><small>' + esc(p.cap) + '</small></div>').join('') + '</div></div>' +
      '<aside class="card info"><dl class="kv"><dt>Tanggal</dt><dd>' + fd(r.date) + '</dd><dt>Lokasi</dt><dd>' + locText(r, true) + '</dd><dt>Penyelenggara utama</dt><dd>' + esc(U(r.orgUnit).name) + '</dd>' + (sup.length ? '<dt>Unit pendukung</dt><dd>' + sup.map(i => esc(U(i.unit).name) + ' <small>(' + INV[i.type].toLowerCase() + ')</small>').join('<br>') + '</dd>' : '') + '<dt>Peserta</dt><dd>± ' + r.total + ' orang</dd>' +
      (!r.pub.hideBreakdown && r.breakdown.length ? '<dt>Asal peserta</dt><dd>' + r.breakdown.map(b => esc(b.city || b.prov) + ': ' + b.count).join('<br>') + '</dd>' : '') + '</dl><button class="btn sm" data-act="export" data-t="tautan dibagikan">Bagikan</button></aside></div>' +
      note('Tidak ditampilkan: catatan persetujuan, kontak PIC, daftar hadir, dokumen privat, dan foto yang disembunyikan moderator.');
  }

  /* ================= ACARA, UNDANGAN & KEHADIRAN ================= */
  const EV_STATUS = { draft: 'Draft', dibuka: 'Dibuka', selesai: 'Selesai', batal: 'Dibatalkan' };
  const ANS = { ya: 'Bersedia', tidak: 'Tidak bersedia' };
  const SEX = { L: 'Laki-laki', P: 'Perempuan' };
  const EV = id => S.events.find(e => e.id === id);
  const AL = id => S.alumni.find(a => a.id === id) || { id, name: '?', year: '', prov: '', city: '' };
  const INVS = ev => S.invites.filter(i => i.ev === ev && !i.deletedAt);
  const evLive = e => ['draft', 'dibuka'].includes(e.status) && !e.deletedAt;
  const evBadge = s => '<span class="badge b-' + ({ draft: 'draft', dibuka: 'publik', selesai: 'disetujui', batal: 'ditolak' })[s] + '">' + EV_STATUS[s] + '</span>';
  // Belum menjawab sampai batas konfirmasi (atau sampai acara selesai) dianggap tidak bersedia. Dihitung, bukan disimpan, supaya ikut berubah bila batasnya diubah.
  const ansOf = i => { const e = EV(i.ev); return i.ans || ((e.status === 'selesai' || (e.status === 'dibuka' && !rsvpOpen(e))) && !canAnswer(i) ? 'auto' : null); };
  const ANS_ALL = { ya: 'Bersedia', tidak: 'Tidak bersedia', auto: 'Tidak bersedia (otomatis)' };
  const ansTag = i => ansTagOf(ansOf(i));
  const ansTagOf = a => (a === 'auto' ? '<span class="tag no">✕ Tidak bersedia (otomatis)</span>' : a === 'ya' ? '<span class="tag ok">✓ Bersedia</span>' : a === 'tidak' ? '<span class="tag no">✕ Tidak bersedia</span>' : '<span class="tag wait">◷ Belum jawab</span>');
  const jam = d => { const x = new Date(d); return pad(x.getHours()) + ':' + pad(x.getMinutes()); };
  const evTime = e => (!e.start ? '–' : fdt(e.start) + (!e.end ? '' : e.end.slice(0, 10) === e.start.slice(0, 10) ? '–' + jam(e.end) : ' – ' + fdt(e.end)));
  const rsvpOpen = e => e.status === 'dibuka' && new Date() <= new Date(e.rsvp);
  // Jawaban bisa dibatalkan sampai tanggal acara selesai (inklusif), selama acara Dibuka dan alumni belum masuk.
  const canUndo = i => { const e = EV(i.ev); return !!i.ans && e.status === 'dibuka' && !i.inAt && !i.deletedAt && today() <= e.end.slice(0, 10); };
  // Batas konfirmasi mengunci yang belum pernah menjawab; yang membatalkan jawaban boleh memilih lagi.
  const canAnswer = i => { const e = EV(i.ev); return !i.ans && e.status === 'dibuka' && !i.inAt && !i.deletedAt && (rsvpOpen(e) || (!!i.undoneAt && today() <= e.end.slice(0, 10))); };
  const tanya = t => note('⚠ Belum dikonfirmasi user: ' + t);

  /* ---------- logika ---------- */
  const notifyInv = (i, text) => notify('alumni:' + i.al, text, '#/undangan/' + i.id);
  const inviteText = e => 'Undangan acara: ' + e.title + (e.rsvp && !rsvpOpen(Object.assign({}, e, { status: 'dibuka' })) ? '. Batas konfirmasi sudah lewat. Jika ingin datang, hubungi petugas di pintu masuk.' : '. Mohon jawab sebelum ' + fdt(e.rsvp) + '. Jika tidak dijawab, dianggap tidak bersedia.');
  const normCode = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
  function newCode() {
    const CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let c;
    do { c = 'SA-' + Array.from({ length: 6 }, () => CH[Math.floor(Math.random() * CH.length)]).join(''); } while (S.invites.some(i => i.code === c));
    return c;
  }
  // Satu alumni satu undangan per acara: undangan yang pernah dihapus dipakai lagi dengan kode baru.
  function invite(e, ids) {
    let n = 0;
    ids.forEach(al => {
      let i = S.invites.find(x => x.ev === e.id && x.al === al);
      if (i && !i.deletedAt) return;
      if (!i) { i = { id: 'i' + uid(), ev: e.id, al }; S.invites.push(i); }
      stamp(Object.assign(i, { code: newCode(), ans: null, ansAt: null, undoneAt: null, inAt: null, inBy: null, inVia: null, deleteNote: '' }));
      if (e.status === 'dibuka') notifyInv(i, inviteText(e));
      n++;
    });
    audit(null, 'Undang alumni', e.title + ' · ' + n + ' alumni');
    return n;
  }
  function openEvent(e) {
    e.status = 'dibuka'; touch(e);
    INVS(e.id).forEach(i => notifyInv(i, inviteText(e)));
    audit(null, 'Buka acara', e.title + ' · ' + INVS(e.id).length + ' undangan dikirim');
  }
  function answer(i, ans) {
    if (!canAnswer(i)) return false;
    i.ans = ans; i.ansAt = now(); touch(i);
    audit(null, 'Jawab undangan', EV(i.ev).title + ' · ' + ANS[ans]);
    return true;
  }
  function undoAnswer(i) {
    if (!canUndo(i)) return false;
    audit(null, 'Batalkan jawaban undangan', EV(i.ev).title + ' · semula ' + ANS[i.ans]);
    i.ans = null; i.ansAt = null; i.undoneAt = now(); touch(i);
    return true;
  }
  const notStarted = e => (new Date() < new Date(e.start) ? 'Acara belum berlangsung. Mulai ' + fdt(e.start) + '.' : '');
  function markIn(i, via) {
    const e = EV(i.ev);
    if (i.inAt || i.deletedAt || e.status !== 'dibuka' || notStarted(e)) return false;
    i.inAt = now(); i.inBy = me().name; i.inVia = via; touch(i);
    audit(null, 'Catat kehadiran', e.title + ' · ' + AL(i.al).name + ' · ' + via);
    return true;
  }
  const canCancelIn = i => !!i.inAt && EV(i.ev).status === 'dibuka' && ['admin', 'publikasi'].includes(S.ctx.role) && inScope(EV(i.ev).orgUnit);
  function cancelIn(i, why) {
    if (!canCancelIn(i) || !why) return false;
    audit(null, 'Batalkan kehadiran', EV(i.ev).title + ' · ' + AL(i.al).name + ' · semula masuk ' + fdt(i.inAt) + ' (' + i.inVia + ', ' + i.inBy + ') · ' + why);
    Object.assign(i, { inAt: null, inBy: null, inVia: null }); touch(i);
    if (S.ui.scan && S.ui.scan.inv === i.id) S.ui.scan = null;
    return true;
  }
  const cancelBtn = i => (canCancelIn(i) ? '<button class="btn sm ghost" data-act="in-cancel" data-id="' + i.id + '">Batalkan kehadiran</button>' : '');
  // kind: ok = masuk, dup = sudah pernah masuk, ask = belum bersedia (catat manual), no = ditolak
  function checkIn(evId, raw, via) {
    const e = EV(evId), code = normCode(raw), i = code && S.invites.find(x => normCode(x.code) === code);
    if (!e || e.status !== 'dibuka') return { kind: 'no', msg: 'Acara tidak sedang dibuka.' };
    if (notStarted(e)) return { kind: 'no', msg: notStarted(e) };
    if (!i) return { kind: 'no', msg: 'Kode tidak dikenal.' };
    if (i.ev !== evId) return { kind: 'no', msg: 'Kode ini untuk acara lain: ' + EV(i.ev).title + '.' };
    if (i.deletedAt) return { kind: 'no', msg: 'Undangan ini sudah dihapus oleh admin.' };
    if (i.inAt) return { kind: 'dup', inv: i.id };
    if (i.ans !== 'ya') return { kind: 'ask', inv: i.id };
    markIn(i, via);
    return { kind: 'ok', inv: i.id };
  }
  const ATT = {
    semua: ['Diundang', () => true], ya: ['Bersedia', i => i.ans === 'ya'], tidak: ['Tidak bersedia', i => ['tidak', 'auto'].includes(ansOf(i))], auto: ['– di antaranya otomatis', i => ansOf(i) === 'auto'], belum: ['Belum jawab', i => !ansOf(i)],
    hadir: ['Hadir', i => !!i.inAt], absen: ['Bersedia, tidak datang', i => i.ans === 'ya' && !i.inAt], tanpa: ['Hadir tanpa konfirmasi', i => !!i.inAt && i.ans !== 'ya'],
  };
  const attStats = ev => { const L = INVS(ev), o = {}; Object.keys(ATT).forEach(k => { o[k] = L.filter(ATT[k][1]).length; }); return o; };
  const attLabel = (k, e) => (k === 'absen' && e.status === 'dibuka' ? 'Bersedia, belum datang' : ATT[k][0]);

  function validateEv(d, opening) {
    const e = [], T = k => String(d[k] || '').trim();
    [['orgUnit', 'Unit penyelenggara'], ['cat', 'Kategori kegiatan'], ['title', 'Judul'], ['start', 'Waktu mulai'], ['end', 'Waktu selesai'], ['loc', 'Lokasi'], ['rsvp', 'Batas konfirmasi']].forEach(([k, l]) => { if (!T(k)) e.push(l + ' wajib diisi.'); });
    if (d.start && d.end && d.end <= d.start) e.push('Waktu selesai harus setelah waktu mulai.');
    if (d.start && d.rsvp && d.rsvp > d.start) e.push('Batas konfirmasi tidak boleh setelah waktu mulai.');
    if (opening && d.rsvp && new Date(d.rsvp) < new Date()) e.push('Batas konfirmasi sudah lewat. Ubah dulu sebelum acara dibuka.');
    return e;
  }

  /* ---------- admin: daftar & form ---------- */
  function pgAcaraList() {
    return pageHead((S.ctx.role === 'admin' ? '10. ' : '') + 'Acara & Undangan', 'Kegiatan yang akan dilaksanakan, beserta undangan dan kehadiran alumni', '<a class="btn primary" href="#/acara/baru">+ Buat Acara</a>') +
      '<section class="card">' + dataTable({
        key: 'acara', ent: 'events', softDelete: true, rows: S.events.filter(e => inScope(e.orgUnit)), ph: 'Judul / lokasi / penyelenggara',
        search: e => e.title + ' ' + e.loc + ' ' + U(e.orgUnit).name,
        filters: [
          { k: 'status', l: 'Status', opts: Object.entries(EV_STATUS), fn: (e, v) => e.status === v },
          { k: 'level', l: 'Tingkat', opts: LEVELS.map(l => [l, l]), fn: (e, v) => U(e.orgUnit).level === v },
          { k: 'cat', l: 'Kategori', opts: catOpts(), fn: (e, v) => e.cat === v },
        ],
        cols: [
          ['Acara', e => '<a href="#/acara/' + e.id + '"><b>' + esc(e.title) + '</b></a><br><small class="muted">' + esc(CAT(e.cat)) + '</small>'],
          ['Penyelenggara', e => (e.orgUnit ? esc(U(e.orgUnit).name) : '–')], ['Waktu', evTime], ['Batas konfirmasi', e => fdt(e.rsvp)],
          ['Bersedia / diundang', e => { const s = attStats(e.id); return s.ya + ' / ' + s.semua; }], ['Status', e => evBadge(e.status)],
        ],
        canDelete: e => e.status === 'draft',
        actions: e => (evLive(e) ? '<a class="btn sm" href="#/acara/' + e.id + '/edit">Edit</a>' : '') + '<a class="btn sm ghost" href="#/acara/' + e.id + '/peserta">Peserta</a>',
      }) + '</section>' +
      note('<b>Acara</b> dibuat sebelum kegiatan untuk mengundang alumni. <b>Laporan</b> dibuat sesudah kegiatan oleh pelapor unit dan melewati persetujuan. Keduanya data terpisah. Hanya acara Draft yang bisa dihapus; acara yang sudah dibuka hanya bisa dibatalkan.') +
      note('Acara dibuat dan dikelola oleh role unit <b>Admin Publikasi</b>.') +
      tanya('Super Admin juga bisa mengelola acara; Admin Publikasi sebuah unit mengelola acara unit itu dan semua unit di bawahnya; laporan belum terisi otomatis dari acara.');
  }

  const EV_KEYS = ['orgUnit', 'cat', 'title', 'desc', 'start', 'end', 'loc', 'rsvp'];
  const outScope = () => denied('Acara ini di luar unit Anda.');
  function pgAcaraForm(id) {
    const e = id ? EV(id) : null;
    if (id && (!e || e.deletedAt)) return notFound();
    if (S.ctx.role !== 'admin' && !roleUser()) return denied('Akun ini tidak punya role Admin Publikasi yang berlaku.');
    if (e && !inScope(e.orgUnit)) return outScope();
    if (e && !evLive(e)) return denied('Acara berstatus <b>' + EV_STATUS[e.status] + '</b> tidak dapat diubah.');
    const key = 'ev:' + (id || 'baru');
    if (!S.ui.form || S.ui.form.key !== key) { const data = {}; EV_KEYS.forEach(k => { data[k] = e ? e[k] || '' : ''; }); if (!e && roleUser()) data.orgUnit = roleUser().unit; S.ui.form = { key, id: id || null, data, errs: [] }; }
    const f = S.ui.form, d = f.data, live = e && e.status === 'dibuka';
    return '<a class="back" href="#/acara' + (id ? '/' + id : '') + '">← Kembali</a>' + pageHead(id ? 'Edit Acara' : 'Buat Acara', 'Untuk kegiatan yang <b>belum</b> dilaksanakan') +
      (f.errs.length ? alertBox('<b>Belum bisa disimpan:</b><ul>' + f.errs.map(x => '<li>' + x + '</li>').join('') + '</ul>', 'warn') : '') +
      '<section class="card form"><div class="fgrid">' +
      fld('Unit penyelenggara', sel('orgUnit', d.orgUnit, [['', '— Pilih unit —'], ...UNITS().filter(u => (u.status === 'Aktif' || u.id === d.orgUnit) && inScope(u.id)).map(u => [u.id, u.level + ' · ' + u.name])]), { req: 1, hint: 'Unit berstatus Aktif dalam cakupan Anda.' }) +
      fld('Kategori kegiatan', sel('cat', d.cat, [['', '— Pilih kategori —'], ...CATS().filter(c => c.active || c.id === d.cat).map(c => [c.id, c.name])]), { req: 1 }) +
      fld('Judul acara', inp('title', d.title), { req: 1, cls: 'span2' }) + fld('Deskripsi', ta('desc', d.desc, 3), { cls: 'span2' }) +
      fld('Waktu mulai', inp('start', d.start, 'datetime-local'), { req: 1 }) + fld('Waktu selesai', inp('end', d.end, 'datetime-local'), { req: 1 }) +
      fld('Lokasi', inp('loc', d.loc, 'text', 'placeholder="Nama tempat dan alamat"'), { req: 1 }) + fld('Batas konfirmasi', inp('rsvp', d.rsvp, 'datetime-local'), { req: 1, hint: 'Yang belum menjawab sampai batas ini otomatis tidak bersedia. Yang sudah menjawab bisa membatalkan dan memilih lagi sampai tanggal acara selesai.' }) + '</div></section>' +
      '<div class="form-nav">' + (live ? '<span></span><button class="btn primary" data-act="ev-save">Simpan perubahan</button>' : '<button class="btn" data-act="ev-save">Simpan draft</button><button class="btn primary" data-act="ev-save" data-open="1">Simpan & buka acara</button>') + '</div>' +
      note(live ? 'Jika waktu atau lokasi berubah, semua alumni yang diundang mendapat notifikasi. Jawaban yang sudah masuk tidak dihapus.' : 'Draft cukup berisi unit dan judul. Undangan baru terkirim ke alumni saat acara <b>dibuka</b>.');
  }

  /* ---------- admin: detail acara ---------- */
  function pgAcara(id, tab) {
    const e = EV(id);
    if (!e || e.deletedAt) return notFound();
    if (!inScope(e.orgUnit)) return outScope();
    const T = { info: ['Informasi', evInfo], peserta: ['Peserta (' + INVS(id).length + ')', evPeserta], kehadiran: ['Laporan Kehadiran', evLaporan] };
    const t = tab || 'info';
    if (!T[t]) return notFound();
    const b = [];
    if (evLive(e)) b.push('<a class="btn" href="#/acara/' + id + '/edit">Edit</a>');
    if (e.status === 'draft') b.push('<button class="btn primary" data-act="ev-open" data-id="' + id + '">Buka acara</button>');
    if (e.status === 'dibuka') b.push((S.ctx.role === 'admin' ? '<a class="btn primary" href="#/scan/' + id + '">Scan kehadiran</a>' : '') + '<button class="btn" data-act="ev-end" data-to="selesai" data-id="' + id + '">Tandai selesai</button>');
    if (evLive(e)) b.push('<button class="btn ghost" data-act="ev-end" data-to="batal" data-id="' + id + '">Batalkan acara</button>');
    return '<a class="back" href="#/acara">← Kembali</a><div class="ph"><div><small class="muted">Acara · ' + esc(CAT(e.cat)) + '</small><h1>' + esc(e.title) + '</h1><p class="muted">' + (e.orgUnit ? esc(U(e.orgUnit).name) + ' · ' : '') + evTime(e) + ' · ' + esc(e.loc || 'lokasi belum diisi') + '</p>' + evBadge(e.status) +
      '<p class="meta-line">Created: ' + esc(e.createdBy) + ', ' + fdt(e.createdAt) + ' · Updated: ' + esc(e.updatedBy) + ', ' + fdt(e.updatedAt) + '</p></div><div class="ph-act">' + b.join('') + '</div></div>' +
      (e.status === 'batal' ? alertBox('<b>Acara dibatalkan</b><p>' + esc(e.cancelNote) + '</p>', 'dark') : '') +
      (e.status === 'draft' ? alertBox('Acara masih <b>Draft</b>. Daftar peserta bisa disusun sekarang; undangan baru terkirim saat acara dibuka.') : '') +
      '<nav class="tabs" aria-label="Bagian acara">' + Object.entries(T).map(([k, x]) => '<a href="#/acara/' + id + (k === 'info' ? '' : '/' + k) + '"' + (t === k ? ' class="on" aria-current="page"' : '') + '>' + x[0] + '</a>').join('') + '</nav>' +
      '<section class="card tabbody">' + T[t][1](e) + '</section>';
  }
  const evInfo = e => '<dl class="kv"><dt>Unit penyelenggara</dt><dd>' + (e.orgUnit ? esc(U(e.orgUnit).name) : '–') + '</dd><dt>Kategori</dt><dd>' + esc(CAT(e.cat)) + '</dd><dt>Waktu</dt><dd>' + evTime(e) + '</dd><dt>Lokasi</dt><dd>' + esc(e.loc || '–') + '</dd><dt>Batas konfirmasi</dt><dd>' + fdt(e.rsvp) + (e.status === 'dibuka' ? (rsvpOpen(e) ? ' <span class="tag ok">Masih dibuka</span>' : ' <span class="tag">Sudah lewat</span>') : '') + '</dd></dl>' + sec('Deskripsi', e.desc) +
    note('Status: Draft → Dibuka → Selesai. Dibatalkan bisa dari Draft atau Dibuka. Selesai dan Dibatalkan bersifat final. Selesai ditandai manual oleh admin.');

  function evPeserta(e) {
    const s = attStats(e.id);
    return '<div class="stats">' + ['semua', 'ya', 'tidak', 'auto', 'belum', 'hadir'].map(k => stat(ATT[k][0], s[k])).join('') + '</div>' +
      '<div class="sub-h"><h3>Daftar undangan</h3>' + (evLive(e) ? '<a class="btn sm primary" href="#/acara/' + e.id + '/undang">+ Undang alumni</a>' : '') + '</div>' +
      dataTable({
        key: 'inv-' + e.id, ent: 'invites', softDelete: evLive(e), rows: evLive(e) ? S.invites.filter(i => i.ev === e.id) : INVS(e.id), size: 10, ph: 'Nama alumni',
        search: i => AL(i.al).name,
        filters: [
          { k: 'ans', l: 'Jawaban', opts: [['belum', 'Belum jawab'], ...Object.entries(ANS_ALL)], fn: (i, v) => (ansOf(i) || 'belum') === v },
          { k: 'in', l: 'Kehadiran', opts: [['1', 'Sudah masuk'], ['0', 'Belum masuk']], fn: (i, v) => String(i.inAt ? 1 : 0) === v },
        ],
        cols: [['Nama', i => '<b>' + esc(AL(i.al).name) + '</b>'], ['Angkatan', i => AL(i.al).year], ['Domisili', i => esc(AL(i.al).city + ', ' + AL(i.al).prov)], ['Jawaban', i => ansTag(i)], ['Waktu masuk', i => (i.inAt ? fdt(i.inAt) : '–')]],
        canDelete: i => !i.inAt, actions: cancelBtn,
      }) +
      note('Satu alumni hanya punya satu undangan per acara. Undangan yang dihapus membuat kodenya ditolak saat scan. Alumni yang sudah tercatat masuk tidak bisa dihapus. Salah catat diperbaiki dengan <b>Batalkan kehadiran</b>: alasan wajib, tercatat di audit trail, dan QR alumni bisa dipakai lagi.') +
      tanya('yang boleh membatalkan kehadiran adalah Admin Publikasi dan Super Admin, selama acara masih Dibuka.') +
      tanya('undangan lewat WhatsApp menyusul. Saat ini alumni menerima undangan di aplikasi (menu Undangan Saya dan notifikasi).');
  }

  function pgUndang(id) {
    const e = EV(id);
    if (!e || e.deletedAt) return notFound();
    if (!inScope(e.orgUnit)) return outScope();
    if (!evLive(e)) return denied('Acara berstatus <b>' + EV_STATUS[e.status] + '</b> tidak bisa menambah undangan.');
    if (!S.ui.pick || S.ui.pick.ev !== id) S.ui.pick = { ev: id, ids: [] };
    const st = F('und'), ids = S.ui.pick.ids, rows = undangRows(id), pg = pageOf('und', rows, 10);
    const uniq = (list, k) => [['', 'Semua'], ...[...new Set(list.map(a => a[k]))].sort().map(x => [x, x])];
    return '<a class="back" href="#/acara/' + id + '/peserta">← Kembali ke peserta</a>' + pageHead('Undang Alumni', esc(e.title) + ' · ' + evTime(e)) +
      (e.status === 'dibuka' && !rsvpOpen(e) ? alertBox('<b>Batas konfirmasi sudah lewat.</b> Alumni yang diundang sekarang tidak bisa menjawab, langsung tercatat Tidak bersedia (otomatis), dan hanya bisa dicatat hadir manual oleh petugas.', 'warn') : '') +
      '<section class="card"><div class="dt-bar"><label class="fl grow"><span>Cari</span><input type="search" data-filter="und.q" value="' + esc(st.q || '') + '" placeholder="Nama alumni… (Enter)"></label>' +
      fsel('und.prov', st.prov, uniq(S.alumni, 'prov'), 'Provinsi domisili') + fsel('und.city', st.city, uniq(S.alumni.filter(a => !st.prov || a.prov === st.prov), 'city'), 'Kab/Kota domisili') +
      fsel('und.y1', st.y1, uniq(S.alumni, 'year'), 'Angkatan dari') + fsel('und.y2', st.y2, uniq(S.alumni, 'year'), 'Angkatan sampai') + fsel('und.sex', st.sex, [['', 'Semua'], ...Object.entries(SEX)], 'Jenis kelamin') +
      '<button class="btn sm ghost" data-act="dt-reset" data-k="und">Reset filter</button></div>' +
      '<div class="acts pick-bar"><button class="btn sm" data-act="und-all"' + (rows.length ? '' : ' disabled') + '>Pilih semua hasil filter (' + rows.length + ')</button><button class="btn sm ghost" data-act="und-none"' + (ids.length ? '' : ' disabled') + '>Kosongkan pilihan</button></div>' +
      table(['No.', 'Nama', 'Angkatan', 'Domisili', 'Jenis kelamin'], pg.view.map((a, n) => [pg.start + n + 1, '<label class="chk"><input type="checkbox" data-pick="' + a.id + '"' + (ids.includes(a.id) ? ' checked' : '') + '> <b>' + esc(a.name) + '</b></label>', a.year, esc(a.city + ', ' + a.prov), SEX[a.sex]]), 'Tidak ada alumni yang cocok, atau semuanya sudah diundang.') + pg.html + '</section>' +
      '<div class="form-nav"><span><b>' + ids.length + '</b> alumni terpilih</span><button class="btn primary" data-act="und-go"' + (ids.length ? '' : ' disabled') + '>Undang ' + ids.length + ' alumni</button></div>' +
      note(INVS(id).length + ' alumni yang sudah diundang tidak ditampilkan. Pilihan tetap tersimpan saat filter diganti, jadi beberapa filter bisa digabung. Filter memakai domisili karena alumni tidak terhubung ke unit organisasi. Hanya alumni yang sudah terverifikasi yang bisa diundang.');
  }
  function undangRows(id) {
    const st = F('und'), has = new Set(INVS(id).map(i => i.al)), q = (st.q || '').toLowerCase();
    return S.alumni.filter(a => a.verif === 'disetujui' && !has.has(a.id) && (!q || a.name.toLowerCase().includes(q)) && (!st.prov || a.prov === st.prov) && (!st.city || a.city === st.city) &&
      (!st.y1 || a.year >= +st.y1) && (!st.y2 || a.year <= +st.y2) && (!st.sex || a.sex === st.sex));
  }

  function evLaporan(e) {
    const s = attStats(e.id), key = 'hdr-' + e.id, g2 = ATT[F(key).g] ? F(key).g : 'semua';
    const rows = INVS(e.id).filter(ATT[g2][1]).sort((a, b) => AL(a.al).name.localeCompare(AL(b.al).name));
    const ket = i => (ATT.tanpa[1](i) ? 'Hadir tanpa konfirmasi' : i.inAt ? 'Hadir' : i.ans === 'ya' ? (e.status === 'dibuka' ? 'Belum datang' : 'Tidak datang') : '–');
    return '<div class="stats">' + Object.keys(ATT).map(k => stat(attLabel(k, e), s[k], k === 'hadir' ? 'hl' : '')).join('') + '</div>' +
      '<div class="sub-h"><h3>Daftar nama: ' + attLabel(g2, e) + ' (' + rows.length + ')</h3></div>' +
      '<div class="dt-bar no-print">' + fsel(key + '.g', g2, Object.keys(ATT).map(k => [k, attLabel(k, e)]), 'Tampilkan') + '<button class="btn" data-act="print">🖨 Cetak</button></div>' +
      table(['No.', 'Nama', 'Angkatan', 'Domisili', 'Jawaban', 'Waktu masuk', 'Keterangan'], rows.map((i, n) => [n + 1, '<b>' + esc(AL(i.al).name) + '</b>', AL(i.al).year, esc(AL(i.al).city + ', ' + AL(i.al).prov), ansTag(i), i.inAt ? fdt(i.inAt) + '<br><small class="muted">' + i.inVia + ' · ' + esc(i.inBy) + '</small>' : '–', ket(i)]), 'Tidak ada nama pada kelompok ini.') +
      '<p class="print-only">Dicetak ' + fdt(now()) + ' oleh ' + esc(me().name) + '</p>' +
      note('Hadir = Bersedia yang datang + Hadir tanpa konfirmasi. "Bersedia, belum datang" berubah menjadi "tidak datang" setelah acara Selesai. Cetak memuat semua nama pada kelompok terpilih, tanpa pagination.') +
      note('<b>Otomatis</b> = tidak menjawab sampai batas konfirmasi, sudah termasuk dalam angka Tidak bersedia. Alumni yang Tidak bersedia (menjawab atau otomatis) lalu datang dihitung sebagai Hadir tanpa konfirmasi. Jawaban aslinya tidak diubah.');
  }

  /* ---------- alumni: masuk & status verifikasi ---------- */
  const DEMO_PW = 'alumni123'; // kata sandi contoh untuk semua akun alumni di wireframe
  const LOGIN_MAX = 5, LOGIN_LOCK = 60;
  const L0 = () => (S.ui.login = S.ui.login || { id: '', err: '', n: 0, until: 0 });
  const lockLeft = () => Math.max(0, Math.ceil((L0().until - Date.now()) / 1000));
  const phoneKey = t => t.replace(/[^0-9]/g, '').replace(/^62/, '0');
  function findAlumni(id) {
    const t = String(id).trim().toLowerCase();
    return S.alumni.find(a => a.username === t || a.email === t || (/^[+0-9 -]+$/.test(t) && a.phone === phoneKey(t)));
  }
  // Mengembalikan pesan error, atau '' bila berhasil masuk.
  function login(id, pw) {
    const st = L0();
    st.id = String(id).trim();
    if (lockLeft()) return 'lock';
    if (!st.id) return 'Email, username, atau no HP wajib diisi.';
    if (!pw) return 'Kata sandi wajib diisi.';
    const a = findAlumni(st.id);
    if (!a || pw !== DEMO_PW) {
      st.n += 1;
      if (st.n >= LOGIN_MAX) { st.n = 0; st.until = Date.now() + LOGIN_LOCK * 1000; return 'lock'; }
      return 'Login atau kata sandi salah.';
    }
    S.ctx.role = 'alumni'; S.ctx.alumni = a.id; S.ui.login = null; S.ui.form = null;
    return '';
  }
  const lockText = () => 'Terlalu banyak percobaan. Silakan tunggu ' + lockLeft() + ' detik lagi.';
  function pgLogin(ret) {
    const st = L0(), lock = lockLeft();
    if (!lock && st.err === 'lock') st.err = '';
    const demo = [['a1', 'Terverifikasi'], ['a25', 'Menunggu verifikasi'], ['a26', 'Ditolak']];
    return '<section class="auth card"><div class="auth-brand"><span class="logo-box">LOGO</span><b>Sunsal Alumni</b><span class="muted">Portal alumni</span></div><form class="auth-form"><h1>Masuk ke akun anda</h1>' +
      (ret ? alertBox('Masuk dulu untuk membuka undangan Anda.') : '') +
      '<div role="alert">' + (lock || st.err ? '<div class="alert warn" id="lg-err">' + (lock ? lockText() : esc(st.err)) + '</div>' : '') + '</div>' +
      fld('Email / Username / No HP', '<input id="lg-id" value="' + esc(st.id) + '" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="nama@contoh.test / nama.anda / 0812…">') +
      '<div class="field"><label for="lg-pw"><span>Kata Sandi</span></label><span class="pw"><input type="password" id="lg-pw" autocomplete="current-password"><button type="button" class="btn sm ghost" data-act="pw-show" aria-pressed="false">Tampilkan</button></span></div>' +
      '<a class="auth-forgot" href="#" data-act="export" data-t="halaman Lupa Kata Sandi (reset lewat WhatsApp)">Lupa Kata Sandi?</a>' +
      '<button class="btn primary wide" id="lg-go" data-act="login-go" data-ret="' + esc(ret || '') + '"' + (lock ? ' disabled' : '') + '>Masuk</button>' +
      '<div class="auth-or"><span>Belum memiliki akun?</span></div><button type="button" class="btn wide" data-act="export" data-t="halaman Daftar Alumni">Daftar Alumni</button>' +
      '<a class="auth-pub" href="#/publik">Lihat kegiatan alumni (tanpa login)</a></form></section>' +
      (S.ui.notes ? '<section class="card"><h3>Akun contoh (hanya di wireframe)</h3><p class="muted">Kata sandi semua akun: <b class="mono">' + DEMO_PW + '</b></p>' +
        table(['Nama', 'Email', 'No HP', 'Status akun', ''], demo.map(([id, l]) => { const a = AL(id); return ['<b>' + esc(a.name) + '</b>', esc(a.email), a.phone, l, '<button class="btn sm" data-act="login-fill" data-id="' + id + '">Isi form</button>']; })) + '</section>' : '') +
      note('Halaman login sama untuk alumni dan akun internal; wireframe ini hanya mencontohkan akun alumni. Peran internal tetap dipilih lewat bilah WIREFRAME. Pesan salah tidak menyebut apakah akunnya ada. Setelah ' + LOGIN_MAX + ' kali salah, login dikunci ' + LOGIN_LOCK + ' detik.') +
      note('Setelah masuk: alumni terverifikasi ke <b>Undangan Saya</b>, atau langsung ke undangan bila datang dari tautan undangan. Alumni yang belum terverifikasi hanya ke <b>Status Verifikasi</b>. Daftar Alumni dan Lupa Kata Sandi memakai halaman yang sudah ada di aplikasi.');
  }
  function pgVerifikasi() {
    const a = AL(S.ctx.alumni), no = a.verif === 'ditolak';
    return pageHead('Status Verifikasi', esc(a.name)) + '<section class="card"><p>' + (no ? '<span class="tag no">✕ Ditolak</span>' : '<span class="tag wait">◷ Menunggu verifikasi</span>') + '</p>' +
      '<dl class="kv"><dt>No. Registrasi</dt><dd class="mono">' + a.regNo + '</dd><dt>Angkatan</dt><dd>' + a.year + '</dd><dt>Domisili</dt><dd>' + esc(a.city + ', ' + a.prov) + '</dd></dl>' +
      (no ? alertBox('<b>Alasan penolakan</b><p>' + esc(a.rejectReason) + '</p>') + '<p>Perbaiki data di Profil Saya sesuai alasan di atas, lalu klik Simpan & Ajukan Ulang.</p>' : '<p>Pendaftaran Anda sedang diverifikasi admin. Sambil menunggu, Anda bisa melengkapi atau memperbaiki data di Profil Saya.</p>') +
      '<button class="btn primary" data-act="export" data-t="halaman Profil Saya">Ubah Profil</button></section>' +
      note('Alumni yang belum terverifikasi tidak bisa membuka Undangan Saya dan tidak muncul di daftar alumni yang bisa diundang. Halaman Profil Saya sudah ada di aplikasi.');
  }

  /* ---------- alumni: undangan saya ---------- */
  const myInvites = () => S.invites.filter(i => i.al === S.ctx.alumni && !i.deletedAt && EV(i.ev).status !== 'draft');
  const rsvpBtns = i => '<button class="btn" data-act="rsvp" data-ans="tidak" data-id="' + i.id + '">Tidak Bersedia</button><button class="btn primary" data-act="rsvp" data-ans="ya" data-id="' + i.id + '">Bersedia</button>';
  const undoBtn = i => (canUndo(i) ? '<button class="btn" data-act="rsvp-undo" data-id="' + i.id + '">Batal</button>' : '');
  function pgUndanganSaya() {
    const all = myInvites().sort((a, b) => EV(a.ev).start.localeCompare(EV(b.ev).start));
    const live = all.filter(i => EV(i.ev).status === 'dibuka'), past = all.filter(i => EV(i.ev).status !== 'dibuka').reverse();
    const card = i => {
      const e = EV(i.ev);
      return '<section class="card conf"><div class="conf-h"><div><h3><a href="#/undangan/' + i.id + '">' + esc(e.title) + '</a></h3><p class="muted">' + esc(U(e.orgUnit).name) + '</p></div>' + (e.status === 'dibuka' ? ansTag(i) : evBadge(e.status)) + '</div>' +
        '<dl class="kv"><dt>Waktu</dt><dd>' + evTime(e) + '</dd><dt>Lokasi</dt><dd>' + esc(e.loc) + '</dd>' + (e.status === 'dibuka' ? '<dt>Batas konfirmasi</dt><dd>' + fdt(e.rsvp) + (rsvpOpen(e) ? '' : ' (sudah lewat)') + '</dd>' : '<dt>Jawaban saya</dt><dd>' + ansTag(i) + '</dd>') + (i.inAt ? '<dt>Tercatat masuk</dt><dd>' + fdt(i.inAt) + '</dd>' : '') + '</dl>' +
        '<div class="row-act">' + (canAnswer(i) ? rsvpBtns(i) : undoBtn(i) + '<a class="btn' + (i.ans === 'ya' && e.status === 'dibuka' ? ' primary' : '') + '" href="#/undangan/' + i.id + '">' + (i.ans === 'ya' && e.status === 'dibuka' ? 'Lihat QR' : 'Lihat detail') + '</a>') + '</div></section>';
    };
    return pageHead('Undangan Saya', esc(me().name) + ' · ' + esc(me().title)) +
      '<h3 class="sec-t">Akan datang (' + live.length + ')</h3>' + (live.map(card).join('') || empty('Belum ada undangan acara.')) +
      (past.length ? '<h3 class="sec-t">Riwayat (' + past.length + ')</h3>' + past.map(card).join('') : '') +
      note('Alumni hanya melihat undangannya sendiri. Acara Draft belum tampil di sini.');
  }
  // ponytail: pola QR hanya ilustrasi dari kode, tidak bisa dipindai. Pakai pustaka QR di implementasi.
  function qrArt(code) {
    let x = 7; for (const c of code) x = (x * 31 + c.charCodeAt(0)) % 2147483647;
    const N = 25, finder = (r, c) => [[0, 0], [0, N - 7], [N - 7, 0]].map(([a, b]) => [r - a, c - b]).find(([a, b]) => a >= -1 && a <= 7 && b >= -1 && b <= 7);
    let p = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      x = x * 16807 % 2147483647;
      const f = finder(r, c);
      const on = f ? (f[0] >= 0 && f[0] <= 6 && f[1] >= 0 && f[1] <= 6 && (f[0] % 6 === 0 || f[1] % 6 === 0 || (f[0] > 1 && f[0] < 5 && f[1] > 1 && f[1] < 5))) : x % 2;
      if (on) p += 'M' + c + ' ' + r + 'h1v1h-1z';
    }
    return '<svg class="qr" viewBox="-2 -2 29 29" role="img" aria-label="QR undangan ' + esc(code) + '" shape-rendering="crispEdges"><path fill="#fff" d="M-2-2h29v29h-29z"/><path d="' + p + '"/></svg>';
  }
  function pgUndangan(id) {
    const i = S.invites.find(x => x.id === id);
    if (!i || !myInvites().includes(i)) return denied('Undangan ini tidak ditemukan atau bukan milik Anda.');
    const e = EV(i.ev);
    return '<a class="back" href="#/undangan">← Undangan Saya</a>' + pageHead(esc(e.title), esc(U(e.orgUnit).name) + ' · ' + esc(CAT(e.cat))) +
      (e.status === 'batal' ? alertBox('<b>Acara dibatalkan</b><p>' + esc(e.cancelNote) + '</p>', 'dark') : '') + (e.status === 'selesai' ? alertBox('Acara sudah selesai.') : '') +
      '<div class="grid2"><section class="card"><h3>Detail acara</h3><dl class="kv"><dt>Waktu</dt><dd>' + evTime(e) + '</dd><dt>Lokasi</dt><dd>' + esc(e.loc) + '</dd><dt>Batas konfirmasi</dt><dd>' + fdt(e.rsvp) + '</dd></dl>' + sec('Deskripsi', e.desc) + '</section>' +
      '<section class="card"><h3>Konfirmasi kehadiran</h3><p>Jawaban saya: ' + ansTag(i) + (i.ansAt ? ' <small class="muted">' + fdt(i.ansAt) + '</small>' : '') + '</p>' +
      (i.inAt ? alertBox('<b>✓ Anda sudah tercatat masuk</b> pada ' + fdt(i.inAt) + '.') : '') +
      (i.ans === 'ya' && e.status === 'dibuka' && !i.inAt ? '<div class="qr-box">' + qrArt(i.code) + '<b class="qr-code">' + i.code + '</b><small>Tunjukkan QR atau kode ini kepada petugas di pintu masuk. Berlaku untuk satu orang.</small></div>' : '') +
      (canAnswer(i) ? '<div class="row-act">' + rsvpBtns(i) + '</div><small class="hint">' + (rsvpOpen(e) ? 'Jawab sebelum ' + fdt(e.rsvp) + '.' : 'Jawaban dibatalkan. Pilih lagi sampai ' + fd(e.end) + '. Jika tidak memilih, dianggap tidak bersedia.') + '</small>'
        : canUndo(i) ? '<div class="row-act">' + undoBtn(i) + '</div><small class="hint">Tekan Batal untuk memilih ulang hadir atau tidak, sampai ' + fd(e.end) + '.</small>'
          : e.status === 'dibuka' && !i.inAt ? alertBox(i.ans ? 'Tanggal acara sudah lewat, jawaban tidak bisa diubah.' : (i.undoneAt ? 'Anda membatalkan jawaban dan tidak memilih lagi' : 'Anda tidak menjawab sampai batas konfirmasi') + ', jadi dianggap tidak bersedia. Jika tetap datang, hubungi petugas di pintu masuk.') : '') + '</section></div>' +
      note('QR berisi kode acak saja, tanpa nama atau data pribadi. Setelah menjawab, tombol <b>Batal</b> mengosongkan jawaban supaya alumni bisa memilih lagi; QR hilang sampai alumni memilih Bersedia. Tombol ini tampil sampai tanggal acara selesai, selama alumni belum tercatat masuk dan acara masih Dibuka. Setiap pembatalan tercatat di audit trail. Gambar QR di wireframe ini ilustrasi; untuk uji scan, pakai kode teksnya.') +
      note('Alumni yang belum menjawab sampai batas konfirmasi otomatis <b>Tidak bersedia</b> dan tidak bisa mengubahnya sendiri. Jika batasnya diperpanjang, ia bisa menjawab lagi.') +
      note('Yang membatalkan jawaban harus memilih lagi, dan boleh melakukannya sampai tanggal acara selesai walau batas konfirmasi sudah lewat. Jika tidak memilih sampai tanggal itu berakhir, otomatis <b>Tidak bersedia</b>.') +
      note('Satu QR untuk satu alumni. Membawa keluarga belum didukung.');
  }

  /* ---------- petugas: scan kehadiran ---------- */
  function pgScan(id) {
    if (S.ctx.role === 'teknis' && !roleUser()) return denied('Akun ini tidak punya role <b>Admin Teknis</b> yang berlaku.');
    const evs = S.events.filter(e => e.status === 'dibuka' && !e.deletedAt && inScope(e.orgUnit)).sort((a, b) => a.start.localeCompare(b.start));
    const e = id ? evs.find(x => x.id === id) : evs[0];
    if (!evs.length) return pageHead('Scan Kehadiran') + empty('Tidak ada acara yang sedang dibuka di unit Anda.');
    if (!e) return denied('Acara ini tidak sedang dibuka atau di luar unit Anda, jadi kehadiran tidak bisa dicatat.') + '<p class="blocked"><a class="btn" href="#/scan">Pilih acara lain</a></p>';
    const L = INVS(e.id), s = attStats(e.id), q = (F('man').q || '').toLowerCase();
    const man = L.filter(i => !i.inAt && AL(i.al).name.toLowerCase().includes(q)), pg = pageOf('man', man, 5);
    const other = S.invites.find(i => i.ev !== e.id && i.ans === 'ya' && !i.deletedAt && EV(i.ev).status === 'dibuka');
    const sims = [...L.filter(i => i.ans === 'ya').sort((a, b) => (a.inAt ? 1 : 0) - (b.inAt ? 1 : 0)).map(i => [i.code, AL(i.al).name + (i.inAt ? ' (sudah masuk)' : '')]), ...(other ? [[other.code, 'QR dari acara lain']] : []), ['SA-000000', 'QR tidak dikenal']];
    return pageHead((S.ctx.role === 'admin' ? '11. ' : '') + 'Scan Kehadiran', esc(me().name)) +
      '<section class="card"><label class="field"><span>Acara</span><select data-scanev>' + opt(evs.map(x => [x.id, x.title + ' · ' + fdt(x.start)]), e.id) + '</select></label>' +
      '</section>' + (notStarted(e) ? alertBox('<b>Acara belum berlangsung.</b> Mulai ' + fdt(e.start) + '. Semua scan dan catat manual ditolak sampai jam mulai.<br><button class="btn sm" data-act="ev-sim" data-id="' + e.id + '">Simulasi wireframe: anggap acara sudah mulai</button>', 'warn') : '') +
      '<div class="stats">' + stat('Hadir', s.hadir, 'hl') + stat('Bersedia', s.ya) + stat('Bersedia, belum datang', s.absen) + '</div><div role="status">' + scanResult(e) + '</div>' +
      '<div class="grid2"><section class="card"><h3>Scan QR</h3><div class="cam"><span>KAMERA</span></div>' +
      fld('Simulasi: arahkan kamera ke', '<select id="sc-sim">' + opt(sims) + '</select>') + '<button class="btn primary wide" data-act="scan" data-src="sc-sim" data-via="QR" data-id="' + e.id + '">Simulasikan scan</button></section>' +
      '<section class="card"><h3>Input kode manual</h3><form>' + fld('Kode undangan', '<input id="sc-code" autocomplete="off" autocapitalize="characters" placeholder="SA-XXXXXX">', { hint: 'Dipakai jika kamera bermasalah atau QR sulit terbaca. Huruf kecil dan tanda hubung diabaikan.' }) + '<button class="btn primary wide" data-act="scan" data-src="sc-code" data-via="Kode" data-id="' + e.id + '">Periksa kode</button></form></section></div>' +
      '<section class="card"><h3>Catat hadir tanpa kode</h3><p class="muted">Untuk alumni yang diundang tetapi belum konfirmasi, atau tidak bisa menunjukkan kodenya.</p><div class="dt-bar"><label class="fl grow"><span>Cari nama di daftar undangan</span><input type="search" data-filter="man.q" value="' + esc(F('man').q || '') + '" placeholder="Nama alumni… (Enter)"></label></div>' +
      table(['No.', 'Nama', 'Angkatan', 'Domisili', 'Jawaban', ''], pg.view.map((i, n) => [pg.start + n + 1, '<b>' + esc(AL(i.al).name) + '</b>', AL(i.al).year, esc(AL(i.al).city), ansTag(i), '<button class="btn sm" data-act="scan-man" data-id="' + i.id + '">Catat hadir</button>']), 'Nama tidak ada di daftar undangan yang belum masuk. Alumni yang tidak diundang ditolak.') + pg.html + '</section>' +
      '<section class="card"><h3>Sudah masuk</h3>' + dataTable({
        key: 'masuk', rows: L.filter(i => i.inAt).sort((a, b) => b.inAt.localeCompare(a.inAt)), ph: 'Nama alumni', updated: false, search: i => AL(i.al).name,
        cols: [['Nama', i => '<b>' + esc(AL(i.al).name) + '</b>'], ['Angkatan', i => AL(i.al).year], ['Jawaban', i => ansTag(i)], ['Cara', i => i.inVia]], actions: cancelBtn, metaOf: i => ({ createdBy: i.inBy, createdAt: i.inAt }),
      }) + '</section>' +
      note('Scan dilakukan oleh role unit <b>Admin Teknis</b>. Sebelum acara berlangsung, semua kode ditolak. Salah catat dibatalkan oleh Admin Publikasi. Tombol simulasi hanya ada di wireframe, supaya alur jawab sampai scan bisa dicoba dalam satu acara.') +
      tanya('Super Admin juga bisa scan; Admin Teknis sebuah unit bisa scan acara unit itu dan semua unit di bawahnya; "berlangsung" dihitung dari jam mulai acara, dan scan tetap bisa sampai acara ditandai Selesai.');
  }
  function scanResult(e) {
    const r = S.ui.scan;
    if (!r || r.ev !== e.id) return '';
    const i = r.inv && S.invites.find(x => x.id === r.inv), a = i && AL(i.al);
    const who = a ? '<b class="scan-n">' + esc(a.name) + '</b><span>Angkatan ' + a.year + ' · ' + esc(a.city) + '</span>' : '';
    const box = (cls, head, body) => '<div class="scan-res ' + cls + '"><strong>' + head + '</strong>' + body + '</div>';
    if (r.kind === 'ok') return box('ok', '✓ Berhasil, silakan masuk', who + '<span>Masuk ' + jam(i.inAt) + '</span>');
    if (r.kind === 'dup') return box('dup', '⚠ Sudah pernah masuk', who + '<span>Masuk pertama ' + fdt(i.inAt) + ', dicatat ' + esc(i.inBy) + '</span>');
    if (r.kind === 'ask' && i.inAt) return '';
    if (r.kind === 'ask') return box('dup', '◷ Belum menyatakan bersedia', who + '<span>Jawaban: ' + (ANS_ALL[ansOf(i)] || 'Belum jawab') + '</span><button class="btn" data-act="scan-man" data-id="' + i.id + '">Catat hadir manual</button>');
    return box('no', '✕ Ditolak', '<span>' + esc(r.msg) + '</span>');
  }

  /* ================= PETA KONFIGURASI ================= */
  function setupSteps() {
    const lv = l => UNITS().filter(u => u.level === l).length;
    const noAcc = UNITS().filter(u => u.status === 'Aktif' && (!holders(u.id, 'Pelapor Unit').length || (u.level !== 'Pusat' && !holders(u.id, 'Approver Unit').length)));
    const activeC = S.central.filter(centralActive);
    const s = S.settings;
    return [
      { n: 1, k: 'organisasi', t: 'Struktur Organisasi', ok: UNITS().length > 1,
        d: 'Membuat unit berjenjang Pusat → Wilayah → Cabang → Ranting → Rayon. Relasi induk unit menentukan jalur persetujuan.',
        info: LEVELS.map(l => lv(l) + ' ' + l).join(' · '), dep: 'Dikerjakan paling awal. Akun, approver, dan formulir bergantung pada data unit.' },
      { n: 2, k: 'kategori', t: 'Kategori', ok: CATS().some(c => c.active),
        d: 'Kategori kegiatan & kategori peserta.',
        info: CATS().filter(c => c.active).length + ' kategori kegiatan aktif · ' + PCN().length + ' kategori peserta', dep: 'Dipakai formulir langkah 1 (kategori) & 5 (peserta), filter, statistik.' },
      { n: 3, k: 'akun', t: 'Akun & Role', ok: !noAcc.length,
        d: 'Akun pelapor & approver per unit (RBAC + scope unit), Admin Publikasi.',
        info: noAcc.length ? noAcc.length + ' unit belum lengkap akunnya' : 'Semua unit punya pelapor & approver', dep: 'Membutuhkan langkah 1. Setiap akun terikat pada satu unit.' },
      { n: 4, k: 'penunjukan', t: 'Approver & Penunjukan', ok: activeC.length > 0,
        d: 'Nama jabatan approver per tingkat; Ketua Umum & pejabat ditunjuk (SK, masa berlaku).',
        info: activeC.length + ' approver Pusat aktif: ' + activeC.map(c => esc(c.name)).join(', '), dep: 'Membutuhkan langkah 3. Tanpa approver Pusat yang aktif, laporan berhenti di tahap Pusat.' },
      { n: 5, k: 'pengaturan', t: 'Pengaturan', ok: true,
        d: 'Publikasi, anti-konflik, pengingat & eskalasi, batas file, daftar hadir, kanal notifikasi.',
        info: 'Publikasi ' + (s.publishMode === 'manual' ? 'manual' : 'otomatis') + ' · pengingat ' + s.reminderHours + ' jam · maks. ' + s.maxPhotos + ' foto', dep: 'Sudah berisi nilai default. Perubahan berlaku untuk proses berikutnya.' },
    ];
  }

  function pgPeta() {
    const s = S.settings, T = s.approverTitles, isAdmin = S.ctx.role === 'admin';
    const steps = setupSteps(), done = steps.filter(x => x.ok).length;
    const cfg = t => '<span class="cfg">⚙ ' + t + '</span>';
    const go2 = k => (isAdmin ? ' <a class="cfg-link" href="#/' + k + '">ubah →</a>' : '');
    const ttl = l => (l === 'Pusat' ? 'Ketua Umum / Pejabat' : T[l]);

    const setup = '<section class="card"><div class="sub-h"><h3>A. Urutan konfigurasi awal (Super Admin)</h3><span class="tag ' + (done === steps.length ? 'ok' : 'wait') + '">' + done + '/' + steps.length + ' siap</span></div>' +
      '<ol class="setup">' + steps.map(x => '<li class="' + (x.ok ? 'ok' : '') + '"><div class="setup-n">' + x.n + '</div><div class="setup-b"><b>' + x.t + '</b><p>' + x.d + '</p><small class="muted">' + x.dep + '</small><div class="setup-s">' + (x.ok ? '✓ ' : '◷ ') + x.info + '</div>' +
        (isAdmin ? '<a class="btn sm" href="#/' + x.k + '">Buka menu ' + x.n + '</a>' : '') + '</div></li>').join('') +
      '<li class="ok go"><div class="setup-n">▶</div><div class="setup-b"><b>Siap operasional</b><p>Pelapor mulai mengirim laporan, approver memproses antrean, Admin Publikasi menerbitkan.</p></div></li></ol>' +
      note('Nomor ini sama dengan nomor pada menu Super Admin. Menu 6–11 adalah menu operasional setelah konfigurasi selesai.') + '</section>';

    const roles = '<section class="card"><h3>B. Peran pengguna (urut dari akses tertinggi)</h3><div class="roles">' + Object.entries(ROLES).map(([k, l], i) =>
      '<div class="role-c' + (S.ctx.role === k ? ' on' : '') + '"><div class="role-n">' + (i + 1) + '</div><div><b>' + l + '</b><p>' + ROLE_DESC[k] + '</p><small class="muted">Menu: ' + NAV[k].filter(x => x[0] !== 'h' && x[2]).map(x => x[2] + '. ' + x[1]).join(' · ') + (k === 'publik' ? 'Kegiatan Alumni' : '') + '</small></div></div>').join('') + '</div></section>';

    const node = (n, actor, title, body, cfgs, branches, kind) =>
      '<div class="fm-row"><div class="fm-actor">' + actor + '</div><div class="fm-main"><div class="fm-node ' + (kind || '') + '"><span class="fm-no">' + n + '</span><b>' + title + '</b>' + (body ? '<p>' + body + '</p>' : '') + (cfgs ? '<div class="cfgs">' + cfgs + '</div>' : '') + '</div>' +
      (branches ? '<div class="fm-br">' + branches + '</div>' : '') + '</div></div>';
    const br = (label, html, cls) => '<div class="fm-b ' + (cls || '') + '"><span>' + label + '</span>' + html + '</div>';
    const arrow = t => '<div class="fm-arrow"><span>' + (t || '') + '</span></div>';

    const flow = '<section class="card"><h3>C. Alur laporan dari awal sampai publikasi</h3><div class="flow-map">' +
      node(1, 'Pelapor', 'Buat laporan realisasi', 'Formulir 7 langkah, hanya untuk kegiatan yang sudah terlaksana. Status <b>Draft</b>.',
        cfg('Kategori aktif: ' + CATS().filter(c => c.active).length) + go2('kategori') + cfg('Maks. ' + s.maxPhotos + ' foto, ' + s.maxPhotoMB + ' MB') + go2('pengaturan') + cfg('Daftar hadir: ' + (s.attendanceUpload ? 'boleh' : 'tidak')) +
        (s.publishDefault === 'permintaan' ? cfg('Pelapor mencentang permintaan publikasi') : '')) + arrow() +
      node(2, 'Sistem', 'Validasi & cek duplikasi', 'Kolom wajib, lampiran, kewenangan pelapor atas unit, tanggal ≤ hari ini, dan kemiripan judul/tanggal/penyelenggara.', '', '', 'sys') + arrow() +
      node(3, 'Sistem', 'Ada unit pendukung?', '', '', br('Tidak', 'langsung ke langkah 5') + br('Ya', 'lanjut ke langkah 4'), 'dec') + arrow('Ya') +
      node(4, 'Unit pendukung', 'Konfirmasi keterlibatan', 'Status <b>Menunggu Konfirmasi Pendukung</b>. Semua unit harus mengonfirmasi.', '',
        br('Tidak merespons', 'Super Admin bisa meloloskan dengan alasan, lanjut ke langkah 5') + br('Semua konfirmasi', 'lanjut ke langkah 5', 'ok') + br('Ada yang menolak', '<b>Perlu Revisi</b>: diperbaiki pelapor, lalu diulang dari awal', 'bad')) + arrow() +
      node(5, 'Sistem', 'Tentukan jalur persetujuan', 'Berdasarkan <b>tingkat penyelenggara utama</b> (lihat matriks D), bukan cakupan kegiatan.', cfg('Struktur organisasi') + go2('organisasi'), '', 'sys') + arrow() +
      node(6, 'Approver tingkat ke-n', 'Setujui / Minta revisi / Tolak', 'Status <b>Menunggu Persetujuan</b>. Catatan wajib. Jika ada beberapa approver, keputusan pertama yang berlaku.',
        cfg('Jabatan: ' + Object.values(T).map(esc).join(', ')) + go2('penunjukan') + cfg('Pengingat ' + s.reminderHours + ' jam') + cfg('Eskalasi Admin ' + s.slaHours + ' jam') + cfg('Anti-konflik: ' + (s.antiConflict ? 'aktif' : 'nonaktif')) + go2('pengaturan'),
        br('Tidak ada approver yang bisa memutuskan', 'tingkat ini dilewati dan naik ke tingkat atasnya; di Pusat, menunggu pejabat lain') +
        br('Setujui', 'naik ke tingkat berikutnya (ulang langkah 6) atau, di Pusat, ke langkah 7', 'ok') +
        br('Minta revisi', '<b>Perlu Revisi</b>: pelapor memperbaiki (pengingat ' + s.revisionReminderHours + ' jam), lalu kirim ulang sebagai versi baru dan kembali ke <i>approver ini</i> atau <i>tingkat pertama</i> sesuai pilihan approver') +
        br('Tolak', '<b>Ditolak</b> (final). Pelapor bisa menduplikasi isinya menjadi draft baru', 'bad')) + arrow('Tingkat terakhir') +
      node(7, 'Ketua Umum / Pejabat Pusat', 'Persetujuan final', 'Hanya pejabat dengan penugasan aktif. Pejabat yang masa berlakunya lewat tidak menerima tugas.',
        cfg(S.central.filter(centralActive).length + ' approver Pusat aktif') + go2('penunjukan')) + arrow() +
      node(8, 'Sistem', 'Kunci versi & cek pengaturan publikasi', '', cfg('Default: ' + (s.publishDefault === 'semua' ? 'semua diajukan' : 'harus diajukan pelapor')) + cfg('Mode: ' + s.publishMode) + go2('pengaturan'),
        (s.publishDefault === 'permintaan' ? br('Tidak diajukan', '<b>Disetujui</b>, tidak tampil publik') : '') +
        br(s.publishMode === 'otomatis' ? 'Mode otomatis (aktif)' : 'Mode otomatis', 'langsung ke langkah 10') +
        br(s.publishMode === 'manual' ? 'Mode manual (aktif)' : 'Mode manual', '<b>Siap Dipublikasikan</b>, lanjut ke langkah 9'), 'dec') + arrow() +
      node(9, 'Admin Publikasi', 'Tinjau & publikasikan', 'Atur judul & ringkasan publik, privasi (asal peserta, alamat), foto yang tayang. Koreksi setelah terbit tanpa persetujuan ulang, tetapi tercatat di audit.', '') + arrow() +
      node(10, 'Publik', 'Tampil di halaman publik', 'Status <b>Dipublikasikan</b>. Dapat difilter tahun, kategori, tingkat, provinsi, kab/kota, cakupan. Bisa <b>Diarsipkan</b> lalu dipulihkan.', '', '', 'end') +
      '</div>' + note('Setiap langkah mengirim notifikasi (kanal: aplikasi' + (s.channels.wa ? ', WhatsApp' : '') + (s.channels.email ? ', email' : '') + ') dan dicatat di audit trail.') + '</section>';

    const matrix = '<section class="card"><h3>D. Matriks jalur persetujuan</h3>' + table(['Tingkat penyelenggara utama', 'Jalur persetujuan'], LEVELS.slice().reverse().map(l => {
      const path = LEVELS.slice(0, LEVELS.indexOf(l) + 1).reverse();
      return ['<b>' + l + '</b>', '<div class="path">' + path.map(x => '<span>' + x + '<small>' + esc(ttl(x)) + '</small></span>').join('<i>→</i>') + '</div>'];
    })) + note('Cakupan kegiatan (Rayon s.d. Nasional) hanya untuk filter, statistik, dan publikasi. Cakupan tidak mengubah jalur ini.') + '</section>';

    const impact = '<section class="card"><h3>E. Peta pengaturan → tahap yang terpengaruh</h3>' + table(['Menu', 'Pengaturan', 'Nilai saat ini', 'Memengaruhi'], [
      ['1', 'Struktur & induk unit', UNITS().length + ' unit', 'Langkah 5: jalur persetujuan; scope akses pelapor/approver'],
      ['2', 'Kategori kegiatan & peserta', CATS().filter(c => c.active).length + ' / ' + PCN().length, 'Langkah 1 formulir; filter & statistik'],
      ['3', 'Akun & role per unit', 'RBAC + scope unit', 'Siapa yang bisa membuat laporan & melihat antrean'],
      ['4', 'Nama jabatan approver', Object.values(T).map(esc).join(', '), 'Langkah 6: label tugas & notifikasi'],
      ['4', 'Ketua Umum / pejabat ditunjuk', S.central.filter(centralActive).length + ' aktif', 'Langkah 7: siapa yang menerima tugas Pusat'],
      ['5', 'Anti-konflik kepentingan', s.antiConflict ? 'Aktif' : 'Nonaktif', 'Langkah 6–7: pelapor tidak bisa menyetujui laporannya sendiri'],
      ['5', 'Pengingat approver / revisi', s.reminderHours + ' / ' + s.revisionReminderHours + ' jam', 'Langkah 6: notifikasi pengingat (bukan auto-approve)'],
      ['5', 'Eskalasi ke Super Admin', s.slaHours + ' jam', 'Langkah 6: peringatan di dashboard Super Admin'],
      ['5', 'Batas foto / video', s.maxPhotos + ' foto · ' + s.maxPhotoMB + ' MB · ' + s.maxVideoMB + ' MB', 'Langkah 1–2: validasi unggahan'],
      ['5', 'Daftar hadir', (s.attendanceUpload ? 'Boleh' : 'Tidak') + ' · ' + s.attendanceAccess.join(', '), 'Langkah 1 & akses lampiran internal'],
      ['5', 'Default publikasi', s.publishDefault === 'semua' ? 'Semua diajukan' : 'Atas permintaan', 'Langkah 1 (centang) & 8'],
      ['5', 'Mode publikasi', s.publishMode === 'manual' ? 'Manual' : 'Otomatis', 'Langkah 8–9'],
      ['5', 'Kanal notifikasi', 'Aplikasi' + (s.channels.wa ? ', WA' : '') + (s.channels.email ? ', Email' : ''), 'Semua langkah'],
    ]) + '</section>';

    const st = '<section class="card"><h3>F. Perpindahan status laporan</h3>' + table(['Dari', 'Ke', 'Dipicu oleh'], [
      [badge('draft'), badge('konfirmasi'), 'Pelapor mengirim, ada unit pendukung'],
      [badge('draft'), badge('menunggu'), 'Pelapor mengirim, tanpa unit pendukung'],
      [badge('konfirmasi'), badge('menunggu'), 'Semua unit pendukung konfirmasi, atau diloloskan Super Admin'],
      [badge('konfirmasi'), badge('revisi'), 'Unit pendukung menolak'],
      [badge('menunggu'), badge('menunggu'), 'Approver menyetujui, atau tingkat dilewati karena tidak ada approver yang bisa memutuskan'],
      [badge('menunggu'), badge('revisi'), 'Approver meminta revisi'],
      [badge('revisi'), badge('menunggu') + ' / ' + badge('konfirmasi'), 'Pelapor mengirim ulang (versi baru)'],
      [badge('menunggu'), badge('ditolak'), 'Approver menolak (final)'],
      [badge('ditolak'), badge('draft'), 'Pelapor menduplikasi jadi draft baru'],
      [badge('menunggu'), badge('siap') + ' / ' + badge('publik') + ' / ' + badge('disetujui'), 'Persetujuan final Pusat + pengaturan publikasi'],
      [badge('siap'), badge('publik'), 'Admin Publikasi menerbitkan'],
      [badge('publik'), badge('arsip'), 'Admin Publikasi / Super Admin mengarsipkan (bisa dipulihkan)'],
      ['<span class="tag">🗑 Soft delete</span>', 'Tab Terhapus', 'Pelapor (draft sendiri) / Super Admin; bisa dipulihkan'],
    ]) + '</section>';

    const acara = '<section class="card"><h3>G. Alur acara, undangan & kehadiran</h3><div class="flow-map">' +
      node(1, 'Admin Publikasi', 'Buat acara', 'Dibuat <b>sebelum</b> kegiatan. Status <b>Draft</b>. Terpisah dari laporan realisasi (alur C).', '') + arrow() +
      node(2, 'Admin Publikasi', 'Undang alumni & buka acara', 'Lewat filter domisili, angkatan, jenis kelamin, atau satu per satu. Undangan terkirim saat status menjadi <b>Dibuka</b>.', '') + arrow() +
      node(3, 'Alumni', 'Jawab undangan', 'Dijawab sebelum batas konfirmasi; yang tidak menjawab otomatis tidak bersedia. Jawaban bisa dibatalkan dan dipilih lagi sampai tanggal acara selesai; jika tidak memilih lagi, otomatis tidak bersedia.', '', br('Bersedia', 'mendapat QR dan kode teks', 'ok') + br('Tidak bersedia / belum jawab', 'tidak mendapat QR', 'bad'), 'dec') + arrow('Hari acara') +
      node(4, 'Admin Teknis', 'Scan di pintu masuk', 'QR, kode manual, atau dicatat manual. Baru bisa sejak jam mulai acara.', '', br('Kode sah', 'tercatat hadir', 'ok') + br('Sudah pernah masuk', 'tampil jam masuk pertama') + br('Diundang, belum konfirmasi', 'boleh dicatat hadir manual') + br('Acara belum berlangsung / tidak dikenal / acara lain / tidak diundang', 'ditolak', 'bad'), 'dec') + arrow() +
      node(5, 'Admin Publikasi', 'Tandai selesai & cetak laporan kehadiran', 'Salah catat bisa dibatalkan sebelum acara selesai. Jumlah diundang, bersedia, hadir, tidak datang, dan daftar nama.', '', '', 'end') + '</div></section>';

    return pageHead('Peta Konfigurasi', 'Gambaran urutan setup, peran, dan alur aplikasi. Nilai di halaman ini mengikuti pengaturan saat ini.') +
      '<nav class="toc">' + ['A. Urutan konfigurasi', 'B. Peran', 'C. Alur laporan', 'D. Matriks jalur', 'E. Pengaruh pengaturan', 'F. Status', 'G. Alur acara'].map((l, i) => '<a href="#" data-act="jump" data-t="peta-' + 'abcdefg'[i] + '">' + l + '</a>').join('') + '</nav>' +
      [setup, roles, flow, matrix, impact, st, acara].map((h, i) => '<div id="peta-' + 'abcdefg'[i] + '">' + h + '</div>').join('');
  }

  /* ================= NOTIFIKASI ================= */
  const notifList = list => (list.length ? '<ul class="notifs">' + list.map(n => '<li class="' + (n.read ? '' : 'unread') + '"><a href="' + n.link + '" data-act="notif" data-id="' + n.id + '">' + esc(n.text) + '<small>' + fdt(n.at) + '</small></a></li>').join('') + '</ul>' : empty('Belum ada notifikasi.'));
  function pgNotif() {
    const ch = S.settings.channels;
    return pageHead('Notifikasi', 'Kanal aktif: aplikasi' + (ch.wa ? ', WhatsApp' : '') + (ch.email ? ', email' : ''), '<button class="btn" data-act="notif-all">Tandai semua dibaca</button>') +
      '<section class="card">' + dataTable({
        key: 'notif', ent: 'notifs', softDelete: true, rows: myNotifsAll(), ph: 'Isi notifikasi',
        search: n => n.text,
        filters: [{ k: 'read', l: 'Status', opts: [['0', 'Belum dibaca'], ['1', 'Sudah dibaca']], fn: (n, v) => String(n.read ? 1 : 0) === v }],
        cols: [['Pesan', n => '<a href="' + n.link + '" data-act="notif" data-id="' + n.id + '"' + (n.read ? '' : ' class="unread-t"') + '>' + esc(n.text) + '</a>'], ['Status', n => (n.read ? '<span class="tag ok">Dibaca</span>' : '<span class="tag wait">● Baru</span>')]],
        metaOf: n => ({ createdBy: n.createdBy || 'Sistem', createdAt: n.at, updatedBy: n.readAt ? me().name : null, updatedAt: n.readAt }),
        actions: n => (n.read ? '' : '<button class="btn sm ghost" data-act="notif-read" data-id="' + n.id + '">Tandai dibaca</button>'),
      }) + '</section>' + note('Updated = waktu notifikasi dibaca. Menghapus notifikasi hanya menyembunyikannya dari daftar Anda.');
  }

  /* ================= modal ================= */
  function modalDecide(id) {
    const r = RP(id), last = r.step === r.chain.length - 1;
    openModal('<h3>Keputusan persetujuan</h3><p class="muted">' + esc(r.no) + ' · ' + esc(r.title) + '<br>Tahap ' + (r.step + 1) + ' dari ' + r.chain.length + ': ' + esc(unitLabel(curUnit(r))) + '</p>' +
      '<div class="opts">' +
      '<label class="opt"><input type="radio" name="dec" value="setujui" checked><span><b>Setujui</b><small>' + (last ? 'Menjadi disetujui final' : 'Diteruskan ke ' + esc(unitLabel(r.chain[nextStep(r, r.step + 1)]))) + '</small></span></label>' +
      '<label class="opt"><input type="radio" name="dec" value="revisi"><span><b>Minta revisi</b><small>Dikembalikan ke pelapor</small></span></label>' +
      '<label class="opt"><input type="radio" name="dec" value="tolak"><span><b>Tolak</b><small>Proses berhenti, status Ditolak</small></span></label></div>' +
      '<div id="revmode" class="fs hidden"><b>Setelah pelapor mengirim ulang:</b><div class="radios col"><label class="chk"><input type="radio" name="rmode" value="same" checked> <span><b>Kembali ke saya</b><small>Default</small></span></label><label class="chk"><input type="radio" name="rmode" value="restart"> <span><b>Ulang dari tingkat pertama</b><small>Untuk perubahan material / substansi</small></span></label></div></div>' +
      '<label class="field"><span id="dec-l">Catatan persetujuan <em>*</em></span><textarea id="dec-note" rows="3"></textarea></label><div class="err" id="dec-err"></div>' +
      mAct('decide-go', 'Simpan keputusan', 'data-id="' + id + '"'));
  }

  function modalConfirm(id, ok) {
    const r = RP(id);
    openModal('<h3>' + (ok ? 'Konfirmasi keterlibatan' : 'Tolak keterlibatan') + '</h3><p class="muted">' + esc(r.title) + ' · ' + esc(U(r.orgUnit).name) + '</p>' +
      (ok ? '<p>Unit Anda menyatakan benar terlibat sesuai data yang dicatat penyelenggara utama.</p>' : '<p>Laporan akan dikembalikan ke penyelenggara utama untuk direvisi.</p>') +
      '<label class="field"><span>Catatan ' + (ok ? '(opsional)' : '<em>*</em>') + '</span><textarea id="cf-note" rows="3"></textarea></label><div class="err" id="cf-err"></div>' +
      mAct('conf-go', ok ? 'Konfirmasi' : 'Kirim penolakan', 'data-id="' + id + '" data-ok="' + (ok ? 1 : 0) + '"'));
  }

  function modalWaive(id) {
    const r = RP(id);
    openModal('<h3>Loloskan tanpa konfirmasi?</h3><p class="muted">' + esc(r.title) + '</p><p>Belum merespons: <b>' + r.involved.filter(i => !invOk(i)).map(i => esc(U(i.unit).name)).join(', ') + '</b></p><p>Laporan langsung masuk jalur persetujuan. Unit ini ditandai tanpa konfirmasi dan tidak ditampilkan sebagai pendukung di halaman publik.</p>' +
      '<label class="field"><span>Alasan <em>*</em></span><textarea id="wv-note" rows="3"></textarea></label><div class="err" id="wv-err"></div>' + mAct('waive-go', 'Loloskan', 'data-id="' + id + '"'));
  }

  function modalPublish(id) {
    const r = RP(id), isEdit = r.status === 'publik';
    openModal('<h3>' + (isEdit ? 'Edit tampilan publikasi' : 'Publikasikan laporan') + '</h3><p class="muted">' + esc(r.no) + ' · ' + esc(r.title) + '</p>' +
      fld('Judul publik', '<input id="pb-title" value="' + esc(r.pub.title || r.title) + '">') + fld('Slug URL', '<input id="pb-slug" value="' + esc(r.pub.slug || slugify(r.title)) + '">') +
      fld('Ringkasan publik', '<textarea id="pb-sum" rows="2">' + esc(r.pub.summary || '') + '</textarea>') + fld('Hasil / capaian (tampil publik)', '<textarea id="pb-res" rows="3">' + esc(r.pub.results || r.results) + '</textarea>') +
      '<fieldset class="fs"><legend>Privasi</legend><label class="chk"><input type="checkbox" id="pb-hb"' + (r.pub.hideBreakdown ? ' checked' : '') + '> Sembunyikan rincian asal peserta</label><label class="chk"><input type="checkbox" id="pb-ha"' + (r.pub.hideAddress ? ' checked' : '') + '> Lokasi hanya sampai kab/kota</label></fieldset>' +
      '<fieldset class="fs"><legend>Foto yang ditayangkan</legend><div class="chks">' + r.photos.map((p, i) => '<label class="chk"><input type="checkbox" class="pb-ph" data-i="' + i + '"' + (p.hidden ? '' : ' checked') + '> ' + esc(p.cap) + (p.cover ? ' <small>(sampul)</small>' : '') + '</label>').join('') + '</div></fieldset>' +
      (isEdit ? note('Koreksi tampilan publikasi tidak memerlukan persetujuan ulang. Setiap perubahan dicatat di audit trail.') : '') +
      mAct('pub-go', isEdit ? 'Simpan perubahan' : 'Publikasikan', 'data-id="' + id + '"'));
  }

  function modalOrg(id, parentId) {
    const u = id ? U(id) : null, parent = U(parentId || (u && u.parent));
    const level = u ? u.level : LEVELS[LEVELS.indexOf(parent.level) + 1];
    openModal('<h3>' + (u ? 'Edit unit' : 'Tambah ' + level) + '</h3><p class="muted">' + (u && !u.parent ? 'Unit tertinggi' : 'Induk: ' + esc(parent.name)) + '</p><div class="fgrid">' +
      fld('Nama unit', '<input id="og-name" value="' + esc(u ? u.name : level + ' ') + '">', { req: 1 }) + fld('Tingkat', '<input value="' + level + '" disabled>') +
      fld('Provinsi', '<select id="og-prov">' + opt([['—', '—'], ...PROVS.map(p => [p, p])], u ? u.prov : parent.prov) + '</select>') + fld('Kabupaten/Kota', '<input id="og-city" value="' + esc(u ? u.city : parent.city) + '">') +
      (level !== 'Pusat' ? fld('Status', '<select id="og-st">' + opt([['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif']], u ? u.status : 'Aktif') + '</select>', { hint: 'Unit nonaktif tidak bisa dipilih untuk data baru.' }) : '') + '</div><p class="hint">Pelapor ditetapkan di menu 3. Akun & Role, approver di menu 4. Approver & Penunjukan.</p>' +
      (u ? '<p class="meta-line">Created: ' + esc(u.createdBy) + ', ' + fdt(u.createdAt) + ' · Updated: ' + esc(u.updatedBy) + ', ' + fdt(u.updatedAt) + '</p>' : '') +
      mAct('org-save', 'Simpan', 'data-id="' + (id || '') + '" data-parent="' + (parentId || '') + '" data-level="' + level + '"'));
  }

  const metaLine = x => (x ? '<p class="meta-line">Created: ' + esc(x.createdBy) + ', ' + fdt(x.createdAt) + ' · Updated: ' + esc(x.updatedBy) + ', ' + fdt(x.updatedAt) + '</p>' : '');
  function modalCat(id) {
    const c = id ? S.categories.find(x => x.id === id) : null;
    openModal('<h3>' + (c ? 'Edit' : 'Tambah') + ' kategori kegiatan</h3>' + fld('Nama', '<input id="ct-name" value="' + esc(c ? c.name : '') + '">', { req: 1 }) + fld('Deskripsi', '<input id="ct-desc" value="' + esc(c ? c.desc : '') + '">') +
      '<label class="chk"><input type="checkbox" id="ct-act"' + (!c || c.active ? ' checked' : '') + '> Aktif (muncul di formulir)</label><div class="err" id="ct-err"></div>' + metaLine(c) +
      mAct('cat-save', 'Simpan', 'data-id="' + (id || '') + '"'));
  }
  function modalPc(id) {
    const c = id ? S.partCats.find(x => x.id === id) : null;
    openModal('<h3>' + (c ? 'Edit' : 'Tambah') + ' kategori peserta</h3>' + fld('Nama', '<input id="pcn-name" value="' + esc(c ? c.name : '') + '" placeholder="mis. Santri aktif">', { req: 1, hint: c ? 'Mengubah nama juga memperbarui laporan lama yang memakai kategori ini.' : '' }) +
      '<label class="chk"><input type="checkbox" id="pcn-act"' + (!c || c.active ? ' checked' : '') + '> Aktif (muncul di formulir)</label><div class="err" id="pcn-err"></div>' + metaLine(c) +
      mAct('pc-save', 'Simpan', 'data-id="' + (id || '') + '"'));
  }
  function modalUser(id, unit) {
    const x = id ? S.users.find(u => u.id === id) : null;
    openModal('<h3>' + (x ? 'Edit' : 'Tambah') + ' akun</h3>' + (unit ? '<p class="muted">Approver baru untuk ' + esc(U(unit).name) + '</p>' : '') + '<div class="fgrid">' + fld('Nama', '<input id="us-name" value="' + esc(x ? x.name : '') + '">', { req: 1 }) +
      fld('Role', '<select id="us-role">' + opt(USER_ROLES.map(r => [r, r]), x ? x.role : unit ? 'Approver Unit' : 'Pelapor Unit') + '</select>', { hint: 'Approver Pusat ditetapkan di menu 4, bagian Otoritas persetujuan Pusat.' }) +
      fld('Unit (scope)', '<select id="us-unit">' + opt(UNITS().filter(u => u.status === 'Aktif' || u.id === unit || (x && u.id === x.unit)).map(u => [u.id, u.level + ' · ' + u.name]), x ? x.unit : unit || 'P') + '</select>', { cls: 'span2' }) +
      fld('Berlaku mulai', '<input type="date" id="us-from" value="' + esc(x ? x.from : today()) + '">') + fld('Berlaku sampai (opsional)', '<input type="date" id="us-until" value="' + esc(x ? x.until : '') + '">', { hint: 'Tanggal ini masih termasuk berlaku.' }) + '</div>' +
      '<div class="err" id="us-err"></div>' + metaLine(x) + mAct('user-save', 'Simpan', 'data-id="' + (id || '') + '"'));
  }
  function modalCentral(id) {
    const c = id ? S.central.find(x => x.id === id) : null;
    openModal('<h3>' + (c ? 'Edit penunjukan' : 'Tunjuk pejabat approver Pusat') + '</h3><div class="fgrid">' + fld('Nama pejabat', '<input id="ce-name" value="' + esc(c ? c.name : '') + '">', { req: 1 }) +
      fld('Jenis', '<select id="ce-type">' + opt([['Pejabat Ditunjuk', 'Pejabat Ditunjuk'], ['Ketua Umum', 'Ketua Umum']], c ? c.type : 'Pejabat Ditunjuk') + '</select>') +
      fld('Dasar penunjukan', '<input id="ce-basis" value="' + esc(c ? c.basis : '') + '" placeholder="No. SK / surat tugas">', { req: 1, cls: 'span2' }) +
      fld('Tanggal mulai', '<input type="date" id="ce-start" value="' + esc(c ? c.start : today()) + '">', { req: 1 }) + fld('Tanggal berakhir (opsional)', '<input type="date" id="ce-end" value="' + esc(c ? c.end : '') + '">', { hint: 'Tanggal ini masih termasuk berlaku.' }) + '</div>' +
      '<div class="err" id="ce-err"></div>' + metaLine(c) + mAct('central-save', 'Simpan penunjukan', 'data-id="' + (id || '') + '"'));
  }
  function modalEnd(ent, id) {
    const x = COLL[ent]().find(i => i.id === id);
    openModal('<h3>Akhiri ' + (ent === 'central' ? 'penunjukan' : 'role') + '?</h3><p><b>' + esc(x.name) + '</b>' + (x.role ? ' · ' + esc(x.role) + ' · ' + esc(U(x.unit).name) : '') + '</p><p>Masih berlaku sampai akhir hari ini, ' + fd(today()) + '. Mulai besok statusnya Berakhir.</p>' + mAct('end-go', 'Akhiri', 'data-ent="' + ent + '" data-id="' + id + '"'));
  }
  function modalEvEnd(id, to) {
    const e = EV(id), s = attStats(id), batal = to === 'batal';
    openModal('<h3>' + (batal ? 'Batalkan acara?' : 'Tandai acara selesai?') + '</h3><p><b>' + esc(e.title) + '</b></p>' +
      (batal ? '<p>' + (e.status === 'dibuka' ? s.semua + ' alumni yang diundang mendapat pemberitahuan dan QR tidak berlaku lagi.' : 'Undangan belum pernah terkirim, jadi tidak ada pemberitahuan ke alumni.') + ' Pembatalan tidak bisa diurungkan.</p><label class="field"><span>Alasan <em>*</em></span><textarea id="ee-note" rows="3"></textarea></label><div class="err" id="ee-err"></div>'
        : (new Date(e.start) > new Date() ? alertBox('Menurut jadwal, acara ini belum dimulai (' + fdt(e.start) + ').', 'warn') : '') + '<p>' + s.hadir + ' hadir, ' + s.absen + ' bersedia tetapi tidak datang. Setelah selesai, kehadiran tidak bisa ditambah lagi.</p>') +
      mAct('ev-end-go', batal ? 'Batalkan acara' : 'Tandai selesai', 'data-id="' + id + '" data-to="' + to + '"'));
  }
  function modalCancelIn(id) {
    const i = S.invites.find(x => x.id === id);
    openModal('<h3>Batalkan kehadiran?</h3><p><b>' + esc(AL(i.al).name) + '</b> · masuk ' + fdt(i.inAt) + ', dicatat ' + esc(i.inBy) + '</p><p class="muted">Alumni kembali berstatus belum masuk. Pembatalan tercatat di audit trail.</p><label class="field"><span>Alasan <em>*</em></span><textarea id="ic-note" rows="2"></textarea></label><div class="err" id="ic-err"></div>' + mAct('in-cancel-go', 'Batalkan kehadiran', 'data-id="' + id + '"'));
  }
  function modalMan(id) {
    const i = S.invites.find(x => x.id === id), a = AL(i.al);
    openModal('<h3>Catat hadir manual?</h3><p><b>' + esc(a.name) + '</b> · Angkatan ' + a.year + ' · ' + esc(a.city) + '</p><p>Jawaban: ' + ansTag(i) + '</p><p class="muted">Cocokkan identitas alumni dulu. ' + (i.ans === 'ya' ? '' : 'Di laporan akan tercatat sebagai hadir tanpa konfirmasi.') + '</p>' + mAct('scan-man-go', 'Catat hadir', 'data-id="' + id + '"'));
  }
  function modalDel(ent, id) {
    const x = COLL[ent]().find(i => i.id === id);
    if (!x) return;
    const g2 = delGuard(ent, x);
    if (g2) { openModal('<h3>Tidak dapat dihapus</h3><p><b>' + esc(labelOf(x)) + '</b></p><p>' + g2 + '</p><div class="modal-act"><button class="btn primary" data-act="close">Mengerti</button></div>'); return; }
    openModal('<h3>Hapus ' + ENT_LABEL[ent] + '?</h3><p><b>' + esc(labelOf(x)) + '</b></p><p class="muted">Soft delete: data dipindah ke tab <b>🗑 Terhapus</b>, tidak ikut proses, dan bisa dipulihkan kapan saja. Data tidak hilang permanen.</p>' +
      '<label class="field"><span>Alasan (opsional)</span><textarea id="sd-note" rows="2"></textarea></label>' + mAct('sdel-go', 'Hapus', 'data-ent="' + ent + '" data-id="' + id + '"'));
  }

  /* ================= skenario UAT ================= */
  const SCN = [
    ['Rayon mengirim laporan kegiatan lokal', 'approver', 'R1', 'k1', '#/laporan/r1', 'Disetujui Rayon, kini di Ranting. Setujui untuk meneruskan ke Cabang.'],
    ['Ranting mengirim laporan (tanpa Rayon)', 'pelapor', 'R1', 'k1', '#/laporan/r2', 'Jalur dimulai dari Ranting → Cabang → Wilayah → Pusat.'],
    ['Cabang menyelenggarakan, Ranting mendukung', 'pelapor', 'R2', 'k1', '#/konfirmasi', 'Ranting Bangil mengonfirmasi keterlibatan, lalu laporan masuk jalur Cabang.'],
    ['Wilayah mengadakan kegiatan lintas kab/kota', 'pusat', 'Y1', 'k1', '#/laporan/r4', 'Jalur Wilayah → Pusat.'],
    ['Pusat mengadakan pertemuan nasional', 'pusat', 'Y1', 'k1', '#/laporan/r5', 'Hanya Ketua Umum / pejabat ditunjuk.'],
    ['Satu kegiatan diselenggarakan bersama', 'publik', 'Y1', 'k1', '#/publik/r12', 'Satu laporan; Rayon Kalianyar tercatat sebagai pendukung.'],
    ['Approver meminta revisi', 'pelapor', 'R1', 'k1', '#/laporan/r2', 'Pelapor melihat catatan lalu memperbaiki & mengirim ulang.'],
    ['Approver menolak laporan', 'pelapor', 'Y3', 'k1', '#/laporan/r6', 'Alasan tersimpan; laporan bisa diduplikasi.'],
    ['Disetujui tetapi belum dipublikasikan', 'publik', 'Y1', 'k1', '#/publik/r7', 'Tidak tampil di halaman publik.'],
    ['Disetujui & dipublikasikan', 'publik', 'Y1', 'k1', '#/publik', 'Tampil dan dapat difilter.'],
    ['Pelapor mencoba menyetujui laporannya sendiri', 'pusat', 'Y1', 'k2', '#/laporan/r5', 'Umar Faruq adalah pelapor sekaligus pejabat ditunjuk, sehingga diblokir.'],
    ['Pejabat approver Pusat sudah tidak aktif', 'pusat', 'Y1', 'k3', '#/dashboard', 'Antrean kosong dan muncul peringatan.'],
    ['Admin Publikasi mengundang alumni lewat filter', 'publikasi', 'Y1', 'k1', '#/acara/e2/undang', 'Saring domisili / angkatan, pilih, lalu undang.'],
    ['Alumni login dari tautan undangan', 'publik', 'Y1', 'k1', '#/undangan/i13', 'Diminta masuk dulu, lalu langsung ke undangannya. Pakai akun contoh Arif Rahmatullah.'],
    ['Alumni belum terverifikasi masuk', 'alumni', 'Y1', 'k1', '#/verifikasi', 'Hanya melihat Status Verifikasi dan alasan penolakan.', 'a26'],
    ['Alumni menjawab undangan', 'alumni', 'Y1', 'k1', '#/undangan/i13', 'Pilih Bersedia, lalu QR dan kode muncul.', 'a1'],
    ['Admin Teknis scan di pintu masuk', 'teknis', 'Y1', 'k1', '#/scan/e1', 'Coba QR sah, scan ulang, acara lain, dan catat manual.'],
    ['Scan sebelum acara berlangsung', 'teknis', 'Y1', 'k1', '#/scan/e6', 'Ditolak: Acara belum berlangsung.'],
    ['Salah catat hadir', 'publikasi', 'Y1', 'k1', '#/acara/e1/peserta', 'Batalkan kehadiran, lalu alumni bisa scan lagi.'],
    ['Unit pendukung tidak merespons', 'admin', 'Y1', 'k1', '#/laporan/r3', 'Super Admin meloloskan laporan tanpa konfirmasi, dengan alasan.'],
    ['Tingkat tanpa approver dilewati', 'approver', 'C1', 'k1', '#/laporan/r14', 'Ranting Gempol belum punya approver, jadi laporan naik ke Cabang.'],
    ['Batas konfirmasi sudah lewat', 'alumni', 'Y1', 'k1', '#/undangan/i20', 'Tidak menjawab, jadi otomatis tidak bersedia. QR tidak tersedia.', 'a2'],
    ['Laporan kehadiran acara selesai', 'publikasi', 'Y1', 'k1', '#/acara/e3/kehadiran', 'Rekap, daftar nama, dan cetak.'],
  ];
  function modalScn() {
    openModal('<h3>Skenario uji penerimaan (UAT)</h3><p class="muted">Klik "Coba" untuk berpindah ke peran & halaman yang sesuai.</p><ol class="scn">' +
      SCN.map((s, i) => '<li><div><b>' + s[0] + '</b><small>' + ROLES[s[1]] + (s[1] === 'pelapor' || s[1] === 'approver' ? ' · ' + esc(U(s[2]).name) : s[1] === 'pusat' ? ' · ' + esc(S.central.find(c => c.id === s[3]).name) : s[6] ? ' · ' + esc(AL(s[6]).name) : '') + ' — ' + s[5] + '</small></div><button class="btn sm" data-act="scn-go" data-i="' + i + '">Coba</button></li>').join('') + '</ol>');
  }

  /* ================= aksi ================= */
  const val = id => (document.getElementById(id) || {}).value || '';
  const checked = id => !!(document.getElementById(id) || {}).checked;
  const setErr = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
  function setFilter(key, v) {
    setPath(S.ui.filters, key, v);
    if (!/\.page$/.test(key)) setPath(S.ui.filters, key.split('.')[0] + '.page', 1);
  }
  const ACT = {
    menu: () => document.body.classList.toggle('nav-open'),
    close: closeModal,
    login: () => { S.ui.login = null; go('#/masuk'); },
    logout: () => { S.ctx.role = 'publik'; S.ui.login = null; toast('Anda sudah keluar'); go('#/masuk'); },
    'login-go': el => {
      const err = login(val('lg-id'), val('lg-pw'));
      if (!err) { toast('Selamat datang, ' + me().name); go('#/' + (el.dataset.ret && !unverified() ? el.dataset.ret : homeOf('alumni'))); return; }
      L0().err = err; render(); lockTick();
      if (err !== 'lock') document.getElementById(L0().id ? 'lg-pw' : 'lg-id').focus();
    },
    'login-fill': el => { document.getElementById('lg-id').value = AL(el.dataset.id).email; document.getElementById('lg-pw').value = DEMO_PW; document.getElementById('lg-id').scrollIntoView({ block: 'center' }); },
    'pw-show': el => { const i = document.getElementById('lg-pw'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; el.textContent = on ? 'Sembunyikan' : 'Tampilkan'; el.setAttribute('aria-pressed', on); },
    reset: () => { if (confirm('Kembalikan semua data wireframe ke kondisi awal?')) { try { localStorage.removeItem(LS); } catch (e) { /* abaikan */ } S = g.makeSeed(); go('#/dashboard'); toast('Data direset'); } },
    scn: modalScn,
    'scn-go': el => { const s = SCN[+el.dataset.i]; S.ctx.role = s[1]; S.ctx.unit = s[2]; S.ctx.person = s[3]; if (s[6]) S.ctx.alumni = s[6]; S.ui.form = null; closeModal(); go(s[4]); },
    tab: el => { S.ui.tab = el.dataset.tab; render(); },
    setf: el => { setFilter(el.dataset.k, el.dataset.v); render(); },
    'dt-reset': el => { const o = S.ui.filters[el.dataset.k] || {}; S.ui.filters[el.dataset.k] = { size: o.size, trash: o.trash }; render(); },
    export: el => toast('Simulasi: ' + el.dataset.t),
    jump: el => { const t = document.getElementById(el.dataset.t); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    notif: el => { const n = S.notifs.find(x => x.id === el.dataset.id); if (!n) return; if (!n.read) { n.read = true; n.readAt = now(); } location.hash = n.link; },
    'notif-read': el => { const n = S.notifs.find(x => x.id === el.dataset.id); n.read = true; n.readAt = now(); render(); },
    'notif-all': () => { myNotifs().forEach(n => { if (!n.read) { n.read = true; n.readAt = now(); } }); render(); },

    /* soft delete */
    sdel: el => modalDel(el.dataset.ent, el.dataset.id),
    'sdel-go': el => {
      const ent = el.dataset.ent, x = COLL[ent]().find(i => i.id === el.dataset.id);
      x.deletedAt = now(); x.deletedBy = me().name; x.deleteNote = val('sd-note').trim();
      audit(ent === 'reports' ? x : null, 'Soft delete', ENT_LABEL[ent] + ': ' + labelOf(x) + (x.deleteNote ? ' · ' + x.deleteNote : ''));
      if (ent === 'invites' && EV(x.ev).status === 'dibuka') notify('alumni:' + x.al, 'Undangan Anda untuk ' + EV(x.ev).title + ' dibatalkan.', '#/undangan');
      closeModal(); toast('Dipindahkan ke tab Terhapus'); render();
    },
    srestore: el => {
      const ent = el.dataset.ent, x = COLL[ent]().find(i => i.id === el.dataset.id);
      x.deletedAt = null; x.deletedBy = null; x.deleteNote = ''; touch(x);
      audit(ent === 'reports' ? x : null, 'Pulihkan data', ENT_LABEL[ent] + ': ' + labelOf(x));
      if (ent === 'invites' && EV(x.ev).status === 'dibuka') notifyInv(x, inviteText(EV(x.ev)));
      toast('Data dipulihkan'); render();
    },

    decide: el => modalDecide(el.dataset.id),
    'decide-go': el => {
      const r = RP(el.dataset.id);
      const d = (document.querySelector('input[name=dec]:checked') || {}).value;
      const mode = (document.querySelector('input[name=rmode]:checked') || {}).value || 'same';
      const n = val('dec-note').trim();
      if (!n) { setErr('dec-err', 'Catatan wajib diisi untuk setiap keputusan.'); return; }
      if (actState(r) !== 'yes') { closeModal(); toast('Laporan sudah diputuskan approver lain.'); render(); return; }
      decide(r, d, n, mode); closeModal(); toast('Keputusan disimpan: ' + DEC[d]); render();
    },
    'conf-open': el => modalConfirm(el.dataset.id, el.dataset.ok === '1'),
    'conf-go': el => {
      const ok = el.dataset.ok === '1', n = val('cf-note').trim();
      if (!ok && !n) { setErr('cf-err', 'Alasan wajib diisi.'); return; }
      confirmInvolvement(RP(el.dataset.id), S.ctx.unit, ok, n); closeModal(); toast(ok ? 'Keterlibatan dikonfirmasi' : 'Penolakan dikirim'); render();
    },
    waive: el => modalWaive(el.dataset.id),
    'waive-go': el => {
      const n = val('wv-note').trim();
      if (!n) { setErr('wv-err', 'Alasan wajib diisi.'); return; }
      const ok = waiveConfirm(RP(el.dataset.id), n); closeModal(); toast(ok ? 'Laporan masuk jalur persetujuan' : 'Laporan tidak lagi menunggu konfirmasi'); render();
    },
    dup: el => { const c = duplicate(RP(el.dataset.id)); toast('Draft baru dibuat dari laporan ditolak'); go('#/laporan/' + c.id + '/edit'); },
    'pub-open': el => modalPublish(el.dataset.id),
    'pub-go': el => {
      const r = RP(el.dataset.id), isEdit = r.status === 'publik';
      if (!canView(r) || !['siap', 'publik'].includes(r.status)) { closeModal(); toast('Laporan di luar kewenangan Anda.'); return; }
      const before = JSON.stringify(r.pub);
      Object.assign(r.pub, { title: val('pb-title'), slug: slugify(val('pb-slug')), summary: val('pb-sum'), results: val('pb-res'), hideBreakdown: checked('pb-hb'), hideAddress: checked('pb-ha') });
      document.querySelectorAll('.pb-ph').forEach(c => { r.photos[+c.dataset.i].hidden = !c.checked; });
      if (isEdit) audit(r, 'Edit publikasi', 'tanpa persetujuan ulang · ' + (before === JSON.stringify(r.pub) ? 'pengaturan foto' : 'teks/privasi diubah'));
      else publish(r, false);
      closeModal(); toast(isEdit ? 'Perubahan publikasi disimpan' : 'Laporan dipublikasikan'); render();
    },
    archive: el => { const r = RP(el.dataset.id); r.status = 'arsip'; audit(r, 'Arsipkan', ''); toast('Diarsipkan'); render(); },
    restore: el => { const r = RP(el.dataset.id); r.status = 'publik'; audit(r, 'Pulihkan dari arsip', ''); toast('Dipulihkan'); render(); },
    hidephoto: el => { const r = RP(el.dataset.id), p = r.photos[+el.dataset.i]; p.hidden = !p.hidden; audit(r, p.hidden ? 'Sembunyikan foto' : 'Tampilkan foto', p.cap); render(); },

    /* formulir */
    gostep: el => { S.ui.form.step = +el.dataset.i; render(); scrollTo(0, 0); },
    step: el => { S.ui.form.step = Math.max(0, Math.min(STEPS.length - 1, S.ui.form.step + +el.dataset.d)); render(); scrollTo(0, 0); },
    'inv-add': () => { S.ui.form.data.involved.push({ unit: '', type: 'pendukung', contrib: '', pic: '', confirmed: null }); render(); },
    'inv-del': el => { S.ui.form.data.involved.splice(+el.dataset.i, 1); render(); },
    'bd-add': () => { S.ui.form.data.breakdown.push({ prov: '', city: '', count: '' }); render(); },
    'bd-del': el => { S.ui.form.data.breakdown.splice(+el.dataset.i, 1); render(); },
    'ph-add': () => { const p = S.ui.form.data.photos; p.push({ cap: '', cover: !p.length, hidden: false }); render(); },
    'ph-del': el => { const p = S.ui.form.data.photos, wasCover = p[+el.dataset.i].cover; p.splice(+el.dataset.i, 1); if (wasCover && p.length) p[0].cover = true; render(); },
    'ph-cover': el => { S.ui.form.data.photos.forEach((p, i) => { p.cover = i === +el.dataset.i; }); render(); },
    'att-add': () => { S.ui.form.data.attendance = true; render(); },
    'att-del': () => { S.ui.form.data.attendance = false; render(); },
    'save-draft': () => {
      const f = S.ui.form, d = f.data;
      if (!String(d.title || '').trim()) { toast('Isi judul kegiatan dulu untuk menyimpan draft'); return; }
      const r = f.id ? RP(f.id) : newReport();
      applyForm(r, d); audit(r, r.status === 'revisi' ? 'Simpan perbaikan sementara' : 'Simpan draft', '');
      S.ui.form = null; toast('Tersimpan'); go('#/laporan/' + r.id);
    },
    'submit-form': () => {
      const f = S.ui.form, d = f.data;
      if (validate(d, f).length) { toast('Masih ada isian yang belum lengkap'); return; }
      const r = f.id ? RP(f.id) : newReport(), wasRev = r.status === 'revisi';
      applyForm(r, d);
      if (wasRev) resubmit(r, String(d.changeSummary).trim()); else submit(r);
      S.ui.form = null; toast(r.status === 'konfirmasi' ? 'Terkirim. Menunggu konfirmasi unit pendukung.' : 'Terkirim ke ' + unitLabel(r.chain[r.step])); go('#/laporan/' + r.id);
    },

    /* master data */
    'org-add': el => modalOrg(null, el.dataset.id),
    'org-edit': el => modalOrg(el.dataset.id, null),
    'org-save': el => {
      const name = val('og-name').trim();
      if (!name) return;
      let u = el.dataset.id ? U(el.dataset.id) : null;
      if (!u) { u = stamp({ id: 'u' + uid(), parent: el.dataset.parent, level: el.dataset.level, status: 'Aktif' }); S.units.push(u); }
      Object.assign(u, { name, prov: val('og-prov'), city: val('og-city') || '—', status: val('og-st') || 'Aktif' });
      touch(u); audit(null, el.dataset.id ? 'Ubah unit organisasi' : 'Tambah unit organisasi', name); closeModal(); toast('Unit disimpan'); render();
    },
    'cat-open': el => modalCat(el.dataset.id),
    'cat-save': el => {
      const n = val('ct-name').trim();
      if (!n) { setErr('ct-err', 'Nama wajib diisi.'); return; }
      if (CATS().some(c => c.name.toLowerCase() === n.toLowerCase() && c.id !== el.dataset.id)) { setErr('ct-err', 'Nama kategori sudah ada.'); return; }
      let c = el.dataset.id && S.categories.find(x => x.id === el.dataset.id);
      if (!c) { c = stamp({ id: 'k' + uid() }); S.categories.push(c); }
      Object.assign(c, { name: n, desc: val('ct-desc'), active: checked('ct-act') }); touch(c);
      audit(null, el.dataset.id ? 'Ubah kategori kegiatan' : 'Tambah kategori kegiatan', n); closeModal(); toast('Kategori disimpan'); render();
    },
    'cat-toggle': el => { const c = S.categories.find(x => x.id === el.dataset.id); c.active = !c.active; touch(c); audit(null, 'Ubah status kategori', c.name + ' → ' + (c.active ? 'aktif' : 'nonaktif')); render(); },
    'pc-open': el => modalPc(el.dataset.id),
    'pc-save': el => {
      const n = val('pcn-name').trim();
      if (!n) { setErr('pcn-err', 'Nama wajib diisi.'); return; }
      if (S.partCats.some(c => !c.deletedAt && c.name.toLowerCase() === n.toLowerCase() && c.id !== el.dataset.id)) { setErr('pcn-err', 'Nama kategori sudah ada.'); return; }
      let c = el.dataset.id && S.partCats.find(x => x.id === el.dataset.id);
      if (c && c.name !== n) S.reports.forEach(r => { if (r.pc && r.pc[c.name] != null) { r.pc[n] = r.pc[c.name]; delete r.pc[c.name]; } });
      if (!c) { c = stamp({ id: 'pc' + uid() }); S.partCats.push(c); }
      const old = c.name; Object.assign(c, { name: n, active: checked('pcn-act') }); touch(c);
      audit(null, el.dataset.id ? 'Ubah kategori peserta' : 'Tambah kategori peserta', (old && old !== n ? old + ' → ' : '') + n); closeModal(); toast('Kategori peserta disimpan'); render();
    },
    'pc-toggle': el => { const c = S.partCats.find(x => x.id === el.dataset.id); c.active = !c.active; touch(c); audit(null, 'Ubah status kategori peserta', c.name); render(); },
    'user-open': el => modalUser(el.dataset.id, el.dataset.unit),
    'user-save': el => {
      const n = val('us-name').trim();
      if (!n || !val('us-from')) { setErr('us-err', 'Nama dan tanggal mulai wajib diisi.'); return; }
      if (val('us-role') === 'Approver Unit' && val('us-unit') === 'P') { setErr('us-err', 'Approver Pusat hanya lewat penunjukan di menu 4, bukan role Approver Unit.'); return; }
      if (val('us-until') && val('us-until') < val('us-from')) { setErr('us-err', 'Tanggal berakhir tidak boleh sebelum tanggal mulai.'); return; }
      let x = el.dataset.id && S.users.find(u => u.id === el.dataset.id);
      if (!x) { x = stamp({ id: 'us' + uid() }); S.users.push(x); }
      Object.assign(x, { name: n, role: val('us-role'), unit: val('us-unit'), from: val('us-from'), until: val('us-until') }); touch(x);
      audit(null, el.dataset.id ? 'Ubah akun' : 'Tambah akun', n + ' · ' + x.role); closeModal(); toast('Akun disimpan'); render();
    },
    'central-open': el => modalCentral(el.dataset.id),
    'central-save': el => {
      if (!val('ce-name').trim() || !val('ce-basis').trim()) { setErr('ce-err', 'Nama dan dasar penunjukan wajib diisi.'); return; }
      if (!val('ce-start') || (val('ce-end') && val('ce-end') < val('ce-start'))) { setErr('ce-err', val('ce-start') ? 'Tanggal berakhir tidak boleh sebelum tanggal mulai.' : 'Tanggal mulai wajib diisi.'); return; }
      let c = el.dataset.id && S.central.find(x => x.id === el.dataset.id);
      if (!c) { c = stamp({ id: 'k' + uid() }); S.central.push(c); }
      Object.assign(c, { name: val('ce-name').trim(), type: val('ce-type'), basis: val('ce-basis').trim(), start: val('ce-start'), end: val('ce-end') });
      touch(c); audit(null, el.dataset.id ? 'Ubah penunjukan Pusat' : 'Tunjuk pejabat Pusat', c.name + ' · ' + c.basis); closeModal(); toast('Penunjukan disimpan'); render();
    },
    'end-open': el => modalEnd(el.dataset.ent, el.dataset.id),
    'end-go': el => { const ent = el.dataset.ent, x = COLL[ent]().find(i => i.id === el.dataset.id); x[ent === 'central' ? 'end' : 'until'] = today(); touch(x); audit(null, ent === 'central' ? 'Akhiri penunjukan' : 'Akhiri role', x.name); closeModal(); toast('Berlaku sampai akhir hari ini'); render(); },

    /* acara, undangan & kehadiran */
    'ev-save': el => {
      const f = S.ui.form, d = f.data, open = el.dataset.open === '1';
      let e = f.id && EV(f.id);
      const live = !!e && e.status === 'dibuka';
      f.errs = open || live ? validateEv(d, open) : String(d.title).trim() && d.orgUnit ? [] : ['Unit penyelenggara dan judul wajib diisi untuk menyimpan draft.'];
      if (f.errs.length) { render(); scrollTo(0, 0); return; }
      if (!e) { e = stamp({ id: 'e' + uid(), status: 'draft' }); S.events.unshift(e); }
      const moved = live && ['start', 'end', 'loc'].some(k => e[k] !== d[k]);
      EV_KEYS.forEach(k => { e[k] = String(d[k]).trim(); }); touch(e);
      audit(null, f.id ? 'Ubah acara' : 'Buat acara', e.title);
      if (moved) INVS(e.id).forEach(i => notifyInv(i, 'Perubahan jadwal/lokasi: ' + e.title + ', ' + evTime(e) + ' di ' + e.loc + '.'));
      if (open) openEvent(e);
      S.ui.form = null; toast(open ? 'Acara dibuka' : 'Acara disimpan'); go('#/acara/' + e.id + (f.id ? '' : '/peserta'));
    },
    'ev-open': el => {
      const e = EV(el.dataset.id), errs = validateEv(e, true);
      if (errs.length) { S.ui.form = null; pgAcaraForm(e.id); S.ui.form.errs = errs; go('#/acara/' + e.id + '/edit'); return; }
      openEvent(e); toast('Acara dibuka, undangan terkirim'); render();
    },
    'ev-end': el => modalEvEnd(el.dataset.id, el.dataset.to),
    'ev-end-go': el => {
      const e = EV(el.dataset.id), batal = el.dataset.to === 'batal', n = val('ee-note').trim(), wasOpen = e.status === 'dibuka';
      if (batal && !n) { setErr('ee-err', 'Alasan wajib diisi.'); return; }
      e.status = el.dataset.to; touch(e);
      if (batal) { e.cancelNote = n; if (wasOpen) INVS(e.id).forEach(i => notifyInv(i, 'Acara dibatalkan: ' + e.title + '. ' + n)); }
      audit(null, batal ? 'Batalkan acara' : 'Selesaikan acara', e.title + (n ? ' · ' + n : '')); closeModal(); toast(batal ? 'Acara dibatalkan' : 'Acara selesai'); render();
    },
    'und-all': () => { const p = S.ui.pick; p.ids = [...new Set([...p.ids, ...undangRows(p.ev).map(a => a.id)])]; render(); },
    'und-none': () => { S.ui.pick.ids = []; render(); },
    'und-go': () => { const p = S.ui.pick, e = EV(p.ev), n = invite(e, p.ids); S.ui.pick = null; toast(n + ' alumni ' + (e.status === 'dibuka' ? 'diundang' : 'masuk daftar undangan')); go('#/acara/' + e.id + '/peserta'); },
    rsvp: el => { const i = S.invites.find(x => x.id === el.dataset.id), a = el.dataset.ans; toast(answer(i, a) ? 'Jawaban disimpan: ' + ANS[a] : 'Jawaban tidak bisa diubah lagi'); if (a === 'ya') go('#/undangan/' + i.id); else render(); },
    'rsvp-undo': el => { toast(undoAnswer(S.invites.find(x => x.id === el.dataset.id)) ? 'Jawaban dibatalkan, silakan pilih lagi' : 'Jawaban tidak bisa dibatalkan lagi'); render(); },
    scan: el => {
      const raw = val(el.dataset.src), byCode = el.dataset.src === 'sc-code';
      if (!raw.trim()) { toast('Masukkan kode dulu'); return; }
      S.ui.scan = Object.assign({ ev: el.dataset.id }, checkIn(el.dataset.id, raw, el.dataset.via)); render();
      if (byCode) document.getElementById('sc-code').focus({ preventScroll: true });
      showScan();
    },
    'scan-man': el => { const i = S.invites.find(x => x.id === el.dataset.id), msg = notStarted(EV(i.ev)); if (msg) { S.ui.scan = { ev: i.ev, kind: 'no', msg }; render(); showScan(); } else modalMan(i.id); },
    // hanya alat bantu wireframe: majukan jam mulai supaya scan bisa dicoba
    'ev-sim': el => { const e = EV(el.dataset.id), d = new Date(); e.start = today() + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); if (e.rsvp > e.start) e.rsvp = e.start; S.ui.scan = null; toast('Simulasi: acara dianggap sudah mulai'); render(); },
    'in-cancel': el => modalCancelIn(el.dataset.id),
    'in-cancel-go': el => { const n = val('ic-note').trim(); if (!n) { setErr('ic-err', 'Alasan wajib diisi.'); return; } const ok = cancelIn(S.invites.find(x => x.id === el.dataset.id), n); closeModal(); toast(ok ? 'Kehadiran dibatalkan' : 'Kehadiran tidak bisa dibatalkan'); render(); },
    'scan-man-go': el => { const i = S.invites.find(x => x.id === el.dataset.id); S.ui.scan = { ev: i.ev, kind: markIn(i, 'Manual') ? 'ok' : 'dup', inv: i.id }; closeModal(); render(); showScan(); },
    print: () => g.print(),
    'settings-save': () => {
      const d = S.ui.set;
      if (!d) { toast('Tidak ada perubahan'); return; }
      const ch = Object.keys(d).filter(k => JSON.stringify(d[k]) !== JSON.stringify(S.settings[k]));
      Object.assign(S.settings, d, { updatedBy: me().name, updatedAt: now() }); S.ui.set = null;
      audit(null, 'Ubah pengaturan', ch.map(k => k + ': ' + JSON.stringify(d[k])).join(' · ')); toast('Pengaturan disimpan'); render(); },
  };
  // Di HP hasil scan ada di atas area kamera, jadi harus digulir ke layar.
  const showScan = () => { const el = document.querySelector('.scan-res'); if (el) el.scrollIntoView({ block: 'center' }); };
  let lockT;
  // Hitung mundur kunci login tanpa merender ulang, supaya isian tidak hilang.
  function lockTick() {
    clearInterval(lockT);
    lockT = setInterval(() => {
      const box = document.getElementById('lg-err'), b = document.getElementById('lg-go');
      if (!b || !lockLeft()) { clearInterval(lockT); if (b && box && b.disabled) { b.disabled = false; box.remove(); L0().err = ''; } return; }
      if (box) box.textContent = lockText();
    }, 1000);
  }
  function newReport() {
    const r = stamp({ id: 'r' + Date.now(), no: nextNo(), orgUnit: S.ctx.unit, reporter: me().name, status: 'draft', approvals: [], versions: [], version: 0, pub: {}, chain: null, step: 0, involved: [], areas: [], photos: [], breakdown: [], pc: {}, pic: {} });
    S.reports.unshift(r); audit(r, 'Buat draft', '');
    return r;
  }

  /* ================= event ================= */
  function bind() {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      if (el.dataset.act === 'close-bg') { if (e.target === el) closeModal(); return; }
      const fn = ACT[el.dataset.act];
      if (fn) { e.preventDefault(); fn(el, e); }
    });
    document.addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.f !== undefined && t.type !== 'checkbox' && t.type !== 'radio' && S.ui.form) {
        setPath(S.ui.form.data, t.dataset.f, t.dataset.num !== undefined ? (t.value === '' ? '' : Number(t.value)) : t.value);
        save();
      }
    });
    document.addEventListener('change', e => {
      const t = e.target, ds = t.dataset;
      if (ds.ctx) {
        if (ds.ctx === 'notes') { S.ui.notes = t.checked; render(); return; }
        S.ctx[ds.ctx] = t.value; S.ui.set = null;
        if (ds.ctx === 'role') {
          if (t.value === 'approver' && S.ctx.unit === 'P') S.ctx.unit = 'Y1';
          if (UNIT_ROLE[t.value] && !roleUsers(t.value).some(x => x.id === S.ctx[t.value])) S.ctx[t.value] = (roleUsers(t.value)[0] || {}).id || '';
          S.ui.form = null;
          S.ui.login = null; location.hash = '#/' + homeOf(t.value);
        }
        if (ds.ctx === 'unit' || ds.ctx === 'person') { S.ui.form = null; if (!/^#\/(dashboard|laporan|konfirmasi|riwayat|notifikasi|peta)?$/.test(location.hash)) location.hash = '#/dashboard'; }
        if (UNIT_ROLE[ds.ctx]) { S.ui.form = null; const h = location.hash.match(/^#\/(acara|scan)\//); if (h) location.hash = '#/' + h[1]; }
        if (ds.ctx === 'alumni') location.hash = '#/' + homeOf('alumni');
        render(); return;
      }
      if (ds.f !== undefined && S.ui.form) {
        const v = t.type === 'checkbox' ? t.checked : ds.num !== undefined ? (t.value === '' ? '' : Number(t.value)) : t.value;
        setPath(S.ui.form.data, ds.f, v);
        if (ds.rr !== undefined) render(); else save();
        return;
      }
      if (ds.farr && S.ui.form) { const a = S.ui.form.data[ds.farr]; const i = a.indexOf(t.value); if (t.checked && i < 0) a.push(t.value); if (!t.checked && i >= 0) a.splice(i, 1); render(); return; }
      if (ds.pick) { const a = S.ui.pick.ids, i = a.indexOf(ds.pick); if (i < 0) a.push(ds.pick); else a.splice(i, 1); render(); return; }
      if (ds.scanev !== undefined) { S.ui.scan = null; go('#/scan/' + t.value); return; }
      if (ds.filter) { if (ds.filter === 'und.prov') F('und').city = ''; setFilter(ds.filter, t.value); render(); return; }
      if (ds.s || ds.sarr) { setDraft(); const w = document.getElementById('set-dirty'); if (w) w.hidden = false; }
      if (ds.s) { setPath(S.ui.set, ds.s, t.type === 'checkbox' ? t.checked : ds.num !== undefined ? Math.max(1, Number(t.value) || 1) : t.value); save(); if (t.type === 'radio' || t.type === 'checkbox') render(); return; }
      if (ds.sarr) { const a = S.ui.set[ds.sarr]; const i = a.indexOf(t.value); if (t.checked && i < 0) a.push(t.value); if (!t.checked && i >= 0) a.splice(i, 1); save(); return; }
      if (t.name === 'dec') {
        document.getElementById('revmode').classList.toggle('hidden', t.value !== 'revisi');
        document.getElementById('dec-l').innerHTML = ({ setujui: 'Catatan persetujuan', revisi: 'Catatan perbaikan', tolak: 'Alasan penolakan' })[t.value] + ' <em>*</em>';
      }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
    addEventListener('hashchange', () => { document.body.classList.remove('nav-open'); closeModal(); S.ui.set = null; render(); scrollTo(0, 0); });
  }

  /* ================= start ================= */
  g.__wf = { get S() { return S; }, sweep, resubmit, waiveConfirm, confOf, canAttend, actState, ansOf, resolve, load, ACT, decide, submit, finalize, confirmInvolvement, validate, similar, delGuard, invite, openEvent, answer, undoAnswer, checkIn, markIn, cancelIn, login, findAlumni, attStats, validateEv, period, holderNames };
  if (typeof document !== 'undefined' && document.getElementById && document.getElementById('app')) {
    load(); bind(); render(); lockTick();
  }
})(typeof window !== 'undefined' ? window : globalThis);
