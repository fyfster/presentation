// @ts-check
import { initLayout } from '../ui/layout.js';
import { products } from '../data/products.js';
import { productCard } from '../ui/product-card.js';
import { initMontaj } from '../ui/montaj.js';
import { initAccordion } from '../ui/accordion.js';

initLayout({ current: 'home' });

const grid = document.querySelector('[data-product-grid]');
if (grid) grid.innerHTML = products.map((p) => productCard(p)).join('');

const montaj = /** @type {HTMLElement | null} */ (document.querySelector('[data-montaj]'));
if (montaj) initMontaj(montaj);

const faq = document.querySelector('[data-faq]');
if (faq) initAccordion(faq);
