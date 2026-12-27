<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CustomerController extends Controller
{
    /**
     * Menampilkan akun dengan role customer beserta ringkasan transaksinya.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'has_orders' => ['nullable', 'in:all,yes,no'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $customerRoleId = Role::query()
            ->where('slug', 'customer')
            ->firstOrFail()
            ->id;

        $baseQuery = User::query()
            ->where('role_id', $customerRoleId);

        $search = trim($validated['search'] ?? '');

        $customersQuery = (clone $baseQuery)
            ->with('role:id,name,slug')
            ->withCount('orders')
            ->withSum([
                'orders as total_order_value' => fn ($query) =>
                    $query->where('order_status', '!=', 'cancelled'),
            ], 'total_amount')
            ->addSelect([
                'phone' => Order::query()
                    ->select('customer_phone')
                    ->whereColumn('orders.user_id', 'users.id')
                    ->whereNotNull('customer_phone')
                    ->where('customer_phone', '!=', '')
                    ->latest('created_at')
                    ->limit(1),
                'last_order_at' => Order::query()
                    ->select('created_at')
                    ->whereColumn('orders.user_id', 'users.id')
                    ->latest('created_at')
                    ->limit(1),
            ])
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($builder) use ($search) {
                    $builder->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhereHas('orders', function ($orders) use ($search) {
                            $orders->where('customer_phone', 'like', "%{$search}%")
                                ->orWhere('shipping_phone', 'like', "%{$search}%");
                        });
                });
            })
            ->when(
                ($validated['has_orders'] ?? 'all') === 'yes',
                fn ($query) => $query->has('orders')
            )
            ->when(
                ($validated['has_orders'] ?? 'all') === 'no',
                fn ($query) => $query->doesntHave('orders')
            )
            ->latest();

        $customers = $customersQuery->paginate($validated['per_page'] ?? 10);

        $totalCustomers = (clone $baseQuery)->count();
        $customersWithOrders = (clone $baseQuery)->has('orders')->count();
        $newCustomers = (clone $baseQuery)
            ->where('created_at', '>=', now()->startOfMonth())
            ->count();

        $totalOrderValue = Order::query()
            ->whereHas('user', fn ($query) => $query->where('role_id', $customerRoleId))
            ->where('order_status', '!=', 'cancelled')
            ->sum('total_amount');

        return response()->json([
            'success' => true,
            'message' => 'Daftar pelanggan berhasil diambil.',
            'data' => [
                'customers' => $customers->items(),
                'summary' => [
                    'total_customers' => $totalCustomers,
                    'customers_with_orders' => $customersWithOrders,
                    'new_customers_this_month' => $newCustomers,
                    'total_order_value' => (float) $totalOrderValue,
                ],
                'pagination' => [
                    'current_page' => $customers->currentPage(),
                    'last_page' => $customers->lastPage(),
                    'per_page' => $customers->perPage(),
                    'total' => $customers->total(),
                ],
            ],
        ]);
    }


    /**
     * Mengekspor seluruh pelanggan sesuai kata kunci dan filter yang aktif ke CSV UTF-8.
     * File CSV dapat dibuka langsung menggunakan Microsoft Excel atau LibreOffice.
     */
    public function export(Request $request): StreamedResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'has_orders' => ['nullable', 'in:all,yes,no'],
        ]);

        $customerRoleId = Role::query()
            ->where('slug', 'customer')
            ->firstOrFail()
            ->id;

        $search = trim($validated['search'] ?? '');

        $customers = User::query()
            ->where('role_id', $customerRoleId)
            ->withCount('orders')
            ->withSum([
                'orders as total_order_value' => fn ($query) =>
                    $query->where('order_status', '!=', 'cancelled'),
            ], 'total_amount')
            ->addSelect([
                'phone' => Order::query()
                    ->select('customer_phone')
                    ->whereColumn('orders.user_id', 'users.id')
                    ->whereNotNull('customer_phone')
                    ->where('customer_phone', '!=', '')
                    ->latest('created_at')
                    ->limit(1),
            ])
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($builder) use ($search) {
                    $builder->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhereHas('orders', function ($orders) use ($search) {
                            $orders->where('customer_phone', 'like', "%{$search}%")
                                ->orWhere('shipping_phone', 'like', "%{$search}%");
                        });
                });
            })
            ->when(
                ($validated['has_orders'] ?? 'all') === 'yes',
                fn ($query) => $query->has('orders')
            )
            ->when(
                ($validated['has_orders'] ?? 'all') === 'no',
                fn ($query) => $query->doesntHave('orders')
            )
            ->orderBy('name')
            ->get();

        return response()->streamDownload(function () use ($customers) {
            $output = fopen('php://output', 'w');
            // BOM agar karakter UTF-8 terbaca dengan benar oleh Microsoft Excel.
            fwrite($output, "\xEF\xBB\xBF");

            fputcsv($output, [
                'Nama Pelanggan',
                'Email',
                'Nomor Telepon',
                'Tanggal Bergabung',
                'Jumlah Pesanan',
                'Nilai Pesanan (IDR)',
            ], ';');

            foreach ($customers as $customer) {
                $values = [
                    $customer->name,
                    $customer->email,
                    $customer->phone,
                    $customer->created_at?->format('Y-m-d H:i:s'),
                    (int) ($customer->orders_count ?? 0),
                    (float) ($customer->total_order_value ?? 0),
                ];

                // Cegah formula injection pada kolom teks saat file dibuka di spreadsheet.
                foreach ([0, 1, 2] as $index) {
                    if (is_string($values[$index]) && preg_match('/^[=+@\\-\\t\\r]/', $values[$index])) {
                        $values[$index] = "'" . $values[$index];
                    }
                }

                fputcsv($output, $values, ';');
            }

            fclose($output);
        }, 'malang-elektronik-data-pelanggan-' . now()->format('Ymd-His') . '.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
        ]);
    }

    /**
     * Menampilkan profil pelanggan dan riwayat pesanannya.
     */
    public function show(Request $request, User $customer): JsonResponse
    {
        abort_unless(
            $customer->role()->where('slug', 'customer')->exists(),
            404,
            'Pelanggan tidak ditemukan.'
        );

        $customer->load('role:id,name,slug');

        $latestOrder = Order::query()
            ->where('user_id', $customer->id)
            ->latest()
            ->first();

        $orders = Order::query()
            ->where('user_id', $customer->id)
            ->with([
                'items.product:id,name,sku',
                'statusHistories.changedBy:id,name',
            ])
            ->withCount('items')
            ->latest()
            ->paginate(10);

        $summary = Order::query()
            ->where('user_id', $customer->id)
            ->selectRaw('COUNT(*) as orders_count')
            ->selectRaw("SUM(CASE WHEN order_status != 'cancelled' THEN total_amount ELSE 0 END) as total_order_value")
            ->selectRaw("SUM(CASE WHEN order_status = 'completed' THEN 1 ELSE 0 END) as completed_orders")
            ->first();

        return response()->json([
            'success' => true,
            'message' => 'Detail pelanggan berhasil diambil.',
            'data' => [
                'customer' => [
                    'id' => $customer->id,
                    'name' => $customer->name,
                    'email' => $customer->email,
                    'role' => $customer->role?->slug,
                    'role_name' => $customer->role?->name,
                    'created_at' => $customer->created_at,
                    'email_verified_at' => $customer->email_verified_at,
                    'phone' => $latestOrder?->customer_phone ?: $latestOrder?->shipping_phone,
                    'latest_shipping_address' => $latestOrder?->shipping_address,
                    'latest_shipping_city' => $latestOrder?->shipping_city,
                ],
                'summary' => [
                    'orders_count' => (int) ($summary->orders_count ?? 0),
                    'completed_orders' => (int) ($summary->completed_orders ?? 0),
                    'total_order_value' => (float) ($summary->total_order_value ?? 0),
                ],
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
}
