<?php

namespace Tests\Feature;

use Tests\TestCase;

class HttpsTest extends TestCase
{
    public function test_forms_use_https_behind_a_host_proxy(): void
    {
        $this->withHeaders(['X-Forwarded-Proto' => 'https', 'X-Forwarded-Host' => 'evil.example'])
            ->get('/login')
            ->assertSee('action="https://', false)
            ->assertDontSee('evil.example');
    }
}
