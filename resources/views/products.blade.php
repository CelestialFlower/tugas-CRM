@extends('layout')
@section('isi')
<h2>Daftar Produk</h2>
<form class="input-group mb-3"><input name="q" value="{{ request('q') }}" class="form-control" placeholder="Cari kopi..."><button class="btn btn-kopi">Cari</button></form>
@include('cards')
@endsection
