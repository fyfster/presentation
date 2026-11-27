// @ts-check
import { site } from '../config.js';
import { initLayout, toast } from '../ui/layout.js';
import { products, getProduct, resolveOptions, unitPrice, optionSummary } from '../data/products.js';
import { productCard, conceptTag } from '../ui/product-card.js';
import { createViewer } from '../ui/viewer.js';
import { cart } from '../lib/cart.js';
import { esc, formatPrice, formatDimensions } from '../lib/format.js';

/** @typedef {import('../data/products.js').Product} Product */

initLayout({ current: 'product' });

const root = /** @type {HTMLElement | null} */ (document.querySelector('[data-product]'));
const product = getProduct(new URLSearchParams(window.location.search).get('id'));

if (root && !product) renderNotFound(root);
if (root && product) renderProduct(root, product);

/** @param {HTMLElement} el */
function renderNotFound(el) {
  document.title = `Produs negăsit · ${site.brandName}`;
  el.innerHTML = `
    <div class="wrap page-head">
      <p class="eyebrow">Produse</p>
      <h1 class="page-title">Produsul nu a fost găsit</h1>
      <p class="page-lede">Linkul poate fi greșit sau produsul nu mai este în catalogul demonstrativ.</p>
      <p><a class="btn btn--accent" href="produse.html">Vezi toate produsele</a></p>
    </div>`;
}

/** @param {HTMLElement} el @param {Product} p */
function renderProduct(el, p) {
  document.title = `${p.type} ${p.name} · ${site.brandName}`;
  document.querySelector('meta[name="description"]')?.setAttribute('content', `${p.type} ${p.name}: ${p.summary}`);
  let options = resolveOptions(p);
  const others = products.filter((o) => o.id !== p.id);
  const thumbs = [
    ...(p.model ? [{ target: 'model', label: 'Interactiv', src: p.images[0].src }] : []),
    ...p.images.map((img, i) => ({ target: String(i), label: img.label, src: img.src })),
  ];

  el.innerHTML = `
    <div class="wrap">
      <nav class="breadcrumb" aria-label="Fir de navigare">
        <ol>
          <li><a href="index.html">Acasă</a></li>
          <li><a href="produse.html">Produse</a></li>
          <li><span aria-current="page">${esc(p.type)} ${esc(p.name)}</span></li>
        </ol>
      </nav>
      <div class="pdp">
        <section class="pdp__gallery" aria-label="Galeria produsului">
          <div class="gallery__stage" style="--tone:${esc(p.tone)}">
            ${p.model ? `<div class="gallery__slide gallery__slide--model" data-slide="model"><div class="viewer" data-viewer></div>${conceptTag()}</div>` : ''}
            ${p.images.map((img, i) => `
              <figure class="gallery__slide" data-slide="${i}" ${p.model || i > 0 ? 'hidden' : ''}>
                <img src="${esc(img.src)}" alt="${esc(img.alt)}" ${i === 0 && !p.model ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
                ${img.concept ? conceptTag() : ''}
              </figure>`).join('')}
          </div>
          <div class="gallery__thumbs" role="group" aria-label="Alege vizualizarea">
            ${thumbs.map((t, i) => `
              <button type="button" class="gallery__thumb" data-target="${t.target}" aria-pressed="${i === 0}">
                <span class="gallery__thumb-img" style="--tone:${esc(p.tone)}"><img src="${esc(t.src)}" alt="" loading="lazy"></span>
                <span class="gallery__thumb-label">${esc(t.label)}</span>
              </button>`).join('')}
          </div>
        </section>

        <section class="pdp__info" aria-labelledby="pdp-title">
          <p class="card__type">${esc(p.type)}</p>
          <h1 id="pdp-title" class="pdp__title">${esc(p.name)}</h1>
          <p class="pdp__summary">${esc(p.summary)}</p>
          <p class="pdp__price"><span data-price>${esc(formatPrice(unitPrice(p, options)))}</span> <span class="tag tag--demo">Preț demonstrativ</span></p>

          <form class="pdp__form" data-form novalidate>
            ${p.options.map((opt) => `
              <fieldset class="choice">
                <legend class="choice__legend">${esc(opt.label)}</legend>
                <div class="choice__list">
                  ${opt.choices.map((c) => `
                    <label class="choice__item">
                      <input type="radio" name="${esc(opt.id)}" value="${esc(c.id)}" ${options[opt.id] === c.id ? 'checked' : ''}>
                      <span>${esc(c.label)}${c.priceDelta ? ` <small>${c.priceDelta > 0 ? '+' : '−'}${esc(formatPrice(Math.abs(c.priceDelta)))}</small>` : ''}</span>
                    </label>`).join('')}
                </div>
              </fieldset>`).join('')}
            <div class="pdp__buy">
              <div class="qty">
                <label class="qty__label" for="pdp-qty">Cantitate</label>
                <div class="qty__control">
                  <button type="button" class="qty__btn" data-step="-1" aria-label="Scade cantitatea">−</button>
                  <input id="pdp-qty" class="qty__input" type="number" inputmode="numeric" min="1" max="${cart.maxQuantity}" step="1" value="1">
                  <button type="button" class="qty__btn" data-step="1" aria-label="Crește cantitatea">+</button>
                </div>
              </div>
              <button type="submit" class="btn btn--accent btn--wide">Adaugă în coș</button>
            </div>
            <p class="fine-print">Magazin demonstrativ: produsul se adaugă în coș, dar comenzile nu sunt încă deschise.</p>
          </form>

          <h2 class="pdp__subtitle">Specificații demonstrative</h2>
          <dl class="spec-list">
            <div><dt>Dimensiuni (L × l × Î)</dt><dd><span data-dims>${esc(formatDimensions(p.dimensions(options)))}</span><small>${esc(p.dimensionsNote)}</small></dd></div>
            ${p.specs.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${s.pending ? '<span class="tag tag--pending">în curs de confirmare</span> ' : ''}${s.pending && s.value === 'În curs de confirmare' ? '' : esc(s.value)}</dd></div>`).join('')}
          </dl>
        </section>
      </div>

      <section class="pdp__story" aria-labelledby="pdp-story">
        <h2 id="pdp-story" class="section-title section-title--sm">Despre ${esc(p.name)}</h2>
        <div class="pdp__story-text">
          ${p.description.map((d) => `<p>${esc(d)}</p>`).join('')}
          ${p.showAssembly ? '<p><a class="link-arrow" href="index.html#montaj">Vezi ilustrația de montaj <span aria-hidden="true">→</span></a></p>' : ''}
        </div>
      </section>

      <section class="pdp__more" aria-labelledby="pdp-more">
        <h2 id="pdp-more" class="section-title section-title--sm">Alte produse</h2>
        <div class="product-grid product-grid--two">${others.map((o) => productCard(o)).join('')}</div>
      </section>
    </div>`;

  // Galerie
  const slides = /** @type {HTMLElement[]} */ ([...el.querySelectorAll('[data-slide]')]);
  const thumbButtons = /** @type {HTMLButtonElement[]} */ ([...el.querySelectorAll('.gallery__thumb')]);
  /** @param {string} target */
  const show = (target) => {
    slides.forEach((s) => { s.hidden = s.dataset.slide !== target; });
    thumbButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.target === target)));
  };
  thumbButtons.forEach((b) => b.addEventListener('click', () => show(b.dataset.target ?? '0')));

  // Vizualizare interactivă
  const viewerRoot = /** @type {HTMLElement | null} */ (el.querySelector('[data-viewer]'));
  const viewer = p.model && viewerRoot ? createViewer(viewerRoot, { model: p.model, options, name: `${p.type} ${p.name}` }) : null;

  // Opțiuni, preț, dimensiuni
  const form = /** @type {HTMLFormElement} */ (el.querySelector('[data-form]'));
  const priceEl = /** @type {HTMLElement} */ (el.querySelector('[data-price]'));
  const dimsEl = /** @type {HTMLElement} */ (el.querySelector('[data-dims]'));
  form.addEventListener('change', (e) => {
    const input = /** @type {HTMLInputElement} */ (e.target);
    if (input.type !== 'radio') return;
    options = resolveOptions(p, { ...options, [input.name]: input.value });
    priceEl.textContent = formatPrice(unitPrice(p, options));
    dimsEl.textContent = formatDimensions(p.dimensions(options));
    if (viewer) {
      viewer.setOptions(options);
      show('model');
    }
  });

  // Cantitate
  const qty = /** @type {HTMLInputElement} */ (el.querySelector('#pdp-qty'));
  const clampQty = () => {
    const n = Math.floor(Number(qty.value));
    qty.value = String(Number.isFinite(n) ? Math.min(cart.maxQuantity, Math.max(1, n)) : 1);
  };
  qty.addEventListener('change', clampQty);
  el.querySelectorAll('.qty__btn').forEach((b) =>
    b.addEventListener('click', () => {
      qty.value = String(Number(qty.value || 1) + Number(/** @type {HTMLElement} */ (b).dataset.step));
      clampQty();
    }),
  );

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clampQty();
    const res = cart.add(p.id, options, Number(qty.value));
    const label = `${p.type} ${p.name} (${optionSummary(p, options)})`;
    const message = res.limited
      ? `${label}: ai acum ${res.qty} buc. în coș, cantitatea maximă pentru o variantă.`
      : `Adăugat în coș: ${res.added} × ${label}. Ai ${res.qty} buc. din această variantă.`;
    toast(message, { href: 'cos.html', linkLabel: 'Vezi coșul', tone: res.limited ? 'info' : 'ok' });
  });
}
