<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            /*
            |--------------------------------------------------------------------------
            | Initial Roles
            |--------------------------------------------------------------------------
            */

            $roles = [
                [
                    'name' => 'Super Admin',
                    'slug' => 'super-admin',
                    'description' => 'Pemilik sistem dengan akses penuh.',
                    'is_system' => true,
                ],
                [
                    'name' => 'Admin',
                    'slug' => 'admin',
                    'description' => 'Pengelola toko dengan hak akses yang dapat diatur.',
                    'is_system' => true,
                ],
                [
                    'name' => 'Customer',
                    'slug' => 'customer',
                    'description' => 'Pelanggan toko online.',
                    'is_system' => true,
                ],
            ];

            foreach ($roles as $roleData) {
                Role::updateOrCreate(
                    ['slug' => $roleData['slug']],
                    $roleData
                );
            }

            /*
            |--------------------------------------------------------------------------
            | Permission Catalog
            |--------------------------------------------------------------------------
            */

            $permissionGroups = [
                'dashboard' => [
                    'dashboard.view' => 'Melihat dashboard',
                ],

                'products' => [
                    'products.view' => 'Melihat produk',
                    'products.create' => 'Menambahkan produk',
                    'products.update' => 'Mengubah produk',
                    'products.delete' => 'Menghapus produk',
                ],

                'categories' => [
                    'categories.view' => 'Melihat kategori',
                    'categories.create' => 'Menambahkan kategori',
                    'categories.update' => 'Mengubah kategori',
                    'categories.delete' => 'Menghapus kategori',
                ],

                'brands' => [
                    'brands.view' => 'Melihat brand',
                    'brands.create' => 'Menambahkan brand',
                    'brands.update' => 'Mengubah brand',
                    'brands.delete' => 'Menghapus brand',
                ],

                'inventory' => [
                    'inventory.view' => 'Melihat inventaris',
                    'inventory.update' => 'Mengubah stok',
                    'inventory.adjust' => 'Melakukan penyesuaian stok',
                ],

                'orders' => [
                    'orders.view' => 'Melihat pesanan',
                    'orders.create' => 'Membuat pesanan',
                    'orders.update' => 'Mengubah pesanan',
                    'orders.cancel' => 'Membatalkan pesanan',
                ],

                'shipments' => [
                    'shipments.view' => 'Melihat pengiriman',
                    'shipments.update' => 'Mengelola pengiriman',
                ],

                'customers' => [
                    'customers.view' => 'Melihat pelanggan',
                    'customers.create' => 'Menambahkan pelanggan',
                    'customers.update' => 'Mengubah data pelanggan',
                    'customers.delete' => 'Menghapus pelanggan',
                ],

                'vouchers' => [
                    'vouchers.view' => 'Melihat voucher',
                    'vouchers.create' => 'Membuat voucher',
                    'vouchers.update' => 'Mengubah voucher',
                    'vouchers.delete' => 'Menghapus voucher',
                ],

                'reviews' => [
                    'reviews.view' => 'Melihat ulasan',
                    'reviews.moderate' => 'Memoderasi ulasan',
                    'reviews.delete' => 'Menghapus ulasan',
                ],

                'reports' => [
                    'reports.view' => 'Melihat laporan',
                    'reports.export' => 'Mengekspor laporan',
                ],

                'content' => [
                    'content.view' => 'Melihat konten',
                    'content.manage' => 'Mengelola konten dan banner',
                ],

                'users' => [
                    'users.view' => 'Melihat pengguna',
                    'users.create' => 'Membuat pengguna',
                    'users.update' => 'Mengubah pengguna',
                    'users.delete' => 'Menghapus pengguna',
                ],

                'access_control' => [
                    'roles.view' => 'Melihat role',
                    'roles.manage' => 'Mengelola role',
                    'permissions.view' => 'Melihat permission',
                    'permissions.manage' => 'Mengelola permission',
                    'user_permissions.manage' => 'Mengatur permission pengguna',
                ],

                'settings' => [
                    'settings.view' => 'Melihat pengaturan',
                    'settings.manage' => 'Mengubah pengaturan sistem',
                ],

                'activity_logs' => [
                    'activity_logs.view' => 'Melihat riwayat aktivitas',
                ],

                'profile' => [
                    'profile.view' => 'Melihat profil sendiri',
                    'profile.update' => 'Mengubah profil sendiri',
                ],

                'cart' => [
                    'cart.view' => 'Melihat keranjang sendiri',
                    'cart.manage' => 'Mengelola keranjang sendiri',
                ],

                'wishlist' => [
                    'wishlist.view' => 'Melihat wishlist sendiri',
                    'wishlist.manage' => 'Mengelola wishlist sendiri',
                ],

                'checkout' => [
                    'checkout.create' => 'Melakukan checkout',
                ],

                'reviews_customer' => [
                    'reviews.create' => 'Menulis ulasan produk',
                ],
            ];

            $permissions = [];

            foreach ($permissionGroups as $group => $items) {
                foreach ($items as $name => $description) {
                    $permissions[] = Permission::updateOrCreate(
                        ['name' => $name],
                        [
                            'group' => $group,
                            'description' => $description,
                        ]
                    );
                }
            }

            /*
            |--------------------------------------------------------------------------
            | Admin Default Permissions
            |--------------------------------------------------------------------------
            */

            $adminPermissionNames = [
                'dashboard.view',

                'products.view',
                'products.create',
                'products.update',
                'products.delete',

                'categories.view',
                'categories.create',
                'categories.update',
                'categories.delete',

                'brands.view',
                'brands.create',
                'brands.update',
                'brands.delete',

                'inventory.view',
                'inventory.update',
                'inventory.adjust',

                'orders.view',
                'orders.create',
                'orders.update',
                'orders.cancel',

                'shipments.view',
                'shipments.update',

                'customers.view',
                'customers.create',
                'customers.update',

                'vouchers.view',
                'vouchers.create',
                'vouchers.update',
                'vouchers.delete',

                'reviews.view',
                'reviews.moderate',
                'reviews.delete',

                'reports.view',
                'reports.export',

                'content.view',
                'content.manage',

                'users.view',
                'users.create',
                'users.update',

                'settings.view',
                'settings.manage',
                'activity_logs.view',

                'profile.view',
                'profile.update',
            ];

            $admin = Role::where('slug', 'admin')->firstOrFail();

            $admin->permissions()->sync(
                Permission::whereIn('name', $adminPermissionNames)
                    ->pluck('id')
                    ->all()
            );

            /*
            |--------------------------------------------------------------------------
            | Customer Default Permissions
            |--------------------------------------------------------------------------
            */

            $customerPermissionNames = [
                'profile.view',
                'profile.update',
                'cart.view',
                'cart.manage',
                'wishlist.view',
                'wishlist.manage',
                'checkout.create',
                'reviews.create',
            ];

            $customer = Role::where('slug', 'customer')->firstOrFail();

            $customer->permissions()->sync(
                Permission::whereIn('name', $customerPermissionNames)
                    ->pluck('id')
                    ->all()
            );

            /*
            |--------------------------------------------------------------------------
            | Super Admin
            |--------------------------------------------------------------------------
            |
            | Super Admin memiliki akses penuh melalui pemeriksaan
            | role khusus pada User::hasPermission().
            |
            | Tidak perlu menyimpan semua permission ke pivot table.
            */

            Role::where('slug', 'super-admin')
                ->firstOrFail()
                ->permissions()
                ->sync([]);
        });
    }
}