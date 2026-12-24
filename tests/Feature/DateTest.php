<?php

namespace Tests\Feature;

use DateTime;
use DateTimeZone;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DateTest extends TestCase
{
    use RefreshDatabase;

    public function test_today_is_the_philippine_date_early_in_the_morning(): void
    {
        $this->travelTo(new DateTime('2026-12-25 06:00:00', new DateTimeZone('Asia/Manila')));

        $this->actingAs($this->customer())->get('/bookings/create')->assertSee('min="2026-12-25"', false);
    }

    public function test_calendar_opens_the_right_month_on_the_31st(): void
    {
        $this->travelTo(new DateTime('2026-12-31 10:00:00', new DateTimeZone('Asia/Manila')));

        $this->get('/availability?month=2027-02')->assertSee('February 2027');
        $this->get('/availability?month=nonsense')->assertSee('December 2026');
    }
}
