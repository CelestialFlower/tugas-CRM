<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->string('business_name')->nullable();
            $t->string('phone', 20)->nullable();
            $t->text('address')->nullable();
            $t->enum('role', ['pelanggan','admin','owner'])->default('pelanggan');
            $t->enum('segment', ['pengepul','kedai_kopi','roastery_reseller','rumahan'])->default('rumahan');
            $t->enum('level_member', ['silver','gold','platinum'])->default('silver');
            $t->unsignedInteger('points')->default(0);
        });
        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('coffee_type');
            $t->string('origin');
            $t->text('specification');
            $t->unsignedInteger('price_per_kg');
            $t->unsignedInteger('stock_kg');
            $t->string('photo')->nullable();
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });
        Schema::create('orders', function (Blueprint $t) {
            $t->id();
            $t->string('order_number')->unique();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->text('shipping_address');
            $t->unsignedInteger('shipping_cost')->default(0);
            $t->unsignedInteger('discount')->default(0);
            $t->unsignedBigInteger('total');
            $t->enum('status', ['menunggu','disetujui','diproses','dikirim','selesai','batal'])->default('menunggu');
            $t->enum('payment_status', ['belum','dibayar'])->default('belum');
            $t->timestamps();
        });
        Schema::create('order_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained();
            $t->unsignedInteger('qty_kg');
            $t->unsignedInteger('price');
            $t->unsignedBigInteger('subtotal');
            $t->timestamps();
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('products');
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['business_name','phone','address','role','segment','level_member','points']));
    }
};
