<?php

namespace Tests\Feature;

use App\Models\PaymentProof;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PaymentProofTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake(PaymentProof::DISK);
        Storage::fake('public');
    }

    private function pdf(): array
    {
        return ['payment_file' => UploadedFile::fake()->create('proof.pdf', 10, 'application/pdf')];
    }

    public function test_owner_and_admin_can_open_the_proof_but_others_cannot(): void
    {
        $owner = $this->customer();
        $booking = $this->booking($owner);
        $url = "/bookings/{$booking->id}/payment-proof";

        $this->actingAs($owner)->from("/bookings/{$booking->id}")->followingRedirects()
            ->post("/bookings/{$booking->id}/upload-payment", $this->pdf())
            ->assertSee('Payment proof uploaded successfully.')
            ->assertSee($url);

        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->get($url)->assertOk();
        $this->actingAs($this->admin())->get("/admin/bookings/{$booking->id}")->assertSee($url);
        $this->get($url)->assertOk();
        $this->actingAs($this->customer())->get($url)->assertForbidden();
        auth()->logout();
        $this->get($url)->assertRedirect('/login');
    }

    public function test_a_new_upload_replaces_the_old_file(): void
    {
        $booking = $this->booking($this->customer());
        $this->actingAs($booking->user);

        $this->post("/bookings/{$booking->id}/upload-payment", $this->pdf());
        $this->post("/bookings/{$booking->id}/upload-payment", $this->pdf());

        $this->assertCount(1, Storage::disk(PaymentProof::DISK)->allFiles());
    }

    public function test_closed_and_confirmed_bookings_keep_their_status(): void
    {
        $user = $this->customer();
        $this->actingAs($user);

        foreach (['cancelled', 'rejected', 'confirmed'] as $status) {
            $booking = $this->booking($user, ['status' => $status]);
            $this->post("/bookings/{$booking->id}/upload-payment", $this->pdf())->assertSessionHasErrors('payment_file');
            $this->assertSame($status, $booking->fresh()->status);
            $this->flushSession();
            $this->actingAs($user)->get("/bookings/{$booking->id}")->assertDontSee('Upload payment proof');
        }
    }
}
