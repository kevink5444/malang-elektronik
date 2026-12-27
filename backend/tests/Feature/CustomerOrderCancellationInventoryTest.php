<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CustomerOrderCancellationInventoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_cancelling_an_order_twice_restores_stock_only_once(): void
    {
        [$userId, $productId, $orderId] = $this->createReservedOrder();

        $user = \App\Models\User::query()->findOrFail($userId);

        $firstResponse = $this->actingAs($user, 'sanctum')
            ->postJson("/api/customer/orders/{$orderId}/cancel");

        $firstResponse->assertOk();

        $this->assertSame(
            10,
            (int) DB::table('products')->where('id', $productId)->value('stock')
        );

        $this->assertDatabaseHas('orders', [
            'id' => $orderId,
            'order_status' => 'cancelled',
        ]);

        $this->assertDatabaseHas('inventory_movements', [
            'order_id' => $orderId,
            'product_id' => $productId,
            'type' => 'restoration',
            'quantity' => 2,
            'stock_before' => 8,
            'stock_after' => 10,
        ]);

        $restorationCountAfterFirstRequest = DB::table('inventory_movements')
            ->where('order_id', $orderId)
            ->where('product_id', $productId)
            ->where('type', 'restoration')
            ->count();

        $secondResponse = $this->postJson("/api/customer/orders/{$orderId}/cancel");

        $secondResponse->assertUnprocessable();

        $this->assertSame(
            10,
            (int) DB::table('products')->where('id', $productId)->value('stock')
        );

        $this->assertSame(
            $restorationCountAfterFirstRequest,
            DB::table('inventory_movements')
                ->where('order_id', $orderId)
                ->where('product_id', $productId)
                ->where('type', 'restoration')
                ->count()
        );

        $this->assertNotNull(
            DB::table('orders')->where('id', $orderId)->value('stock_restored_at')
        );
    }

    /**
     * Buat pesanan pending dengan stok sudah direservasi:
     * stok awal 10, setelah reservasi 8, item pesanan 2 unit.
     */
    private function createReservedOrder(): array
    {
        $now = now();

        $roleId = DB::table('roles')->insertGetId([
            'name' => 'Customer',
            'slug' => 'customer',
            'description' => 'Role pengujian',
            'is_system' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $userId = DB::table('users')->insertGetId([
            'role_id' => $roleId,
            'name' => 'Pelanggan Pengujian',
            'email' => 'customer.inventory.test@example.com',
            'password' => Hash::make('password'),
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Kategori Inventaris Test',
            'slug' => 'kategori-inventaris-test',
            'description' => null,
            'is_active' => true,
            'sort_order' => 0,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $productId = DB::table('products')->insertGetId([
            'category_id' => $categoryId,
            'name' => 'Produk Inventaris Test',
            'slug' => 'produk-inventaris-test',
            'sku' => 'SKU-INVENTORY-TEST',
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
            'order_number' => 'ME-TEST-CANCEL-'.uniqid(),
            'customer_name' => 'Pelanggan Pengujian',
            'customer_email' => 'customer.inventory.test@example.com',
            'customer_phone' => '081234567890',
            'shipping_recipient' => 'Pelanggan Pengujian',
            'shipping_phone' => '081234567890',
            'shipping_address' => 'Alamat pengujian inventaris',
            'shipping_city' => 'Batu',
            'shipping_province' => 'Jawa Timur',
            'subtotal' => 200000,
            'shipping_cost' => 0,
            'discount_amount' => 0,
            'total_amount' => 200000,
            'order_status' => 'pending',
            'payment_status' => 'unpaid',
            'stock_deducted_at' => $now,
            'stock_restored_at' => null,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('order_items')->insert([
            'order_id' => $orderId,
            'product_id' => $productId,
            'product_name' => 'Produk Inventaris Test',
            'sku' => 'SKU-INVENTORY-TEST',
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
            'reason' => 'Reservasi stok untuk pengujian.',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        return [$userId, $productId, $orderId];
    }
}
