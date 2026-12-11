<div class="row g-3">
@forelse($products as $p)
  <div class="col-md-4"><div class="card h-100">
    <img src="{{ asset('img/'.($p->photo ?? 'kopi.jpg')) }}" class="card-img-top" style="height:200px;object-fit:cover" alt="{{ $p->name }}">
    <div class="card-body">
      <h5>{{ $p->name }}</h5>
      <p class="mb-2">Rp{{ number_format($p->price_per_kg,0,',','.') }}/kg · Stok {{ $p->stock_kg }} kg</p>
      <a href="/produk/{{ $p->id }}" class="btn btn-kopi">Lihat Detail</a>
    </div>
  </div></div>
@empty
  <p>Produk tidak ditemukan.</p>
@endforelse
</div>
