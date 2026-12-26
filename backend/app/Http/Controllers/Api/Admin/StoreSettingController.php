<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreSettingController extends Controller
{
    public function show(): JsonResponse
    {
        $settings = StoreSetting::query()->firstOrCreate(
            ['id' => 1],
            $this->defaults()
        );

        return response()->json([
            'success' => true,
            'message' => 'Pengaturan toko berhasil diambil.',
            'data' => ['settings' => $settings],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'store_name' => ['required', 'string', 'max:150'],
            'tagline' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:5000'],
            'phone' => ['nullable', 'string', 'max:30'],
            'bank_name' => ['nullable', 'string', 'max:100'],
            'bank_account_number' => ['nullable', 'string', 'max:100'],
            'bank_account_name' => ['nullable', 'string', 'max:150'],
            'whatsapp_admin' => ['nullable', 'regex:/^\d{8,20}$/'],
            'whatsapp_service' => ['nullable', 'regex:/^\d{8,20}$/'],
            'whatsapp_videotron' => ['nullable', 'regex:/^\d{8,20}$/'],
            'footer_description' => ['nullable', 'string', 'max:5000'],
            'copyright_text' => ['nullable', 'string', 'max:255'],
        ], [
            'whatsapp_admin.regex' => 'Nomor WhatsApp Admin harus berupa angka dengan kode negara, tanpa tanda + atau spasi.',
            'whatsapp_service.regex' => 'Nomor WhatsApp Servis harus berupa angka dengan kode negara, tanpa tanda + atau spasi.',
            'whatsapp_videotron.regex' => 'Nomor WhatsApp Videotron harus berupa angka dengan kode negara, tanpa tanda + atau spasi.',
        ]);

        $settings = StoreSetting::query()->firstOrCreate(
            ['id' => 1],
            $this->defaults()
        );
        $settings->fill($validated);
        $settings->save();

        return response()->json([
            'success' => true,
            'message' => 'Pengaturan toko berhasil disimpan.',
            'data' => ['settings' => $settings->fresh()],
        ]);
    }

    private function defaults(): array
    {
        return [
            'store_name' => 'MalangElektronik.com',
            'tagline' => 'Mitra Anda Sejak 2001, Teknologi Terpercaya, Layanan Tanpa Batas.',
            'address' => 'Jalan Sarangan 1H (Ruko Sarangan), Lowokwaru, Malang',
            'phone' => '0341-491442',
            'bank_name' => 'BCA',
            'bank_account_number' => '011-347-1007',
            'bank_account_name' => 'RYAN DIRDA FAHRUDIN',
            'whatsapp_admin' => '6281234990155',
            'whatsapp_service' => '6285179723577',
            'whatsapp_videotron' => '62811365806',
            'footer_description' => 'Temukan kebutuhan elektronik Anda dengan pengalaman belanja yang mudah dan nyaman.',
            'copyright_text' => 'MalangElektronik.com. Hak cipta dilindungi.',
        ];
    }
}
