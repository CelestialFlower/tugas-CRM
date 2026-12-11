@extends('layout')
@section('isi')
<form method="post" action="/login" class="col-md-4 mx-auto">@csrf
  <h2>Login</h2>
  <input type="email" name="email" value="{{ old('email') }}" placeholder="Email" class="form-control mb-2" required>
  <input type="password" name="password" placeholder="Password" class="form-control mb-3" required>
  <button class="btn btn-kopi w-100">Masuk</button>
</form>
@endsection
