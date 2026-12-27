<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\InventoryMovement;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventoryController extends Controller
{
    private const LOW_STOCK_THRESHOLD = 5;

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:200'],
            'stock_filter' => ['nullable', 'in:all,low,out'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $query = Product::query()
            ->with(['category:id,name', 'primaryImage'])
            ->when($validated['search'] ?? null, function ($builder, $search) {
                $builder->where(function ($nested) use ($search) {
                    $nested->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%");
                });
            })
            ->when(($validated['stock_filter'] ?? 'all') === 'low', function ($builder) {
                $builder->where('stock', '>', 0)
                    ->where('stock', '<=', self::LOW_STOCK_THRESHOLD);
            })
            ->when(($validated['stock_filter'] ?? 'all') === 'out', fn ($builder) => $builder->where('stock', 0))
            ->orderBy('stock')
            ->orderBy('name');

        $products = $query->paginate($validated['per_page'] ?? 10);

        $movements = InventoryMovement::query()
            ->with([
                'product:id,name,sku',
                'order:id,order_number',
                'user:id,name',
            ])
            ->latest()
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Data inventaris berhasil diambil.',
            'data' => [
                'summary' => [
                    'total_products' => Product::query()->count(),
                    'total_units' => (int) Product::query()->sum('stock'),
                    'low_stock_products' => Product::query()
                        ->where('stock', '>', 0)
                        ->where('stock', '<=', self::LOW_STOCK_THRESHOLD)
                        ->count(),
                    'out_of_stock_products' => Product::query()->where('stock', 0)->count(),
                    'low_stock_threshold' => self::LOW_STOCK_THRESHOLD,
                ],
                'products' => $products->getCollection()->map(fn (Product $product) => [
                    'id' => $product->id,
                    'name' => $product->name,
                    'sku' => $product->sku,
                    'category' => $product->category?->name,
                    'stock' => (int) $product->stock,
                    'minimum_stock' => self::LOW_STOCK_THRESHOLD,
                    'stock_status' => $product->stock === 0
                        ? 'out'
                        : ($product->stock <= self::LOW_STOCK_THRESHOLD ? 'low' : 'safe'),
                    'is_active' => (bool) $product->is_active,
                    'image' => $product->primaryImage?->image_path,
                ]),
                'movements' => $movements->map(fn (InventoryMovement $movement) => [
                    'id' => $movement->id,
                    'product_name' => $movement->product?->name ?? 'Produk dihapus',
                    'sku' => $movement->product?->sku,
                    'order_number' => $movement->order?->order_number,
                    'user_name' => $movement->user?->name,
                    'type' => $movement->type,
                    'quantity' => $movement->quantity,
                    'stock_before' => $movement->stock_before,
                    'stock_after' => $movement->stock_after,
                    'reason' => $movement->reason,
                    'created_at' => $movement->created_at,
                ]),
                'pagination' => [
                    'current_page' => $products->currentPage(),
                    'last_page' => $products->lastPage(),
                    'per_page' => $products->perPage(),
                    'total' => $products->total(),
                ],
            ],
        ]);
    }

    public function adjust(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'direction' => ['required', 'in:in,out'],
            'quantity' => ['required', 'integer', 'min:1', 'max:1000000'],
            'reason' => ['required', 'string', 'min:3', 'max:500'],
        ]);

        $movement = DB::transaction(function () use ($request, $validated) {
            $product = Product::query()
                ->lockForUpdate()
                ->findOrFail($validated['product_id']);

            $before = (int) $product->stock;
            $quantity = (int) $validated['quantity'];

            if ($validated['direction'] === 'out' && $before < $quantity) {
                throw ValidationException::withMessages([
                    'quantity' => "Stok tidak mencukupi. Stok tersedia: {$before}.",
                ]);
            }

            $after = $validated['direction'] === 'in'
                ? $before + $quantity
                : $before - $quantity;

            $product->stock = $after;
            $product->save();

            return InventoryMovement::create([
                'product_id' => $product->id,
                'user_id' => $request->user()->id,
                'type' => $validated['direction'] === 'in' ? 'adjustment_in' : 'adjustment_out',
                'quantity' => $quantity,
                'stock_before' => $before,
                'stock_after' => $after,
                'reason' => $validated['reason'],
            ]);
        }, 3);

        return response()->json([
            'success' => true,
            'message' => 'Penyesuaian stok berhasil disimpan.',
            'data' => ['movement_id' => $movement->id],
        ], 201);
    }
}
