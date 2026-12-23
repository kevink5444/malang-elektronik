<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    /**
     * Display a paginated list of categories.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'parent_id' => ['nullable', 'integer', 'exists:categories,id'],
            'is_active' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Category::query()
            ->with('parent:id,name,slug')
            ->withCount(['products', 'children'])
            ->orderBy('sort_order')
            ->orderBy('name');

        if (!empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($builder) use ($search) {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if (array_key_exists('parent_id', $validated)) {
            $query->where('parent_id', $validated['parent_id']);
        }

        if (array_key_exists('is_active', $validated)) {
            $query->where('is_active', $validated['is_active']);
        }

        $categories = $query->paginate(
            $validated['per_page'] ?? 10
        );

        return response()->json([
            'success' => true,
            'message' => 'Daftar kategori berhasil diambil.',
            'data' => [
                'categories' => $categories->getCollection()
                    ->map(fn (Category $category) => $this->categoryData($category)),
                'pagination' => [
                    'current_page' => $categories->currentPage(),
                    'last_page' => $categories->lastPage(),
                    'per_page' => $categories->perPage(),
                    'total' => $categories->total(),
                ],
            ],
        ]);
    }

    /**
     * Store a newly created category.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'parent_id' => [
                'nullable',
                'integer',
                'exists:categories,id',
            ],
            'name' => ['required', 'string', 'max:150'],
            'slug' => [
                'nullable',
                'string',
                'max:180',
                'alpha_dash',
                'unique:categories,slug',
            ],
            'description' => ['nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ]);

        $slug = $validated['slug'] ?? Str::slug($validated['name']);

        if ($slug === '') {
            return response()->json([
                'success' => false,
                'message' => 'Slug tidak dapat dibuat dari nama kategori.',
            ], 422);
        }

        if (Category::where('slug', $slug)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Slug kategori sudah digunakan. Silakan gunakan slug lain.',
            ], 422);
        }

        $category = DB::transaction(function () use ($validated, $slug) {
            return Category::create([
                'parent_id' => $validated['parent_id'] ?? null,
                'name' => $validated['name'],
                'slug' => $slug,
                'description' => $validated['description'] ?? null,
                'is_active' => $validated['is_active'] ?? true,
                'sort_order' => $validated['sort_order'] ?? 0,
            ]);
        });

        $category->load('parent:id,name,slug')
            ->loadCount(['products', 'children']);

        return response()->json([
            'success' => true,
            'message' => 'Kategori berhasil ditambahkan.',
            'data' => [
                'category' => $this->categoryData($category),
            ],
        ], 201);
    }

    /**
     * Display the specified category.
     */
    public function show(Category $category): JsonResponse
    {
        $category->load([
            'parent:id,name,slug',
            'children:id,parent_id,name,slug,is_active,sort_order',
        ])->loadCount(['products', 'children']);

        return response()->json([
            'success' => true,
            'message' => 'Detail kategori berhasil diambil.',
            'data' => [
                'category' => $this->categoryData($category, true),
            ],
        ]);
    }

    /**
     * Update the specified category.
     */
    public function update(Request $request, Category $category): JsonResponse
    {
        $validated = $request->validate([
            'parent_id' => [
                'sometimes',
                'nullable',
                'integer',
                'exists:categories,id',
            ],
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'slug' => [
                'sometimes',
                'nullable',
                'string',
                'max:180',
                'alpha_dash',
                Rule::unique('categories', 'slug')->ignore($category->id),
            ],
            'description' => ['sometimes', 'nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ]);

        if (array_key_exists('parent_id', $validated) && $validated['parent_id'] !== null) {
            if (
                (int) $validated['parent_id'] === $category->id
                || $this->isDescendant($category, (int) $validated['parent_id'])
            ) {
                return response()->json([
                    'success' => false,
                    'message' => 'Kategori tidak dapat dipindahkan ke dirinya sendiri atau ke dalam subkategorinya.',
                ], 422);
            }
        }

        $newName = $validated['name'] ?? $category->name;
        $newSlug = $validated['slug'] ?? null;

        if (array_key_exists('slug', $validated) && $validated['slug'] === null) {
            $newSlug = Str::slug($newName);
        } elseif (!array_key_exists('slug', $validated) && array_key_exists('name', $validated)) {
            $newSlug = Str::slug($newName);
        } elseif (!array_key_exists('slug', $validated)) {
            $newSlug = $category->slug;
        }

        if ($newSlug === '') {
            return response()->json([
                'success' => false,
                'message' => 'Slug tidak dapat dibuat dari nama kategori.',
            ], 422);
        }

        $slugExists = Category::query()
            ->where('slug', $newSlug)
            ->where('id', '!=', $category->id)
            ->exists();

        if ($slugExists) {
            return response()->json([
                'success' => false,
                'message' => 'Slug kategori sudah digunakan. Silakan gunakan slug lain.',
            ], 422);
        }

        DB::transaction(function () use ($validated, $category, $newSlug) {
            if (array_key_exists('parent_id', $validated)) {
                $category->parent_id = $validated['parent_id'];
            }

            if (array_key_exists('name', $validated)) {
                $category->name = $validated['name'];
            }

            if (
                array_key_exists('name', $validated)
                || array_key_exists('slug', $validated)
            ) {
                $category->slug = $newSlug;
            }

            if (array_key_exists('description', $validated)) {
                $category->description = $validated['description'];
            }

            if (array_key_exists('is_active', $validated)) {
                $category->is_active = $validated['is_active'];
            }

            if (array_key_exists('sort_order', $validated)) {
                $category->sort_order = $validated['sort_order'];
            }

            $category->save();
        });

        $category->refresh()
            ->load('parent:id,name,slug')
            ->loadCount(['products', 'children']);

        return response()->json([
            'success' => true,
            'message' => 'Data kategori berhasil diperbarui.',
            'data' => [
                'category' => $this->categoryData($category),
            ],
        ]);
    }

    /**
     * Delete the specified category.
     */
    public function destroy(Category $category): JsonResponse
    {
        if ($category->products()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Kategori tidak dapat dihapus karena masih memiliki produk.',
            ], 422);
        }

        if ($category->children()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Kategori tidak dapat dihapus karena masih memiliki subkategori.',
            ], 422);
        }

        $category->delete();

        return response()->json([
            'success' => true,
            'message' => 'Kategori berhasil dihapus.',
        ]);
    }

    /**
     * Check whether the given category ID is a descendant
     * of the category being updated.
     */
    private function isDescendant(Category $category, int $targetId): bool
    {
        $parentIds = [$category->id];

        while (!empty($parentIds)) {
            $childIds = Category::query()
                ->whereIn('parent_id', $parentIds)
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();

            if (in_array($targetId, $childIds, true)) {
                return true;
            }

            $parentIds = $childIds;
        }

        return false;
    }

    /**
     * Format category information.
     */
    private function categoryData(
        Category $category,
        bool $includeChildren = false
    ): array {
        $data = [
            'id' => $category->id,
            'parent_id' => $category->parent_id,
            'parent' => $category->parent ? [
                'id' => $category->parent->id,
                'name' => $category->parent->name,
                'slug' => $category->parent->slug,
            ] : null,
            'name' => $category->name,
            'slug' => $category->slug,
            'description' => $category->description,
            'is_active' => $category->is_active,
            'sort_order' => $category->sort_order,
            'products_count' => $category->products_count ?? 0,
            'children_count' => $category->children_count ?? 0,
            'created_at' => $category->created_at,
            'updated_at' => $category->updated_at,
        ];

        if ($includeChildren) {
            $data['children'] = $category->children->map(fn (Category $child) => [
                'id' => $child->id,
                'parent_id' => $child->parent_id,
                'name' => $child->name,
                'slug' => $child->slug,
                'is_active' => $child->is_active,
                'sort_order' => $child->sort_order,
            ]);
        }

        return $data;
    }
}