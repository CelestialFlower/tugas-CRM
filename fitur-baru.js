// fitur-baru.js - fitur Worksheet 6: kelola produk, kelola pelanggan, laporan,
// kelola promo, penukaran poin, dan konfirmasi pembayaran.
// Dipasang dari server.js lewat F.pasang(app, { isiKeranjang }).
const crypto = require('node:crypto');
const db = require('./db');
const A = require('./auth');

const SEGMEN = ['kedai kopi', 'roastery', 'pengepul', 'konsumen rumahan'];

// Paket penukaran poin, sesuai aturan loyalitas 4.2.5 laporan.
const REWARD = { 500: 75000, 1000: 160000, 2000: 350000 };

// ------------------------------------------------------------------ bantu
function ke(res, alamat, jenis, teks) {
  const sambung = alamat.includes('?') ? '&' : '?';
  res.redirect(alamat + sambung + jenis + '=' + encodeURIComponent(teks));
}

function hariIni() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
    + '-' + String(d.getDate()).padStart(2, '0');
}

function tolak403(res) {
  return res.status(403).render('pesan', {
    judul: 'Akses ditolak',
    isi: 'Halaman ini hanya untuk admin atau owner.',
    kode: '403',
  });
}

// Admin atau owner. Dipakai untuk laporan.
function perluPengelola(req, res, next) {
  if (!req.session.user) return res.redirect('/masuk');
  const r = req.session.user.role;
  if (r !== 'admin' && r !== 'owner') return tolak403(res);
  next();
}

function kodeVoucher() {
  const huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let coba = 0; coba < 20; coba++) {
    const b = crypto.randomBytes(6);
    let k = 'VC-';
    for (const x of b) k += huruf[x % huruf.length];
    if (!db.prepare('SELECT 1 FROM promo WHERE kode = ?').get(k)) return k;
  }
  throw new Error('Gagal membuat kode voucher');
}

// -------------------------------------------------------------- data awal
// Dijalankan setiap server menyala. Aman diulang.
function siapkanData() {
  if (!db.prepare("SELECT id FROM users WHERE role = 'owner'").get()) {
    db.prepare(
      'INSERT INTO users (nama, email, sandi, telepon, usaha, segmen, role) VALUES (?,?,?,?,?,?,?)'
    ).run('Owner Masgart', 'owner@masgart.test', A.hashSandi('owner123'),
      '0812-0000-0005', 'Kopi Masgart Jaya', 'internal', 'owner');
  }
  if (!db.prepare("SELECT id FROM promo WHERE kode = 'SELAMATDATANG'").get()) {
    db.prepare(
      'INSERT INTO promo (kode, judul, jenis, nilai) VALUES (?,?,?,?)'
    ).run('SELAMATDATANG', 'Potongan pelanggan baru', 'persen', 5);
  }
}

// ------------------------------------------------------------------ promo
// Mengembalikan { ok, promo, diskon } atau { ok:false, pesan }.
function hitungPromo(kodeMasuk, userId, subtotal) {
  const kode = String(kodeMasuk || '').trim().toUpperCase();
  if (!kode) return { ok: false, pesan: 'Kode promo masih kosong' };
  const p = db.prepare('SELECT * FROM promo WHERE kode = ?').get(kode);
  if (!p || !p.aktif) return { ok: false, pesan: 'Kode promo tidak dikenal atau tidak aktif' };
  if (p.user_id && p.user_id !== userId) {
    return { ok: false, pesan: 'Kode promo ini bukan milik akun Anda' };
  }
  if (p.berlaku_sampai && p.berlaku_sampai < hariIni()) {
    return { ok: false, pesan: 'Kode promo sudah kedaluwarsa' };
  }
  if (p.pakai_maks != null && p.dipakai >= p.pakai_maks) {
    return { ok: false, pesan: 'Kuota kode promo sudah habis' };
  }
  const diskon = p.jenis === 'persen'
    ? Math.floor(subtotal * p.nilai / 100)
    : Math.min(p.nilai, subtotal);
  return { ok: true, promo: p, diskon };
}

// Dipakai di halaman keranjang dan checkout. Kode promo disimpan di session.
// Hasil: { diskon, promo, galat }. galat terisi bila kode di session tidak berlaku lagi.
function terapkanPromo(req, subtotal) {
  const kode = req.session.promo;
  if (!kode || !req.session.user) return { diskon: 0, promo: null, galat: '' };
  const h = hitungPromo(kode, req.session.user.id, subtotal);
  if (!h.ok) {
    delete req.session.promo;
    return { diskon: 0, promo: null, galat: h.pesan };
  }
  return { diskon: h.diskon, promo: h.promo, galat: '' };
}

// ----------------------------------------------------------------- produk
function bacaProduk(b) {
  const kode = String(b.kode || '').trim().toUpperCase();
  const nama = String(b.nama || '').trim();
  const asal = String(b.asal || '').trim();
  const proses = String(b.proses || '').trim();
  const ketinggian = String(b.ketinggian || '').trim();
  const catatan = String(b.catatan || '').trim();
  const harga = Number(b.harga_kg);
  const stok = Number(b.stok_kg);
  let galat = '';
  if (!/^[A-Z0-9-]{2,12}$/.test(kode)) galat = 'Kode produk 2-12 karakter (huruf, angka, tanda hubung)';
  else if (nama.length < 3 || nama.length > 80) galat = 'Nama produk 3-80 karakter';
  else if (!asal) galat = 'Asal kopi wajib diisi';
  else if (!proses) galat = 'Proses pascapanen wajib diisi';
  else if (!Number.isInteger(harga) || harga < 1000 || harga > 10000000) galat = 'Harga per kg harus bilangan bulat, minimal Rp 1.000';
  else if (!Number.isFinite(stok) || stok < 0 || stok > 100000) galat = 'Stok harus angka 0 atau lebih';
  else if (catatan.length > 300) galat = 'Catatan maksimal 300 karakter';
  return { galat, nilai: { kode, nama, asal, proses, ketinggian, catatan, harga, stok } };
}

// ------------------------------------------------------------------ pasang
function pasang(app, util) {
  siapkanData();

  // ---- promo di keranjang (pelanggan)
  app.post('/keranjang/promo', (req, res) => {
    if (!req.session.user) {
      return ke(res, '/keranjang', 'galat', 'Masuk dulu untuk memakai kode promo');
    }
    const { subtotal } = util.isiKeranjang(req);
    const h = hitungPromo(req.body.kode, req.session.user.id, subtotal);
    if (!h.ok) {
      delete req.session.promo;
      return ke(res, '/keranjang', 'galat', h.pesan);
    }
    req.session.promo = h.promo.kode;
    ke(res, '/keranjang', 'info', 'Kode ' + h.promo.kode + ' dipakai, potongan ' + A.rupiah(h.diskon));
  });

  app.post('/keranjang/promo/hapus', (req, res) => {
    delete req.session.promo;
    ke(res, '/keranjang', 'info', 'Kode promo dilepas');
  });

  // ---- tukar poin (UC-08)
  app.post('/profil/tukar', A.perluMasuk, (req, res) => {
    const paket = Number(req.body.paket);
    const nilai = REWARD[paket];
    if (!nilai) return ke(res, '/profil', 'galat', 'Paket penukaran tidak dikenal');
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.user.id);
    if (u.poin < paket) {
      return ke(res, '/profil', 'galat', 'Poin belum cukup. Paket ini butuh ' + paket + ' poin');
    }
    const kode = kodeVoucher();
    db.exec('BEGIN');
    try {
      const r = db.prepare('UPDATE users SET poin = poin - ? WHERE id = ? AND poin >= ?')
        .run(paket, u.id, paket);
      if (Number(r.changes) !== 1) throw new Error('poin kurang');
      db.prepare('INSERT INTO poin_riwayat (user_id, poin, jenis, ket) VALUES (?,?,?,?)')
        .run(u.id, -paket, 'tukar', 'Tukar ' + paket + ' poin, voucher ' + kode);
      db.prepare(
        'INSERT INTO promo (kode, judul, jenis, nilai, user_id, pakai_maks) VALUES (?,?,?,?,?,1)'
      ).run(kode, 'Voucher tukar poin', 'nominal', nilai, u.id);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      return ke(res, '/profil', 'galat', 'Penukaran poin gagal, coba lagi');
    }
    ke(res, '/profil', 'info',
      'Voucher ' + kode + ' (potongan ' + A.rupiah(nilai) + ') dibuat. Masukkan kodenya di keranjang');
  });

  // ---- pembayaran (UC-04)
  app.post('/pesanan/:id/bayar', A.perluMasuk, (req, res) => {
    const p = db.prepare('SELECT * FROM pesanan WHERE id = ? AND user_id = ?')
      .get(Number(req.params.id), req.session.user.id);
    if (!p) return ke(res, '/profil', 'galat', 'Pesanan tidak ditemukan');
    if (p.status === 'batal') return ke(res, '/profil', 'galat', 'Pesanan ini sudah dibatalkan');
    if (p.status === 'menunggu') {
      return ke(res, '/profil', 'galat', 'Tunggu pesanan disetujui admin sebelum membayar');
    }
    if (p.status_bayar !== 'belum') {
      return ke(res, '/profil', 'galat', 'Pembayaran pesanan ini sudah dicatat');
    }
    db.prepare("UPDATE pesanan SET status_bayar = 'menunggu_konfirmasi' WHERE id = ?").run(p.id);
    ke(res, '/profil', 'info', 'Terima kasih. Admin akan memeriksa pembayaran pesanan ' + p.kode);
  });

  app.post('/admin/pesanan/:id/bayar', A.perluAdmin, (req, res) => {
    const p = db.prepare('SELECT * FROM pesanan WHERE id = ?').get(Number(req.params.id));
    if (!p) return ke(res, '/admin', 'galat', 'Pesanan tidak ada');
    const aksi = req.body.aksi;
    if (aksi === 'konfirmasi') {
      if (p.status === 'batal') return ke(res, '/admin', 'galat', 'Pesanan sudah dibatalkan');
      db.prepare("UPDATE pesanan SET status_bayar = 'dibayar' WHERE id = ?").run(p.id);
      return ke(res, '/admin', 'info', 'Pembayaran ' + p.kode + ' dikonfirmasi');
    }
    if (aksi === 'tolak') {
      db.prepare("UPDATE pesanan SET status_bayar = 'belum' WHERE id = ?").run(p.id);
      return ke(res, '/admin', 'info', 'Pembayaran ' + p.kode + ' dikembalikan ke belum dibayar');
    }
    ke(res, '/admin', 'galat', 'Aksi tidak dikenal');
  });

  // ---- kelola produk (UC-09)
  app.get('/admin/produk', A.perluAdmin, (req, res) => {
    res.locals.aktif = 'admin';
    const produk = db.prepare('SELECT * FROM produk ORDER BY aktif DESC, id').all();
    const edit = req.query.ubah
      ? db.prepare('SELECT * FROM produk WHERE id = ?').get(Number(req.query.ubah)) : null;
    res.render('admin-produk', { produk, edit: edit || null });
  });

  app.post('/admin/produk/simpan', A.perluAdmin, (req, res) => {
    const id = Number(req.body.id) || 0;
    const { galat, nilai } = bacaProduk(id ? { ...req.body, kode: 'XX' } : req.body);
    const balik = id ? '/admin/produk?ubah=' + id : '/admin/produk';
    if (galat) return ke(res, balik, 'galat', galat);
    try {
      if (id) {
        const ada = db.prepare('SELECT id FROM produk WHERE id = ?').get(id);
        if (!ada) return ke(res, '/admin/produk', 'galat', 'Produk tidak ditemukan');
        db.prepare(`UPDATE produk SET nama=?, asal=?, proses=?, ketinggian=?, harga_kg=?,
                    stok_kg=?, catatan=? WHERE id=?`)
          .run(nilai.nama, nilai.asal, nilai.proses, nilai.ketinggian, nilai.harga,
            nilai.stok, nilai.catatan, id);
        return ke(res, '/admin/produk', 'info', 'Produk ' + nilai.nama + ' diperbarui');
      }
      db.prepare(`INSERT INTO produk (kode, nama, asal, proses, ketinggian, harga_kg, stok_kg, catatan)
                  VALUES (?,?,?,?,?,?,?,?)`)
        .run(nilai.kode, nilai.nama, nilai.asal, nilai.proses, nilai.ketinggian,
          nilai.harga, nilai.stok, nilai.catatan);
      ke(res, '/admin/produk', 'info',
        'Produk ' + nilai.nama + ' ditambahkan. Foto: simpan sebagai public/img/produk/' + nilai.kode + '.jpg');
    } catch (e) {
      const dupe = String(e.message).includes('UNIQUE');
      ke(res, balik, 'galat', dupe ? 'Kode produk sudah dipakai' : 'Produk gagal disimpan');
    }
  });

  app.post('/admin/produk/:id/status', A.perluAdmin, (req, res) => {
    const p = db.prepare('SELECT * FROM produk WHERE id = ?').get(Number(req.params.id));
    if (!p) return ke(res, '/admin/produk', 'galat', 'Produk tidak ditemukan');
    db.prepare('UPDATE produk SET aktif = ? WHERE id = ?').run(p.aktif ? 0 : 1, p.id);
    ke(res, '/admin/produk', 'info',
      p.nama + (p.aktif ? ' dinonaktifkan dari katalog' : ' ditayangkan kembali'));
  });

  // ---- kelola pelanggan (UC-10)
  app.get('/admin/pelanggan', A.perluAdmin, (req, res) => {
    res.locals.aktif = 'admin';
    const segmen = SEGMEN.includes(req.query.segmen) ? req.query.segmen : '';
    const q = String(req.query.q || '').trim().slice(0, 40);
    let sql = `
      SELECT u.*,
        (SELECT COUNT(*) FROM pesanan p WHERE p.user_id = u.id AND p.status != 'batal') AS jml_pesanan,
        (SELECT COALESCE(SUM(total),0) FROM pesanan p
           WHERE p.user_id = u.id AND p.status IN ('dikirim','selesai')) AS total_belanja,
        (SELECT MAX(dibuat) FROM pesanan p WHERE p.user_id = u.id) AS terakhir
      FROM users u WHERE u.role = 'pelanggan'`;
    const v = [];
    if (segmen) { sql += ' AND u.segmen = ?'; v.push(segmen); }
    if (q) {
      sql += ' AND (u.nama LIKE ? OR u.usaha LIKE ? OR u.email LIKE ?)';
      v.push('%' + q + '%', '%' + q + '%', '%' + q + '%');
    }
    sql += ' ORDER BY total_belanja DESC, u.id';
    res.render('admin-pelanggan', { pelanggan: db.prepare(sql).all(...v), segmen, q, SEGMEN });
  });

  app.get('/admin/pelanggan/:id', A.perluAdmin, (req, res) => {
    res.locals.aktif = 'admin';
    const c = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'pelanggan'")
      .get(Number(req.params.id));
    if (!c) return ke(res, '/admin/pelanggan', 'galat', 'Pelanggan tidak ditemukan');
    const total = db.prepare(
      "SELECT COALESCE(SUM(total),0) t FROM pesanan WHERE user_id = ? AND status IN ('dikirim','selesai')"
    ).get(c.id).t;
    res.render('admin-pelanggan-detail', {
      c, total, SEGMEN,
      pesanan: db.prepare('SELECT * FROM pesanan WHERE user_id = ? ORDER BY id DESC LIMIT 10').all(c.id),
      tiket: db.prepare('SELECT * FROM pengaduan WHERE user_id = ? ORDER BY id DESC LIMIT 10').all(c.id),
      sampel: db.prepare(`SELECT s.*, p.nama FROM sampel s JOIN produk p ON p.id = s.produk_id
                          WHERE s.user_id = ? ORDER BY s.id DESC LIMIT 10`).all(c.id),
      poin: db.prepare('SELECT * FROM poin_riwayat WHERE user_id = ? ORDER BY id DESC LIMIT 10').all(c.id),
    });
  });

  app.post('/admin/pelanggan/:id', A.perluAdmin, (req, res) => {
    const id = Number(req.params.id);
    const c = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'pelanggan'").get(id);
    if (!c) return ke(res, '/admin/pelanggan', 'galat', 'Pelanggan tidak ditemukan');
    const segmen = req.body.segmen;
    const telepon = String(req.body.telepon || '').trim();
    const usaha = String(req.body.usaha || '').trim();
    const balik = '/admin/pelanggan/' + id;
    if (!SEGMEN.includes(segmen)) return ke(res, balik, 'galat', 'Segmen tidak dikenal');
    if (telepon && !/^[0-9+\-\s]{8,20}$/.test(telepon)) {
      return ke(res, balik, 'galat', 'Nomor telepon tidak valid');
    }
    if (usaha.length > 80) return ke(res, balik, 'galat', 'Nama usaha maksimal 80 karakter');
    db.prepare('UPDATE users SET segmen = ?, telepon = ?, usaha = ? WHERE id = ?')
      .run(segmen, telepon, usaha, id);
    ke(res, balik, 'info', 'Data pelanggan diperbarui');
  });

  // ---- kelola promo (UC-13)
  app.get('/admin/promo', A.perluAdmin, (req, res) => {
    res.locals.aktif = 'admin';
    const promo = db.prepare(`
      SELECT pr.*, u.nama AS pemilik FROM promo pr LEFT JOIN users u ON u.id = pr.user_id
      ORDER BY (pr.user_id IS NOT NULL), pr.id DESC
    `).all();
    res.render('admin-promo', { promo, hariIni: hariIni() });
  });

  app.post('/admin/promo/tambah', A.perluAdmin, (req, res) => {
    const kode = String(req.body.kode || '').trim().toUpperCase();
    const judul = String(req.body.judul || '').trim();
    const jenis = req.body.jenis;
    const nilai = Number(req.body.nilai);
    const sampai = String(req.body.berlaku_sampai || '').trim();
    const kuotaMasuk = String(req.body.pakai_maks || '').trim();
    const kuota = kuotaMasuk === '' ? null : Number(kuotaMasuk);
    let galat = '';
    if (!/^[A-Z0-9-]{3,20}$/.test(kode)) galat = 'Kode promo 3-20 karakter (huruf, angka, tanda hubung)';
    else if (judul.length < 3 || judul.length > 80) galat = 'Judul promo 3-80 karakter';
    else if (jenis !== 'persen' && jenis !== 'nominal') galat = 'Jenis promo tidak valid';
    else if (!Number.isInteger(nilai) || nilai <= 0) galat = 'Nilai promo harus bilangan bulat lebih dari 0';
    else if (jenis === 'persen' && nilai > 100) galat = 'Potongan persen maksimal 100';
    else if (jenis === 'nominal' && nilai > 10000000) galat = 'Potongan nominal terlalu besar';
    else if (sampai && !/^\d{4}-\d{2}-\d{2}$/.test(sampai)) galat = 'Tanggal berlaku tidak valid';
    else if (sampai && sampai < hariIni()) galat = 'Tanggal berlaku sudah lewat';
    else if (kuota !== null && (!Number.isInteger(kuota) || kuota < 1)) galat = 'Kuota harus bilangan bulat minimal 1';
    if (galat) return ke(res, '/admin/promo', 'galat', galat);
    try {
      db.prepare(
        'INSERT INTO promo (kode, judul, jenis, nilai, berlaku_sampai, pakai_maks) VALUES (?,?,?,?,?,?)'
      ).run(kode, judul, jenis, nilai, sampai || null, kuota);
    } catch (e) {
      const dupe = String(e.message).includes('UNIQUE');
      return ke(res, '/admin/promo', 'galat', dupe ? 'Kode promo sudah dipakai' : 'Promo gagal disimpan');
    }
    ke(res, '/admin/promo', 'info', 'Promo ' + kode + ' dibuat');
  });

  app.post('/admin/promo/:id/status', A.perluAdmin, (req, res) => {
    const p = db.prepare('SELECT * FROM promo WHERE id = ?').get(Number(req.params.id));
    if (!p) return ke(res, '/admin/promo', 'galat', 'Promo tidak ditemukan');
    db.prepare('UPDATE promo SET aktif = ? WHERE id = ?').run(p.aktif ? 0 : 1, p.id);
    ke(res, '/admin/promo', 'info', 'Promo ' + p.kode + (p.aktif ? ' dinonaktifkan' : ' diaktifkan'));
  });

  // ---- laporan (UC-14), admin dan owner
  app.get('/admin/laporan', perluPengelola, (req, res) => {
    res.locals.aktif = 'admin';
    const tgl = /^\d{4}-\d{2}-\d{2}$/;
    const dari = tgl.test(req.query.dari || '') ? req.query.dari : '';
    const sampai = tgl.test(req.query.sampai || '') ? req.query.sampai : '';
    const w = ["p.status IN ('dikirim','selesai')"];
    const v = [];
    if (dari) { w.push('date(p.dibuat) >= ?'); v.push(dari); }
    if (sampai) { w.push('date(p.dibuat) <= ?'); v.push(sampai); }
    const where = w.join(' AND ');

    const ringkas = db.prepare(`
      SELECT COUNT(*) n, COALESCE(SUM(p.total),0) omzet, COALESCE(AVG(p.total),0) rata
      FROM pesanan p WHERE ${where}`).get(...v);
    const perSegmen = db.prepare(`
      SELECT u.segmen, COUNT(DISTINCT p.user_id) pelanggan, COUNT(*) pesanan, SUM(p.total) omzet
      FROM pesanan p JOIN users u ON u.id = p.user_id WHERE ${where}
      GROUP BY u.segmen ORDER BY omzet DESC`).all(...v);
    const terlaris = db.prepare(`
      SELECT pr.kode, pr.nama, SUM(i.qty_kg) kg, SUM(i.subtotal) omzet
      FROM pesanan_item i JOIN pesanan p ON p.id = i.pesanan_id
      JOIN produk pr ON pr.id = i.produk_id WHERE ${where}
      GROUP BY pr.id ORDER BY kg DESC, omzet DESC LIMIT 5`).all(...v);
    const teratas = db.prepare(`
      SELECT u.nama, u.usaha, u.segmen, COUNT(*) pesanan, SUM(p.total) total
      FROM pesanan p JOIN users u ON u.id = p.user_id WHERE ${where}
      GROUP BY u.id ORDER BY total DESC LIMIT 5`).all(...v);
    const aktif90 = db.prepare(`
      SELECT COUNT(DISTINCT user_id) n FROM pesanan
      WHERE status != 'batal' AND date(dibuat) >= date('now','localtime','-90 day')`).get().n;
    const semuaPelanggan = db.prepare("SELECT COUNT(*) n FROM users WHERE role = 'pelanggan'").get().n;
    const tiket = db.prepare(`
      SELECT COUNT(*) total, COALESCE(SUM(status = 'selesai'),0) selesai FROM pengaduan`).get();
    res.render('admin-laporan', {
      ringkas, perSegmen, terlaris, teratas, aktif90, semuaPelanggan, tiket, dari, sampai,
    });
  });
}

module.exports = { pasang, hitungPromo, terapkanPromo };
