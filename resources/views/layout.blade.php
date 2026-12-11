<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kopi Masgart Jaya</title>
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
<style>body{background:#faf6f1}.bg-kopi{background:#4b2e1e}.btn-kopi{background:#6f4e37;color:#fff}.btn-kopi:hover{background:#4b2e1e;color:#fff}</style>
</head>
<body>
<nav class="navbar navbar-dark bg-kopi"><div class="container">
  <a class="navbar-brand" href="/">☕ Kopi Masgart Jaya</a>
  <div class="d-flex flex-wrap gap-3 align-items-center">
    <a class="link-light" href="/produk">Produk</a>
    <a class="link-light" href="/keranjang">Keranjang ({{ count(session('cart', [])) }})</a>
    @auth
      <a class="link-light" href="/profil">Profil</a>
      <form method="post" action="/logout">@csrf<button class="btn btn-sm btn-outline-light">Logout</button></form>
    @else
      <a class="link-light" href="/login">Login</a><a class="link-light" href="/register">Daftar</a>
    @endauth
  </div>
</div></nav>
<main class="container py-4">
  @if(session('ok'))<div class="alert alert-success">{{ session('ok') }}</div>@endif
  @if($errors->any())<div class="alert alert-danger">{{ $errors->first() }}</div>@endif
  @yield('isi')
</main>
</body>
</html>
