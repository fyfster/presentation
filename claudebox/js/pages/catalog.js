// @ts-check
import { initLayout, toast } from '../ui/layout.js';
import { products, getProduct, resolveOptions, optionSummary } from '../data/products.js';
import { productImage, productUrl, priceLabel } from '../ui/product-card.js';
import { cart } from '../lib/cart.js';
import { esc, formatDimensions } from '../lib/format.js';

initLayout({ current: 'catalog' });

/** @param {import('../data/products.js').Product} p @param {number} i */
function row(p, i) {
  const defaults = resolveOptions(p);
  const variants = p.options.map((o) => `${o.label}: ${o.choices.map((c) => c.label).join(', ')}`).join(' · ');
  return `
    <article class="catalog-row${i % 2 ? ' catalog-row--flip' : ''}" style="--tone:${esc(p.tone)}" aria-labelledby="cat-${esc(p.id)}">
      <div class="catalog-row__media">${productImage(p.images[0], { eager: i === 0 })}</div>
      <div class="catalog-row__body">
        <p class="card__type"><span class="index">0${i + 1}</span> ${esc(p.type)}</p>
        <h2 id="cat-${esc(p.id)}" class="catalog-row__title">${esc(p.name)}</h2>
        <p class="catalog-row__summary">${esc(p.summary)}</p>
        <dl class="catalog-row__facts">
          <div><dt>Dimensiuni</dt><dd>${esc(formatDimensions(p.dimensions(defaults)))}</dd></div>
          <div><dt>Variante</dt><dd>${esc(variants)}</dd></div>
          <div><dt>Preț demonstrativ</dt><dd>${esc(priceLabel(p))}</dd></div>
        </dl>
        <div class="catalog-row__actions">
          <a class="btn btn--ink" href="${productUrl(p)}">Vezi detalii<span class="visually-hidden"> despre ${esc(p.type)} ${esc(p.name)}</span></a>
          <button class="btn btn--ghost" type="button" data-add="${esc(p.id)}" aria-label="Adaugă în coș: ${esc(p.type)} ${esc(p.name)}">Adaugă în coș</button>
        </div>
        <p class="fine-print">Butonul adaugă varianta implicită: ${esc(optionSummary(p, defaults))}. Alte variante se aleg din pagina produsului.</p>
      </div>
    </article>`;
}

const list = document.querySelector('[data-catalog]');
if (list) {
  list.innerHTML = products.map(row).join('');
  list.addEventListener('click', (e) => {
    const btn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-add]'));
    const product = getProduct(btn?.dataset.add);
    if (!product) return;
    const options = resolveOptions(product);
    const res = cart.add(product.id, options, 1);
    const label = `${product.type} ${product.name} (${optionSummary(product, options)})`;
    toast(
      res.limited
        ? `${label}: ai atins cantitatea maximă de ${cart.maxQuantity} buc.`
        : `Adăugat în coș: ${label}. Ai ${res.qty} buc. din această variantă.`,
      { href: 'cos.html', linkLabel: 'Vezi coșul', tone: res.limited ? 'info' : 'ok' },
    );
  });
}
