// @ts-check
/**
 * Antetul, subsolul și elementele comune tuturor paginilor.
 * Textele vin din js/config.js și js/data/products.js.
 */
import { site, contact, mainNav, infoPages } from '../config.js';
import { products } from '../data/products.js';
import { cart } from '../lib/cart.js';
import { esc, pieces } from '../lib/format.js';

const CART_ICON =
  '<svg class="icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">' +
  '<path d="M3.5 8.5 12 4l8.5 4.5v9L12 22l-8.5-4.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>' +
  '<path d="M3.5 8.5 12 13l8.5-4.5M12 13v9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';

/**
 * @param {{ current?: 'home' | 'catalog' | 'product' | 'cart' | 'info' }} [o]
 */
export function initLayout({ current = 'home' } = {}) {
  applyBrand();
  const header = document.querySelector('[data-site-header]');
  if (header) {
    header.innerHTML = headerHtml(current);
    bindMenu(header);
  }
  const footer = document.querySelector('[data-site-footer]');
  if (footer) footer.innerHTML = footerHtml();
  ensureToastRegion();
  updateCartCount(false);
  cart.subscribe(() => updateCartCount(true));
}

/** Numele scris direct în fișierele HTML (titlu, meta). */
const HTML_BRAND = 'CartonDesign';

/** Pune numele brandului din configurație în titlu, meta și elementele marcate. */
function applyBrand() {
  const name = site.brandName;
  document.querySelectorAll('[data-brand]').forEach((el) => { el.textContent = name; });
  if (name !== HTML_BRAND) {
    document.title = document.title.split(HTML_BRAND).join(name);
    const meta = document.querySelector('meta[name="description"]');
    meta?.setAttribute('content', (meta.getAttribute('content') ?? '').split(HTML_BRAND).join(name));
  }
}

/** Logo tipografic: „CartonDesign” → „Carton” + „Design” în al doilea ton. */
function logoWord() {
  const [first, ...rest] = site.brandName.split(/(?=[A-ZĂÂÎȘȚ])/);
  const second = rest.join('');
  return `<span class="logo__word">${esc(first)}${second ? `<span class="logo__accent">${esc(second)}</span>` : ''}</span>`;
}

/** @param {string} current */
function headerHtml(current) {
  const links = mainNav
    .map((l) => `<li><a class="site-nav__link" href="${esc(l.href)}">${esc(l.label)}</a></li>`)
    .join('');
  const cartCurrent = current === 'cart' ? ' aria-current="page"' : '';
  return `
    <div class="wrap site-header__inner">
      <a class="logo" href="index.html">${logoWord()}<span class="visually-hidden">, pagina principală</span></a>
      <nav id="site-nav" class="site-nav" aria-label="Navigare principală" data-open="false">
        <ul class="site-nav__list">${links}</ul>
      </nav>
      <a class="cart-link" href="cos.html"${cartCurrent} data-cart-link>
        ${CART_ICON}<span class="cart-link__label">Coș</span>
        <span class="cart-link__count" data-cart-count aria-hidden="true">0</span>
        <span class="visually-hidden" data-cart-sr></span>
      </a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">
        <span class="menu-toggle__bars" aria-hidden="true"></span>
        <span class="menu-toggle__label">Meniu</span>
      </button>
    </div>`;
}

/** @param {Element} header */
function bindMenu(header) {
  const toggle = /** @type {HTMLButtonElement | null} */ (header.querySelector('.menu-toggle'));
  const nav = /** @type {HTMLElement | null} */ (header.querySelector('.site-nav'));
  if (!toggle || !nav) return;
  const mq = window.matchMedia('(max-width: 1120px)');

  /** @param {boolean} open @param {boolean} [restoreFocus] */
  const setOpen = (open, restoreFocus = false) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.dataset.open = String(open);
    toggle.querySelector('.menu-toggle__label')?.replaceChildren(open ? 'Închide' : 'Meniu');
    document.body.classList.toggle('menu-open', open);
    if (open) nav.querySelector('a')?.focus();
    else if (restoreFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => {
    if (/** @type {Element} */ (e.target).closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setOpen(false, true);
  });
  document.addEventListener('click', (e) => {
    if (toggle.getAttribute('aria-expanded') === 'true' && !header.contains(/** @type {Node} */ (e.target))) setOpen(false);
  });
  mq.addEventListener('change', () => setOpen(false));
}

function footerHtml() {
  const productLinks = products
    .map((p) => `<li><a href="produs.html?id=${esc(p.id)}">${esc(p.type)} ${esc(p.name)}</a></li>`)
    .join('');
  const siteLinks = mainNav
    .map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`)
    .concat('<li><a href="produse.html">Catalog</a></li>', '<li><a href="cos.html">Coș</a></li>')
    .join('');
  const infoLinks = Object.values(infoPages)
    .map((p) => `<li><a href="${esc(p.href)}">${esc(p.title)}</a>${p.status === 'draft' ? ' <span class="tag tag--draft">în lucru</span>' : ''}</li>`)
    .join('');
  return `
    <div class="wrap site-footer__grid">
      <div class="site-footer__brand">
        <a class="logo logo--footer" href="index.html">${logoWord()}<span class="visually-hidden">, pagina principală</span></a>
        <p>${esc(site.tagline)}</p>
        <p class="site-footer__demo">Magazin demonstrativ: ilustrațiile sunt de concept, iar prețurile și specificațiile sunt orientative. Comenzile nu sunt încă deschise.</p>
      </div>
      <nav class="site-footer__col" aria-labelledby="f-produse"><h2 id="f-produse" class="site-footer__title">Produse</h2><ul>${productLinks}</ul></nav>
      <nav class="site-footer__col" aria-labelledby="f-site"><h2 id="f-site" class="site-footer__title">Site</h2><ul>${siteLinks}</ul></nav>
      <nav class="site-footer__col" aria-labelledby="f-info"><h2 id="f-info" class="site-footer__title">Informații</h2><ul>${infoLinks}</ul></nav>
      <section class="site-footer__col site-footer__contact" id="contact" aria-labelledby="f-contact">
        <h2 id="f-contact" class="site-footer__title">Contact</h2>
        ${contactHtml()}
      </section>
    </div>
    <div class="wrap site-footer__bottom">
      <p>© ${new Date().getFullYear()} ${esc(site.brandName)}</p>
      <p>Ilustrații de concept · Date demonstrative</p>
    </div>
    <p class="site-footer__wordmark" aria-hidden="true" style="--chars:${site.brandName.length}">${esc(site.brandName)}</p>`;
}

function contactHtml() {
  /** @type {string[]} */
  const rows = [];
  if (contact.email) rows.push(`<li><span class="site-footer__k">E-mail</span> <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>`);
  if (contact.phone) rows.push(`<li><span class="site-footer__k">Telefon</span> <a href="tel:${esc(contact.phone.replace(/\s+/g, ''))}">${esc(contact.phone)}</a></li>`);
  if (contact.city) rows.push(`<li><span class="site-footer__k">Oraș</span> ${esc(contact.city)}</li>`);
  if (contact.hours) rows.push(`<li><span class="site-footer__k">Program</span> ${esc(contact.hours)}</li>`);
  if (!rows.length) return `<p class="site-footer__pending"><span class="tag tag--draft">în lucru</span> ${esc(contact.pendingMessage)}</p>`;
  return `<ul class="site-footer__contact-list">${rows.join('')}</ul>`;
}

/** @param {boolean} bump */
function updateCartCount(bump) {
  const n = cart.count();
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = String(n);
    el.classList.toggle('is-empty', n === 0);
    if (bump) {
      el.classList.remove('is-bumped');
      void (/** @type {HTMLElement} */ (el).offsetWidth);
      el.classList.add('is-bumped');
    }
  });
  document.querySelectorAll('[data-cart-sr]').forEach((el) => {
    el.textContent = n === 0 ? ', gol' : `, ${pieces(n)}`;
  });
}

/* ------------------------------------------------------------------ */
/* Notificări                                                          */
/* ------------------------------------------------------------------ */

/** @type {HTMLElement | null} */
let toastRegion = null;
/** @type {number | undefined} */
let toastTimer;

function ensureToastRegion() {
  if (toastRegion) return toastRegion;
  toastRegion = document.createElement('div');
  toastRegion.className = 'toast-region';
  toastRegion.setAttribute('role', 'status');
  toastRegion.setAttribute('aria-live', 'polite');
  toastRegion.setAttribute('aria-atomic', 'true');
  document.body.append(toastRegion);
  return toastRegion;
}

/**
 * Afișează o notificare scurtă, anunțată și cititoarelor de ecran.
 * @param {string} message @param {{ href?: string, linkLabel?: string, tone?: 'ok' | 'info' }} [o]
 */
export function toast(message, { href, linkLabel, tone = 'ok' } = {}) {
  const region = ensureToastRegion();
  window.clearTimeout(toastTimer);
  const link = href ? ` <a class="toast__link" href="${esc(href)}">${esc(linkLabel ?? 'Deschide')}</a>` : '';
  region.innerHTML = `<div class="toast toast--${tone}"><span class="toast__icon" aria-hidden="true"></span><p class="toast__text">${esc(message)}${link}</p></div>`;
  const el = /** @type {HTMLElement} */ (region.firstElementChild);
  requestAnimationFrame(() => el.classList.add('is-visible'));
  const hide = () => {
    el.classList.remove('is-visible');
    window.setTimeout(() => { if (el.isConnected && !el.classList.contains('is-visible')) el.remove(); }, 400);
  };
  const schedule = () => { toastTimer = window.setTimeout(hide, 5000); };
  el.addEventListener('mouseenter', () => window.clearTimeout(toastTimer));
  el.addEventListener('mouseleave', schedule);
  el.addEventListener('focusin', () => window.clearTimeout(toastTimer));
  el.addEventListener('focusout', schedule);
  schedule();
}
