<?php

namespace App\Http\Controllers\Api\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductEditLock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProductController extends Controller
{
    /**
     * Menampilkan katalog produk aktif.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:200'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'is_featured' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'sort' => ['nullable', 'in:latest,price_asc,price_desc,name'],
        ]);

        $query = Product::query()
            ->where('is_active', true)
            ->whereHas('category', function ($categoryQuery) {
                $categoryQuery->where('is_active', true);
            })
            ->with([
                'category:id,name,slug',
                'images',
                'primaryImage',
            ]);

        if (!empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($builder) use ($search) {
                $builder
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if (isset($validated['category_id'])) {
            $query->where('category_id', $validated['category_id']);
        }

        if (array_key_exists('is_featured', $validated)) {
            if ($validated['is_featured']) {
                $query->where('is_featured', true);
            }
        }

        $sort = $validated['sort'] ?? 'latest';

        match ($sort) {
            'price_asc' => $query->orderBy('price'),
            'price_desc' => $query->orderByDesc('price'),
            'name' => $query->orderBy('name'),
            default => $query->latest(),
        };

        $products = $query->paginate(
            $validated['per_page'] ?? 12
        );

        return response()->json([
            'success' => true,
            'message' => 'Katalog produk berhasil diambil.',
            'data' => [
                'products' => $products->getCollection()
                    ->map(fn (Product $product) => $this->productData($product)),
                'pagination' => [
                    'current_page' => $products->currentPage(),
                    'last_page' => $products->lastPage(),
                    'per_page' => $products->perPage(),
                    'total' => $products->total(),
                ],
            ],
        ]);
    }

    /**
     * Menampilkan detail produk berdasarkan slug.
     */
    public function show(string $slug): JsonResponse
    {
        $lock = ProductEditLock::query()
            ->whereHas('product', fn ($query) => $query->where('slug', $slug))
            ->where('expires_at', '>', now())
            ->first();

        if ($lock) {
            return response()->json([
                'success' => false,
                'code' => 'PRODUCT_MAINTENANCE',
                'message' => 'Produk sedang diperbarui. Silakan kunjungi kembali beberapa saat lagi.',
                'product_name' => $lock->product?->name,
            ], 423);
        }

        ProductEditLock::query()->where('expires_at', '<=', now())->delete();

        $product = Product::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->whereHas('category', function ($categoryQuery) {
                $categoryQuery->where('is_active', true);
            })
            ->with([
                'category:id,name,slug',
                'images',
                'primaryImage',
            ])
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'message' => 'Detail produk berhasil diambil.',
            'data' => [
                'product' => $this->productData($product, true),
            ],
        ]);
    }

    /**
     * Memeriksa apakah detail produk sedang dikunci untuk proses pembaruan admin.
     */
    public function maintenanceStatus(string $slug): JsonResponse
    {
        $product = Product::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->whereHas('category', fn ($query) => $query->where('is_active', true))
            ->firstOrFail();

        $lock = ProductEditLock::query()
            ->where('product_id', $product->id)
            ->where('expires_at', '>', now())
            ->exists();

        return response()->json([
            'success' => true,
            'data' => [
                'maintenance' => $lock,
                'product_name' => $product->name,
            ],
        ]);
    }

    /**
     * Format data produk untuk Customer.
     */
    private function productData(
        Product $product,
        bool $includeDescription = false
    ): array {
        $primaryImage = $product->primaryImage
            ?? $product->images->first();

        $data = [
            'id' => $product->id,
            'category_id' => $product->category_id,
            'category' => $product->category ? [
                'id' => $product->category->id,
                'name' => $product->category->name,
                'slug' => $product->category->slug,
            ] : null,
            'name' => $product->name,
            'slug' => $product->slug,
            'sku' => $product->sku,
            'price' => $product->price,
            'compare_price' => $product->compare_price,
            'stock' => $product->stock,
            'weight' => $product->weight,
            'is_featured' => $product->is_featured,
            'images' => $product->images->map(fn ($image) => [
                'id' => $image->id,
                'image_url' => Storage::disk('public')
                    ->url($image->image_path),
                'alt_text' => $image->alt_text,
                'is_primary' => $image->is_primary,
            ])->values(),
            'primary_image' => $primaryImage ? [
                'id' => $primaryImage->id,
                'image_url' => Storage::disk('public')
                    ->url($primaryImage->image_path),
                'alt_text' => $primaryImage->alt_text,
            ] : null,
        ];

        if ($includeDescription) {
            $data['description'] = $product->description;
        }

        return $data;
    }
}
