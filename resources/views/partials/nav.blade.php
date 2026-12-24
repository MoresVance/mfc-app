<nav class="nav" id="mainNav">
    <a href="{{ route('home') }}" class="nav-brand">
        <span class="logo"></span>
        <span class="nav-brand-text">MFC Balloons & Party Needs</span>
    </a>
    <ul class="nav-links" id="navLinks">
        <li><a href="{{ route('home') }}" id="nav-home" class="{{ request()->routeIs('home') ? 'active' : '' }}">Home</a></li>
        <li><a href="{{ route('home') }}#packages-section" id="nav-browse">Browse Services</a></li>
        <li>
            <a
                href="{{ ! auth()->check() ? route('login') : (auth()->user()->isAdmin() ? route('admin.bookings.index') : route('bookings.index')) }}"
                id="nav-bookings"
                class="{{ request()->routeIs('bookings.*') || request()->routeIs('admin.bookings.*') ? 'active' : '' }}"
            >
                {{ auth()->user()?->isAdmin() ? 'All Bookings' : 'My Bookings' }}
            </a>
        </li>
        <li><a href="{{ route('availability') }}" id="nav-availability" class="{{ request()->routeIs('availability') ? 'active' : '' }}">Availability</a></li>
    </ul>
    <div class="nav-actions">
        @auth
            <a class="nav-icon-btn" id="Account" href="{{ auth()->user()->isAdmin() ? route('admin.bookings.index') : route('bookings.index') }}" aria-label="My account"></a>
            <form method="POST" action="{{ route('logout') }}">
                @csrf
                <button type="submit" class="nav-icon-btn" id="Logout" aria-label="Log out"></button>
            </form>
        @else
            <button class="nav-icon-btn" id="Account" aria-label="Log in to my account" onClick="window.location.href='{{ route('login') }}'"></button>
            <button class="nav-icon-btn" id="Logout" aria-label="Log in" onClick="window.location.href='{{ route('login') }}'"></button>
        @endauth
        <button type="button" class="nav-menu-btn" id="navMenuBtn" aria-label="Menu" aria-expanded="false" aria-controls="navLinks">
            <span></span><span></span><span></span>
        </button>
    </div>
</nav>

@push('scripts')
<script>
(() => {
    const nav = document.getElementById('mainNav');
    const button = document.getElementById('navMenuBtn');
    const setOpen = open => {
        nav.classList.toggle('is-open', open);
        button.setAttribute('aria-expanded', String(open));
    };

    button.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    document.getElementById('navLinks').addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', event => { if (event.key === 'Escape') setOpen(false); });
})();
</script>
@endpush
