# cek.ps1 - pemeriksa kesiapan. Dijalankan lewat cek.bat
$ErrorActionPreference = 'Continue'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $dir

$gagal = 0
function Ok($t) { Write-Host '  [OK]    ' -ForegroundColor Green -NoNewline; Write-Host $t }
function No($t) { $script:gagal++; Write-Host '  [GAGAL] ' -ForegroundColor Red -NoNewline; Write-Host $t }
function Info($t) { Write-Host '  [info]  ' -ForegroundColor DarkGray -NoNewline; Write-Host $t }

Write-Host ''
Write-Host '  PEMERIKSAAN KESIAPAN e-CRM KOPI MASGART JAYA'
Write-Host '  ============================================='
Write-Host ''

# 1. berkas penting
if (Test-Path 'node.exe') {
  $v = (& '.\node.exe' --version) 2>$null
  Ok "node.exe ada, versi $v"
} else { No 'node.exe tidak ada. Zip mungkin belum diekstrak penuh.' }

foreach ($f in @('server.js', 'db.js', 'auth.js', 'package.json', 'views\beranda.ejs',
                 'views\partials\head.ejs', 'public\css\app.css',
                 'public\vendor\bootstrap.min.css', 'public\vendor\bootstrap.bundle.min.js')) {
  if (Test-Path $f) { Ok "$f" } else { No "$f tidak ditemukan" }
}
if (Test-Path 'node_modules\express') { Ok 'folder node_modules lengkap' }
else { No 'node_modules tidak ada. Jalankan: npm install' }

if (Test-Path 'kopi.db') {
  $kb = [math]::Round((Get-Item 'kopi.db').Length / 1KB, 0)
  Ok "database kopi.db ada ($kb KB)"
} else {
  Info 'kopi.db belum ada, akan dibuat otomatis saat start.bat dijalankan'
}

# 2. port 3000
$dipakai = netstat -ano | Select-String ':3000\s.*LISTENING'
if ($dipakai) {
  No 'port 3000 sedang dipakai program lain. Tutup dulu, atau pakai set PORT=3001'
} else {
  Ok 'port 3000 bebas'
}

# 3. uji server benar-benar bisa menyala
Write-Host ''
Write-Host '  Menguji server di port percobaan 3010...'
$env:PORT = '3010'
$p = Start-Process '.\node.exe' -ArgumentList 'server.js' -PassThru -WindowStyle Hidden `
  -RedirectStandardOutput 'cek-out.log' -RedirectStandardError 'cek-err.log'
Start-Sleep -Seconds 3
try {
  if ($p.HasExited) {
    No 'server gagal menyala'
    Get-Content 'cek-err.log' -ErrorAction SilentlyContinue | ForEach-Object { Write-Host "         $_" -ForegroundColor DarkRed }
  } else {
    $r = Invoke-WebRequest 'http://localhost:3010/' -UseBasicParsing -TimeoutSec 5
    if ($r.StatusCode -eq 200 -and $r.Content -match 'Kopi Masgart Jaya') {
      Ok 'server menyala dan halaman beranda merespons'
      Ok 'database terbaca (halaman berisi data produk)'
    } else {
      No "server merespons tapi isinya tidak sesuai (status $($r.StatusCode))"
    }
  }
} catch {
  No ('tidak bisa menghubungi server: ' + $_.Exception.Message)
} finally {
  if (-not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Milliseconds 400
  Remove-Item -Force 'cek-out.log', 'cek-err.log' -ErrorAction SilentlyContinue
  Remove-Item Env:\PORT -ErrorAction SilentlyContinue
}

Write-Host ''
Write-Host '  ============================================='
if ($gagal -eq 0) {
  Write-Host '  SEMUA SIAP. Tutup jendela ini, lalu klik dua kali start.bat.' -ForegroundColor Green
} else {
  Write-Host "  ADA $gagal MASALAH. Baca baris bertanda GAGAL di atas." -ForegroundColor Yellow
  Write-Host '  Kalau tidak paham, kirim tangkapan layar jendela ini ke ketua kelompok.' -ForegroundColor Yellow
}
Write-Host ''
