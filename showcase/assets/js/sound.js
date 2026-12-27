// Three soft sounds: a balloon pops, something is added to the list, the list is copied.
// They only play after a tap, and the speaker button at the top turns them off.
// The page works the same if this file does not load.
(() => {
    const FOLDER = '/assets/sounds/';
    const SAVE_KEY = 'mfc-sound';
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;

    // Visitors who asked their device for less motion start with the sound off.
    let on = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { on = (localStorage.getItem(SAVE_KEY) || (on ? 'on' : 'off')) === 'on'; } catch { /* The browser blocks saving. */ }

    // Fetch the files early (about 70 KB). Browsers only allow the player itself after a tap.
    const files = Object.fromEntries(['pop', 'add', 'done'].map(name =>
        [name, fetch(FOLDER + name + '.wav').then(answer => answer.ok ? answer.arrayBuffer() : null).catch(() => null)]));
    const ready = {};
    let player;

    function wake() {
        if (!on) return;
        if (!player) {
            try { player = new Audio(); } catch { on = false; return; }
            for (const name in files) {
                ready[name] = files[name].then(data => data && player.decodeAudioData(data)).catch(() => null);
            }
        }
        if (player.state !== 'running') return player.resume().catch(() => {});
    }

    async function play(name) {
        if (!on) return;
        const asked = performance.now();
        const awake = wake();
        const sound = await ready[name];
        await awake;
        // Better no sound than a late one, or several at once.
        if (!sound || !on || document.hidden || player.state !== 'running' || performance.now() - asked > 400) return;
        const source = player.createBufferSource();
        source.buffer = sound;
        source.connect(player.destination);
        source.start();
    }

    document.addEventListener('pointerdown', wake, { passive: true });
    document.addEventListener('balloon:pop', () => play('pop'));
    document.addEventListener('list:add', () => play('add'));

    // Facebook opens in a new tab when the list is copied. Like the confetti, wait until the visitor is back.
    let waiting = false;
    const copied = () => {
        waiting = document.hidden;
        if (!waiting) play('done');
    };
    document.addEventListener('list:copied', () => setTimeout(copied, 200));
    document.addEventListener('visibilitychange', () => { if (waiting) copied(); });

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sound-btn';
    button.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        + '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path class="is-on" d="M15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/><path class="is-off" d="M16 9.500l5 5M21 9.500l-5 5"/></svg>';
    const show = () => {
        button.classList.toggle('is-muted', !on);
        button.setAttribute('aria-pressed', String(on));
        button.title = on ? 'Sound is on' : 'Sound is off';
    };
    button.setAttribute('aria-label', 'Sound');
    button.addEventListener('click', () => {
        on = !on;
        try { localStorage.setItem(SAVE_KEY, on ? 'on' : 'off'); } catch { /* Still works, just not saved. */ }
        show();
        play('add');
    });
    show();
    document.querySelector('.nav-actions').prepend(button);
})();
