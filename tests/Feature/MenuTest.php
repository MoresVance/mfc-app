<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MenuTest extends TestCase
{
    use RefreshDatabase;

    public function test_menu_button_is_present_and_admins_are_sent_to_all_bookings(): void
    {
        $this->get('/')->assertSee('id="navMenuBtn"', false)->assertSee('My Bookings');

        $this->actingAs($this->admin())->get('/')
            ->assertSee('All Bookings')
            ->assertSee(route('admin.bookings.index'));
    }
}
