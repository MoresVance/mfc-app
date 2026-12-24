<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Service;
use Database\Seeders\ServiceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookingInputTest extends TestCase
{
    use RefreshDatabase;

    public function test_bad_service_input_shows_an_error_and_saves_nothing(): void
    {
        $this->seed(ServiceSeeder::class);
        $hidden = Service::first();
        $hidden->update(['is_active' => false]);
        $this->actingAs($this->customer());

        $badInputs = [
            'text instead of a list' => 'x',
            'text instead of a service' => ['1' => 'x'],
            'service that does not exist' => ['99999' => ['selected' => 1, 'quantity' => 1]],
            'service that is switched off' => [$hidden->id => ['selected' => 1, 'quantity' => 1]],
        ];

        foreach ($badInputs as $case => $services) {
            $response = $this->post('/bookings', [
                'event_date' => today()->addDays(5)->toDateString(),
                'services' => $services,
                'contact_name' => 'Maria',
                'contact_email' => 'maria@example.com',
                'contact_phone' => '0900 000 0000',
            ]);

            $this->assertSame(302, $response->status(), $case);
            $this->assertTrue(session()->has('errors'), $case);
            $this->get('/bookings/create')->assertOk();
        }

        $this->assertSame(0, Booking::count());
    }
}
