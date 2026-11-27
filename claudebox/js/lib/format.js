// @ts-check
import { site } from '../config.js';

const number = new Intl.NumberFormat(site.locale, { maximumFractionDigits: 2 });

/** „1.234 lei” @param {number} value */
export function formatPrice(value) {
  return `${number.format(value)} ${site.currencyLabel}`;
}

/** @param {{ w: number, d: number, h: number }} dim */
export function formatDimensions(dim) {
  return `${dim.w} × ${dim.d} × ${dim.h} cm`;
}

/** @param {number} n */
export function pieces(n) {
  return n === 1 ? '1 produs' : `${n} produse`;
}

/** Escapează text pentru inserare în HTML. @param {unknown} value */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}
