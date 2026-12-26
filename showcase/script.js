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

  let total = sum ? (from ? 'From ' : '') + peso(sum) : 'We will quote this';
  if (sum && quotes) total += ` + ${quotes} to quote`;

  return { picked, total };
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
  const { picked, total } = summary();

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
    if (changed.checked) $('bunch').append(balloon(changed));
    else $('bunch').querySelector(`[data-name="${changed.value}"]`)?.remove();
  } else if (!changed) {
    $('bunch').replaceChildren(...picked.map(balloon));
  }

  $('empty').hidden = picked.length > 0;
  $('total').hidden = $('bar').hidden = picked.length === 0;
  $('total').textContent = total;
  $('bar-text').textContent = `${picked.length} picked`;
  $('sms').href = `sms:${PHONE}?&body=${encodeURIComponent(message())}`;
  $('copied').textContent = '';
}

form.addEventListener('input', event => render(event.target));
form.addEventListener('submit', event => event.preventDefault());

$('copy').addEventListener('click', async () => {
  const text = message();
  const tab = window.open(FACEBOOK, '_blank');
  if (tab) tab.opener = null;
  try {
    await navigator.clipboard.writeText(text);
    $('copied').textContent = 'List copied. Paste it in a message to us on Facebook.';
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
