<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoreSetting extends Model
{
    protected $fillable = [
        'store_name',
        'tagline',
        'address',
        'phone',
        'bank_name',
        'bank_account_number',
        'bank_account_name',
        'whatsapp_admin',
        'whatsapp_service',
        'whatsapp_videotron',
        'footer_description',
        'copyright_text',
    ];
}
