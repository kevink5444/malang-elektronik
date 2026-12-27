<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\InventoryMovement;
use App\Models\Product;
use App\Services\OrderStockRestorationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CheckoutController extends Controller
{
    /**
     * Membuat pesanan dan langsung mereservasi stok.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_phone' => ['required', 'string', 'max:30'],

            'shipping_recipient' => ['required', 'string', 'max:150'],
            'shipping_phone' => ['required', 'string', 'max:30'],
            'shipping_address' => ['required', 'string', 'max:2000'],
            'shipping_village' => ['nullable', 'string', 'max:100'],
            'shipping_district' => ['nullable', 'string', 'max:100'],
            'shipping_city' => ['required', 'string', 'max:100'],
            'shipping_province' => ['required', 'string', 'max:100'],
            'shipping_postal_code' => ['nullable', 'string', 'max:10'],

            'customer_note' => ['nullable', 'string', 'max:2000'],

            'payment_method' => ['nullable', 'string', 'max:50'],

            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.product_id' => [
                'required',
                'integer',
                'distinct',
                'exists:products,id',
            ],
            'items.*.quantity' => [
                'required',
                'integer',
                'min:1',
                'max:99',
            ],
        ]);

        $user = $request->user();

        $order = DB::transaction(function () use ($validated, $user) {
            $requestedItems = collect($validated['items'])
                ->keyBy('product_id');

            $productIds = $requestedItems
                ->keys()
                ->map(fn ($id) => (int) $id)
                ->sort()
                ->values();

            // Kunci seluruh produk dengan urutan ID yang konsisten.
            $products = Product::query()
                ->whereIn('id', $productIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            if ($products->count() !== $productIds->count()) {
                throw ValidationException::withMessages([
                    'items' => 'Salah satu produk tidak ditemukan.',
                ]);
            }

            $subtotalCents = 0;
            $orderItems = [];
            $stockMovements = [];

            foreach ($requestedItems as $productId => $item) {
                $product = $products->get((int) $productId);
                $quantity = (int) $item['quantity'];

                if (!$product->is_active) {
                    throw ValidationException::withMessages([
                        'items' => "Produk {$product->name} sudah tidak tersedia.",
                    ]);
                }

                if ($product->stock < $quantity) {
                    throw ValidationException::withMessages([
                        'items' => "Stok produk {$product->name} tidak mencukupi. Stok tersedia: {$product->stock}.",
                    ]);
                }

                // Harga dibaca dari database, bukan dari frontend.
                $unitPriceCents = $this->decimalToCents(
                    (string) $product->price
                );

                $itemSubtotalCents = $unitPriceCents * $quantity;
                $subtotalCents += $itemSubtotalCents;

                $orderItems[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'sku' => $product->sku,
                    'unit_price' => $this->centsToDecimal($unitPriceCents),
                    'quantity' => $quantity,
                    'subtotal' => $this->centsToDecimal($itemSubtotalCents),
                    'weight' => $product->weight ?? 0,
                ];

                // Reservasi stok saat checkout berhasil.
                $stockBefore = (int) $product->stock;
                $product->decrement('stock', $quantity);
                $stockMovements[] = [
                    'product_id' => $product->id,
                    'quantity' => $quantity,
                    'stock_before' => $stockBefore,
                    'stock_after' => $stockBefore - $quantity,
                ];
            }

            // Ongkos kirim sementara Rp0.
            // Akan diintegrasikan dengan layanan kurir pada tahap berikutnya.
            $shippingCostCents = 0;
            $discountAmountCents = 0;

            $totalCents = $subtotalCents
                + $shippingCostCents
                - $discountAmountCents;

            $now = now();

            $order = Order::create([
                'user_id' => $user->id,

                'order_number' => 'ME-'
                    . $now->format('ymdHis')
                    . '-'
                    . Str::upper(Str::random(5)),

                'customer_name' => $user->name,
                'customer_email' => $user->email,
                'customer_phone' => $validated['customer_phone'],

                'shipping_recipient' => $validated['shipping_recipient'],
                'shipping_phone' => $validated['shipping_phone'],
                'shipping_address' => $validated['shipping_address'],
                'shipping_village' => $validated['shipping_village'] ?? null,
                'shipping_district' => $validated['shipping_district'] ?? null,
                'shipping_city' => $validated['shipping_city'],
                'shipping_province' => $validated['shipping_province'],
                'shipping_postal_code' => $validated['shipping_postal_code'] ?? null,

                'customer_note' => $validated['customer_note'] ?? null,

                'subtotal' => $this->centsToDecimal($subtotalCents),
                'shipping_cost' => $this->centsToDecimal($shippingCostCents),
                'discount_amount' => $this->centsToDecimal($discountAmountCents),
                'total_amount' => $this->centsToDecimal($totalCents),

                'order_status' => 'pending',
                'payment_status' => 'unpaid',
                'payment_method' => $validated['payment_method'] ?? null,

                // Menandai stok sudah direservasi.
                'stock_deducted_at' => $now,
                'stock_restored_at' => null,
            ]);

            foreach ($orderItems as $item) {
                $order->items()->create($item);
            }

            foreach ($stockMovements as $movement) {
                InventoryMovement::create([
                    ...$movement,
                    'order_id' => $order->id,
                    'user_id' => $user->id,
                    'type' => 'reservation',
                    'reason' => 'Reservasi stok otomatis saat checkout.',
                ]);
            }

            $order->statusHistories()->create([
                'changed_by' => $user->id,
                'from_status' => null,
                'to_status' => 'pending',
                'note' => 'Pesanan dibuat dan stok berhasil direservasi melalui checkout pelanggan.',
            ]);

            return $order;
        }, 3);

        $order->load('items');

        return response()->json([
            'success' => true,
            'message' => 'Pesanan berhasil dibuat dan stok berhasil direservasi.',
            'data' => [
                'order' => $order,
            ],
        ], 201);
    }

    /**
     * Daftar pesanan milik customer.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'order_status' => [
                'nullable',
                'in:pending,processing,shipped,completed,cancelled',
            ],
        ]);

        $orders = Order::query()
            ->where('user_id', $request->user()->id)
            ->withCount('items')
            ->when(
                $validated['order_status'] ?? null,
                fn ($query, $status) => $query->where('order_status', $status)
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
     * Detail pesanan milik customer.
     */
    public function show(Request $request, Order $order): JsonResponse
    {
        abort_unless(
            (int) $order->user_id === (int) $request->user()->id,
            404
        );

        $order->load('items', 'statusHistories');

        return response()->json([
            'success' => true,
            'message' => 'Detail pesanan berhasil diambil.',
            'data' => [
                'order' => $order,
            ],
        ]);
    }

    /**
     * Customer hanya dapat membatalkan pesanan pending.
     */
    public function cancel(Request $request, Order $order): JsonResponse
    {
        abort_unless(
            (int) $order->user_id === (int) $request->user()->id,
            404
        );

        DB::transaction(function () use ($request, $order) {
            $lockedOrder = Order::query()
                ->lockForUpdate()
                ->findOrFail($order->id);

            // Periksa kepemilikan kembali setelah memperoleh lock.
            abort_unless(
                (int) $lockedOrder->user_id === (int) $request->user()->id,
                404
            );

            if ($lockedOrder->order_status !== 'pending') {
                throw ValidationException::withMessages([
                    'order_status' => 'Pesanan tidak dapat dibatalkan pada status saat ini.',
                ]);
            }

            $this->restoreReservedStock($lockedOrder);

            $previousStatus = $lockedOrder->order_status;

            $lockedOrder->order_status = 'cancelled';
            $lockedOrder->cancelled_at = now();
            $lockedOrder->save();

            $lockedOrder->statusHistories()->create([
                'changed_by' => $request->user()->id,
                'from_status' => $previousStatus,
                'to_status' => 'cancelled',
                'note' => 'Pesanan dibatalkan oleh pelanggan. Stok dikembalikan.',
            ]);
        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Pesanan berhasil dibatalkan dan stok telah dikembalikan.',
        ]);
    }

    /**
     * Mengembalikan stok yang telah direservasi.
     * Dipanggil hanya di dalam transaksi database.
     */
    private function restoreReservedStock(Order $order): void
    {
        if (!$order->stock_deducted_at) {
            throw ValidationException::withMessages([
                'order_status' => 'Reservasi stok pesanan ini tidak ditemukan. Pesanan memerlukan pemeriksaan Admin.',
            ]);
        }

        if ($order->stock_restored_at) {
            throw ValidationException::withMessages([
                'order_status' => 'Stok pesanan ini sudah pernah dikembalikan.',
            ]);
        }

        app(OrderStockRestorationService::class)->restore(
            $order,
            request()->user()?->id,
            'Pengembalian stok otomatis karena pesanan dibatalkan pelanggan.'
        );
    }

    /**
     * Mengubah decimal database menjadi integer sen.
     * Contoh: 125000.50 menjadi 12500050.
     */
    private function decimalToCents(string $value): int
    {
        if (!preg_match('/^(\d+)(?:\.(\d{1,2}))?$/', $value, $matches)) {
            throw ValidationException::withMessages([
                'items' => 'Format harga produk tidak valid.',
            ]);
        }

        $whole = (int) $matches[1];
        $fraction = str_pad($matches[2] ?? '', 2, '0');

        return ($whole * 100) + (int) $fraction;
    }

    /**
     * Mengubah integer sen menjadi format decimal database.
     */
    private function centsToDecimal(int $cents): string
    {
        return intdiv($cents, 100)
            . '.'
            . str_pad((string) ($cents % 100), 2, '0', STR_PAD_LEFT);
    }
}
