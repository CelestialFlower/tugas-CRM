-- e-CRM Kopi Masgart Jaya
-- Skema dan data contoh. Dibuat otomatis dari kopi.db.
-- Dialek SQLite. Bisa dibuka dengan DB Browser for SQLite.

CREATE TABLE users (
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

CREATE TABLE produk (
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

CREATE TABLE pesanan (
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

CREATE TABLE pesanan_item (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  pesanan_id  INTEGER NOT NULL REFERENCES pesanan(id) ON DELETE CASCADE,
  produk_id   INTEGER NOT NULL REFERENCES produk(id),
  qty_kg      REAL    NOT NULL,
  harga_kg    INTEGER NOT NULL,
  subtotal    INTEGER NOT NULL
);

CREATE TABLE sampel (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  produk_id  INTEGER NOT NULL REFERENCES produk(id),
  gram       INTEGER NOT NULL,
  tujuan     TEXT,
  status     TEXT    NOT NULL DEFAULT 'baru',
  dibuat     TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE testimoni (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  pesanan_id  INTEGER REFERENCES pesanan(id),
  rating      INTEGER NOT NULL,
  isi         TEXT    NOT NULL,
  tayang      INTEGER NOT NULL DEFAULT 0,
  dibuat      TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE pengaduan (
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

CREATE TABLE poin_riwayat (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  pesanan_id INTEGER REFERENCES pesanan(id),
  poin       INTEGER NOT NULL,
  jenis      TEXT    NOT NULL,
  ket        TEXT,
  dibuat     TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

-- Indeks
CREATE INDEX idx_pesanan_user ON pesanan(user_id);
CREATE INDEX idx_item_pesanan  ON pesanan_item(pesanan_id);
CREATE INDEX idx_poin_user     ON poin_riwayat(user_id);

-- Data tabel users (4 baris)
INSERT INTO users (id, nama, email, sandi, telepon, usaha, segmen, role, poin, level, dibuat) VALUES (1, 'Admin Masgart', 'admin@masgart.test', '2b4005e06d02b52b1850473cf2ac8c33:a0975f8461671302d4016d03c9c5789dc838f8bb4dc889af8a7057bf7634b6ee', '0812-0000-0001', 'Kopi Masgart Jaya', 'internal', 'admin', 0, 'Silver', '2026-12-11 18:51:39');
INSERT INTO users (id, nama, email, sandi, telepon, usaha, segmen, role, poin, level, dibuat) VALUES (2, 'Kedai Kopi Bantul', 'kedai@masgart.test', '77a9be303b43432fe57a4f260d34a6bb:2f891a71a9fc7917cf4f5c586dc001caf4a72a2170b19aaf90a43c5e3c29d773', '0812-0000-0002', 'Kedai Kopi Bantul', 'kedai kopi', 'pelanggan', 0, 'Silver', '2026-12-11 18:51:40');
INSERT INTO users (id, nama, email, sandi, telepon, usaha, segmen, role, poin, level, dibuat) VALUES (3, 'Roastery Sleman', 'roastery@masgart.test', '3a59254182344501720366167927d1aa:c745a79cbf10d9a419e87751a01ebd4058d3db2afa602b2364bdcc93cc4aea81', '0812-0000-0003', 'Roastery Sleman', 'roastery', 'pelanggan', 0, 'Silver', '2026-12-11 18:51:40');
INSERT INTO users (id, nama, email, sandi, telepon, usaha, segmen, role, poin, level, dibuat) VALUES (4, 'Pengepul Curup', 'pengepul@masgart.test', '02b0e745f9e40adb9e63316acccf8af3:d2d6f8e75a8d7943e76b82054c5857456d1624e6d51e782e416e881aaa70c15f', '0812-0000-0004', 'UD Sumber Rejeki', 'pengepul', 'pelanggan', 0, 'Silver', '2026-12-11 18:51:40');

-- Data tabel produk (4 baris)
INSERT INTO produk (id, kode, nama, asal, proses, ketinggian, harga_kg, stok_kg, catatan, aktif) VALUES (1, 'RB-01', 'Robusta Bengkulu Grade 1', 'Bengkulu', 'Natural', '700 mdpl', 90000, 120, 'Biji seragam, kadar air 11 persen, cocok untuk espresso dan tubruk.', 1);
INSERT INTO produk (id, kode, nama, asal, proses, ketinggian, harga_kg, stok_kg, catatan, aktif) VALUES (2, 'RB-02', 'Robusta Kepahiang', 'Kepahiang', 'Natural', '900 mdpl', 85000, 80, 'Aroma cokelat pekat, sedikit rempah, favorit kedai kopi susu.', 1);
INSERT INTO produk (id, kode, nama, asal, proses, ketinggian, harga_kg, stok_kg, catatan, aktif) VALUES (3, 'RB-03', 'Robusta Rejang Lebong', 'Rejang Lebong', 'Semi washed', '1.000 mdpl', 95000, 45, 'Body tebal, keasaman rendah, cocok untuk blend rumahan.', 1);
INSERT INTO produk (id, kode, nama, asal, proses, ketinggian, harga_kg, stok_kg, catatan, aktif) VALUES (4, 'RB-04', 'Robusta Semendo', 'Muara Enim', 'Honey', '800 mdpl', 88000, 60, 'Manis alami, sisa rasa kacang, stok terbatas tiap panen.', 1);
