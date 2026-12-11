@extends('layout')
@section('isi')
<div class="row g-4">
  <div class="col-md-5"><img src="{{ asset('img/'.($product->photo ?? 'kopi.jpg')) }}" class="img-fluid rounded" alt="{{ $product->name }}"></div>
  <div class="col-md-7">
    <h2>{{ $product->name }}</h2>
    <p>Jenis: {{ $product->coffee_type }}<br>Asal: {{ $product->origin }}<br>Stok: {{ $product->stock_kg }} kg</p>
    <p>{{ $product->specification }}</p>
    <h4>Rp{{ number_format($product->price_per_kg,0,',','.') }}/kg</h4>
    @if($product->stock_kg > 0)
    <form method="post" action="/keranjang/{{ $product->id }}" class="d-flex gap-2">@csrf
      <input type="number" name="qty" value="1" min="1" max="{{ $product->stock_kg }}" class="form-control w-25">
      <button class="btn btn-kopi">+ Keranjang</button>
    </form>
    @else <span class="badge bg-danger">Stok habis</span> @endif
  </div>
</div>
@endsection
