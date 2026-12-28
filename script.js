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
