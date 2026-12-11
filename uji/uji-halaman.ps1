$ErrorActionPreference = 'Stop'
Set-Location 'E:\Docs\Kuliah\2026 - Gasal\Customer Relationship Management (12D)\web-kopi-masgart'
$p = Start-Process '.\node.exe' -ArgumentList 'server.js' -PassThru -WindowStyle Hidden `
  -RedirectStandardOutput 's.log' -RedirectStandardError 'e.log'
Start-Sleep -Seconds 3
$b = 'http://localhost:3000'
$script:bad = 0
$script:res = $null

function Sapu($url, $ses, $nama) {
  try {
    $script:res = if ($ses) {
      Invoke-WebRequest $url -WebSession $ses -UseBasicParsing
    } else {
      Invoke-WebRequest $url -UseBasicParsing
    }
    $err = $script:res.Content -match 'ReferenceError|TypeError|Cannot read|is not defined|SyntaxError'
    if ($err) { $script:bad++ }
    Write-Host ('  ' + $(if ($err) { 'ERROR TEMPLATE' } else { 'OK' }).PadRight(16) + $nama)
  } catch {
    $script:res = $null
    $script:bad++
    Write-Host ('  ' + 'HTTP GAGAL'.PadRight(16) + $nama)
  }
}

try {
  Write-Host 'TAMU (belum login)'
  $t = $null
  Sapu "$b/" $null 'beranda'
  Sapu "$b/produk" $t 'produk'
  Sapu "$b/produk/2" $t 'detail'
  Sapu "$b/keranjang" $t 'keranjang kosong'
  Sapu "$b/masuk" $t 'masuk'
  Sapu "$b/daftar" $t 'daftar'
  Sapu "$b/testimoni" $t 'testimoni publik'

  Write-Host ''
  Write-Host 'PELANGGAN (kedai@masgart.test)'
  $c = $null
  $null = Invoke-WebRequest "$b/masuk" -UseBasicParsing -SessionVariable c
  $null = Invoke-WebRequest "$b/masuk" -Method Post -Body @{email='kedai@masgart.test';sandi='kedai123'} -WebSession $c -UseBasicParsing
  Sapu "$b/profil" $c 'profil'
  Sapu "$b/sampel" $c 'sampel'
  Sapu "$b/pengaduan" $c 'pengaduan'
  Sapu "$b/testimoni" $c 'testimoni login'

  $kode = 0
  try { $x = Invoke-WebRequest "$b/admin" -WebSession $c -UseBasicParsing; $kode = $x.StatusCode }
  catch { $kode = [int]$_.Exception.Response.StatusCode }
  if ($kode -eq 403) { Write-Host ('  ' + 'OK'.PadRight(16) + 'admin ditolak untuk pelanggan (403)') }
  else { $script:bad++; Write-Host ('  ' + 'SALAH'.PadRight(16) + 'pelanggan bisa masuk admin, kode ' + $kode) }

  Write-Host ''
  Write-Host 'ADMIN (admin@masgart.test)'
  $a = $null
  $null = Invoke-WebRequest "$b/masuk" -UseBasicParsing -SessionVariable a
  $null = Invoke-WebRequest "$b/masuk" -Method Post -Body @{email='admin@masgart.test';sandi='admin123'} -WebSession $a -UseBasicParsing
  Sapu "$b/admin" $a 'admin'
  Sapu "$b/profil" $a 'profil admin'

  Write-Host ''
  Write-Host ('halaman bermasalah: ' + $script:bad)
}
finally {
  Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  Start-Sleep -Milliseconds 400
  Remove-Item -Force 's.log','e.log' -ErrorAction SilentlyContinue
}
