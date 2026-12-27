<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const INDEX_NAME = 'inventory_movements_order_product_type_unique';

    public function up(): void
    {
        // Jangan membuat unique index jika data lama sudah mengandung duplikasi.
        // Berhenti dengan pesan yang jelas agar data dapat diperiksa terlebih dahulu.
        $duplicates = DB::table('inventory_movements')
            ->select('order_id', 'product_id', 'type', DB::raw('COUNT(*) as total'))
            ->whereNotNull('order_id')
            ->whereNotNull('product_id')
            ->groupBy('order_id', 'product_id', 'type')
            ->havingRaw('COUNT(*) > 1')
            ->limit(5)
            ->get();

        if ($duplicates->isNotEmpty()) {
            throw new RuntimeException(
                'Migration inventaris dihentikan: ditemukan pergerakan stok duplikat untuk kombinasi order_id, product_id, dan type. Periksa tabel inventory_movements sebelum menjalankan migration kembali.'
            );
        }

        Schema::table('inventory_movements', function (Blueprint $table) {
            $table->unique(
                ['order_id', 'product_id', 'type'],
                self::INDEX_NAME
            );
        });
    }

    public function down(): void
    {
        Schema::table('inventory_movements', function (Blueprint $table) {
            $table->dropUnique(self::INDEX_NAME);
        });
    }
};
