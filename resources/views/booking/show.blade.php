@extends('layouts.app', ['title' => 'Booking Details'])

@push('styles')
    <link rel="stylesheet" href="/assets/css/booking-details.css">
@endpush

@section('content')
<div class="bd-page">
    <div class="bd-container">
    @if (session('success'))
        <div class="bd-error bd-success" style="margin-bottom:16px;">
            {{ session('success') }}
        </div>
    @endif
    <div class="bd-header">
        <h1 class="bd-title">Booking Details</h1>
        <a href="{{ route('bookings.index') }}" class="back-btn" aria-label="Back to bookings">
            <span aria-hidden="true">&#8592;</span>
        </a>
    </div>

    <div class="bd-card bd-stack">
        <div class="bd-row"><span class="bd-label">Status:</span> <span>{{ ucfirst(str_replace('_', ' ', $booking->status)) }}</span></div>
        <div class="bd-row"><span class="bd-label">Event date:</span> <span>{{ $booking->event_date->toFormattedDateString() }}</span></div>
        <div class="bd-row"><span class="bd-label">Contact:</span> <span>{{ $booking->contact_name }} · {{ $booking->contact_email }} · {{ $booking->contact_phone }}</span></div>
        <div class="bd-row"><span class="bd-label">Details:</span> <span>{{ $booking->event_details ?: 'None' }}</span></div>

        @if ($booking->admin_notes)
            <div class="bd-row">
                <span class="bd-label">Admin note:</span>
                <div class="bd-admin-note">{{ $booking->admin_notes }}</div>
            </div>
        @endif

        <div>
            <h2 class="bd-section-title">Services</h2>
            <ul class="bd-list">
                @foreach ($booking->services as $service)
                    <li>{{ $service->name }} x {{ $service->pivot->quantity }} ({{ (int) $service->pivot->unit_price === 0 ? 'Custom quote' : '₱' . number_format($service->pivot->unit_price) }})</li>
                @endforeach
            </ul>
        </div>

        <div class="bd-total">
            Subtotal: {{ $booking->subtotalDisplay() }}
        </div>

        @if ($booking->paymentProof)
            <div class="bd-row">
                <span class="bd-label">Payment proof:</span>
                <span><a href="{{ route('bookings.payment-proof', $booking) }}" target="_blank" class="bd-link">View file</a> (uploaded {{ $booking->paymentProof->uploaded_at->format('M j, Y g:i A') }})</span>
            </div>
        @endif
    </div>

    @if ($booking->acceptsPaymentProof())
    <form method="POST" action="{{ route('bookings.upload-payment', $booking) }}" enctype="multipart/form-data" class="bd-form bd-card bd-stack">
        @csrf
        <h2 class="bd-section-title">Upload payment proof</h2>
        <div class="bd-field">
            <input type="file" name="payment_file" class="bd-file" accept=".jpg,.jpeg,.png,.pdf" aria-label="Payment proof file" required>
            <span class="bd-muted">JPG, PNG or PDF, up to 5 MB.</span>
            @error('payment_file')<span class="bd-error">{{ $message }}</span>@enderror
        </div>
        <button type="submit" class="bd-button">Upload</button>
    </form>
    @endif
    </div>
</div>
@endsection