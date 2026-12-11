<?php
use App\Http\Controllers\{ShopController as S, AccountController as A};
use Illuminate\Support\Facades\Route;

Route::get('/', [S::class, 'home']);
Route::get('/produk', [S::class, 'index']);
Route::get('/produk/{product}', [S::class, 'show']);
Route::post('/keranjang/{product}', [S::class, 'add']);
Route::get('/keranjang', [S::class, 'cart']);
Route::delete('/keranjang/{id}', [S::class, 'remove']);

Route::middleware('guest')->group(function () {
    Route::view('/register', 'auth.register');
    Route::post('/register', [A::class, 'register']);
    Route::view('/login', 'auth.login')->name('login');
    Route::post('/login', [A::class, 'login'])->middleware('throttle:5,1');
});
Route::middleware('auth')->group(function () {
    Route::post('/checkout', [S::class, 'checkout']);
    Route::get('/profil', [A::class, 'profile']);
    Route::put('/profil', [A::class, 'update']);
    Route::post('/logout', [A::class, 'logout']);
});
