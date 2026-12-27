<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ExpireUnpaidOrdersTest extends TestCase
{
    use RefreshDatabase;

    public function test_unpaid_order_older_than_one_hour_is_cancelled_and_stock_is_restored_once(): void
    {
        [$orderId, $productId] = $this->createReservedOrder(now()->subMinutes(61));

        Artisan::call('orders:expire-unpaid');

        $this->assertDatabaseHas('orders', [
            'id' => $orderId,
            'order_status' => 'cancelled',
        ]);
        $this->assertSame(10, (int) DB::table('products')->where('id', $productId)->value('stock'));
        $this->assertDatabaseHas('inventory_movements', [
            'order_id' => $orderId,
            'product_id' => $productId,
            'type' => 'restoration',
            'quantity' => 2,
            'stock_before' => 8,
            'stock_after' => 10,
        ]);

        Artisan::call('orders:expire-unpaid');

        $this->assertSame(1, DB::table('inventory_movements')
            ->where('order_id', $orderId)
            ->where('type', 'restoration')
            ->count());
        $this->assertSame(10, (int) DB::table('products')->where('id', $productId)->value('stock'));
    }

    public function test_unpaid_order_within_one_hour_is_not_cancelled(): void
    {
        [$orderId, $productId] = $this->createReservedOrder(now()->subMinutes(59));

        Artisan::call('orders:expire-unpaid');

        $this->assertDatabaseHas('orders', [
            'id' => $orderId,
            'order_status' => 'pending',
            'payment_status' => 'unpaid',
        ]);
        $this->assertSame(8, (int) DB::table('products')->where('id', $productId)->value('stock'));
        $this->assertDatabaseMissing('inventory_movements', [
            'order_id' => $orderId,
            'type' => 'restoration',
        ]);
    }

    public function test_paid_order_is_not_expired_even_after_one_hour(): void
    {
        [$orderId, $productId] = $this->createReservedOrder(now()->subMinutes(120), 'paid');

        Artisan::call('orders:expire-unpaid');

        $this->assertDatabaseHas('orders', [
            'id' => $orderId,
            'order_status' => 'pending',
            'payment_status' => 'paid',
        ]);
        $this->assertSame(8, (int) DB::table('products')->where('id', $productId)->value('stock'));
        $this->assertDatabaseMissing('inventory_movements', [
            'order_id' => $orderId,
            'type' => 'restoration',
        ]);
    }

    private function createReservedOrder($reservedAt, string $paymentStatus = 'unpaid'): array
    {
        $now = now();
        $suffix = strtolower(bin2hex(random_bytes(4)));

        $roleId = DB::table('roles')->insertGetId([
            'name' => 'Customer '.$suffix,
            'slug' => 'customer-'.$suffix,
            'description' => 'Role pengujian',
            'is_system' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $userId = DB::table('users')->insertGetId([
            'role_id' => $roleId,
            'name' => 'Pelanggan Pengujian',
            'email' => 'customer.expiry.'.$suffix.'@example.com',
            'password' => Hash::make('password'),
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Kategori Expiry '.$suffix,
            'slug' => 'kategori-expiry-'.$suffix,
            'description' => null,
            'is_active' => true,
            'sort_order' => 0,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $productId = DB::table('products')->insertGetId([
            'category_id' => $categoryId,
            'name' => 'Produk Expiry '.$suffix,
            'slug' => 'produk-expiry-'.$suffix,
            'sku' => 'SKU-EXPIRY-'.$suffix,
            'description' => null,
            'price' => 100000,
            'compare_price' => null,
            'stock' => 8,
            'weight' => 1000,
            'is_active' => true,
            'is_featured' => false,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $orderId = DB::table('orders')->insertGetId([
            'user_id' => $userId,
            'order_number' => 'ME-EXPIRY-'.$suffix,
            'customer_name' => 'Pelanggan Pengujian',
            'customer_email' => 'customer.expiry.'.$suffix.'@example.com',
            'customer_phone' => '081234567890',
            'shipping_recipient' => 'Pelanggan Pengujian',
            'shipping_phone' => '081234567890',
            'shipping_address' => 'Alamat pengujian reservasi',
            'shipping_city' => 'Batu',
            'shipping_province' => 'Jawa Timur',
            'subtotal' => 200000,
            'shipping_cost' => 0,
            'discount_amount' => 0,
            'total_amount' => 200000,
            'order_status' => 'pending',
            'payment_status' => $paymentStatus,
            'stock_deducted_at' => $reservedAt,
            'stock_restored_at' => null,
            'created_at' => $reservedAt,
            'updated_at' => $reservedAt,
        ]);

        DB::table('order_items')->insert([
            'order_id' => $orderId,
            'product_id' => $productId,
            'product_name' => 'Produk Expiry '.$suffix,
            'sku' => 'SKU-EXPIRY-'.$suffix,
            'unit_price' => 100000,
            'quantity' => 2,
            'subtotal' => 200000,
            'weight' => 1000,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('inventory_movements')->insert([
            'product_id' => $productId,
            'order_id' => $orderId,
            'user_id' => $userId,
            'type' => 'reservation',
            'quantity' => 2,
            'stock_before' => 10,
            'stock_after' => 8,
            'reason' => 'Reservasi stok untuk pengujian kedaluwarsa.',
            'created_at' => $reservedAt,
            'updated_at' => $reservedAt,
        ]);

        return [$orderId, $productId];
    }
}
