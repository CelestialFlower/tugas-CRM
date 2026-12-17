// db.js - satu pintu untuk database SQLite.
// SQLite sudah bawaan Node (node:sqlite), jadi tidak perlu server database.
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const FILE = path.join(__dirname, 'kopi.db');
const db = new DatabaseSync(FILE);

db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nama       TEXT    NOT NULL,
  email      TEXT    NOT NULL UNIQUE,
  sandi      TEXT    NOT NULL,
  telepon    TEXT,
  usaha      TEXT,
  segmen     TEXT    NOT NULL DEFAULT 'kedai kopi',
  role       TEXT    NOT NULL DEFAULT 'pelanggan',
  poin       INTEGER NOT NULL DEFAULT 0,
  level      TEXT    NOT NULL DEFAULT 'Silver',
  dibuat     TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS produk (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  kode      TEXT    NOT NULL UNIQUE,
  nama      TEXT    NOT NULL,
  asal      TEXT    NOT NULL,
  proses    TEXT    NOT NULL,
  ketinggian TEXT,
  harga_kg  INTEGER NOT NULL,
  stok_kg   REAL    NOT NULL DEFAULT 0,
  catatan   TEXT,
  aktif     INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS pesanan (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  kode     TEXT    NOT NULL UNIQUE,
  user_id  INTEGER NOT NULL REFERENCES users(id),
  subtotal INTEGER NOT NULL,
  ongkir   INTEGER NOT NULL DEFAULT 0,
  total    INTEGER NOT NULL,
  status   TEXT    NOT NULL DEFAULT 'menunggu',
  alamat   TEXT    NOT NULL,
  catatan  TEXT,
  dibuat   TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS pesanan_item (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  pesanan_id  INTEGER NOT NULL REFERENCES pesanan(id) ON DELETE CASCADE,
  produk_id   INTEGER NOT NULL REFERENCES produk(id),
  qty_kg      REAL    NOT NULL,
  harga_kg    INTEGER NOT NULL,
  subtotal    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sampel (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  produk_id  INTEGER NOT NULL REFERENCES produk(id),
  gram       INTEGER NOT NULL,
  tujuan     TEXT,
  status     TEXT    NOT NULL DEFAULT 'baru',
  dibuat     TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS testimoni (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  pesanan_id  INTEGER REFERENCES pesanan(id),
  rating      INTEGER NOT NULL,
  isi         TEXT    NOT NULL,
  tayang      INTEGER NOT NULL DEFAULT 0,
  dibuat      TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS pengaduan (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  tiket       TEXT    NOT NULL UNIQUE,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  pesanan_id  INTEGER REFERENCES pesanan(id),
  kategori    TEXT    NOT NULL,
  isi         TEXT    NOT NULL,
  status      TEXT    NOT NULL DEFAULT 'terbuka',
  tanggapan   TEXT,
  dibuat      TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS poin_riwayat (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  pesanan_id INTEGER REFERENCES pesanan(id),
  poin       INTEGER NOT NULL,
  jenis      TEXT    NOT NULL,
  ket        TEXT,
  dibuat     TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_pesanan_user ON pesanan(user_id);
CREATE INDEX IF NOT EXISTS idx_item_pesanan  ON pesanan_item(pesanan_id);
CREATE INDEX IF NOT EXISTS idx_poin_user     ON poin_riwayat(user_id);
`);

// ---- Migrasi Worksheet 6: promo, diskon pesanan, status pembayaran.
// Aman dijalankan berulang, termasuk pada kopi.db yang sudah berisi data.
db.exec(`
CREATE TABLE IF NOT EXISTS promo (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  kode           TEXT    NOT NULL UNIQUE,
  judul          TEXT    NOT NULL,
  jenis          TEXT    NOT NULL DEFAULT 'nominal',
  nilai          INTEGER NOT NULL,
  berlaku_sampai TEXT,
  aktif          INTEGER NOT NULL DEFAULT 1,
  user_id        INTEGER REFERENCES users(id),
  pakai_maks     INTEGER,
  dipakai        INTEGER NOT NULL DEFAULT 0,
  dibuat         TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);
`);

function tambahKolom(tabel, kolom, definisi, sesudah) {
  const ada = db.prepare('PRAGMA table_info(' + tabel + ')').all().some(k => k.name === kolom);
  if (ada) return;
  db.exec('ALTER TABLE ' + tabel + ' ADD COLUMN ' + kolom + ' ' + definisi);
  if (sesudah) sesudah();
}
tambahKolom('pesanan', 'diskon', 'INTEGER NOT NULL DEFAULT 0');
tambahKolom('pesanan', 'promo_kode', 'TEXT');
tambahKolom('pesanan', 'status_bayar', "TEXT NOT NULL DEFAULT 'belum'", function () {
  // Pesanan lama yang sudah dikirim atau selesai dianggap sudah dibayar.
  db.exec("UPDATE pesanan SET status_bayar = 'dibayar' WHERE status IN ('dikirim','selesai')");
});

module.exports = db;
