<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminBookingListTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_reach_older_bookings(): void
    {
        $customer = $this->customer();
        $this->booking($customer, ['contact_name' => 'Oldest Booking']);

        for ($i = 0; $i < 20; $i++) {
            $this->booking($customer);
        }

        $this->actingAs($this->admin());
        $this->get('/admin/bookings')->assertDontSee('Oldest Booking')->assertSee('page=2');
        $this->get('/admin/bookings?page=2')->assertSee('Oldest Booking');
    }

    public function test_search_ignores_capital_letters(): void
    {
        $this->booking($this->customer(), ['contact_name' => 'Maria Santos']);

        $this->actingAs($this->admin());
        $this->get('/admin/bookings?search=mARIA')->assertSee('Maria Santos');
        $this->get('/admin/bookings?search=pedro')->assertSee('No bookings found.');
    }
}
