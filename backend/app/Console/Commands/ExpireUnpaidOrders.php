<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Services\OrderStockRestorationService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ExpireUnpaidOrders extends Command
{
    private const RESERVATION_MINUTES = 60;

    protected $signature = 'orders:expire-unpaid';

    protected $description = 'Membatalkan pesanan belum dibayar setelah masa reservasi 1 jam dan mengembalikan stok.';

    public function handle(OrderStockRestorationService $stockRestoration): int
    {
        $expiredBefore = now()->subMinutes(self::RESERVATION_MINUTES);
        $expiredCount = 0;

        Order::query()
            ->where('order_status', 'pending')
            ->where('payment_status', 'unpaid')
            ->whereNotNull('stock_deducted_at')
            ->whereNull('stock_restored_at')
            ->where('stock_deducted_at', '<=', $expiredBefore)
            ->select('id')
            ->orderBy('id')
            ->chunkById(100, function ($orders) use ($stockRestoration, &$expiredCount) {
                foreach ($orders as $candidate) {
                    $wasExpired = DB::transaction(function () use ($candidate, $stockRestoration) {
                        // Kunci Order lebih dahulu. Proses pembayaran dan
                        // pembatalan manual juga mengunci baris Order.
                        $order = Order::query()
                            ->lockForUpdate()
                            ->find($candidate->id);

                        if (!$order
                            || $order->order_status !== 'pending'
                            || $order->payment_status !== 'unpaid'
                            || !$order->stock_deducted_at
                            || $order->stock_restored_at
                            || $order->stock_deducted_at->gt(now()->subMinutes(self::RESERVATION_MINUTES))) {
                            return false;
                        }

                        $restored = $stockRestoration->restore(
                            $order,
                            null,
                            'Pengembalian stok otomatis karena pesanan tidak dibayar dalam 1 jam.'
                        );

                        if (!$restored) {
                            return false;
                        }

                        $previousStatus = $order->order_status;
                        $order->order_status = 'cancelled';
                        $order->cancelled_at = now();
                        $order->save();

                        $order->statusHistories()->create([
                            'changed_by' => null,
                            'from_status' => $previousStatus,
                            'to_status' => 'cancelled',
                            'note' => 'Pesanan dibatalkan otomatis karena pembayaran tidak diterima dalam 1 jam. Stok dikembalikan.',
                        ]);

                        return true;
                    }, 3);

                    if ($wasExpired) {
                        $expiredCount++;
                    }
                }
            });

        $this->info("{$expiredCount} pesanan kedaluwarsa diproses.");

        return self::SUCCESS;
    }
}
