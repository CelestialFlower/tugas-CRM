@extends('layout')
@section('isi')
<div class="row g-4">
  <div class="col-md-4">
    <h4>Data Akun</h4>
    <p>{{ $user->email }}<br>Member: <b>{{ ucfirst($user->level_member ?? 'silver') }}</b> · Poin: {{ $user->points ?? 0 }}</p>
    <form method="post" action="/profil">@csrf @method('PUT')
      @include('fields')
      <button class="btn btn-kopi">Simpan</button>
    </form>
  </div>
  <div class="col-md-8">
    <h4>Riwayat Transaksi</h4>
    @forelse($orders as $o)
      <div class="card mb-3"><div class="card-body">
        <b>{{ $o->order_number }}</b> <span class="badge bg-secondary">{{ $o->status }}</span>
        <div class="text-muted">{{ $o->created_at->format('d/m/Y H:i') }} · Pembayaran: {{ $o->payment_status }}</div>
        <ul>@foreach($o->items as $i)<li>{{ $i->product->name }} × {{ $i->qty_kg }} kg</li>@endforeach</ul>
        <b>Total: Rp{{ number_format($o->total,0,',','.') }}</b>
      </div></div>
    @empty <p>Belum ada pesanan.</p> @endforelse
  </div>
</div>
@endsection
