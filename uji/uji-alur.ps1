$ErrorActionPreference = 'Stop'
$dir = 'E:\Docs\Kuliah\2026 - Gasal\Customer Relationship Management (12D)\web-kopi-masgart'
Set-Location $dir
Remove-Item -Force 'srv.log','srv.err' -ErrorAction SilentlyContinue
Remove-Item -Force 'kopi.db' -ErrorAction SilentlyContinue
& '.\node.exe' seed.js | Out-Null

$p = Start-Process '.\node.exe' -ArgumentList 'server.js' -PassThru `
  -RedirectStandardOutput 'srv.log' -RedirectStandardError 'srv.err' -WindowStyle Hidden
Start-Sleep -Seconds 3
if ($p.HasExited) { Write-Output 'SERVER GAGAL'; Get-Content 'srv.err'; exit 1 }

$b = 'http://localhost:3000'
$lulus = 0; $gagal = 0
function Cek($nama, $ok) {
  if ($ok) { $script:lulus++; Write-Output ('  OK     ' + $nama) }
  else { $script:gagal++; Write-Output ('  GAGAL  ' + $nama) }
}

$s = $null

try {
  $r = Invoke-WebRequest "$b/" -UseBasicParsing -SessionVariable s
  Cek 'GET / beranda' ($r.StatusCode -eq 200 -and $r.Content -match 'Robusta Bengkulu')
  $r = Invoke-WebRequest "$b/produk" -WebSession $s -UseBasicParsing
  Cek 'GET /produk tampil 4 produk' (([regex]::Matches($r.Content, 'class="prod-name"')).Count -eq 4)
  $r = Invoke-WebRequest "$b/produk?asal=Kepahiang" -WebSession $s -UseBasicParsing
  Cek 'filter asal menyisakan 1 produk' ((([regex]::Matches($r.Content, 'class="prod-name"')).Count -eq 1) -and ($r.Content -match 'Robusta Kepahiang'))
  $r = Invoke-WebRequest "$b/produk/1" -WebSession $s -UseBasicParsing
  Cek 'GET detail produk' ($r.Content -match 'Tambah ke keranjang')
  $kode = 0
  try { $x = Invoke-WebRequest "$b/produk/999" -WebSession $s -UseBasicParsing; $kode = $x.StatusCode }
  catch { $kode = [int]$_.Exception.Response.StatusCode }
  Cek 'produk tidak ada -> 404' ($kode -eq 404)

  $r = Invoke-WebRequest "$b/keranjang/tambah" -Method Post -Body @{produk_id=1;qty_kg=8} -WebSession $s -UseBasicParsing
  Cek 'tambah 8 kg ke keranjang' ($r.Content -match 'masuk keranjang')
  $r = Invoke-WebRequest "$b/keranjang" -WebSession $s -UseBasicParsing
  Cek 'keranjang berisi item dan subtotal' (($r.Content -match 'Robusta Bengkulu Grade 1') -and ($r.Content -match '720.000'))
  $r = Invoke-WebRequest "$b/keranjang/tambah" -Method Post -Body @{produk_id=1;qty_kg=9999} -WebSession $s -UseBasicParsing
  Cek 'tolak jumlah melebihi stok' ($r.Content -match 'Stok tersisa')
  $r = Invoke-WebRequest "$b/checkout" -Method Post -Body @{alamat='Jl. Uji No 1, Bantul'} -WebSession $s -UseBasicParsing
  Cek 'checkout ditolak tanpa login' ($r.Content -match ' masuk dulu')
  $email = 'uji' + (Get-Random -Maximum 99999) + '@masgart.test'
  $r = Invoke-WebRequest "$b/daftar" -Method Post -Body @{nama='Kedai Uji';email=$email;sandi='uji12345';segmen='kedai kopi'} -WebSession $s -UseBasicParsing
  Cek 'daftar akun, bonus 50 poin' ($r.Content -match 'Bonus 50 poin')
  $v = $null
  $r = Invoke-WebRequest "$b/masuk" -UseBasicParsing -SessionVariable v
  $r = Invoke-WebRequest "$b/daftar" -Method Post -Body @{nama='X';email=$email;sandi='uji12345'} -WebSession $v -UseBasicParsing
  Cek 'tolak email duplikat' ($r.Content -match 'sudah terdaftar')
  $r = Invoke-WebRequest "$b/daftar" -Method Post -Body @{nama='Y';email='bukanemail';sandi='uji12345'} -WebSession $v -UseBasicParsing
  Cek 'tolak email tidak valid' ($r.Content -match 'Format email tidak valid')
  $r = Invoke-WebRequest "$b/daftar" -Method Post -Body @{nama='Z';email=('z'+(Get-Random -Maximum 9999)+'@m.test');sandi='123'} -WebSession $v -UseBasicParsing
  Cek 'tolak sandi kurang dari 6' ($r.Content -match 'minimal 6 karakter')

  $r = Invoke-WebRequest "$b/checkout" -Method Post -Body @{alamat='Jl. Uji No 1, Bantul'} -WebSession $s -UseBasicParsing
  Cek 'checkout berhasil' ($r.Content -match 'PS-\d{8}-\d{4}')
  $r = Invoke-WebRequest "$b/profil" -WebSession $s -UseBasicParsing
  Cek 'riwayat pesanan muncul' ($r.Content -match 'PS-\d{8}-\d{4}')
  Cek 'poin pendaftaran tercatat' ($r.Content -match '\+50')

  $r = Invoke-WebRequest "$b/pengaduan" -WebSession $s -UseBasicParsing
  Cek 'GET /pengaduan' ($r.StatusCode -eq 200)
  $r = Invoke-WebRequest "$b/pengaduan" -Method Post -Body @{kategori='mutu';isi='pendek'} -WebSession $s -UseBasicParsing
  Cek 'tolak keluhan terlalu pendek' ($r.Content -match 'minimal 15 karakter')
  $r = Invoke-WebRequest "$b/pengaduan" -Method Post -Body @{kategori='mutu';isi='Dua karung berjamur saat tiba di gudang'} -WebSession $s -UseBasicParsing
  Cek 'tiket pengaduan dibuat' ($r.Content -match 'TK-\d{4}')
  $r = Invoke-WebRequest "$b/sampel" -Method Post -Body @{produk_id=2;gram=900;tujuan='uji'} -WebSession $s -UseBasicParsing
  Cek 'tolak sampel di atas 500 gram' ($r.Content -match '100 sampai 500')
  $r = Invoke-WebRequest "$b/sampel" -Method Post -Body @{produk_id=2;gram=200;tujuan='uji racikan'} -WebSession $s -UseBasicParsing
  Cek 'permintaan sampel tersimpan' ($r.Content -match 'dikirim')

  $a = $null
  $r = Invoke-WebRequest "$b/masuk" -Method Post -Body @{email='admin@masgart.test';sandi='admin123'} -SessionVariable a -UseBasicParsing
  Cek 'login admin berhasil' ($r.Content -match 'Selamat datang|Panel admin|Total pesanan')
  $r = Invoke-WebRequest "$b/admin" -WebSession $a -UseBasicParsing
  Cek 'GET /admin tampil statistik' ($r.Content -match 'Total pesanan')
  $pid1 = [regex]::Match($r.Content, '/admin/pesanan/(\d+)').Groups[1].Value
  $r = Invoke-WebRequest "$b/admin/pesanan/$pid1" -Method Post -Body @{status='selesai'} -WebSession $a -UseBasicParsing
  Cek 'admin set selesai, poin diberikan' ($r.Content -match 'poin diberikan')

  $r = Invoke-WebRequest "$b/masuk" -Method Post -Body @{email=$email;sandi='uji12345'} -SessionVariable s2 -UseBasicParsing
  Cek 'login pelanggan berhasil' ($r.Content -match 'Riwayat pesanan')
  $r = Invoke-WebRequest "$b/profil" -WebSession $s2 -UseBasicParsing
  Cek 'poin dari pesanan masuk' ($r.Content -match '\+72')

  Write-Output ''
  Write-Output ('LULUS ' + $lulus + ' | GAGAL ' + $gagal)
  Write-Output ('memori node: ' + [math]::Round((Get-Process -Id $p.Id).WorkingSet64/1MB,1) + ' MB')
}
finally {
  Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
}
