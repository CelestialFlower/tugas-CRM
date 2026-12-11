// auth.js - kata sandi dan penjaga halaman.
// Memakai node:crypto bawaan, jadi tidak menambah paket apa pun.
const crypto = require('node:crypto');

function hashSandi(teks) {
  const garam = crypto.randomBytes(16).toString('hex');
  const kunci = crypto.scryptSync(teks, garam, 32).toString('hex');
  return garam + ':' + kunci;
}

function cekSandi(teks, tersimpan) {
  if (!tersimpan || !tersimpan.includes(':')) return false;
  const [garam, kunci] = tersimpan.split(':');
  const uji = crypto.scryptSync(teks, garam, 32);
  const asli = Buffer.from(kunci, 'hex');
  if (uji.length !== asli.length) return false;
  return crypto.timingSafeEqual(uji, asli);
}

// Simpan info ringkas di session, bukan seluruh baris database.
function masuk(req, user) {
  req.session.user = {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role,
    segmen: user.segmen,
    level: user.level,
  };
}

function keluar(req) {
  delete req.session.user;
  delete req.session.keranjang;
}

function perluMasuk(req, res, next) {
  if (!req.session.user) {
    req.session.pulang = req.originalUrl;
    return res.redirect('/masuk?info=' + encodeURIComponent('Silakan masuk dulu'));
  }
  next();
}

function perluAdmin(req, res, next) {
  if (!req.session.user) return res.redirect('/masuk');
  if (req.session.user.role !== 'admin') {
    return res.status(403).render('pesan', {
      judul: 'Akses ditolak',
      isi: 'Halaman ini hanya untuk admin.',
      kode: '403',
    });
  }
  next();
}

function rupiah(n) {
  return 'Rp ' + Number(n || 0).toLocaleString('id-ID');
}

function tanggal(teks) {
  if (!teks) return '-';
  const d = new Date(teks.replace(' ', 'T'));
  if (isNaN(d)) return teks;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

module.exports = { hashSandi, cekSandi, masuk, keluar, perluMasuk, perluAdmin, rupiah, tanggal };
