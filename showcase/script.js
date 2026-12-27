// The party list: adds up what was tapped and turns it into a message.
// Nothing is stored or sent anywhere until the visitor sends the message themselves.
const PHONE = '+639209687403';
const FACEBOOK = 'https://www.facebook.com/profile.php?id=100057537996091';

const $ = id => document.getElementById(id);
const form = $('planner');
const boxes = [...form.querySelectorAll('input[type=checkbox]')];
const peso = amount => '₱' + amount.toLocaleString('en-US');

function summary() {
  const picked = boxes.filter(box => box.checked);
  const sum = picked.reduce((total, box) => total + Number(box.dataset.price), 0);
  const quotes = picked.filter(box => box.dataset.price === '0').length;
  const from = quotes > 0 || picked.some(box => 'from' in box.dataset);

  const totalAt = amount => sum
    ? (from ? 'From ' : '') + peso(amount) + (quotes ? ` + ${quotes} to quote` : '')
    : 'We will quote this';

  return { picked, sum, totalAt, total: totalAt(sum) };
}

// The total on screen counts up or down to the new amount.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let shown = null;
let frame;
function showTotal({ picked, sum, totalAt, total }) {
  const start = shown;
  const began = performance.now();
  const write = amount => { shown = amount; $('total').textContent = totalAt(amount); };
  const step = time => {
    const part = Math.min(1, Math.max(0, (time - began) / 400));
    write(Math.round(start + (sum - start) * part));
    if (part < 1) frame = requestAnimationFrame(step);
  };
  cancelAnimationFrame(frame);
  if (start === null || start === sum || calm.matches) write(sum);
  else frame = requestAnimationFrame(step);
  // Screen readers hear only the final amount, not every number on the way.
  $('total-say').textContent = picked.length ? total : '';
}

function priceOf(box) {
  const price = Number(box.dataset.price);
  if (!price) return 'to quote';
  return ('from' in box.dataset ? 'from ' : '') + peso(price);
}

function message() {
  const { picked, total } = summary();
  const lines = ['Hi MFC! I would like to ask about a party.'];
  if ($('date').value) lines.push('Date: ' + $('date').value);
  if ($('venue').value.trim()) lines.push('Venue: ' + $('venue').value.trim());
  if (picked.length) {
    lines.push('', ...picked.map(box => `- ${box.value} (${priceOf(box)})`), '', 'Estimate: ' + total);
  }
  // Plain "P" keeps the text message short and cheap to send.
  return lines.join('\n').replaceAll('₱', 'P');
}

function balloon(box) {
  const svg = box.nextElementSibling.cloneNode(true);
  svg.classList.add(box.closest('.item').classList[1]);
  svg.dataset.name = box.value;
  return svg;
}

function render(changed) {
  const list = summary();
  const { picked } = list;
  let added;

  $('picked').replaceChildren(...picked.map(box => {
    const row = document.createElement('li');
    const name = document.createElement('span');
    const price = document.createElement('span');
    name.textContent = box.value;
    price.textContent = priceOf(box);
    row.append(name, price);
    return row;
  }));

  // Only touch the balloon that changed, so the others do not animate again.
  if (changed?.type === 'checkbox') {
    const from = changed.nextElementSibling;
    if (changed.checked) {
      const to = balloon(changed);
      $('bunch').append(to);
      added = { from, to };
    } else {
      const to = $('bunch').querySelector(`[data-name="${changed.value}"]`);
      document.dispatchEvent(new CustomEvent('list:remove', { detail: { from, to } }));
      to?.remove();
    }
  } else if (!changed) {
    $('bunch').replaceChildren(...picked.map(balloon));
  }

  $('empty').hidden = picked.length > 0;
  $('total').hidden = $('bar').hidden = picked.length === 0;
  showTotal(list);
  $('bar-text').textContent = `${picked.length} picked`;
  $('sms').href = `sms:${PHONE}?&body=${encodeURIComponent(message())}`;
  $('copied').textContent = '';
  if (added) document.dispatchEvent(new CustomEvent('list:add', { detail: added }));
}

// Copy right inside the click, before Facebook opens and takes over the screen.
async function copy(text) {
  const button = document.activeElement;
  const area = document.createElement('textarea');
  area.value = text;
  area.readOnly = true;
  // 16px text stops iPhones from zooming in on the box.
  area.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px';
  document.body.append(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  button?.focus({ preventScroll: true });
  if (!copied) await navigator.clipboard.writeText(text);
}

form.addEventListener('input', event => render(event.target));
form.addEventListener('submit', event => event.preventDefault());

$('copy').addEventListener('click', async () => {
  const copying = copy(message());
  window.open(FACEBOOK, '_blank', 'noopener');
  try {
    await copying;
    $('copied').textContent = 'List copied. Paste it in a message to us on Facebook.';
    document.dispatchEvent(new Event('list:copied'));
  } catch {
    $('copied').textContent = 'Could not copy the list. Please call or text us instead.';
  }
});

// The floating bar points down to the list, so hide it once the list is reached.
function placeBar() {
  const reached = $('list').getBoundingClientRect().top < innerHeight - 120;
  $('bar').style.visibility = reached ? 'hidden' : 'visible';
}
addEventListener('scroll', placeBar, { passive: true });
addEventListener('resize', placeBar);
placeBar();

const now = new Date();
$('date').min = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
render();
