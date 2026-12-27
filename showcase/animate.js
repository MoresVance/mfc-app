// Decoration only: the page and the list work the same if this file does not load.
// Everything here is skipped for visitors who turned on "reduce motion" on their device.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;

  const COLORS = ['#ffd21f', '#d3202a', '#1583cf', '#2f9e41'];
  const random = (min, max) => min + Math.random() * (max - min);
  const $ = id => document.getElementById(id);
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  // Lets iPhones show the "pressed" look on buttons.
  document.addEventListener('touchstart', () => {}, { passive: true });

  /* 1. Everything below the first screen slides in when it is reached. */
  if ('IntersectionObserver' in window) {
    const watcher = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(({ target }, i) => {
        const delay = Math.min(i, 8) * 45;
        watcher.unobserve(target);
        target.classList.remove('is-waiting');
        target.animate(
          [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }],
          { duration: 420, delay, easing: 'ease-out', fill: 'backwards' },
        );
        if (target.matches('.how li')) {
          target.animate(
            [{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: .6 }, { transform: 'none' }],
            { duration: 500, delay: delay + 150 * [...target.parentNode.children].indexOf(target), easing: 'ease-out', fill: 'backwards', pseudoElement: '::before' },
          );
        }
      });
    }, { rootMargin: '0px 0px -40px' });

    document.querySelectorAll('.section-head > *, .group legend, .group-note, .group li, .tally, .work > h2, figure, .more, .how > h2, .how li, .faq > *, footer > *').forEach(item => {
      // Only hide what the visitor cannot see yet, so nothing blinks.
      if (item.getBoundingClientRect().top < innerHeight) return;
      item.classList.add('is-waiting');
      watcher.observe(item);
    });
  }

  function confetti(x, y, amount) {
    for (let i = 0; i < amount; i++) {
      const piece = document.createElement('i');
      const angle = random(0, Math.PI * 2);
      const reach = random(30, 50 + amount * 2.5);
      const dx = Math.cos(angle) * reach;
      const dy = Math.sin(angle) * reach - 40;
      piece.className = 'confetti';
      piece.style.cssText = `left:${x}px;top:${y}px;background:${COLORS[i % COLORS.length]}`;
      layer.append(piece);
      piece.animate([
        { transform: 'translate(0, 0) rotate(0)', opacity: 1, easing: 'cubic-bezier(.1,.7,.4,1)' },
        { transform: `translate(${dx}px, ${dy}px) rotate(${random(90, 360)}deg)`, opacity: 1, offset: .35, easing: 'ease-in' },
        { transform: `translate(${dx * 1.2}px, ${dy + random(120, 220)}px) rotate(${random(360, 900)}deg)`, opacity: 0 },
      ], { duration: random(900, 1400), fill: 'forwards' }).onfinish = () => piece.remove();
    }
  }

  function burst(item, amount) {
    const box = item.getBoundingClientRect();
    confetti(box.left + box.width / 2, box.top + box.height * .35, amount);
  }

  /* 2. A bunch of balloons floats up beside the big photo. Tap one to pop it. */
  const hero = document.querySelector('.hero');
  const bunch = document.createElement('div');
  bunch.className = 'hero-bunch';
  bunch.setAttribute('aria-hidden', 'true');
  bunch.innerHTML = ['red', 'yellow', 'blue', 'green', 'red'].map(color =>
    `<svg class="balloon ${color}" viewBox="0 0 24 34"><use href="#balloon"/></svg>`).join('');
  hero.append(bunch);
  [...bunch.children].forEach((item, i) => {
    const sway = i % 2 ? 26 : -26;
    const rise = hero.offsetHeight;
    // "add" keeps each balloon's own tilt from the stylesheet.
    item.animate([
      { transform: `translate(0, ${rise}px)` },
      { transform: `translate(${sway}px, ${rise * .4}px)`, offset: .45 },
      { transform: 'translate(0, 0)' },
    ], { duration: 2000 + i * 200, delay: i * 130, easing: 'ease-out', fill: 'backwards', composite: 'add' });
    item.addEventListener('click', () => {
      burst(item, 24);
      document.dispatchEvent(new Event('balloon:pop'));
      item.style.visibility = 'hidden';
    });
  });

  /* 3. A picked balloon flies to the list, or to the bar at the bottom on phones. */
  const bump = item => item.animate(
    [{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'scale(.98)' }, { transform: 'none' }],
    { duration: 350, easing: 'ease-out' },
  );

  document.addEventListener('list:add', ({ detail: { from, to } }) => {
    const start = from.getBoundingClientRect();
    let end = to.getBoundingClientRect();
    const listOnScreen = end.top > 0 && end.bottom < innerHeight;
    if (!listOnScreen) {
      if (!$('bar').offsetWidth) return;
      end = { left: innerWidth / 2 - start.width / 2, top: innerHeight - 70 };
    }
    const item = from.cloneNode(true);
    item.classList.add('is-flying', from.closest('.item').classList[1]);
    item.style.left = start.left + 'px';
    item.style.top = start.top + 'px';
    layer.append(item);
    const dx = end.left - start.left;
    const dy = end.top - start.top;
    item.animate([
      { transform: 'scale(1)' },
      { transform: `translate(${dx * .35}px, ${Math.min(0, dy) * .6 - 60}px) scale(1.5) rotate(${dx > 0 ? 12 : -12}deg)`, offset: .45, easing: 'ease-in' },
      { transform: `translate(${dx}px, ${dy}px) scale(1)` },
    ], { duration: 650, easing: 'ease-out' }).onfinish = () => {
      item.remove();
      if (!listOnScreen) bump($('bar'));
    };
    if (listOnScreen) {
      to.style.animation = 'none';
      to.animate(
        [{ opacity: 0, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.35)', offset: .3 }, { opacity: 1, transform: 'none' }],
        { duration: 350, delay: 630, easing: 'ease-out', fill: 'backwards' },
      );
    }
  });

  /* 4. Taking something off the list pops its balloon. */
  document.addEventListener('list:remove', ({ detail: { from, to } }) => {
    burst(from, 10);
    if (to) burst(to, 10);
  });

  /* 5. Confetti when the list is copied. Facebook opens in a new tab at that moment,
        so if this page is hidden, wait until the visitor comes back to it. */
  let waiting = false;
  function celebrate() {
    waiting = document.hidden;
    if (!waiting) burst($('copy'), 40);
  }
  document.addEventListener('list:copied', () => setTimeout(celebrate, 200));
  document.addEventListener('visibilitychange', () => { if (waiting) celebrate(); });
})();
