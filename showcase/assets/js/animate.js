// Decoration only: the page and the list work the same if this file does not load.
// Everything here is skipped for visitors who turned on "reduce motion" on their device.
(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;

    const COLORS = ['#c0392b', '#f39c12', '#2980b9', '#27ae60', '#e84393'];
    const random = (min, max) => min + Math.random() * (max - min);

    // Lets phones show the "pressed" look on cards (needed by iPhones).
    document.addEventListener('touchstart', () => {}, { passive: true });

    /* 1. Cards and headings slide up when they scroll into view. */
    if ('IntersectionObserver' in window) {
        const watcher = new IntersectionObserver(entries => {
            entries.filter(entry => entry.isIntersecting).forEach(({ target }, i) => {
                watcher.unobserve(target);
                target.classList.remove('is-waiting');
                target.animate(
                    [{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }],
                    { duration: 450, delay: Math.min(i, 5) * 70, easing: 'ease-out', fill: 'backwards' },
                );
            });
        }, { rootMargin: '0px 0px -40px' });

        document.querySelectorAll('.value-section > *, .packages-section > h2, .section-sub, .pkg-card, .work-photo, .step, .faq-list').forEach(item => {
            // Only hide what the visitor cannot see yet, so nothing blinks.
            if (item.getBoundingClientRect().top < innerHeight) return;
            item.classList.add('is-waiting');
            watcher.observe(item);
        });
    }

    /* Drawing helpers */
    function balloon(color) {
        const item = document.createElement('span');
        item.className = 'balloon';
        item.style.color = color;
        item.innerHTML = '<svg viewBox="0 0 60 130" aria-hidden="true">'
            + '<path d="M30 76q7 14 0 27t0 27" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>'
            + '<path d="M30 70l-6 9h12z" fill="currentColor"/>'
            + '<ellipse cx="30" cy="36" rx="28" ry="35" fill="currentColor"/>'
            + '<ellipse cx="20" cy="22" rx="6" ry="10" fill="#fff" opacity=".45" transform="rotate(25 20 22)"/></svg>';
        return item;
    }

    // Moving pieces go in a layer that covers the screen but ignores taps.
    function addToScreen(item) {
        const dialog = document.querySelector('dialog[open]');
        let layer = (dialog || document.body).querySelector(':scope > .fx-layer');
        if (!layer) {
            layer = document.createElement('div');
            layer.className = 'fx-layer';
            layer.setAttribute('aria-hidden', 'true');
            (dialog || document.body).append(layer);
        }
        layer.append(item);
    }

    function confetti(x, y, amount) {
        for (let i = 0; i < amount; i++) {
            const piece = document.createElement('i');
            const angle = random(0, Math.PI * 2);
            const reach = random(40, 60 + amount * 2);
            const dx = Math.cos(angle) * reach;
            const dy = Math.sin(angle) * reach - 40;
            piece.className = 'confetti';
            piece.style.cssText = `left:${x}px;top:${y}px;background:${COLORS[i % COLORS.length]}`;
            addToScreen(piece);
            piece.animate([
                { transform: 'translate(0, 0) rotate(0)', opacity: 1, easing: 'cubic-bezier(.1,.7,.4,1)' },
                { transform: `translate(${dx}px, ${dy}px) rotate(${random(90, 360)}deg)`, opacity: 1, offset: .35, easing: 'ease-in' },
                { transform: `translate(${dx * 1.2}px, ${dy + random(120, 220)}px) rotate(${random(360, 900)}deg)`, opacity: 0 },
            ], { duration: random(900, 1400), fill: 'forwards' }).onfinish = () => piece.remove();
        }
    }

    /* 2. Balloons rise in the top banner, rest at the sides, and pop when tapped. */
    const hero = document.querySelector('.hero');
    const sky = document.createElement('div');
    sky.className = 'hero-balloons';
    sky.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 6; i++) {
        const item = balloon(COLORS[i % COLORS.length]);
        sky.append(item);
        item.addEventListener('click', () => {
            const box = item.getBoundingClientRect();
            confetti(box.left + box.width / 2, box.top + box.height * .3, 24);
            document.dispatchEvent(new Event('balloon:pop'));
            // Hide, not remove: the CSS places balloons by their order, so removing one would move the rest.
            item.style.visibility = 'hidden';
        });
    }
    hero.prepend(sky);
    [...sky.children].forEach((item, i) => {
        const sway = i % 2 ? 14 : -14;
        item.animate([
            { transform: `translate(0, ${hero.offsetHeight + 60}px)` },
            { transform: `translate(${sway}px, ${hero.offsetHeight * .4}px) rotate(${sway / 3}deg)`, offset: .45 },
            { transform: 'none' },
        ], { duration: 2600 + i * 180, delay: i * 120, easing: 'ease-out', fill: 'backwards' });
    });

    /* 3. A small balloon flies from the tapped card to "My list", which then bounces. */
    document.addEventListener('list:add', ({ detail: button }) => {
        const open = document.getElementById('listOpen');
        const from = button.getBoundingClientRect();
        const to = open.getBoundingClientRect();
        const item = balloon(COLORS[Math.floor(random(0, COLORS.length))]);
        const x = from.left + from.width / 2 - 15;
        const y = from.top - 40;
        const dx = to.left + to.width / 2 - 15 - x;
        const dy = to.top - 20 - y;
        item.classList.add('balloon--flying');
        item.style.left = x + 'px';
        item.style.top = y + 'px';
        addToScreen(item);
        item.animate([
            { transform: 'scale(.3)', opacity: 0 },
            { transform: 'translateY(-30px) scale(1)', opacity: 1, offset: .3, easing: 'ease-in' },
            { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: .9 },
        ], { duration: 700, easing: 'ease-out' }).onfinish = () => {
            item.remove();
            open.animate(
                [{ transform: 'none' }, { transform: 'scale(1.1)' }, { transform: 'scale(.97)' }, { transform: 'none' }],
                { duration: 350, easing: 'ease-out' },
            );
        };
    });

    /* 4. Confetti when the list is copied. Facebook opens in a new tab at that moment,
          so if this page is hidden, wait until the visitor comes back to it. */
    let waiting = false;
    function celebrate() {
        if (document.hidden) { waiting = true; return; }
        waiting = false;
        const box = document.getElementById('listCopy').getBoundingClientRect();
        if (box.width) confetti(box.left + box.width / 2, box.top, 40);
    }
    document.addEventListener('list:copied', () => setTimeout(celebrate, 200));
    document.addEventListener('visibilitychange', () => { if (waiting) celebrate(); });
})();
