<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\Role;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AnalyticsController extends Controller
{
    public function dashboard(): JsonResponse
    {
        $customerRoleId = Role::query()->where('slug', 'customer')->value('id');

        $paidOrders = Order::query()
            ->where('payment_status', 'paid')
            ->where('order_status', '!=', 'cancelled');

        return response()->json([
            'success' => true,
            'data' => [
                'total_products' => Product::query()->count(),
                'total_orders' => Order::query()->count(),
                'total_customers' => $customerRoleId
                    ? User::query()->where('role_id', $customerRoleId)->count()
                    : 0,
                'orders_to_process' => Order::query()
                    ->whereIn('order_status', ['pending', 'processing'])
                    ->count(),
                'paid_revenue' => (float) (clone $paidOrders)->sum('total_amount'),
                'latest_orders' => Order::query()
                    ->with('user:id,name,email')
                    ->latest()
                    ->limit(5)
                    ->get([
                        'id', 'user_id', 'order_number', 'customer_name',
                        'total_amount', 'order_status', 'payment_status', 'created_at',
                    ]),
            ],
        ]);
    }

    public function sales(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'period' => ['nullable', 'in:daily,weekly,monthly'],
        ]);

        $to = Carbon::parse($validated['to'] ?? now()->toDateString())->endOfDay();
        $from = Carbon::parse($validated['from'] ?? $to->copy()->subDays(29)->toDateString())->startOfDay();
        $period = $validated['period'] ?? 'daily';

        $orders = Order::query()->whereBetween('created_at', [$from, $to]);
        $paidOrders = (clone $orders)
            ->where('payment_status', 'paid')
            ->where('order_status', '!=', 'cancelled');

        $summary = [
            'total_orders' => (clone $orders)->count(),
            'completed_orders' => (clone $orders)->where('order_status', 'completed')->count(),
            'cancelled_orders' => (clone $orders)->where('order_status', 'cancelled')->count(),
            'pending_orders' => (clone $orders)->whereIn('order_status', ['pending', 'processing'])->count(),
            'paid_orders' => (clone $paidOrders)->count(),
            'paid_revenue' => (float) (clone $paidOrders)->sum('total_amount'),
        ];

        $summary['average_paid_order'] = $summary['paid_orders'] > 0
            ? round($summary['paid_revenue'] / $summary['paid_orders'], 2)
            : 0;

        $dateExpression = match ($period) {
            'weekly' => "DATE_FORMAT(created_at, '%x-W%v')",
            'monthly' => "DATE_FORMAT(created_at, '%Y-%m')",
            default => 'DATE(created_at)',
        };

        $trend = DB::table('orders')
            ->selectRaw("$dateExpression as period")
            ->selectRaw('COUNT(*) as total_orders')
            ->selectRaw("SUM(CASE WHEN payment_status = 'paid' AND order_status != 'cancelled' THEN total_amount ELSE 0 END) as paid_revenue")
            ->whereBetween('created_at', [$from, $to])
            ->groupBy('period')
            ->orderBy('period')
            ->get()
            ->map(fn ($row) => [
                'period' => $row->period,
                'total_orders' => (int) $row->total_orders,
                'paid_revenue' => (float) $row->paid_revenue,
            ]);

        $topProducts = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->select('order_items.product_name')
            ->selectRaw('SUM(order_items.quantity) as quantity_sold')
            ->selectRaw('SUM(order_items.subtotal) as sales_value')
            ->whereBetween('orders.created_at', [$from, $to])
            ->where('orders.payment_status', 'paid')
            ->where('orders.order_status', '!=', 'cancelled')
            ->groupBy('order_items.product_name')
            ->orderByDesc('quantity_sold')
            ->limit(10)
            ->get()
            ->map(fn ($row) => [
                'product_name' => $row->product_name,
                'quantity_sold' => (int) $row->quantity_sold,
                'sales_value' => (float) $row->sales_value,
            ]);

        $paymentMethods = DB::table('orders')
            ->selectRaw("COALESCE(NULLIF(payment_method, ''), 'Tidak ditentukan') as payment_method")
            ->selectRaw('COUNT(*) as total_orders')
            ->selectRaw('SUM(total_amount) as total_value')
            ->whereBetween('created_at', [$from, $to])
            ->where('payment_status', 'paid')
            ->where('order_status', '!=', 'cancelled')
            ->groupBy('payment_method')
            ->orderByDesc('total_orders')
            ->get()
            ->map(fn ($row) => [
                'payment_method' => $row->payment_method,
                'total_orders' => (int) $row->total_orders,
                'total_value' => (float) $row->total_value,
            ]);

        $orderStatuses = (clone $orders)
            ->select('order_status')
            ->selectRaw('COUNT(*) as total')
            ->groupBy('order_status')
            ->get()
            ->map(fn ($row) => [
                'status' => $row->order_status,
                'total' => (int) $row->total,
            ]);

        return response()->json([
            'success' => true,
            'message' => 'Laporan penjualan berhasil diambil.',
            'data' => [
                'filters' => [
                    'from' => $from->toDateString(),
                    'to' => $to->toDateString(),
                    'period' => $period,
                ],
                'summary' => $summary,
                'trend' => $trend,
                'top_products' => $topProducts,
                'payment_methods' => $paymentMethods,
                'order_statuses' => $orderStatuses,
            ],
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $validated = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);

        $to = Carbon::parse($validated['to'] ?? now()->toDateString())->endOfDay();
        $from = Carbon::parse($validated['from'] ?? $to->copy()->subDays(29)->toDateString())->startOfDay();

        $orders = Order::query()
            ->whereBetween('created_at', [$from, $to])
            ->with('items:id,order_id,product_name,quantity,subtotal')
            ->latest()
            ->get([
                'id', 'order_number', 'customer_name', 'customer_email',
                'customer_phone', 'created_at', 'order_status', 'payment_status',
                'payment_method', 'subtotal', 'shipping_cost', 'discount_amount',
                'total_amount', 'paid_at',
            ]);

        return response()->streamDownload(function () use ($orders) {
            $output = fopen('php://output', 'w');
            fwrite($output, "\xEF\xBB\xBF");

            fputcsv($output, [
                'Nomor Pesanan', 'Tanggal', 'Nama Pelanggan', 'Email',
                'Telepon', 'Status Pesanan', 'Status Pembayaran',
                'Metode Pembayaran', 'Subtotal', 'Ongkir', 'Diskon',
                'Total Pesanan', 'Dibayar Pada', 'Produk',
            ], ';');

            foreach ($orders as $order) {
                $products = $order->items
                    ->map(fn ($item) => $item->product_name . ' x' . $item->quantity)
                    ->implode(', ');

                $values = [
                    $order->order_number,
                    $order->created_at?->format('Y-m-d H:i:s'),
                    $order->customer_name,
                    $order->customer_email,
                    $order->customer_phone,
                    $order->order_status,
                    $order->payment_status,
                    $order->payment_method,
                    (float) $order->subtotal,
                    (float) $order->shipping_cost,
                    (float) $order->discount_amount,
                    (float) $order->total_amount,
                    $order->paid_at?->format('Y-m-d H:i:s'),
                    $products,
                ];

                foreach ([0, 2, 3, 4, 5, 6, 7, 13] as $index) {
                    if (is_string($values[$index]) && preg_match('/^[=+@\\-\\t\\r]/', $values[$index])) {
                        $values[$index] = "'" . $values[$index];
                    }
                }

                fputcsv($output, $values, ';');
            }

            fclose($output);
        }, 'malang-elektronik-laporan-penjualan-' . now()->format('Ymd-His') . '.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
        ]);
    }
}
