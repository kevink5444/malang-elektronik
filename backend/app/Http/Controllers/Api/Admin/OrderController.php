<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    /**
     * Daftar pesanan.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:200'],
            'order_status' => [
                'nullable',
                'in:pending,processing,shipped,completed,cancelled',
            ],
            'payment_status' => [
                'nullable',
                'in:unpaid,paid,refunded',
            ],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $orders = Order::query()
            ->with('user:id,name,email')
            ->withCount('items')
            ->when(
                $validated['search'] ?? null,
                function ($query, $search) {
                    $query->where(function ($builder) use ($search) {
                        $builder
                            ->where('order_number', 'like', "%{$search}%")
                            ->orWhere('customer_name', 'like', "%{$search}%")
                            ->orWhere('customer_phone', 'like', "%{$search}%");
                    });
                }
            )
            ->when(
                $validated['order_status'] ?? null,
                fn ($query, $status) => $query->where('order_status', $status)
            )
            ->when(
                $validated['payment_status'] ?? null,
                fn ($query, $status) => $query->where('payment_status', $status)
            )
            ->latest()
            ->paginate($validated['per_page'] ?? 10);

        return response()->json([
            'success' => true,
            'message' => 'Daftar pesanan berhasil diambil.',
            'data' => [
                'orders' => $orders->items(),
                'pagination' => [
                    'current_page' => $orders->currentPage(),
                    'last_page' => $orders->lastPage(),
                    'per_page' => $orders->perPage(),
                    'total' => $orders->total(),
                ],
            ],
        ]);
    }

    /**
     * Detail pesanan.
     */
    public function show(Order $order): JsonResponse
    {
        $order->load([
            'user:id,name,email',
            'items.product:id,name,sku',
            'statusHistories.changedBy:id,name',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Detail pesanan berhasil diambil.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    /**
     * Memperbarui status pesanan, pembayaran, dan pengiriman.
     */
    public function update(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'order_status' => [
                'sometimes',
                'required',
                'in:pending,processing,shipped,completed,cancelled',
            ],
            'payment_status' => [
                'sometimes',
                'required',
                'in:unpaid,paid,refunded',
            ],
            'payment_method' => [
                'sometimes',
                'nullable',
                'string',
                'max:50',
            ],
            'payment_reference' => [
                'sometimes',
                'nullable',
                'string',
                'max:150',
            ],
            'shipping_courier' => [
                'sometimes',
                'nullable',
                'string',
                'max:100',
            ],
            'shipping_service' => [
                'sometimes',
                'nullable',
                'string',
                'max:100',
            ],
            'tracking_number' => [
                'sometimes',
                'nullable',
                'string',
                'max:100',
            ],
            'admin_note' => [
                'sometimes',
                'nullable',
                'string',
                'max:2000',
            ],
            'status_note' => [
                'sometimes',
                'nullable',
                'string',
                'max:2000',
            ],
        ]);

        DB::transaction(function () use ($request, $order, $validated) {
            // Kunci pesanan untuk mencegah perubahan bersamaan.
            $lockedOrder = Order::query()
                ->lockForUpdate()
                ->findOrFail($order->id);

            $previousStatus = $lockedOrder->order_status;
            $newStatus = $validated['order_status'] ?? $previousStatus;

            if ($newStatus !== $previousStatus) {
                $allowedTransitions = [
                    'pending' => ['processing', 'cancelled'],
                    'processing' => ['shipped', 'cancelled'],
                    'shipped' => ['completed'],
                    'completed' => [],
                    'cancelled' => [],
                ];

                if (!in_array(
                    $newStatus,
                    $allowedTransitions[$previousStatus] ?? [],
                    true
                )) {
                    throw ValidationException::withMessages([
                        'order_status' => 'Perubahan status pesanan tidak diperbolehkan.',
                    ]);
                }

                if ($newStatus === 'processing') {
                    $this->ensureStockReserved($lockedOrder);

                    $lockedOrder->processed_at = now();
                }

                if ($newStatus === 'shipped') {
                    $trackingNumber = $validated['tracking_number']
                        ?? $lockedOrder->tracking_number;

                    if (!$trackingNumber) {
                        throw ValidationException::withMessages([
                            'tracking_number' => 'Nomor resi wajib diisi sebelum pesanan dikirim.',
                        ]);
                    }

                    $lockedOrder->shipped_at = now();
                }

                if ($newStatus === 'completed') {
                    $lockedOrder->completed_at = now();
                }

                if ($newStatus === 'cancelled') {
                    $this->restoreReservedStock($lockedOrder);

                    $lockedOrder->cancelled_at = now();
                }

                $lockedOrder->order_status = $newStatus;

                $lockedOrder->statusHistories()->create([
                    'changed_by' => $request->user()->id,
                    'from_status' => $previousStatus,
                    'to_status' => $newStatus,
                    'note' => $validated['status_note'] ?? null,
                ]);
            }

            if (array_key_exists('payment_status', $validated)) {
                $this->updatePaymentStatus(
                    $lockedOrder,
                    $validated['payment_status'],
                    $newStatus
                );
            }

            foreach ([
                'payment_method',
                'payment_reference',
                'shipping_courier',
                'shipping_service',
                'tracking_number',
                'admin_note',
            ] as $field) {
                if (array_key_exists($field, $validated)) {
                    $lockedOrder->{$field} = $validated[$field];
                }
            }

            $lockedOrder->save();
        }, 3);

        $updatedOrder = Order::query()
            ->with([
                'user:id,name,email',
                'items.product:id,name,sku',
                'statusHistories.changedBy:id,name',
            ])
            ->findOrFail($order->id);

        return response()->json([
            'success' => true,
            'message' => 'Pesanan berhasil diperbarui.',
            'data' => [
                'order' => $updatedOrder,
            ],
        ]);
    }

    /**
     * Memastikan stok sudah direservasi saat checkout.
     * Tidak melakukan pengurangan stok lagi.
     */
    private function ensureStockReserved(Order $order): void
    {
        if (!$order->stock_deducted_at) {
            throw ValidationException::withMessages([
                'order_status' => 'Reservasi stok belum tercatat. Pesanan lama ini memerlukan pemeriksaan stok oleh Admin.',
            ]);
        }

        if ($order->stock_restored_at) {
            throw ValidationException::withMessages([
                'order_status' => 'Stok pesanan sudah dikembalikan dan tidak dapat diproses.',
            ]);
        }
    }

    /**
     * Mengembalikan stok saat pesanan dibatalkan.
     * Hanya berjalan satu kali.
     */
    private function restoreReservedStock(Order $order): void
    {
        // Pesanan lama yang belum pernah mereservasi stok.
        if (!$order->stock_deducted_at) {
            return;
        }

        if ($order->stock_restored_at) {
            throw ValidationException::withMessages([
                'order_status' => 'Stok pesanan ini sudah pernah dikembalikan.',
            ]);
        }

        $items = $order->items()
            ->orderBy('product_id')
            ->get();

        foreach ($items as $item) {
            // Produk yang sudah dihapus tidak memiliki stok aktif
            // untuk dikembalikan.
            if (!$item->product_id) {
                continue;
            }

            $product = Product::query()
                ->lockForUpdate()
                ->find($item->product_id);

            if ($product) {
                $product->increment('stock', $item->quantity);
            }
        }

        $order->stock_restored_at = now();
    }

    /**
     * Validasi transisi status pembayaran.
     */
    private function updatePaymentStatus(
        Order $order,
        string $newPaymentStatus,
        string $newOrderStatus
    ): void {
        $currentPaymentStatus = $order->payment_status;

        // Tidak ada perubahan.
        if ($newPaymentStatus === $currentPaymentStatus) {
            return;
        }

        // Status refunded bersifat final.
        if ($currentPaymentStatus === 'refunded') {
            throw ValidationException::withMessages([
                'payment_status' => 'Pembayaran yang sudah direfund tidak dapat diubah kembali.',
            ]);
        }

        // Pembayaran hanya dapat dilakukan satu kali.
        if (
            $currentPaymentStatus === 'unpaid'
            && $newPaymentStatus === 'paid'
        ) {
            if ($newOrderStatus === 'cancelled') {
                throw ValidationException::withMessages([
                    'payment_status' => 'Pesanan yang sudah dibatalkan tidak dapat ditandai sebagai sudah dibayar.',
                ]);
            }

            $order->payment_status = 'paid';

            if (!$order->paid_at) {
                $order->paid_at = now();
            }

            return;
        }

        // Refund hanya dapat dilakukan jika sudah dibayar
        // dan pesanan telah dibatalkan.
        if (
            $currentPaymentStatus === 'paid'
            && $newPaymentStatus === 'refunded'
        ) {
            if ($newOrderStatus !== 'cancelled') {
                throw ValidationException::withMessages([
                    'payment_status' => 'Refund hanya dapat dicatat setelah pesanan dibatalkan.',
                ]);
            }

            $order->payment_status = 'refunded';

            return;
        }

        throw ValidationException::withMessages([
            'payment_status' => 'Perubahan status pembayaran tidak diperbolehkan.',
        ]);
    }
}
