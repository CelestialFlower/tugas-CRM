@extends('layout')
@section('isi')
<form method="post" action="/register" class="col-md-6 mx-auto">@csrf
  <h2>Daftar</h2>
  @include('fields')
  <label>Email</label><input type="email" name="email" value="{{ old('email') }}" class="form-control mb-2" required>
  <label>Password (min. 8)</label><input type="password" name="password" class="form-control mb-2" required>
  <label>Ulangi password</label><input type="password" name="password_confirmation" class="form-control mb-3" required>
  <button class="btn btn-kopi w-100">Daftar</button>
</form>
@endsection
