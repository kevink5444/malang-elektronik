<?php

namespace App\Services;

use App\Models\InventoryMovement;
use App\Models\Order;
use App\Models\Product;

/**
 * Mengembalikan stok pesanan. Pemanggil wajib menjalankannya di dalam
 * DB::transaction() dan sudah mengunci baris Order dengan lockForUpdate().
 */
class OrderStockRestorationService
{
    public function restore(
        Order $order,
        ?int $userId,
        string $reason
    ): bool {
        if (!$order->stock_deducted_at || $order->stock_restored_at) {
            return false;
        }

        $items = $order->items()
            ->orderBy('product_id')
            ->get();

        foreach ($items as $item) {
            if (!$item->product_id) {
                continue;
            }

            $product = Product::query()
                ->lockForUpdate()
                ->find($item->product_id);

            // Produk yang sudah dihapus tidak memiliki stok aktif untuk
            // dikembalikan. Snapshot pesanan tetap dipertahankan.
            if (!$product) {
                continue;
            }

            $quantity = (int) $item->quantity;
            $stockBefore = (int) $product->stock;
            $stockAfter = $stockBefore + $quantity;

            $product->stock = $stockAfter;
            $product->save();

            InventoryMovement::create([
                'product_id' => $product->id,
                'order_id' => $order->id,
                'user_id' => $userId,
                'type' => 'restoration',
                'quantity' => $quantity,
                'stock_before' => $stockBefore,
                'stock_after' => $stockAfter,
                'reason' => $reason,
            ]);
        }

        $order->stock_restored_at = now();

        return true;
    }
}
