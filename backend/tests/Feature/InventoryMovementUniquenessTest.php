<?php

namespace Tests\Feature;

use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class InventoryMovementUniquenessTest extends TestCase
{
    use RefreshDatabase;

    public function test_order_product_and_movement_type_cannot_be_recorded_twice(): void
    {
        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Kategori Uji',
            'slug' => 'kategori-uji',
            'description' => null,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $productId = DB::table('products')->insertGetId([
            'category_id' => $categoryId,
            'name' => 'Produk Uji',
            'slug' => 'produk-uji',
            'sku' => 'SKU-UJI-001',
            'description' => null,
            'price' => 100000,
            'compare_price' => null,
            'stock' => 8,
            'weight' => 1000,
            'is_active' => true,
            'is_featured' => false,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $orderId = DB::table('orders')->insertGetId([
            'user_id' => null,
            'order_number' => 'ME-TEST-UNIQUE-001',
            'customer_name' => 'Pelanggan Uji',
            'customer_email' => null,
            'customer_phone' => '080000000000',
            'shipping_recipient' => 'Pelanggan Uji',
            'shipping_phone' => '080000000000',
            'shipping_address' => 'Alamat pengujian',
            'shipping_city' => 'Batu',
            'shipping_province' => 'Jawa Timur',
            'subtotal' => 100000,
            'shipping_cost' => 0,
            'discount_amount' => 0,
            'total_amount' => 100000,
            'order_status' => 'pending',
            'payment_status' => 'unpaid',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $movement = [
            'product_id' => $productId,
            'order_id' => $orderId,
            'user_id' => null,
            'type' => 'reservation',
            'quantity' => 1,
            'stock_before' => 8,
            'stock_after' => 7,
            'reason' => 'Pengujian reservasi',
            'created_at' => now(),
            'updated_at' => now(),
        ];

        DB::table('inventory_movements')->insert($movement);

        $this->expectException(QueryException::class);

        // Baris kedua dengan order, produk, dan jenis pergerakan yang sama
        // harus ditolak oleh unique index database.
        DB::table('inventory_movements')->insert($movement);
    }

    public function test_manual_movements_without_an_order_can_be_recorded_more_than_once(): void
    {
        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Kategori Uji 2',
            'slug' => 'kategori-uji-2',
            'description' => null,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $productId = DB::table('products')->insertGetId([
            'category_id' => $categoryId,
            'name' => 'Produk Uji 2',
            'slug' => 'produk-uji-2',
            'sku' => 'SKU-UJI-002',
            'description' => null,
            'price' => 100000,
            'compare_price' => null,
            'stock' => 10,
            'weight' => 1000,
            'is_active' => true,
            'is_featured' => false,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        foreach ([1, 2] as $index) {
            DB::table('inventory_movements')->insert([
                'product_id' => $productId,
                'order_id' => null,
                'user_id' => null,
                'type' => 'adjustment_in',
                'quantity' => 1,
                'stock_before' => 10 + $index,
                'stock_after' => 11 + $index,
                'reason' => 'Penyesuaian manual pengujian',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $this->assertSame(
            2,
            DB::table('inventory_movements')
                ->where('product_id', $productId)
                ->whereNull('order_id')
                ->count()
        );
    }
}
