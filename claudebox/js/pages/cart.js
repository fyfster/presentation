// @ts-check
import { initLayout, toast } from '../ui/layout.js';
import { cart } from '../lib/cart.js';
import { esc, formatPrice, pieces } from '../lib/format.js';
import { productUrl } from '../ui/product-card.js';
import { IMAGE_DIR } from '../data/products.js';

initLayout({ current: 'cart' });

const root = /** @type {HTMLElement | null} */ (document.querySelector('[data-cart-root]'));
const live = /** @type {HTMLElement | null} */ (document.querySelector('[data-cart-live]'));
const heading = /** @type {HTMLElement | null} */ (document.querySelector('#cart-title'));

/** Anunț discret pentru cititoarele de ecran (fără notificare vizuală). @param {string} text */
function announce(text) {
  if (!live) return;
  live.textContent = '';
  window.setTimeout(() => { live.textContent = text; }, 30);
}

function render() {
  if (!root) return;
  const { lines, count, subtotal } = cart.summary();
  if (!lines.length) {
    root.innerHTML = `
      <div class="cart-empty">
        <img class="cart-empty__img" src="${IMAGE_DIR}cos-gol.svg" alt="" width="420" height="320">
        <h2 class="cart-empty__title">Coșul este gol</h2>
        <p>Alege un produs din catalog ca să vezi aici cantitățile și totalul demonstrativ.</p>
        <a class="btn btn--accent" href="produse.html">Descoperă produsele</a>
      </div>`;
    return;
  }
  root.innerHTML = `
    <div class="cart-layout">
      <section aria-labelledby="cart-lines-title">
        <h2 id="cart-lines-title" class="visually-hidden">Produse în coș</h2>
        <ul class="cart-lines">
          ${lines.map((l) => {
            const name = `${l.product.type} ${l.product.name}`;
            const full = `${name}${l.optionText ? ` (${l.optionText})` : ''}`;
            const qid = `q-${l.key.replace(/[^a-z0-9]/gi, '-')}`;
            return `
              <li class="cart-line" data-key="${esc(l.key)}">
                <div class="cart-line__media" style="--tone:${esc(l.product.tone)}"><img src="${esc(l.product.images[0].src)}" alt="" loading="lazy"></div>
                <div class="cart-line__info">
                  <h3 class="cart-line__name"><a href="${productUrl(l.product)}">${esc(name)}</a></h3>
                  ${l.optionText ? `<p class="cart-line__opts">${esc(l.optionText)}</p>` : ''}
                  <p class="cart-line__unit">${esc(formatPrice(l.unitPrice))} / buc.</p>
                </div>
                <div class="qty qty--compact">
                  <label class="visually-hidden" for="${qid}">Cantitate pentru ${esc(full)}</label>
                  <div class="qty__control">
                    <button type="button" class="qty__btn" data-action="dec" aria-label="Scade cantitatea pentru ${esc(full)}" ${l.qty <= 1 ? 'disabled' : ''}>−</button>
                    <input id="${qid}" class="qty__input" data-action="set" type="number" inputmode="numeric" min="1" max="${cart.maxQuantity}" step="1" value="${l.qty}">
                    <button type="button" class="qty__btn" data-action="inc" aria-label="Crește cantitatea pentru ${esc(full)}" ${l.qty >= cart.maxQuantity ? 'disabled' : ''}>+</button>
                  </div>
                </div>
                <p class="cart-line__total"><span class="visually-hidden">Total linie: </span>${esc(formatPrice(l.total))}</p>
                <button type="button" class="cart-line__remove" data-action="remove" aria-label="Elimină ${esc(full)} din coș">Elimină</button>
              </li>`;
          }).join('')}
        </ul>
      </section>
      <aside class="cart-summary" aria-labelledby="cart-summary-title">
        <h2 id="cart-summary-title" class="cart-summary__title">Sumar</h2>
        <dl class="cart-summary__rows">
          <div><dt>Produse</dt><dd>${esc(pieces(count))}</dd></div>
          <div><dt>Subtotal</dt><dd>${esc(formatPrice(subtotal))}</dd></div>
          <div><dt>Livrare</dt><dd>Se stabilește înainte de lansare</dd></div>
          <div class="cart-summary__total"><dt>Total demonstrativ</dt><dd data-cart-total>${esc(formatPrice(subtotal))}</dd></div>
        </dl>
        <p class="cart-summary__closed"><strong>Comenzile nu sunt încă deschise.</strong> Nu există un pas de finalizare, nu se fac plăți și nu se trimit date.</p>
        <a class="btn btn--ink btn--block" href="produse.html">Continuă cumpărăturile</a>
        <a class="link-arrow" href="index.html#intrebari">Întrebări despre livrare <span aria-hidden="true">→</span></a>
      </aside>
    </div>`;
}

/** Păstrează focusul pe același control după redesenare. */
function renderKeepingFocus() {
  const active = /** @type {HTMLElement | null} */ (document.activeElement);
  const line = active?.closest('[data-key]');
  const key = line?.getAttribute('data-key');
  const action = active?.getAttribute('data-action');
  render();
  if (key && action) {
    const sel = `[data-key="${CSS.escape(key)}"] [data-action="${action}"]`;
    const target = /** @type {HTMLElement | null} */ (root?.querySelector(sel));
    if (target && !target.hasAttribute('disabled')) target.focus();
    else /** @type {HTMLElement | null} */ (root?.querySelector(`[data-key="${CSS.escape(key)}"] .qty__input`))?.focus();
  }
}

root?.addEventListener('click', (e) => {
  const btn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('button[data-action]'));
  const line = btn?.closest('[data-key]');
  const key = line?.getAttribute('data-key');
  if (!btn || !key) return;
  const current = cart.getLines().find((l) => l.key === key);
  if (!current) return;
  const view = cart.summary().lines.find((l) => l.key === key);
  const name = view ? `${view.product.type} ${view.product.name}${view.optionText ? ` (${view.optionText})` : ''}` : 'Produsul';
  const action = btn.dataset.action;
  if (action === 'inc' || action === 'dec') {
    const next = current.qty + (action === 'inc' ? 1 : -1);
    if (next < 1) return;
    cart.setQty(key, next);
    renderKeepingFocus();
    announce(`${name}: cantitate ${Math.min(next, cart.maxQuantity)}. Total ${formatPrice(cart.summary().subtotal)}.`);
  } else if (action === 'remove') {
    const lines = [...(root?.querySelectorAll('[data-key]') ?? [])];
    const index = lines.indexOf(/** @type {Element} */ (line));
    cart.remove(key);
    render();
    const remaining = /** @type {HTMLElement[]} */ ([...(root?.querySelectorAll('[data-action="remove"]') ?? [])]);
    const next = remaining[Math.min(index, remaining.length - 1)];
    if (next) next.focus();
    else heading?.focus();
    toast(`Am eliminat din coș: ${name}.`, { tone: 'info' });
  }
});

root?.addEventListener('change', (e) => {
  const input = /** @type {HTMLInputElement} */ (e.target);
  if (input.dataset.action !== 'set') return;
  const key = input.closest('[data-key]')?.getAttribute('data-key');
  if (!key) return;
  const value = Math.floor(Number(input.value));
  if (!Number.isFinite(value) || value < 1) {
    // valoare invalidă: revenim la cantitatea existentă, fără să ștergem linia din greșeală
    renderKeepingFocus();
    announce('Cantitatea trebuie să fie cel puțin 1. Pentru a elimina produsul, folosește butonul Elimină.');
    return;
  }
  cart.setQty(key, value);
  renderKeepingFocus();
  announce(`Cantitate actualizată: ${Math.min(value, cart.maxQuantity)}. Total ${formatPrice(cart.summary().subtotal)}.`);
});

// Modificări din alte taburi
cart.subscribe(() => {
  if (!root?.contains(document.activeElement)) render();
});

render();
