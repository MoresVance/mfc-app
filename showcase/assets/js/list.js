// "My list": collects what the visitor taps and turns it into a message for Facebook or a text.
// The list is kept only in the visitor's own browser. Nothing is sent until they send it.
(() => {
    const PHONE = '+639209687403';
    const FACEBOOK = 'https://web.facebook.com/profile.php?id=100057537996091';
    const SAVE_KEY = 'mfc-list';
    const MAX = 99;

    const $ = id => document.getElementById(id);
    const dialog = $('listDialog');
    const peso = amount => '₱' + amount.toLocaleString('en-US');

    // Names and prices come from the cards on the page, so there is one place to edit them.
    const services = new Map([...document.querySelectorAll('.pkg-card')].map(card => {
        const price = card.querySelector('.pkg-price').textContent;
        const button = card.querySelector('.btn-block');
        return [card.querySelector('h3').textContent.trim(), {
            price: Number(price.replace(/\D/g, '')),
            from: price.includes('+'),
            button,
            label: button.textContent,
        }];
    }));

    const list = new Map();
    try {
        for (const [name, quantity] of JSON.parse(localStorage.getItem(SAVE_KEY)) || []) {
            if (services.has(name) && quantity >= 1 && quantity <= MAX) list.set(name, Math.floor(quantity));
        }
    } catch { /* No saved list, or the browser blocks saving. Start empty. */ }

    const lineText = (name, quantity) => {
        const { price, from } = services.get(name);
        return (from ? 'from ' : '') + peso(price * quantity);
    };

    function total() {
        let sum = 0;
        let from = false;
        list.forEach((quantity, name) => {
            sum += services.get(name).price * quantity;
            from = from || services.get(name).from;
        });
        return { sum, prefix: from ? 'from ' : '' };
    }

    const totalText = () => total().prefix + peso(total().sum);

    // The total on screen counts up or down to the new amount.
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let shown = null;
    let frame;
    function showTotal() {
        const { sum, prefix } = total();
        const start = shown;
        const began = performance.now();
        const write = amount => {
            shown = amount;
            $('listTotal').textContent = $('listOpenTotal').textContent = prefix + peso(amount);
        };
        const step = now => {
            const part = Math.min(1, Math.max(0, (now - began) / 400));
            write(Math.round(start + (sum - start) * part));
            if (part < 1) frame = requestAnimationFrame(step);
        };
        cancelAnimationFrame(frame);
        if (start === null || start === sum || calm.matches) write(sum);
        else frame = requestAnimationFrame(step);
        // Screen readers hear only the final amount, not every number on the way.
        $('listTotalSay').textContent = totalText();
    }

    function message() {
        const lines = ['Hi MFC! I would like to ask about a party.'];
        if ($('listDate').value) lines.push('Date: ' + $('listDate').value);
        if ($('listVenue').value.trim()) lines.push('Venue: ' + $('listVenue').value.trim());
        if (list.size) {
            lines.push('');
            list.forEach((quantity, name) => lines.push(`- ${name}${quantity > 1 ? ' x' + quantity : ''} (${lineText(name, quantity)})`));
            lines.push('', 'Estimate: ' + totalText());
        }
        return lines.join('\n');
    }

    function stepButton(name, sign, label) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = sign;
        button.setAttribute('aria-label', label);
        button.dataset.name = name;
        button.dataset.step = sign === '+' ? 1 : -1;
        return button;
    }

    function row([name, quantity]) {
        const item = document.createElement('li');
        const title = document.createElement('span');
        const price = document.createElement('small');
        const stepper = document.createElement('span');
        const count = document.createElement('span');

        title.className = 'list-name';
        title.textContent = name;
        price.textContent = lineText(name, quantity);
        title.append(price);
        count.className = 'list-count';
        count.textContent = quantity;
        stepper.className = 'list-stepper';
        stepper.append(
            stepButton(name, '−', quantity > 1 ? `One less ${name}` : `Remove ${name}`),
            count,
            stepButton(name, '+', `One more ${name}`),
        );
        item.append(title, stepper);
        return item;
    }

    function updateMessage() {
        // Plain "P" keeps the text message short and cheap to send.
        const link = `sms:${PHONE}?&body=${encodeURIComponent(message().replaceAll('₱', 'P'))}`;
        $('listText').href = $('text-us').href = link;
        $('listStatus').textContent = '';
    }

    function render() {
        $('listItems').replaceChildren(...[...list].map(row));
        $('listEmpty').hidden = list.size > 0;
        $('listFilled').hidden = list.size === 0;

        $('listOpen').hidden = list.size === 0;
        $('listOpenText').textContent = `My list (${list.size})`;
        showTotal();

        services.forEach(({ button, label }, name) => {
            const added = list.has(name);
            button.textContent = added ? '✓ Added, view list' : label;
            button.classList.toggle('is-added', added);
        });

        try { localStorage.setItem(SAVE_KEY, JSON.stringify([...list])); } catch { /* Still works, just not saved. */ }
        updateMessage();
    }

    const openList = () => { if (!dialog.open) dialog.showModal(); };

    // Copy right inside the click, before Facebook opens and takes over the screen.
    async function copy(text) {
        const button = document.activeElement;
        const area = document.createElement('textarea');
        area.value = text;
        area.readOnly = true;
        // 16px text stops iPhones from zooming in on the box.
        area.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px';
        dialog.append(area);
        area.select();
        const copied = document.execCommand('copy');
        area.remove();
        button?.focus({ preventScroll: true });
        if (!copied) await navigator.clipboard.writeText(text);
    }

    services.forEach(({ button }, name) => {
        button.setAttribute('role', 'button');
        button.addEventListener('click', event => {
            event.preventDefault();
            if (list.has(name)) return openList();
            list.set(name, 1);
            render();
            document.dispatchEvent(new CustomEvent('list:add', { detail: button }));
        });
    });

    document.querySelectorAll('.js-open-list').forEach(link => link.addEventListener('click', event => {
        event.preventDefault();
        openList();
    }));

    $('listOpen').addEventListener('click', openList);
    document.querySelectorAll('.js-close-list').forEach(item => item.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

    $('listItems').addEventListener('click', event => {
        const { name, step } = event.target.dataset;
        if (!step) return;
        const quantity = Math.min(MAX, list.get(name) + Number(step));
        if (quantity < 1) list.delete(name);
        else list.set(name, quantity);
        render();
        // The buttons were redrawn, so put the keyboard focus back where it was.
        const again = [...$('listItems').querySelectorAll('button')].find(b => b.dataset.name === name && b.dataset.step === step);
        (again || $('listClose')).focus();
    });

    $('listDate').addEventListener('input', updateMessage);
    $('listVenue').addEventListener('input', updateMessage);

    $('listCopy').addEventListener('click', async () => {
        const copying = copy(message());
        window.open(FACEBOOK, '_blank', 'noopener');
        try {
            await copying;
            $('listStatus').textContent = 'List copied! On Facebook, tap Message and paste it.';
            document.dispatchEvent(new Event('list:copied'));
        } catch {
            $('listStatus').textContent = 'The list could not be copied. Please text or call us instead.';
        }
    });

    const now = new Date();
    $('listDate').min = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    render();
})();
