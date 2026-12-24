<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = config('admin.email');
        $password = config('admin.password');

        if (! $email || ! $password) {
            $this->command?->warn('No admin created: set ADMIN_EMAIL and ADMIN_PASSWORD in .env, then seed again.');

            return;
        }

        if (strlen($password) < 12) {
            throw new RuntimeException('ADMIN_PASSWORD must be at least 12 characters.');
        }

        // An existing account is left alone, so seeding again never resets its password.
        User::firstOrCreate(['email' => $email], [
            'name' => 'MFC Admin',
            'password' => Hash::make($password),
            'role' => 'admin',
        ]);
    }
}
