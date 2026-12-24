<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Service;
use Database\Seeders\ServiceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ServiceSeeder::class);
    }

    private function form(array $overrides = []): array
    {
        return $overrides + [
            'event_date' => today()->addDays(5)->toDateString(),
            'services' => [Service::where('name', 'Clown')->value('id') => ['selected' => 1, 'quantity' => 2]],
            'contact_name' => 'Maria',
            'contact_email' => 'maria@example.com',
            'contact_phone' => '0900 000 0000',
        ];
    }

    public function test_booking_is_saved_and_the_customer_sees_a_confirmation(): void
    {
        $this->actingAs($this->customer())->followingRedirects()
            ->post('/bookings', $this->form())
            ->assertSee('Booking submitted!');

        $this->assertSame(2000, Booking::sole()->subtotal());
    }

    public function test_customers_cannot_open_each_others_bookings(): void
    {
        $booking = $this->booking($this->customer());

        $this->actingAs($this->customer())->get("/bookings/{$booking->id}")->assertForbidden();
    }
}
