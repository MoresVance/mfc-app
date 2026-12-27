// Three soft sounds: a balloon pops, something is added to the list, the list is copied.
// They only play after a tap, and the switch at the bottom of the page turns them off.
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

    // The switch is a small text button at the bottom of the page.
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sound-switch';
    const show = () => { button.textContent = on ? 'Turn sound off' : 'Turn sound on'; };
    button.addEventListener('click', () => {
        on = !on;
        try { localStorage.setItem(SAVE_KEY, on ? 'on' : 'off'); } catch { /* Still works, just not saved. */ }
        show();
        play('add');
    });
    show();
    document.querySelector('.footer-bottom').append(' · ', button);
})();
