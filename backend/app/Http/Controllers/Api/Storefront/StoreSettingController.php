<?php

namespace App\Http\Controllers\Api\Storefront;

use App\Http\Controllers\Controller;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;

class StoreSettingController extends Controller
{
    public function show(): JsonResponse
    {
        $settings = StoreSetting::query()->firstOrCreate(
            ['id' => 1],
            [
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
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Informasi toko berhasil diambil.',
            'data' => ['settings' => $settings],
        ]);
    }
}
