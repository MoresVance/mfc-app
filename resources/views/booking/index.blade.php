@extends('layouts.app', ['title' => 'My Bookings'])

@push('styles')
    <link rel="stylesheet" href="/assets/css/booking.css">
@endpush

@section('content')
<div class="bk-page">
    <div class="bk-container">
        <div class="bk-hero">
            <div>
                <p class="bk-kicker">Booking Dashboard</p>
                <h1 class="bk-title">Hello, {{ auth()->user()->name }}</h1>
                <p class="bk-subtitle">Track requests, see statuses, and start a new booking whenever you’re ready.</p>
            </div>
            <a href="{{ route('bookings.create') }}" class="bk-primary-btn">Start booking</a>
        </div>

        @if ($bookings->count() === 0)
            <div class="bk-empty-state">
                <div class="bk-empty-icon">🎈</div>
                <h2>No bookings yet</h2>
                <p>Start booking to send your first request to MFC.</p>
                <a href="{{ route('bookings.create') }}" class="bk-primary-btn">Start booking</a>
            </div>
        @else
            <div class="bk-grid">
                @foreach ($bookings as $booking)
                    <a href="{{ route('bookings.show', $booking) }}" class="bk-card">
                        <div class="bk-card-top">
                            <div>
                                <h3>{{ $booking->contact_name }}</h3>
                                <p>{{ $booking->event_date->format('M j, Y') }}</p>
                            </div>
                            <div style="text-align:right">
                                <span class="bk-status bk-status--{{ $booking->status }}">{{ str_replace('_', ' ', $booking->status) }}</span>
                                @if ($booking->admin_notes)
                                    <div class="bk-admin-note-short" title="Admin note">!</div>
                                @endif
                            </div>
                        </div>
                        <div class="bk-card-body">
                            <span>{{ $booking->services->count() }} service{{ $booking->services->count() === 1 ? '' : 's' }}</span>
                            <strong>{{ $booking->subtotalDisplay() }}</strong>
                        </div>
                    </a>
                @endforeach
            </div>

            <div class="bk-pagination">
                {{ $bookings->links() }}
            </div>
        @endif
    </div>
</div>

@if (session('booking_success'))
<div class="bf-modal-backdrop" id="successModal" role="dialog" aria-modal="true" aria-labelledby="successTitle">
    <div class="bf-modal">
        <div class="bf-modal-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="#2E7D4F" stroke-width="2.5" stroke-linecap="round"><polyline points="4 12 9 17 20 7"/></svg>
        </div>
        <h2 class="bf-modal-title" id="successTitle">Booking submitted!</h2>
        <p class="bf-modal-sub">We will review your request. Check this page for updates on its status.</p>
        <a href="{{ route('bookings.index') }}" class="bf-btn-green" id="successClose">View my bookings</a>
        <a href="{{ route('home') }}" class="bf-btn-link-red">Back to home</a>
    </div>
</div>

@push('scripts')
<script>
(() => {
    const modal = document.getElementById('successModal');
    const close = document.getElementById('successClose');
    const hide = event => { event.preventDefault(); modal.style.display = 'none'; };

    close.focus();
    close.addEventListener('click', hide);
    modal.addEventListener('click', event => { if (event.target === modal) hide(event); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') modal.style.display = 'none'; });
})();
</script>
@endpush
@endif
@endsection
