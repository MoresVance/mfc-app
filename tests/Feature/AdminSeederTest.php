<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_no_admin_is_created_without_settings(): void
    {
        config(['admin.email' => null, 'admin.password' => null]);
        $this->seed(AdminUserSeeder::class);

        $this->assertSame(0, User::count());
    }

    public function test_admin_comes_from_settings_and_reseeding_keeps_the_password(): void
    {
        config(['admin.email' => 'owner@example.com', 'admin.password' => 'first-long-password']);
        $this->seed(AdminUserSeeder::class);
        config(['admin.password' => 'second-long-password']);
        $this->seed(AdminUserSeeder::class);

        $this->post('/login', ['email' => 'owner@example.com', 'password' => 'first-long-password'])
            ->assertRedirect('/admin/bookings');
    }
}
