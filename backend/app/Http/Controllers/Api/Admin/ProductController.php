<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\InventoryMovement;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Throwable;

class ProductController extends Controller
{
    /**
     * Display a paginated list of products.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:200'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'is_active' => ['nullable', 'boolean'],
            'is_featured' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Product::query()
            ->with([
                'category:id,name,slug',
                'images',
            ])
            ->withCount('images')
            ->latest();

        if (!empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($builder) use ($search) {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if (isset($validated['category_id'])) {
            $query->where('category_id', $validated['category_id']);
        }

        if (array_key_exists('is_active', $validated)) {
            $query->where('is_active', $validated['is_active']);
        }

        if (array_key_exists('is_featured', $validated)) {
            $query->where('is_featured', $validated['is_featured']);
        }

        $products = $query->paginate(
            $validated['per_page'] ?? 10
        );

        return response()->json([
            'success' => true,
            'message' => 'Daftar produk berhasil diambil.',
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
     * Store a newly created product.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => [
                'required',
                'integer',
                'exists:categories,id',
            ],
            'name' => ['required', 'string', 'max:200'],
            'slug' => [
                'nullable',
                'string',
                'max:220',
                'alpha_dash',
                'unique:products,slug',
            ],
            'sku' => [
                'required',
                'string',
                'max:100',
                'unique:products,sku',
            ],
            'description' => ['nullable', 'string'],
            'price' => ['required', 'numeric', 'min:0', 'max:9999999999999.99'],
            'compare_price' => ['nullable', 'numeric', 'min:0', 'max:9999999999999.99'],
            'stock' => ['sometimes', 'integer', 'min:0'],
            'weight' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
            'is_featured' => ['sometimes', 'boolean'],
            'images' => ['sometimes', 'array', 'max:10'],
            'images.*' => [
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:5120',
            ],
            'primary_image_index' => [
                'nullable',
                'integer',
                'min:0',
            ],
        ]);

        $slug = $validated['slug'] ?? Str::slug($validated['name']);

        if ($slug === '') {
            return response()->json([
                'success' => false,
                'message' => 'Slug tidak dapat dibuat dari nama produk.',
            ], 422);
        }

        if (Product::where('slug', $slug)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Slug produk sudah digunakan.',
            ], 422);
        }

        if (
            isset($validated['primary_image_index'])
            && $validated['primary_image_index'] >= count($request->file('images', []))
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Indeks gambar utama tidak valid.',
            ], 422);
        }

        $uploadedPaths = [];

        try {
            $product = DB::transaction(function () use (
                $validated,
                $request,
                $slug,
                &$uploadedPaths
            ) {
                $product = Product::create([
                    'category_id' => $validated['category_id'],
                    'name' => $validated['name'],
                    'slug' => $slug,
                    'sku' => $validated['sku'],
                    'description' => $validated['description'] ?? null,
                    'price' => $validated['price'],
                    'compare_price' => $validated['compare_price'] ?? null,
                    'stock' => $validated['stock'] ?? 0,
                    'weight' => $validated['weight'] ?? 0,
                    'is_active' => $validated['is_active'] ?? true,
                    'is_featured' => $validated['is_featured'] ?? false,
                ]);

                $initialStock = (int) ($validated['stock'] ?? 0);

                if ($initialStock > 0) {
                    InventoryMovement::create([
                        'product_id' => $product->id,
                        'user_id' => $request->user()?->id,
                        'type' => 'initial_stock',
                        'quantity' => $initialStock,
                        'stock_before' => 0,
                        'stock_after' => $initialStock,
                        'reason' => 'Stok awal saat produk dibuat.',
                    ]);
                }

                $this->storeUploadedImages(
                    $product,
                    $request,
                    $uploadedPaths,
                    $validated['primary_image_index'] ?? null
                );

                return $product;
            });
        } catch (Throwable $exception) {
            Storage::disk('public')->delete($uploadedPaths);

            throw $exception;
        }

        $product->load(['category', 'images'])
            ->loadCount('images');

        return response()->json([
            'success' => true,
            'message' => 'Produk berhasil ditambahkan.',
            'data' => [
                'product' => $this->productData($product),
            ],
        ], 201);
    }

    /**
     * Display the specified product.
     */
    public function show(Product $product): JsonResponse
    {
        $product->load([
            'category',
            'images',
            'primaryImage',
        ])->loadCount('images');

        return response()->json([
            'success' => true,
            'message' => 'Detail produk berhasil diambil.',
            'data' => [
                'product' => $this->productData($product, true),
            ],
        ]);
    }

    /**
     * Update the specified product.
     */
    public function update(Request $request, Product $product): JsonResponse
    {
        if ($request->exists('stock')) {
            return response()->json([
                'success' => false,
                'message' => 'Stok tidak dapat diubah melalui pengelolaan produk. Gunakan menu Inventaris untuk penyesuaian stok.',
                'errors' => [
                    'stock' => [
                        'Gunakan menu Inventaris untuk menambah atau mengurangi stok.',
                    ],
                ],
            ], 422);
        }

        $validated = $request->validate([
            'category_id' => [
                'sometimes',
                'required',
                'integer',
                'exists:categories,id',
            ],
            'name' => ['sometimes', 'required', 'string', 'max:200'],
            'slug' => [
                'sometimes',
                'nullable',
                'string',
                'max:220',
                'alpha_dash',
                Rule::unique('products', 'slug')->ignore($product->id),
            ],
            'sku' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('products', 'sku')->ignore($product->id),
            ],
            'description' => ['sometimes', 'nullable', 'string'],
            'price' => ['sometimes', 'required', 'numeric', 'min:0', 'max:9999999999999.99'],
            'compare_price' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:9999999999999.99'],
            'weight' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
            'is_featured' => ['sometimes', 'boolean'],
            'images' => ['sometimes', 'array', 'max:10'],
            'images.*' => [
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:5120',
            ],
            'remove_image_ids' => ['sometimes', 'array'],
            'remove_image_ids.*' => ['integer', 'distinct'],
            'primary_image_id' => [
                'sometimes',
                'nullable',
                'integer',
                'exists:product_images,id',
            ],
            'primary_image_index' => [
                'nullable',
                'integer',
                'min:0',
            ],
        ]);

        if (isset($validated['remove_image_ids'])) {
            $ownedImages = $product->images()
                ->whereIn('id', $validated['remove_image_ids'])
                ->count();

            if ($ownedImages !== count($validated['remove_image_ids'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Terdapat gambar yang bukan milik produk ini.',
                ], 422);
            }
        }

        if (
            isset($validated['primary_image_id'])
            && !$product->images()
                ->where('id', $validated['primary_image_id'])
                ->exists()
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Gambar utama tidak ditemukan pada produk ini.',
            ], 422);
        }

        $uploadedFiles = $request->file('images', []);

        if (
            isset($validated['primary_image_index'])
            && $validated['primary_image_index'] >= count($uploadedFiles)
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Indeks gambar utama tidak valid.',
            ], 422);
        }

        $uploadedPaths = [];
        $removedPaths = [];

        try {
            DB::transaction(function () use (
                $validated,
                $product,
                $request,
                &$uploadedPaths,
                &$removedPaths
            ) {
                foreach ([
                    'category_id',
                    'name',
                    'sku',
                    'description',
                    'price',
                    'compare_price',
                    'weight',
                    'is_active',
                    'is_featured',
                ] as $field) {
                    if (array_key_exists($field, $validated)) {
                        $product->{$field} = $validated[$field];
                    }
                }

                if (
                    array_key_exists('name', $validated)
                    || array_key_exists('slug', $validated)
                ) {
                    $newSlug = $validated['slug']
                        ?? Str::slug($product->name);

                    if ($newSlug === '') {
                        abort(422, 'Slug tidak dapat dibuat dari nama produk.');
                    }

                    $slugExists = Product::query()
                        ->where('slug', $newSlug)
                        ->where('id', '!=', $product->id)
                        ->exists();

                    if ($slugExists) {
                        abort(422, 'Slug produk sudah digunakan.');
                    }

                    $product->slug = $newSlug;
                }

                $product->save();

                if (!empty($validated['remove_image_ids'])) {
                    $imagesToRemove = $product->images()
                        ->whereIn('id', $validated['remove_image_ids'])
                        ->get();

                    foreach ($imagesToRemove as $image) {
                        $removedPaths[] = $image->image_path;
                        $image->delete();
                    }
                }

                $newImages = $this->storeUploadedImages(
                    $product,
                    $request,
                    $uploadedPaths,
                    $validated['primary_image_index'] ?? null
                );

                if (array_key_exists('primary_image_id', $validated)) {
                    $product->images()->update([
                        'is_primary' => false,
                    ]);

                    if ($validated['primary_image_id'] !== null) {
                        $product->images()
                            ->where('id', $validated['primary_image_id'])
                            ->update(['is_primary' => true]);
                    }
                } elseif (
                    isset($validated['primary_image_index'])
                    && isset($newImages[$validated['primary_image_index']])
                ) {
                    $product->images()->update([
                        'is_primary' => false,
                    ]);

                    $newImages[$validated['primary_image_index']]
                        ->update(['is_primary' => true]);
                }

                $hasPrimary = $product->images()
                    ->where('is_primary', true)
                    ->exists();

                if (!$hasPrimary) {
                    $firstImage = $product->images()
                        ->orderBy('sort_order')
                        ->orderBy('id')
                        ->first();

                    if ($firstImage) {
                        $firstImage->update(['is_primary' => true]);
                    }
                }
            });
        } catch (Throwable $exception) {
            Storage::disk('public')->delete($uploadedPaths);

            throw $exception;
        }

        if (!empty($removedPaths)) {
            Storage::disk('public')->delete($removedPaths);
        }

        $product->refresh()
            ->load(['category', 'images', 'primaryImage'])
            ->loadCount('images');

        return response()->json([
            'success' => true,
            'message' => 'Data produk berhasil diperbarui.',
            'data' => [
                'product' => $this->productData($product, true),
            ],
        ]);
    }

    /**
     * Delete the specified product and its image files.
     */
    public function destroy(Product $product): JsonResponse
    {
        $imagePaths = $product->images()
            ->pluck('image_path')
            ->all();

        DB::transaction(function () use ($product) {
            $product->delete();
        });

        if (!empty($imagePaths)) {
            Storage::disk('public')->delete($imagePaths);
        }

        return response()->json([
            'success' => true,
            'message' => 'Produk dan seluruh gambarnya berhasil dihapus.',
        ]);
    }
    /**
 * Delete one image belonging to a product.
 */
public function destroyImage(
    Product $product,
    ProductImage $image
): JsonResponse {
    if ($image->product_id !== $product->id) {
        return response()->json([
            'success' => false,
            'message' => 'Gambar tidak ditemukan pada produk ini.',
        ], 404);
    }

    $imagePath = $image->image_path;
    $wasPrimary = $image->is_primary;

    DB::transaction(function () use ($product, $image, $wasPrimary) {
        $image->delete();

        if ($wasPrimary) {
            $nextImage = $product->images()
                ->orderBy('sort_order')
                ->orderBy('id')
                ->first();

            if ($nextImage) {
                $nextImage->update([
                    'is_primary' => true,
                ]);
            }
        }
    });

    Storage::disk('public')->delete($imagePath);

    return response()->json([
        'success' => true,
        'message' => 'Gambar produk berhasil dihapus.',
        'data' => [
            'deleted_image_id' => $image->id,
            'new_primary_image_id' => $wasPrimary
                ? $product->images()->where('is_primary', true)->value('id')
                : $product->images()->where('is_primary', true)->value('id'),
        ],
    ]);
}

    /**
     * Store uploaded product images.
     */
    private function storeUploadedImages(
        Product $product,
        Request $request,
        array &$uploadedPaths,
        ?int $primaryIndex = null
    ): array {
        $files = $request->file('images', []);
        $storedImages = [];

        $hasExistingImages = $product->images()->exists();

        foreach ($files as $index => $file) {
            $path = $file->store('products', 'public');

            $uploadedPaths[] = $path;

            $isPrimary = $primaryIndex !== null
                ? $index === $primaryIndex
                : (!$hasExistingImages && $index === 0);

            if ($isPrimary) {
                $product->images()->update([
                    'is_primary' => false,
                ]);
            }

            $storedImages[$index] = $product->images()->create([
                'image_path' => $path,
                'alt_text' => $product->name,
                'is_primary' => $isPrimary,
                'sort_order' => $product->images()->count(),
            ]);

            $hasExistingImages = true;
        }

        return $storedImages;
    }

    /**
     * Format product information.
     */
    private function productData(
        Product $product,
        bool $includePrimaryImage = false
    ): array {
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
            'description' => $product->description,
            'price' => $product->price,
            'compare_price' => $product->compare_price,
            'stock' => $product->stock,
            'weight' => $product->weight,
            'is_active' => $product->is_active,
            'is_featured' => $product->is_featured,
            'images_count' => $product->images_count ?? 0,
            'images' => $product->images->map(fn (ProductImage $image) => [
                'id' => $image->id,
                'image_path' => $image->image_path,
                'image_url' => Storage::disk('public')->url($image->image_path),
                'alt_text' => $image->alt_text,
                'is_primary' => $image->is_primary,
                'sort_order' => $image->sort_order,
            ]),
            'created_at' => $product->created_at,
            'updated_at' => $product->updated_at,
        ];

        if ($includePrimaryImage) {
            $data['primary_image'] = $product->primaryImage ? [
                'id' => $product->primaryImage->id,
                'image_path' => $product->primaryImage->image_path,
                'image_url' => Storage::disk('public')
                    ->url($product->primaryImage->image_path),
            ] : null;
        }

        return $data;
    }
}