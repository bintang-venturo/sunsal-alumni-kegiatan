/* Jalankan: node tests/acara.test.js */
'use strict';
const assert = require('assert');
require('../assets/data.js');
require('../assets/app.js');
const W = globalThis.__wf;
W.load();
const S = W.S, inv = (ev, al) => S.invites.find(i => i.ev === ev && i.al === al);
const iso = d => { const x = new Date(Date.now() + d * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };

// semua halaman bisa dibuka semua peran tanpa error dan tanpa nilai bocor
const routes = ['', 'dashboard', 'laporan', 'laporan/baru', 'laporan/r1', 'laporan/r5', 'konfirmasi', 'riwayat', 'notifikasi', 'organisasi', 'kategori', 'akun', 'penunjukan', 'pengaturan', 'audit', 'terbit', 'publik', 'publik/r8', 'peta',
  'acara', 'acara/baru', 'acara/e1', 'acara/e1/edit', 'acara/e1/undang', 'acara/e6/undang', ...['e1', 'e2', 'e3', 'e4', 'e5', 'e6'].flatMap(e => ['acara/' + e, 'acara/' + e + '/peserta', 'acara/' + e + '/kehadiran']), 'scan', 'scan/e1', 'scan/e3', 'undangan', 'undangan/i1', 'undangan/i13', 'masuk', 'verifikasi'];
['admin', 'pusat', 'publikasi', 'approver', 'pelapor', 'teknis', 'alumni', 'publik'].forEach(role => routes.forEach(r => {
  S.ctx.role = role;
  const html = W.resolve(r.split('/').filter(Boolean));
  assert(html && !/undefined|NaN|\[object/.test(html), role + ' #/' + r);
  if (/^acara/.test(r) && !['admin', 'publikasi'].includes(role)) assert(html.includes('Tidak ada akses'), role + ' tidak boleh buka ' + r);
  if (/^scan/.test(r) && !['admin', 'teknis'].includes(role)) assert(html.includes('Tidak ada akses'));
}));

// masa berlaku: tanggal berakhir inklusif
assert.equal(W.period(iso(-9), iso(0)), 'Aktif');
assert.equal(W.period(iso(-9), iso(-1)), 'Berakhir');
assert.equal(W.period(iso(1), ''), 'Terjadwal');
assert.deepEqual(W.holderNames('C1', 'Approver Unit'), ['Zainal Abidin', 'Mukhlis Anwar']);
assert.deepEqual(W.holderNames('R4', 'Approver Unit'), []);

// undang: satu alumni satu undangan per acara
S.ctx.role = 'admin';
const e2 = S.events.find(e => e.id === 'e2');
assert.equal(W.invite(e2, ['a1', 'a20']), 1);
const baru = inv('e2', 'a20');

// jawab, ubah jawaban, lalu scan
S.ctx.role = 'alumni'; S.ctx.alumni = 'a20';
assert(W.answer(baru, 'tidak') && !W.answer(baru, 'ya') && W.undoAnswer(baru) && baru.ans === null && W.answer(baru, 'ya'));
S.ctx.role = 'teknis';
assert(/belum berlangsung/.test(W.checkIn('e2', baru.code, 'QR').msg) && !W.markIn(baru, 'Manual') && !baru.inAt, 'ditolak sebelum mulai');
e2.start = iso(0) + 'T00:00';
assert.equal(W.checkIn('e2', inv('e2', 'a11').code, 'QR').kind, 'ask');
assert.equal(W.checkIn('e1', baru.code, 'QR').kind, 'no'); // acara lain
assert.equal(W.checkIn('e2', 'SA-000000', 'Kode').kind, 'no');
assert.equal(W.checkIn('e2', '', 'Kode').kind, 'no');
assert.equal(W.checkIn('e2', ' ' + baru.code.toLowerCase().replace('-', ' '), 'Kode').kind, 'ok');
const first = baru.inAt;
assert.equal(W.checkIn('e2', baru.code, 'QR').kind, 'dup');
assert.equal(baru.inAt, first);
assert(!W.undoAnswer(baru), 'jawaban terkunci setelah masuk');
assert(!W.answer(inv('e6', 'a2'), 'ya'), 'jawaban terkunci setelah batas konfirmasi');
// lewat batas konfirmasi: yang sudah menjawab boleh batal dan memilih lagi, sampai tanggal selesai (inklusif)
const e6 = S.events.find(e => e.id === 'e6'), x6 = inv('e6', 'a1');
assert(W.undoAnswer(x6) && W.answer(x6, 'tidak'));
e6.end = iso(0) + 'T00:01';
assert(W.undoAnswer(x6) && W.answer(x6, 'ya'), 'hari terakhir masih boleh');
e6.end = iso(-1) + 'T23:59';
assert(!W.undoAnswer(x6), 'lewat tanggal selesai');
assert(!W.undoAnswer(inv('e3', 'a9')), 'acara selesai');
assert.equal(W.checkIn('e3', inv('e3', 'a9').code, 'QR').kind, 'no', 'acara selesai');

// batalkan kehadiran: hanya Admin Publikasi / Super Admin dalam cakupan, tercatat, lalu bisa scan lagi
assert(!W.cancelIn(baru, 'x'), 'Admin Teknis tidak boleh');
const uid = (name) => S.users.find(u => u.name === name).id;
S.ctx.role = 'publikasi'; S.ctx.publikasi = uid('Rofiatul Jannah');
assert(!W.cancelIn(baru, 'x'), 'Cabang tidak boleh mengubah acara Wilayah');
S.ctx.publikasi = uid('Fajar Shodiq');
assert(!W.cancelIn(baru, '') && W.cancelIn(baru, 'salah orang') && !baru.inAt);
assert(S.audit[0].action === 'Batalkan kehadiran' && S.audit[0].detail.includes('salah orang'));
// cakupan: unit sendiri + di bawahnya
S.ctx.publikasi = uid('Rofiatul Jannah');
assert(!W.resolve(['acara', 'e1']).includes('Tidak ada akses') && !W.resolve(['acara', 'e6']).includes('Tidak ada akses'));
['e2', 'e3', 'e4'].forEach(x => ['peserta', 'edit', 'undang'].forEach(t => assert(W.resolve(['acara', x, t]).includes('Tidak ada akses'), x + t)));
S.ctx.role = 'teknis'; S.ctx.teknis = uid('Bahtiar Efendi');
assert(W.resolve(['scan', 'e2']).includes('Tidak ada akses') && !W.resolve(['scan', 'e1']).includes('Tidak ada akses'));
assert.equal(W.checkIn('e2', baru.code, 'QR').kind, 'ok');

// catat manual & undangan terhapus
assert(W.markIn(inv('e2', 'a7'), 'Manual') && !W.markIn(inv('e2', 'a7'), 'Manual'));
inv('e2', 'a2').deletedAt = new Date().toISOString();
assert.equal(W.checkIn('e2', inv('e2', 'a2').code, 'QR').kind, 'no');
const lama = inv('e2', 'a2').code;
W.invite(e2, ['a2']);
assert(inv('e2', 'a2').code !== lama && S.invites.filter(i => i.ev === 'e2' && i.al === 'a2').length === 1);

// rekap saling cocok
S.events.forEach(e => {
  const s = W.attStats(e.id);
  assert.equal(s.semua, s.ya + s.tidak + s.belum);
  assert.equal(s.hadir, s.ya - s.absen + s.tanpa);
});

// validasi acara
const ok = { orgUnit: 'C1', cat: 'k1', title: 'x', start: iso(3) + 'T08:00', end: iso(3) + 'T10:00', loc: 'y', rsvp: iso(2) + 'T08:00' };
assert.equal(W.validateEv(ok, true).length, 0);
assert.equal(W.validateEv({ ...ok, end: ok.start }, true).length, 1);
assert.equal(W.validateEv({ ...ok, rsvp: iso(4) + 'T08:00' }, true).length, 1);
assert.equal(W.validateEv({ ...ok, rsvp: iso(-1) + 'T08:00' }, true).length, 1);
// login alumni
const masuk = (id, pw) => { S.ctx.role = 'publik'; return W.login(id, pw); };
['arif.rahmatullah', ' ARIF.Rahmatullah@contoh.test ', '081200000001', '+62 812-0000-0001'].forEach(x => { assert.equal(masuk(x, 'alumni123'), '', x); assert(S.ctx.role === 'alumni' && S.ctx.alumni === 'a1'); });
assert(/wajib/.test(masuk('', 'x')) && /wajib/.test(masuk('a', '')));
S.ctx.role = 'publik';
assert(W.resolve(['undangan', 'i13']).includes('Masuk dulu'));
// belum terverifikasi: semua halaman alumni menjadi Status Verifikasi
assert.equal(masuk('bahrudin.yusuf', 'alumni123'), '');
['undangan', 'undangan/i13', 'notifikasi', 'laporan'].forEach(r => assert(W.resolve(r.split('/')).includes('Alasan penolakan'), r));
S.ctx.role = 'admin';
assert(!W.resolve(['acara', 'e2', 'undang']).includes('Bahrudin'));
// pesan salah sama untuk akun ada / tidak ada, lalu terkunci
assert.equal(masuk('arif.rahmatullah', 'salah'), masuk('tidak.ada', 'salah'));
['', '', ''].forEach(() => masuk('arif.rahmatullah', 'salah'));
assert.equal(masuk('arif.rahmatullah', 'alumni123'), 'lock');
assert.equal(S.ctx.role, 'publik');

// tidak menjawab sampai batas konfirmasi = tidak bersedia (otomatis)
W.load();
{
  const S = W.S, inv = (ev, al) => S.invites.find(i => i.ev === ev && i.al === al), R = id => S.reports.find(r => r.id === id);
  const as = (role, o) => Object.assign(S.ctx, { role }, o), user = n => S.users.find(u => u.name === n);
  assert.equal(W.ansOf(inv('e6', 'a2')), 'auto');
  assert.equal(W.ansOf(inv('e2', 'a1')), null);
  assert.equal(W.ansOf(inv('e5', 'a18')), null, 'acara batal');
  S.events.find(e => e.id === 'e6').rsvp = iso(1) + 'T08:00';
  as('alumni', { alumni: 'a2' });
  assert(W.ansOf(inv('e6', 'a2')) === null && W.answer(inv('e6', 'a2'), 'ya'), 'batas diperpanjang');

  // jawaban dibatalkan setelah batas konfirmasi: harus pilih lagi, otomatis tidak bersedia setelah tanggal acara berakhir
  const e6 = S.events.find(e => e.id === 'e6'), batal = inv('e6', 'a1');
  e6.rsvp = iso(-1) + 'T08:00';
  as('alumni', { alumni: 'a1' });
  assert(W.undoAnswer(batal) && W.ansOf(batal) === null);
  assert(W.resolve(['undangan', batal.id]).includes('data-act="rsvp"'));
  e6.end = iso(-1) + 'T23:59';
  assert(W.ansOf(batal) === 'auto' && !W.answer(batal, 'ya'));
  assert(W.resolve(['undangan', batal.id]).includes('tidak memilih lagi, jadi dianggap'));

  // Admin Publikasi: laporan unitnya dan unit di bawahnya saja
  as('publikasi', { publikasi: user('Rofiatul Jannah').id });
  assert(W.resolve(['laporan', 'r7']).includes('Tidak ada akses') && !W.resolve(['laporan', 'r9']).includes('Tidak ada akses'));
  as('publikasi', { publikasi: user('Fajar Shodiq').id });
  assert(W.resolve(['laporan', 'r7']).includes('Tinjau & publikasikan'));

  // Super Admin meloloskan unit pendukung yang diam
  const r3 = R('r3');
  assert(!W.waiveConfirm(r3, 'x'), 'hanya Super Admin');
  as('admin');
  assert(!W.waiveConfirm(r3, '') && W.waiveConfirm(r3, 'tidak merespons') && r3.status === 'menunggu' && r3.step === 0 && !W.waiveConfirm(r3, 'x'));
  // konfirmasi gugur bila peran atau kontribusi diubah
  assert.equal(W.confOf(r3.involved[0], r3).confirmed, true);
  assert.equal(W.confOf({ ...r3.involved[0], type: 'tuan_rumah' }, r3).confirmed, null);
  assert.equal(W.confOf({ ...r3.involved[0], contrib: 'dana' }, r3).confirmed, null);
  assert(!W.confOf({ ...r3.involved[1], contrib: 'dana' }, r3).waived);

  // anti-konflik: approver lain di unit yang sama tetap bisa memutuskan
  r3.reporter = 'Zainal Abidin';
  as('approver', { unit: 'C1', approver: user('Zainal Abidin').id });
  assert.equal(W.actState(r3), 'conflict');
  S.ctx.approver = user('Mukhlis Anwar').id;
  assert.equal(W.actState(r3), 'yes');
  // tidak ada approver lain: naik ke Wilayah
  user('Mukhlis Anwar').deletedAt = iso(0);
  W.sweep(); W.sweep();
  assert(r3.chain[r3.step] === 'W1' && r3.approvals.filter(a => a.decision === 'lewati').length === 1);
  // Pusat tidak pernah dilewati
  S.central.forEach(c => { c.deletedAt = iso(0); });
  W.sweep();
  assert(R('r5').status === 'menunggu' && R('r5').chain[R('r5').step] === 'P');
  assert(W.resolve(['laporan', 'r5']) && (as('admin'), W.resolve(['laporan', 'r5']).includes('Tidak ada pejabat Pusat')));
  // eskalasi memakai batas eskalasi, sekali saja
  assert.equal(S.notifs.filter(n => n.target === 'admin' && n.text.startsWith('Batas layanan')).length, 1);

  // akses daftar hadir mengikuti pengaturan
  const r7 = R('r7');
  as('pelapor', { unit: 'R3' }); assert(!W.canAttend(r7), 'pendukung');
  as('pelapor', { unit: 'C2' }); assert(W.canAttend(r7), 'pemilik');
  as('publikasi'); assert(!W.canAttend(r7));
}
console.log('OK');
