<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        if (!app()->environment('local')) {
            throw new RuntimeException(
                'Initial Super Admin seeder hanya boleh dijalankan di environment local.'
            );
        }

        $name = config('initial-admin.name');
        $email = config('initial-admin.email');
        $password = config('initial-admin.password');

        if (
            !is_string($name) ||
            trim($name) === '' ||
            !is_string($email) ||
            !filter_var($email, FILTER_VALIDATE_EMAIL) ||
            !is_string($password) ||
            strlen($password) < 12
        ) {
            throw new RuntimeException(
                'Konfigurasi Super Admin tidak valid. Periksa INITIAL_SUPER_ADMIN_* di .env.'
            );
        }

        DB::transaction(function () use ($name, $email, $password) {
            $role = Role::where('slug', 'super-admin')
                ->firstOrFail();

            $existingUser = User::where('email', $email)->first();

            if ($existingUser) {
                if ($existingUser->role_id !== $role->id) {
                    throw new RuntimeException(
                        'Email sudah digunakan oleh akun dengan role berbeda. Seeder dibatalkan.'
                    );
                }

                $this->command?->info(
                    'Akun Super Admin sudah tersedia. Tidak ada perubahan password.'
                );

                return;
            }

            $user = new User([
            'name' => $name,
            'email' => $email,
            'password' => $password,
            ]);

            $user->role()->associate($role);
            $user->save();

            $this->command?->info('Akun Super Admin berhasil dibuat.');
        });
    }
}