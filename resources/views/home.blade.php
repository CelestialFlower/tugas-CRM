@extends('layout')
@section('isi')
<div class="bg-kopi text-white rounded p-5 mb-4">
  <h1>Biji kopi untuk pengepul, kedai, roastery, dan rumahan</h1>
  <p>Cek harga dan stok, lalu pesan langsung dari website.</p>
  <a href="/produk" class="btn btn-light">Belanja Sekarang</a>
</div>
<div class="alert alert-warning"><b>Promo pelanggan baru:</b> daftar akun untuk mendapat info promo dan memantau pesanan.</div>
<h3>Tentang Kami</h3>
<p>Kopi Masgart Jaya adalah UMKM penyedia biji kopi.</p>
<h3 class="mb-3">Produk Unggulan</h3>
@include('cards')
@endsection
