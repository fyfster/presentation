// @ts-check
import { esc, formatPrice, formatDimensions } from '../lib/format.js';
import { resolveOptions, minPrice } from '../data/products.js';

/** @typedef {import('../data/products.js').Product} Product */
/** @typedef {import('../data/products.js').ProductImage} ProductImage */

/** Eticheta discretă pentru ilustrații. */
export function conceptTag() {
  return '<span class="concept-tag">Ilustrație de concept</span>';
}

/** @param {Product} product */
export function productUrl(product) {
  return `produs.html?id=${encodeURIComponent(product.id)}`;
}

/** @param {Product} product */
export function priceLabel(product) {
  const from = minPrice(product);
  return from < product.price ? `de la ${formatPrice(from)}` : formatPrice(product.price);
}

/**
 * Imaginea principală a unui produs, cu eticheta de concept dacă e cazul.
 * @param {ProductImage} image @param {{ eager?: boolean }} [o]
 */
export function productImage(image, { eager = false } = {}) {
  return `<img src="${esc(image.src)}" alt="${esc(image.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">${image.concept ? conceptTag() : ''}`;
}

/**
 * Card de produs pentru pagina principală; tot cardul duce la pagina produsului.
 * @param {Product} product @param {{ headingLevel?: 2 | 3 }} [o]
 */
export function productCard(product, { headingLevel = 3 } = {}) {
  const h = `h${headingLevel}`;
  const dims = product.dimensions(resolveOptions(product));
  return `
    <article class="card" style="--tone:${esc(product.tone)}">
      <div class="card__media">${productImage(product.images[0])}</div>
      <div class="card__body">
        <p class="card__type">${esc(product.type)}</p>
        <${h} class="card__title"><a class="card__link" href="${productUrl(product)}">${esc(product.name)}</a></${h}>
        <p class="card__summary">${esc(product.summary)}</p>
        <dl class="card__meta">
          <div><dt>Dimensiuni</dt><dd>${esc(formatDimensions(dims))}</dd></div>
          <div><dt>Preț demonstrativ</dt><dd>${esc(priceLabel(product))}</dd></div>
        </dl>
        <span class="card__cta" aria-hidden="true">Vezi detalii <span class="arrow">→</span></span>
      </div>
    </article>`;
}
