<?php
namespace Database\Seeders;
use App\Models\Product;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // DATA CONTOH: ganti dengan produk, harga, dan stok asli
        foreach ([
            ['Robusta Temanggung','Robusta','Temanggung',70000,100],
            ['Arabika Gayo','Arabika','Aceh Gayo',140000,50],
            ['Arabika Kintamani','Arabika','Bali',150000,40],
        ] as [$n,$t,$o,$h,$s]) {
            Product::firstOrCreate(['name' => $n], ['coffee_type' => $t, 'origin' => $o,
                'specification' => 'Green bean, kualitas pilihan.', 'price_per_kg' => $h, 'stock_kg' => $s]);
        }
    }
}
