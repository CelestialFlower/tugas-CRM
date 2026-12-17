Nama Sistem : e-CRM Kopi Masgart Jaya (website penjualan kopi robusta untuk pelanggan B2B)
Teknologi : Node.js (versi 22.5 atau lebih baru), Express, EJS, SQLite (kopi.db), express-session
Tools yang dibutuhkan : Node.js 22.5+ dan npm, Git (untuk clone), browser, VS Code (opsional). Tidak butuh XAMPP, MySQL, atau Composer.
Instalasi : 1) git clone https://github.com/CelestialFlower/tugas-CRM  2) masuk ke folder hasil clone  3) npm install  4) node seed.js (mengisi data awal: 4 akun dan 4 produk)  5) npm start  6) buka http://localhost:3000
Alternatif di Windows (paket zip dari ketua): ekstrak, klik dua kali cek.bat untuk memeriksa berkas, lalu klik dua kali start.bat.
Reset data : hapus kopi.db lalu jalankan node seed.js atau start.bat.
Akun admin : admin@masgart.test / admin123
Akun pelanggan : kedai@masgart.test / kedai123 · roastery@masgart.test / roastery123 · pengepul@masgart.test / pengepul123
Port lain : jika port 3000 terpakai, jalankan dengan variabel PORT (contoh: set PORT=3001 lalu npm start).
Database : struktur tabel ada di db.js dan database.sql.
Repository : https://github.com/CelestialFlower/tugas-CRM
