@extends('layout')
@section('isi')
<h2>Keranjang</h2>
@if($items->isEmpty())
  <p>Keranjang kosong. <a href="/produk">Lihat produk</a></p>
@else
<div class="table-responsive"><table class="table">
  <tr><th>Produk</th><th>Qty</th><th>Subtotal</th><th></th></tr>
  @foreach($items as $p)
  <tr><td>{{ $p->name }}</td><td>{{ $p->qty }} kg</td><td>Rp{{ number_format($p->qty * $p->price_per_kg,0,',','.') }}</td>
    <td><form method="post" action="/keranjang/{{ $p->id }}">@csrf @method('DELETE')<button class="btn btn-sm btn-outline-danger">Hapus</button></form></td></tr>
  @endforeach
</table></div>
<h4>Total: Rp{{ number_format($total,0,',','.') }}</h4>
<p class="text-muted">Belum termasuk ongkos kirim.</p>
@auth
<form method="post" action="/checkout">@csrf
  <textarea name="shipping_address" class="form-control mb-2" required>{{ auth()->user()->address }}</textarea>
  <button class="btn btn-kopi">Buat Pesanan</button>
</form>
@else <a href="/login" class="btn btn-kopi">Login untuk memesan</a> @endauth
@endif
@endsection
