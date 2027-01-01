<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductEditLock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ProductEditLockController extends Controller
{
    private const LOCK_SECONDS = 120;

    public function acquire(Request $request, Product $product): JsonResponse
    {
        $token = (string) Str::uuid();

        $result = DB::transaction(function () use ($request, $product, $token) {
            Product::query()->whereKey($product->id)->lockForUpdate()->firstOrFail();
            $lock = ProductEditLock::query()->where('product_id', $product->id)->lockForUpdate()->first();

            if ($lock && $lock->expires_at->isFuture()) {
                return null;
            }

            if ($lock) {
                $lock->update([
                    'user_id' => $request->user()->id,
                    'token' => $token,
                    'expires_at' => now()->addSeconds(self::LOCK_SECONDS),
                ]);
            } else {
                ProductEditLock::create([
                    'product_id' => $product->id,
                    'user_id' => $request->user()->id,
                    'token' => $token,
                    'expires_at' => now()->addSeconds(self::LOCK_SECONDS),
                ]);
            }

            return $token;
        });

        if (!$result) {
            return response()->json([
                'success' => false,
                'code' => 'PRODUCT_ALREADY_BEING_EDITED',
                'message' => 'Produk sedang diedit oleh admin lain. Silakan coba kembali setelah proses edit selesai.',
            ], 409);
        }

        return response()->json([
            'success' => true,
            'data' => ['token' => $result, 'expires_in' => self::LOCK_SECONDS],
        ]);
    }

    public function heartbeat(Request $request, Product $product): JsonResponse
    {
        $validated = $request->validate(['token' => ['required', 'uuid']]);
        $updated = ProductEditLock::query()
            ->where('product_id', $product->id)
            ->where('user_id', $request->user()->id)
            ->where('token', $validated['token'])
            ->update(['expires_at' => now()->addSeconds(self::LOCK_SECONDS)]);

        if (!$updated) {
            return response()->json(['success' => false, 'message' => 'Sesi edit produk telah berakhir. Tutup lalu buka kembali form edit.'], 409);
        }

        return response()->json(['success' => true, 'data' => ['expires_in' => self::LOCK_SECONDS]]);
    }

    public function release(Request $request, Product $product): JsonResponse
    {
        $validated = $request->validate(['token' => ['required', 'uuid']]);
        ProductEditLock::query()
            ->where('product_id', $product->id)
            ->where('user_id', $request->user()->id)
            ->where('token', $validated['token'])
            ->delete();

        return response()->json(['success' => true, 'message' => 'Status maintenance produk dinonaktifkan.']);
    }
}
