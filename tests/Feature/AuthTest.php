<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_sign_up(): void
    {
        $this->post('/signup', [
            'name' => 'Ana',
            'email' => 'ana@example.com',
            'password' => 'password1',
            'password_confirmation' => 'password1',
        ])->assertRedirect('/bookings');

        $this->assertAuthenticated();
    }

    public function test_login_is_blocked_after_five_wrong_passwords(): void
    {
        $user = $this->customer();

        for ($i = 0; $i < 5; $i++) {
            $this->post('/login', ['email' => $user->email, 'password' => 'wrong']);
        }

        // Even the right password must wait now.
        $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertSessionHasErrors('email');
        $this->assertGuest();

        $this->travel(61)->seconds();
        $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect('/bookings');
    }
}
