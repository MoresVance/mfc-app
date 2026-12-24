<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminBookingTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_set_every_status(): void
    {
        $booking = $this->booking($this->customer());
        $this->actingAs($this->admin());

        foreach (['approved', 'awaiting_payment', 'confirmed', 'cancelled', 'rejected', 'pending'] as $status) {
            $this->patch("/admin/bookings/{$booking->id}/status", ['status' => $status])->assertRedirect();
            $this->assertSame($status, $booking->fresh()->status);
        }
    }

    public function test_customers_cannot_open_admin_pages(): void
    {
        $this->actingAs($this->customer())->get('/admin/bookings')->assertForbidden();
    }
}
