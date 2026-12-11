// ekspor-sql.js - hasilkan database.sql dari kopi.db.
// Dipakai untuk lampiran laporan: berkas SQL berisi skema dan data.
const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');

const URUT = ['users', 'produk', 'pesanan', 'pesanan_item', 'sampel',
  'testimoni', 'pengaduan', 'poin_riwayat'];

const baris = [];
baris.push('-- e-CRM Kopi Masgart Jaya');
baris.push('-- Skema dan data contoh. Dibuat otomatis dari kopi.db.');
baris.push('-- Dialek SQLite. Bisa dibuka dengan DB Browser for SQLite.');
baris.push('');

for (const t of URUT) {
  const ddl = db.prepare(
    "SELECT sql FROM sqlite_master WHERE type='table' AND name=?"
  ).get(t);
  if (ddl && ddl.sql) {
    baris.push(ddl.sql.trim() + ';');
    baris.push('');
  }
}

const idx = db.prepare(
  "SELECT sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL"
).all();
if (idx.length) {
  baris.push('-- Indeks');
  for (const i of idx) baris.push(i.sql.trim() + ';');
  baris.push('');
}

function kutip(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  return "'" + String(v).replace(/'/g, "''") + "'";
}

for (const t of URUT) {
  const rows = db.prepare('SELECT * FROM ' + t).all();
  if (rows.length === 0) continue;
  baris.push('-- Data tabel ' + t + ' (' + rows.length + ' baris)');
  for (const r of rows) {
    const kolom = Object.keys(r).join(', ');
    const nilai = Object.keys(r).map(k => kutip(r[k])).join(', ');
    baris.push('INSERT INTO ' + t + ' (' + kolom + ') VALUES (' + nilai + ');');
  }
  baris.push('');
}

const tujuan = path.join(__dirname, 'database.sql');
fs.writeFileSync(tujuan, baris.join('\n'), 'utf8');
console.log('Ditulis: database.sql (' + baris.length + ' baris)');
db.close();
