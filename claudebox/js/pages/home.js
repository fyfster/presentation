// @ts-check
import { initLayout } from '../ui/layout.js';
import { products } from '../data/products.js';
import { productCard } from '../ui/product-card.js';
import { initMontaj } from '../ui/montaj.js';
import { initAccordion } from '../ui/accordion.js';
import { initGallery } from '../ui/gallery.js';
import { initTryOn } from '../ui/tryon.js';

initLayout({ current: 'home' });

const grid = document.querySelector('[data-product-grid]');
if (grid) grid.innerHTML = products.map((p) => productCard(p)).join('');

const montaj = /** @type {HTMLElement | null} */ (document.querySelector('[data-montaj]'));
if (montaj) initMontaj(montaj);

const gallery = /** @type {HTMLElement | null} */ (document.querySelector('[data-gallery]'));
if (gallery) initGallery(gallery);

const tryon = /** @type {HTMLElement | null} */ (document.querySelector('[data-tryon]'));
if (tryon) initTryOn(tryon);

const faq = document.querySelector('[data-faq]');
if (faq) initAccordion(faq);
