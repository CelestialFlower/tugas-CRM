// server.js - e-CRM Kopi Masgart Jaya
// Express + EJS + SQLite bawaan Node. Semua aset lokal, tanpa internet.
const path = require('node:path');
const express = require('express');
const session = require('express-session');
const db = require('./db');
const A = require('./auth');
const F = require('./fitur-baru');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'kopi-masgart-jaya-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 },
}));

// Nilai yang selalu tersedia di semua halaman.
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.rupiah = A.rupiah;
  res.locals.tanggal = A.tanggal;
  res.locals.judul = 'Kopi Masgart Jaya';
  res.locals.aktif = '';
  res.locals.info = req.query.info || '';
  res.locals.galat = req.query.galat || '';
  res.locals.jumlahKeranjang = (req.session.keranjang || []).length;
  next();
});

// ---------------------------------------------------------------- keranjang
function isiKeranjang(req) {
  const isi = req.session.keranjang || [];
  if (isi.length === 0) return { baris: [], subtotal: 0 };
  const tanda = isi.map(() => '?').join(',');
  const produk = db.prepare(`SELECT * FROM produk WHERE id IN (${tanda})`).all(...isi.map(x => x.id));
  const peta = new Map(produk.map(p => [p.id, p]));
  const baris = [];
  let subtotal = 0;
  for (const x of isi) {
    const p = peta.get(x.id);
    if (!p) continue;
    const sub = p.harga_kg * x.qty;
    subtotal += sub;
    baris.push({ id: p.id, nama: p.nama, asal: p.asal, harga_kg: p.harga_kg,
                 stok_kg: p.stok_kg, qty: x.qty, sub });
  }
  return { baris, subtotal };
}

function hitungOngkir(subtotal) {
  return subtotal >= 1000000 ? 0 : 25000;
}

function kodePesanan() {
  const d = new Date();
  const tgl = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0')
    + String(d.getDate()).padStart(2, '0');
  return 'PS-' + tgl + '-' + String(Math.floor(Math.random() * 9000) + 1000);
}

function kodeTiket() {
  return 'TK-' + String(Math.floor(Math.random() * 9000) + 1000);
}

// ------------------------------------------------------------ halaman publik
app.get('/', (req, res) => {
  res.locals.aktif = 'beranda';
  const unggulan = db.prepare('SELECT * FROM produk WHERE aktif = 1 ORDER BY harga_kg DESC LIMIT 3').all();
  const testimoni = db.prepare(`
    SELECT t.*, u.nama, u.usaha FROM testimoni t
    JOIN users u ON u.id = t.user_id
    WHERE t.tayang = 1 ORDER BY t.id DESC LIMIT 3
  `).all();
  const jumlah = {
    produk: db.prepare('SELECT COUNT(*) n FROM produk WHERE aktif = 1').get().n,
    pelanggan: db.prepare("SELECT COUNT(*) n FROM users WHERE role = 'pelanggan'").get().n,
    pesanan: db.prepare('SELECT COUNT(*) n FROM pesanan').get().n,
  };
  res.render('beranda', { unggulan, testimoni, jumlah });
});

app.get('/produk', (req, res) => {
  res.locals.aktif = 'produk';
  const asal = (req.query.asal || '').trim();
  const urut = req.query.urut || 'baru';
  const daftarAsal = db.prepare('SELECT DISTINCT asal FROM produk WHERE aktif = 1 ORDER BY asal')
    .all().map(r => r.asal);

  let sql = 'SELECT * FROM produk WHERE aktif = 1';
  const nilai = [];
  if (asal) { sql += ' AND asal = ?'; nilai.push(asal); }
  sql += urut === 'murah' ? ' ORDER BY harga_kg ASC'
    : urut === 'mahal' ? ' ORDER BY harga_kg DESC'
      : ' ORDER BY id ASC';

  const produk = db.prepare(sql).all(...nilai);
  res.render('produk', { produk, daftarAsal, asal, urut });
});

app.get('/produk/:id', (req, res) => {
  res.locals.aktif = 'produk';
  const p = db.prepare('SELECT * FROM produk WHERE id = ? AND aktif = 1').get(Number(req.params.id));
  if (!p) {
    return res.status(404).render('pesan', {
      judul: 'Produk tidak ditemukan',
      isi: 'Produk yang Anda cari sudah tidak tersedia.',
      kode: '404',
    });
  }
  const lain = db.prepare('SELECT * FROM produk WHERE aktif = 1 AND id != ? ORDER BY RANDOM() LIMIT 3').all(p.id);
  res.render('detail', { p, lain });
});

app.post('/keranjang/tambah', (req, res) => {
  const id = Number(req.body.produk_id);
  const qty = Number(req.body.qty_kg);
  const p = db.prepare('SELECT * FROM produk WHERE id = ? AND aktif = 1').get(id);
  if (!p || !qty || qty <= 0) {
    return res.redirect('/produk?galat=' + encodeURIComponent('Jumlah tidak valid'));
  }
  if (qty > p.stok_kg) {
    return res.redirect('/produk/' + id + '?galat=' + encodeURIComponent('Stok tersisa ' + p.stok_kg + ' kg'));
  }
  req.session.keranjang = req.session.keranjang || [];
  const ada = req.session.keranjang.find(x => x.id === id);
  if (ada) ada.qty = Math.min(ada.qty + qty, p.stok_kg);
  else req.session.keranjang.push({ id, qty });
  res.redirect('/keranjang?info=' + encodeURIComponent(p.nama + ' masuk keranjang'));
});

app.get('/keranjang', (req, res) => {
  res.locals.aktif = 'keranjang';
  const { baris, subtotal } = isiKeranjang(req);
  const ongkir = hitungOngkir(subtotal);
  const pr = F.terapkanPromo(req, subtotal);
  if (pr.galat) res.locals.galat = pr.galat;
  res.render('keranjang', {
    baris, subtotal, ongkir, diskon: pr.diskon, promo: pr.promo,
    total: subtotal - pr.diskon + ongkir,
  });
});

app.post('/keranjang/ubah', (req, res) => {
  const id = Number(req.body.produk_id);
  const qty = Number(req.body.qty_kg);
  const p = db.prepare('SELECT * FROM produk WHERE id = ?').get(id);
  if (!p) return res.redirect('/keranjang');
  if (!qty || qty <= 0) {
    req.session.keranjang = (req.session.keranjang || []).filter(x => x.id !== id);
    return res.redirect('/keranjang?info=' + encodeURIComponent('Item dihapus'));
  }
  const item = (req.session.keranjang || []).find(x => x.id === id);
  if (item) item.qty = Math.min(qty, p.stok_kg);
  res.redirect('/keranjang');
});

app.post('/keranjang/hapus', (req, res) => {
  const id = Number(req.body.produk_id);
  req.session.keranjang = (req.session.keranjang || []).filter(x => x.id !== id);
  res.redirect('/keranjang?info=' + encodeURIComponent('Item dihapus'));
});


// ------------------------------------------------------------------- akun
app.get('/daftar', (req, res) => {
  if (req.session.user) return res.redirect('/profil');
  res.locals.aktif = 'daftar';
  res.render('daftar', { isian: {} });
});

app.post('/daftar', (req, res) => {
  if (req.session.user) return res.redirect('/profil');
  const nama = (req.body.nama || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const sandi = req.body.sandi || '';
  const telepon = (req.body.telepon || '').trim();
  const usaha = (req.body.usaha || '').trim();
  const segmen = req.body.segmen || 'kedai kopi';
  const isian = { nama, email, telepon, usaha, segmen };

  if (!nama || !email || !sandi) {
    return res.redirect('/daftar?galat=' + encodeURIComponent('Nama, email, dan kata sandi wajib diisi'));
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.redirect('/daftar?galat=' + encodeURIComponent('Format email tidak valid'));
  }
  if (sandi.length < 6) {
    return res.redirect('/daftar?galat=' + encodeURIComponent('Kata sandi minimal 6 karakter'));
  }
  const ada = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (ada) {
    return res.redirect('/daftar?galat=' + encodeURIComponent('Email sudah terdaftar'));
  }

  const hasil = db.prepare(
    'INSERT INTO users (nama, email, sandi, telepon, usaha, segmen) VALUES (?,?,?,?,?,?)'
  ).run(nama, email, A.hashSandi(sandi), telepon, usaha, segmen);

  db.prepare('INSERT INTO poin_riwayat (user_id, poin, jenis, ket) VALUES (?,?,?,?)')
    .run(Number(hasil.lastInsertRowid), 50, 'bonus', 'Bonus pendaftaran akun');

  db.prepare('UPDATE users SET poin = poin + 50 WHERE id = ?').run(Number(hasil.lastInsertRowid));

  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(hasil.lastInsertRowid));
  A.masuk(req, u);
  res.redirect('/profil?info=' + encodeURIComponent('Akun dibuat. Bonus 50 poin sudah masuk'));
});

app.get('/masuk', (req, res) => {
  if (req.session.user) return res.redirect('/profil');
  res.locals.aktif = 'masuk';
  res.render('masuk', {});
});

app.post('/masuk', (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const sandi = req.body.sandi || '';
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!u || !A.cekSandi(sandi, u.sandi)) {
    return res.redirect('/masuk?galat=' + encodeURIComponent('Email atau kata sandi salah'));
  }
  A.masuk(req, u);
  const pulang = req.session.pulang;
  delete req.session.pulang;
  if (!pulang && u.role === 'owner') return res.redirect('/admin/laporan');
  res.redirect(pulang || '/profil?info=' + encodeURIComponent('Selamat datang, ' + u.nama));
});

app.post('/keluar', (req, res) => {
  A.keluar(req);
  res.redirect('/?info=' + encodeURIComponent('Anda sudah keluar'));
});

// ---------------------------------------------------------------- checkout
app.post('/checkout', A.perluMasuk, (req, res) => {
  const { baris, subtotal } = isiKeranjang(req);
  if (baris.length === 0) {
    return res.redirect('/keranjang?galat=' + encodeURIComponent('Keranjang masih kosong'));
  }
  const alamat = (req.body.alamat || '').trim();
  if (alamat.length < 10) {
    return res.redirect('/keranjang?galat=' + encodeURIComponent('Alamat kirim minimal 10 karakter'));
  }
  for (const b of baris) {
    if (b.qty > b.stok_kg) {
      return res.redirect('/keranjang?galat=' + encodeURIComponent('Stok ' + b.nama + ' tinggal ' + b.stok_kg + ' kg'));
    }
  }

  const ongkir = hitungOngkir(subtotal);
  const pr = F.terapkanPromo(req, subtotal);
  if (pr.galat) {
    return res.redirect('/keranjang?galat=' + encodeURIComponent(pr.galat));
  }
  const total = subtotal - pr.diskon + ongkir;
  const kode = kodePesanan();

  db.exec('BEGIN');
  try {
    const r = db.prepare(
      'INSERT INTO pesanan (kode, user_id, subtotal, ongkir, total, alamat, catatan, diskon, promo_kode) VALUES (?,?,?,?,?,?,?,?,?)'
    ).run(kode, req.session.user.id, subtotal, ongkir, total, alamat, (req.body.catatan || '').trim(),
      pr.diskon, pr.promo ? pr.promo.kode : null);
    if (pr.promo) {
      db.prepare('UPDATE promo SET dipakai = dipakai + 1 WHERE id = ?').run(pr.promo.id);
    }

    const pid = Number(r.lastInsertRowid);
    const insertItem = db.prepare(
      'INSERT INTO pesanan_item (pesanan_id, produk_id, qty_kg, harga_kg, subtotal) VALUES (?,?,?,?,?)'
    );
    const kurangiStok = db.prepare('UPDATE produk SET stok_kg = stok_kg - ? WHERE id = ?');
    for (const b of baris) {
      insertItem.run(pid, b.id, b.qty, b.harga_kg, b.sub);
      kurangiStok.run(b.qty, b.id);
    }
    db.exec('COMMIT');
    req.session.keranjang = [];
    delete req.session.promo;
    res.redirect('/profil?info=' + encodeURIComponent('Pesanan ' + kode + ' dibuat. Menunggu verifikasi admin'));
  } catch (e) {
    db.exec('ROLLBACK');
    res.redirect('/keranjang?galat=' + encodeURIComponent('Pesanan gagal disimpan'));
  }
});


// ------------------------------------------------------------------ profil
app.get('/profil', A.perluMasuk, (req, res) => {
  res.locals.aktif = 'profil';
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.user.id);
  const pesanan = db.prepare(
    'SELECT * FROM pesanan WHERE user_id = ? ORDER BY id DESC'
  ).all(u.id);
  const rincian = db.prepare(`
    SELECT i.*, p.nama FROM pesanan_item i JOIN produk p ON p.id = i.produk_id
    WHERE i.pesanan_id IN (SELECT id FROM pesanan WHERE user_id = ?)
  `).all(u.id);
  const peta = new Map();
  for (const r of rincian) {
    if (!peta.has(r.pesanan_id)) peta.set(r.pesanan_id, []);
    peta.get(r.pesanan_id).push(r);
  }
  const poin = db.prepare(
    'SELECT * FROM poin_riwayat WHERE user_id = ? ORDER BY id DESC LIMIT 10'
  ).all(u.id);
  const totalBelanja = db.prepare(
    "SELECT COALESCE(SUM(total),0) t FROM pesanan WHERE user_id = ? AND status IN ('dikirim','selesai')"
  ).get(u.id).t;
  const voucher = db.prepare(
    'SELECT * FROM promo WHERE user_id = ? AND aktif = 1 AND dipakai < pakai_maks ORDER BY id DESC'
  ).all(u.id);
  res.render('profil', { u, pesanan, peta, poin, totalBelanja, voucher });
});

app.get('/sampel', A.perluMasuk, (req, res) => {
  res.locals.aktif = 'sampel';
  const produk = db.prepare('SELECT * FROM produk WHERE aktif = 1 ORDER BY nama').all();
  const riwayat = db.prepare(`
    SELECT s.*, p.nama FROM sampel s JOIN produk p ON p.id = s.produk_id
    WHERE s.user_id = ? ORDER BY s.id DESC
  `).all(req.session.user.id);
  res.render('sampel', { produk, riwayat });
});

app.post('/sampel', A.perluMasuk, (req, res) => {
  const produkId = Number(req.body.produk_id);
  const gram = Number(req.body.gram);
  const tujuan = (req.body.tujuan || '').trim();
  if (!produkId || !gram || gram < 100 || gram > 500) {
    return res.redirect('/sampel?galat=' + encodeURIComponent('Berat sampel antara 100 sampai 500 gram'));
  }
  db.prepare('INSERT INTO sampel (user_id, produk_id, gram, tujuan) VALUES (?,?,?,?)')
    .run(req.session.user.id, produkId, gram, tujuan);
  res.redirect('/sampel?info=' + encodeURIComponent('Permintaan sampel dikirim. Admin akan menghubungi Anda'));
});

// ---------------------------------------------------------------- testimoni
app.get('/testimoni', (req, res) => {
  res.locals.aktif = 'testimoni';
  const daftar = db.prepare(`
    SELECT t.*, u.nama, u.usaha FROM testimoni t JOIN users u ON u.id = t.user_id
    WHERE t.tayang = 1 ORDER BY t.id DESC
  `).all();
  let pesananSelesai = [];
  let punyaSendiri = [];
  if (req.session.user) {
    pesananSelesai = db.prepare(
      "SELECT * FROM pesanan WHERE user_id = ? AND status = 'selesai' ORDER BY id DESC"
    ).all(req.session.user.id);
    punyaSendiri = db.prepare(
      'SELECT * FROM testimoni WHERE user_id = ? ORDER BY id DESC'
    ).all(req.session.user.id);
  }
  res.render('testimoni', { daftar, pesananSelesai, punyaSendiri });
});

app.post('/testimoni', A.perluMasuk, (req, res) => {
  const rating = Number(req.body.rating);
  const isi = (req.body.isi || '').trim();
  const pesananId = req.body.pesanan_id ? Number(req.body.pesanan_id) : null;
  if (!rating || rating < 1 || rating > 5) {
    return res.redirect('/testimoni?galat=' + encodeURIComponent('Pilih rating 1 sampai 5'));
  }
  if (isi.length < 10) {
    return res.redirect('/testimoni?galat=' + encodeURIComponent('Ulasan minimal 10 karakter'));
  }
  db.prepare('INSERT INTO testimoni (user_id, pesanan_id, rating, isi) VALUES (?,?,?,?)')
    .run(req.session.user.id, pesananId, rating, isi);
  res.redirect('/testimoni?info=' + encodeURIComponent('Terima kasih. Ulasan menunggu moderasi admin'));
});

// ----------------------------------------------------------------- pengaduan
app.get('/pengaduan', A.perluMasuk, (req, res) => {
  res.locals.aktif = 'pengaduan';
  const pesanan = db.prepare('SELECT * FROM pesanan WHERE user_id = ? ORDER BY id DESC')
    .all(req.session.user.id);
  const daftar = db.prepare('SELECT * FROM pengaduan WHERE user_id = ? ORDER BY id DESC')
    .all(req.session.user.id);
  res.render('pengaduan', { pesanan, daftar });
});

app.post('/pengaduan', A.perluMasuk, (req, res) => {
  const kategori = req.body.kategori || 'lain';
  const isi = (req.body.isi || '').trim();
  const pesananId = req.body.pesanan_id ? Number(req.body.pesanan_id) : null;
  if (isi.length < 15) {
    return res.redirect('/pengaduan?galat=' + encodeURIComponent('Uraian keluhan minimal 15 karakter'));
  }
  const tiket = kodeTiket();
  db.prepare('INSERT INTO pengaduan (tiket, user_id, pesanan_id, kategori, isi) VALUES (?,?,?,?,?)')
    .run(tiket, req.session.user.id, pesananId, kategori, isi);
  res.redirect('/pengaduan?info=' + encodeURIComponent('Tiket ' + tiket + ' dibuat. Balasan maksimal 1x24 jam'));
});


// -------------------------------------------------------------------- admin
// Poin dihitung saat pesanan selesai, bukan saat dibuat. Pesanan batal tidak dapat poin.
function beriPoin(pesanan) {
  const sudah = db.prepare(
    "SELECT id FROM poin_riwayat WHERE pesanan_id = ? AND jenis = 'peroleh'"
  ).get(pesanan.id);
  if (sudah) return 0;
  const poin = Math.floor(pesanan.subtotal / 10000);
  if (poin <= 0) return 0;
  db.prepare('INSERT INTO poin_riwayat (user_id, pesanan_id, poin, jenis, ket) VALUES (?,?,?,?,?)')
    .run(pesanan.user_id, pesanan.id, poin, 'peroleh', 'Pesanan ' + pesanan.kode);
  db.prepare('UPDATE users SET poin = poin + ? WHERE id = ?').run(poin, pesanan.user_id);
  perbaruiLevel(pesanan.user_id);
  return poin;
}

function perbaruiLevel(userId) {
  const t = db.prepare(
    "SELECT COALESCE(SUM(total),0) t FROM pesanan WHERE user_id = ? AND status IN ('dikirim','selesai')"
  ).get(userId).t;
  const level = t >= 15000000 ? 'Platinum' : t >= 5000000 ? 'Gold' : 'Silver';
  db.prepare('UPDATE users SET level = ? WHERE id = ?').run(level, userId);
}

app.get('/admin', A.perluAdmin, (req, res) => {
  res.locals.aktif = 'admin';
  const stat = {
    pesanan: db.prepare('SELECT COUNT(*) n FROM pesanan').get().n,
    menunggu: db.prepare("SELECT COUNT(*) n FROM pesanan WHERE status = 'menunggu'").get().n,
    tiket: db.prepare("SELECT COUNT(*) n FROM pengaduan WHERE status != 'selesai'").get().n,
    omzet: db.prepare("SELECT COALESCE(SUM(total),0) n FROM pesanan WHERE status IN ('dikirim','selesai')").get().n,
  };
  const pesanan = db.prepare(`
    SELECT p.*, u.nama, u.segmen FROM pesanan p JOIN users u ON u.id = p.user_id
    ORDER BY p.id DESC LIMIT 15
  `).all();
  const tiket = db.prepare(`
    SELECT t.*, u.nama FROM pengaduan t JOIN users u ON u.id = t.user_id ORDER BY t.id DESC LIMIT 10
  `).all();
  const moderasi = db.prepare(`
    SELECT t.*, u.nama FROM testimoni t JOIN users u ON u.id = t.user_id ORDER BY t.id DESC LIMIT 10
  `).all();
  const sampel = db.prepare(`
    SELECT s.*, p.nama, u.nama AS pemohon FROM sampel s
    JOIN produk p ON p.id = s.produk_id JOIN users u ON u.id = s.user_id
    ORDER BY s.id DESC LIMIT 10
  `).all();
  const stokRendah = db.prepare('SELECT * FROM produk WHERE stok_kg <= 50 ORDER BY stok_kg').all();
  res.render('admin', { stat, pesanan, tiket, moderasi, sampel, stokRendah });
});

app.post('/admin/pesanan/:id', A.perluAdmin, (req, res) => {
  const id = Number(req.params.id);
  const status = req.body.status;
  const boleh = ['menunggu', 'disetujui', 'diproses', 'dikirim', 'selesai', 'batal'];
  if (!boleh.includes(status)) {
    return res.redirect('/admin?galat=' + encodeURIComponent('Status tidak dikenal'));
  }
  const p = db.prepare('SELECT * FROM pesanan WHERE id = ?').get(id);
  if (!p) return res.redirect('/admin?galat=' + encodeURIComponent('Pesanan tidak ada'));

  db.prepare('UPDATE pesanan SET status = ? WHERE id = ?').run(status, id);

  if (status === 'selesai') {
    const poin = beriPoin(p);
    perbaruiLevel(p.user_id);
    return res.redirect('/admin?info=' + encodeURIComponent(
      poin > 0 ? 'Pesanan selesai, ' + poin + ' poin diberikan' : 'Pesanan selesai'
    ));
  }
  if (status === 'batal' && p.status !== 'batal') {
    if (p.promo_kode) {
      db.prepare('UPDATE promo SET dipakai = MAX(dipakai - 1, 0) WHERE kode = ?').run(p.promo_kode);
    }
    const item = db.prepare('SELECT * FROM pesanan_item WHERE pesanan_id = ?').all(id);
    for (const i of item) {
      db.prepare('UPDATE produk SET stok_kg = stok_kg + ? WHERE id = ?').run(i.qty_kg, i.produk_id);
    }
  }
  res.redirect('/admin?info=' + encodeURIComponent('Status pesanan diperbarui'));
});

app.post('/admin/tiket/:id', A.perluAdmin, (req, res) => {
  const id = Number(req.params.id);
  const tanggapan = (req.body.tanggapan || '').trim();
  const status = req.body.status || 'diproses';
  if (!tanggapan) {
    return res.redirect('/admin?galat=' + encodeURIComponent('Tanggapan tidak boleh kosong'));
  }
  db.prepare('UPDATE pengaduan SET tanggapan = ?, status = ? WHERE id = ?')
    .run(tanggapan, status, id);
  res.redirect('/admin?info=' + encodeURIComponent('Tiket ditanggapi'));
});

app.post('/admin/testimoni/:id', A.perluAdmin, (req, res) => {
  const id = Number(req.params.id);
  const tayang = Number(req.body.tayang) ? 1 : 0;
  db.prepare('UPDATE testimoni SET tayang = ? WHERE id = ?').run(tayang, id);
  res.redirect('/admin?info=' + encodeURIComponent(tayang ? 'Ulasan ditayangkan' : 'Ulasan disembunyikan'));
});

app.post('/admin/sampel/:id', A.perluAdmin, (req, res) => {
  const id = Number(req.params.id);
  const status = req.body.status || 'ditinjau';
  db.prepare('UPDATE sampel SET status = ? WHERE id = ?').run(status, id);
  res.redirect('/admin?info=' + encodeURIComponent('Status sampel diperbarui'));
});

// Fitur Worksheet 6 (kelola produk, pelanggan, promo, laporan, tukar poin, pembayaran)
F.pasang(app, { isiKeranjang });

// --------------------------------------------------------------------- 404
app.use((req, res) => {
  res.status(404).render('pesan', {
    judul: 'Halaman tidak ditemukan',
    isi: 'Alamat yang Anda buka tidak tersedia. Coba kembali ke beranda.',
    kode: '404',
  });
});

app.listen(PORT, () => {
  console.log('');
  console.log('  e-CRM Kopi Masgart Jaya');
  console.log('  http://localhost:' + PORT);
  console.log('');
});

