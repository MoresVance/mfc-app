<?php

namespace Tests;

use App\Models\Booking;
use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function customer(): User
    {
        return User::factory()->create(['role' => 'client']);
    }

    protected function admin(): User
    {
        return User::factory()->create(['role' => 'admin']);
    }

    protected function booking(User $user, array $overrides = []): Booking
    {
        return Booking::create($overrides + [
            'user_id' => $user->id,
            'event_date' => today()->addDays(9)->toDateString(),
            'contact_name' => 'Maria Santos',
            'contact_email' => 'maria@example.com',
            'contact_phone' => '0900 000 0000',
            'status' => Booking::STATUS_PENDING,
        ]);
    }
}
