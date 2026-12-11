<?php
namespace App\Http\Controllers;
use App\Models\{Product, Order};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ShopController extends Controller
{
    public function home() {
        return view('home', ['products' => Product::where('is_active', true)->take(3)->get()]);
    }
    public function index(Request $r) {
        $products = Product::where('is_active', true)
            ->when($r->q, fn ($x, $q) => $x->where('name', 'like', "%$q%"))->get();
        return view('products', compact('products'));
    }
    public function show(Product $product) {
        abort_unless($product->is_active, 404);
        return view('detail', compact('product'));
    }
    public function add(Request $r, Product $product) {
        $qty = $r->validate(['qty' => "required|integer|min:1|max:{$product->stock_kg}"])['qty'];
        $cart = session('cart', []);
        $cart[$product->id] = min($product->stock_kg, ($cart[$product->id] ?? 0) + $qty);
        session(['cart' => $cart]);
        return redirect('/keranjang')->with('ok', 'Produk masuk keranjang.');
    }
    public function cart() {
        $cart = session('cart', []);
        $items = Product::findMany(array_keys($cart))->each(fn ($p) => $p->qty = $cart[$p->id]);
        return view('cart', ['items' => $items, 'total' => $items->sum(fn ($p) => $p->qty * $p->price_per_kg)]);
    }
    public function remove($id) {
        session()->forget("cart.$id");
        return back();
    }
    public function checkout(Request $r) {
        $data = $r->validate(['shipping_address' => 'required|max:500']);
        $cart = session('cart', []);
        if (!$cart) return back();
        DB::transaction(function () use ($cart, $data, $r) {
            $order = $r->user()->orders()->create($data + [
                'order_number' => 'KMJ-'.now()->format('ymd').'-'.Str::upper(Str::random(5)), 'total' => 0]);
            $total = 0;
            foreach ($cart as $id => $qty) {
                $p = Product::lockForUpdate()->findOrFail($id);
                if (!$p->is_active || $p->stock_kg < $qty) {
                    throw ValidationException::withMessages(['stok' => "Stok {$p->name} tidak cukup."]);
                }
                $order->items()->create(['product_id' => $id, 'qty_kg' => $qty,
                    'price' => $p->price_per_kg, 'subtotal' => $qty * $p->price_per_kg]);
                $p->decrement('stock_kg', $qty);
                $total += $qty * $p->price_per_kg;
            }
            $order->update(['total' => $total]);
        });
        session()->forget('cart');
        return redirect('/profil')->with('ok', 'Pesanan dibuat, menunggu persetujuan.');
    }
}
