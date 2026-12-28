// Move keyboard focus along with in-page navigation.
window.addEventListener('hashchange', () => {
  const target = document.getElementById(location.hash.slice(1));
  if (target) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
});

const header = document.querySelector('header');
const menu = header.querySelector('.menu');
const nav = document.getElementById('navigation');
const mobile = matchMedia('(max-width:800px)');
const links = Array.from(nav.querySelectorAll('a'));
const sections = links.map(link => document.querySelector(link.hash));

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.inert = mobile.matches && !open;
}

function syncLayout() {
  menu.hidden = !mobile.matches;
  setMenu(false);
  document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
  highlightSection();
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

function highlightSection() {
  const top = header.offsetHeight + 2;
  const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
  let active = sections.findLastIndex(section => section.getBoundingClientRect().top <= top);
  // Short sections can share the last screen. Prefer the visible destination.
  if (bottom && scrollY > 0) {
    const target = sections.findIndex(section => '#' + section.id === location.hash &&
      section.getBoundingClientRect().top >= top - 4);
    active = target < 0 ? sections.length - 1 : target;
  }
  links.forEach((link, index) => {
    if (link.hasAttribute('aria-current') === (index === active)) return;
    if (index === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

mobile.addEventListener('change', syncLayout);
new ResizeObserver(syncLayout).observe(header);
window.addEventListener('scroll', highlightSection, { passive:true });
window.addEventListener('hashchange', highlightSection);
syncLayout();

const filters = document.querySelector('#bakes .filters');
const products = document.querySelectorAll('#bakes article');
filters.addEventListener('click', event => {
  const choice = event.target.closest('button');
  if (!choice) return;
  const category = choice.dataset.filter;
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button === choice));
  }
  for (const product of products) {
    product.hidden = category !== 'all' && product.dataset.category !== category;
  }
  highlightSection();
});
filters.hidden = false;

const basket = document.querySelector('#basket');
const toggle = document.querySelector('#basket-toggle');
const viewBasket = document.querySelector('#view-basket');
const storageKey = 'crumb-and-co.basket';
const naira = amount => '₦' + amount.toLocaleString('en-NG');
let saved;
try {
  saved = JSON.parse(localStorage.getItem(storageKey));
} catch {
  // Shopping still works when storage is unavailable.
}

const items = Array.from(products, product => {
  const id = product.dataset.product;
  const name = product.querySelector('h3').textContent;
  const price = Number(product.querySelector('.price').value);
  const quantity = saved?.[id];
  const row = document.querySelector('#item').content.firstElementChild.cloneNode(true);
  const add = product.querySelector('.add');
  const maxQuantity = Math.floor(Number.MAX_SAFE_INTEGER / price / products.length);
  const valid = Number.isSafeInteger(quantity) && quantity > 0 && quantity <= maxQuantity;
  const item = { id, name, price, row, add, quantity: valid ? quantity : 0 };
  row.querySelector('strong').textContent = name;
  document.querySelector('#items').append(row);

  function change(next) {
    if (next > maxQuantity) return;
    item.quantity = Math.max(0, next);
    renderBasket();
    if (!item.quantity) basket.querySelector('.close').focus();
    try {
      localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(items.map(i => [i.id, i.quantity]))));
    } catch {
      // Keep the in-memory basket for this visit.
    }
  }

  add.hidden = false;
  add.setAttribute('aria-label', 'Add to basket: ' + name);
  add.onclick = () => {
    change(item.quantity + 1);
    if (matchMedia('(prefers-reduced-motion:no-preference)').matches) {
      document.querySelector('#count').animate?.(
        [{ transform:'scale(1)' }, { transform:'scale(1.22)' }, { transform:'scale(1)' }],
        { duration:280, easing:'ease-out' }
      );
    }
  };
  for (const [selector, label, delta] of [['.minus', 'Decrease quantity of', -1], ['.plus', 'Increase quantity of', 1], ['.remove', 'Remove', 0]]) {
    const button = row.querySelector(selector);
    button.setAttribute('aria-label', label + ' ' + name);
    button.onclick = () => change(delta ? item.quantity + delta : 0);
  }
  return item;
});

// International WhatsApp number, digits only.
const bakeryNumber = '2348184179505';
const checkout = document.querySelector('#checkout');
const order = document.querySelector('#order');

function updateOrder(total) {
  checkout.hidden = !total || !bakeryNumber;
  if (checkout.hidden) {
    order.removeAttribute('href');
    return;
  }
  const lines = items.filter(item => item.quantity > 0)
    .map(({ name, quantity, price }) => `${quantity} × ${name} — ${naira(quantity * price)}`);
  const message = [
    'Hello Ó ń gbóná Crumb & Co.! I’d like to order:',
    '',
    ...lines,
    '',
    `Total: ${naira(total)}`,
    'Could you confirm availability and payment details?'
  ].join('\n');
  order.href = `https://wa.me/${bakeryNumber}?text=${encodeURIComponent(message)}`;
}

function renderBasket() {
  let count = 0;
  let total = 0;
  for (const { quantity, price, row, add } of items) {
    count += quantity;
    total += quantity * price;
    row.hidden = !quantity;
    row.querySelector('output').value = quantity;
    row.querySelector('b').textContent = naira(quantity * price);
    add.textContent = quantity ? 'Add to basket (' + quantity + ')' : 'Add to basket';
  }
  updateOrder(total);
  document.querySelector('#empty').hidden = count > 0;
  document.querySelector('#total').textContent = naira(total);
  document.querySelector('#count').textContent = count;
  toggle.setAttribute('aria-label', 'View basket, ' + count + (count === 1 ? ' item' : ' items'));
  viewBasket.textContent = count ? `View basket (${count}) · ${naira(total)}` : 'View basket';
}


function openBasket() {
  basket.returnValue = '';
  basket.showModal();
}
for (const button of [toggle, viewBasket]) {
  button.hidden = false;
  button.onclick = openBasket;
}
basket.addEventListener('close', () => {
  if (basket.returnValue === 'shop') {
    const bakes = document.querySelector('#bakes');
    bakes.focus({ preventScroll: true });
    bakes.scrollIntoView();
  }
});
renderBasket();

const shopClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

function openingStatus(date) {
  const { weekday, hour, minute } = Object.fromEntries(
    shopClock.formatToParts(date).map(part => [part.type, part.value])
  );
  const minutes = Number(hour) * 60 + Number(minute);
  if (weekday !== 'Mon' && minutes >= 420 && minutes < 900) {
    return minutes >= 870
      ? ['soon', 'Closing soon · Closes at 3pm']
      : ['open', 'Open now · Closes at 3pm'];
  }
  if (weekday !== 'Mon' && minutes < 420) return ['closed', 'Closed · Opens today at 7am'];
  if (weekday === 'Sun') return ['closed', 'Closed · Opens Tuesday at 7am'];
  return ['closed', 'Closed · Opens tomorrow at 7am'];
}

function updateOpeningStatus() {
  const [state, message] = openingStatus(new Date());
  for (const badge of document.querySelectorAll('.shop-status')) {
    if (badge.textContent === message) continue;
    badge.dataset.state = state;
    badge.textContent = message;
    badge.hidden = false;
  }
  const sign = document.querySelector('#door-status');
  const closed = state === 'closed';
  const label = closed ? 'CLOSED' : 'OPEN';
  if (sign.textContent === label) return;
  sign.textContent = label;
  sign.setAttribute('font-size', closed ? '10' : '13');
}

updateOpeningStatus();
setInterval(updateOpeningStatus, 15000);
document.addEventListener('visibilitychange', updateOpeningStatus);

const gallery = Array.from(document.querySelectorAll('.gallery button'));
const viewer = document.querySelector('#viewer');
const preview = document.querySelector('#preview');
let currentPhoto = 0;

function showPhoto(index) {
  currentPhoto = (index + gallery.length) % gallery.length;
  const button = gallery[currentPhoto];
  const image = button.firstElementChild.cloneNode(true);
  if (image.tagName === 'IMG') {
    image.sizes = '(max-width:866px) 90vw, 780px';
    image.loading = 'eager';
  }
  preview.replaceChildren(image);
  viewer.querySelector('strong').textContent = button.textContent.trim();
}

gallery.forEach((button, index) => {
  const photo = button.querySelector('img');
  function useIllustration() {
    const drawing = document.querySelector(`[data-product="${button.dataset.fallback}"] svg`);
    photo.replaceWith(drawing.cloneNode(true));
    if (viewer.open && currentPhoto === index) showPhoto(index);
  }
  photo.addEventListener('error', useIllustration, { once:true });
  if (photo.complete && !photo.naturalWidth) useIllustration();
  button.onclick = () => {
    showPhoto(index);
    viewer.showModal();
  };
});
const [previousPhoto, nextPhoto] = viewer.querySelectorAll('.viewer-controls button');
previousPhoto.onclick = () => showPhoto(currentPhoto - 1);
nextPhoto.onclick = () => showPhoto(currentPhoto + 1);
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') previousPhoto.click();
  if (event.key === 'ArrowRight') nextPhoto.click();
});

document.getElementById('year').textContent = new Date().getFullYear();
