<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PermissionController extends Controller
{
    /**
     * Display all permissions grouped by module.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'group' => ['nullable', 'string', 'max:100'],
            'search' => ['nullable', 'string', 'max:150'],
        ]);

        $query = Permission::query()
            ->withCount('roles')
            ->orderBy('group')
            ->orderBy('name');

        if (!empty($validated['group'])) {
            $query->where('group', $validated['group']);
        }

        if (!empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($builder) use ($search) {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $permissions = $query->get();

        $grouped = $permissions
            ->groupBy(fn (Permission $permission) => $permission->group ?? 'other')
            ->map(function ($items, $group) {
                return [
                    'group' => $group,
                    'label' => $this->groupLabel($group),
                    'permissions' => $items->map(
                        fn (Permission $permission) => $this->permissionData($permission)
                    )->values(),
                ];
            })
            ->values();

        return response()->json([
            'success' => true,
            'message' => 'Daftar permission berhasil diambil.',
            'data' => [
                'permissions' => $permissions->map(
                    fn (Permission $permission) => $this->permissionData($permission)
                )->values(),
                'groups' => $grouped,
                'total' => $permissions->count(),
            ],
        ]);
    }

    /**
     * Display a specific permission.
     */
    public function show(Permission $permission): JsonResponse
    {
        $permission->loadCount('roles')
            ->load('roles:id,name,slug');

        return response()->json([
            'success' => true,
            'message' => 'Detail permission berhasil diambil.',
            'data' => [
                'permission' => $this->permissionData($permission),
            ],
        ]);
    }

    /**
     * Format permission response.
     */
    private function permissionData(Permission $permission): array
    {
        $data = [
            'id' => $permission->id,
            'name' => $permission->name,
            'group' => $permission->group,
            'group_label' => $this->groupLabel(
                $permission->group ?? 'other'
            ),
            'description' => $permission->description,
            'roles_count' => $permission->roles_count ?? 0,
            'created_at' => $permission->created_at,
            'updated_at' => $permission->updated_at,
        ];

        if ($permission->relationLoaded('roles')) {
            $data['roles'] = $permission->roles;
        }

        return $data;
    }

    /**
     * Convert permission group into a readable label.
     */
    private function groupLabel(string $group): string
    {
        $labels = [
            'dashboard' => 'Dashboard',
            'products' => 'Produk',
            'categories' => 'Kategori',
            'brands' => 'Brand',
            'inventory' => 'Inventaris',
            'orders' => 'Pesanan',
            'shipments' => 'Pengiriman',
            'customers' => 'Pelanggan',
            'vouchers' => 'Voucher',
            'reviews' => 'Ulasan',
            'reports' => 'Laporan',
            'content' => 'Konten',
            'users' => 'Pengguna',
            'access_control' => 'Manajemen Hak Akses',
            'settings' => 'Pengaturan',
            'activity_logs' => 'Riwayat Aktivitas',
            'profile' => 'Profil',
            'cart' => 'Keranjang',
            'wishlist' => 'Wishlist',
            'checkout' => 'Checkout',
            'reviews_customer' => 'Ulasan Pelanggan',
            'other' => 'Lainnya',
        ];

        return $labels[$group] ?? ucfirst(str_replace('_', ' ', $group));
    }
}
