# Cara pakai (Laravel Herd + MySQL)
1. Di folder Herd: `laravel new kopi-masgart` (tanpa starter kit, database MySQL).
2. Salin folder app, database, routes, resources, public dari zip ini ke proyek (timpa file lama).
3. Buat database `kopi_masgart`, lalu di `.env`: DB_CONNECTION=mysql, DB_DATABASE=kopi_masgart, DB_USERNAME dan DB_PASSWORD sesuai MySQL.
4. Jalankan: `php artisan migrate --seed`
5. Buka http://kopi-masgart.test
6. Foto: simpan di public/img/. `kopi.jpg` = foto bawaan; untuk foto per produk isi kolom `photo` dengan nama file.
