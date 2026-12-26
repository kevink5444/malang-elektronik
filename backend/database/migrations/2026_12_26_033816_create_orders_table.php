<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->string('order_number', 50)->unique();

            // Snapshot pelanggan
            $table->string('customer_name', 150);
            $table->string('customer_email', 150)->nullable();
            $table->string('customer_phone', 30);

            // Snapshot alamat pengiriman
            $table->string('shipping_recipient', 150);
            $table->string('shipping_phone', 30);
            $table->text('shipping_address');
            $table->string('shipping_village', 100)->nullable();
            $table->string('shipping_district', 100)->nullable();
            $table->string('shipping_city', 100);
            $table->string('shipping_province', 100);
            $table->string('shipping_postal_code', 10)->nullable();

            $table->string('shipping_courier', 100)->nullable();
            $table->string('shipping_service', 100)->nullable();
            $table->string('tracking_number', 100)->nullable();

            $table->text('customer_note')->nullable();
            $table->text('admin_note')->nullable();

            // Nilai transaksi
            $table->decimal('subtotal', 15, 2)->default(0);
            $table->decimal('shipping_cost', 15, 2)->default(0);
            $table->decimal('discount_amount', 15, 2)->default(0);
            $table->decimal('total_amount', 15, 2)->default(0);

            // Status pesanan
            $table->string('order_status', 30)->default('pending');

            // Status pembayaran
            $table->string('payment_status', 30)->default('unpaid');
            $table->string('payment_method', 50)->nullable();
            $table->string('payment_reference', 150)->nullable();

            $table->timestamp('paid_at')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamp('shipped_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();

            $table->timestamps();

            $table->index('order_status');
            $table->index('payment_status');
            $table->index('created_at');
            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};