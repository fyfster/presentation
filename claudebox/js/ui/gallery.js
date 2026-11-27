// @ts-check
/**
 * Galeria cu fotografii reale: plăci în grilă, zonele imprimabile marcate
 * și o fereastră de mărire (<dialog>) navigabilă cu tastatura.
 */
import { photos, photoSources } from '../data/photos.js';
import { esc } from '../lib/format.js';

/** @typedef {import('../data/photos.js').Photo} Photo */
/** @typedef {import('../data/photos.js').Point} Point */

const KIND_LABEL = { produs: 'Produs real', targ: 'Fotografie de la târg' };

/** Aria unui poligon (formula lui Gauss). @param {Point[]} pts */
function polygonArea(pts) {
  let a = 0;
  pts.forEach(([x, y], i) => {
    const [x2, y2] = pts[(i + 1) % pts.length];
    a += x * y2 - x2 * y;
  });
  return Math.abs(a) / 2;
}

/** @param {Point[]} pts */
function centroid(pts) {
  const n = pts.length;
  return [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n];
}

/** Conturul punctat al zonelor imprimabile, peste imagine. @param {Photo} p */
function printAreasOverlay(p) {
  if (!p.printAreas?.length) return '';
  const polys = p.printAreas
    .map((area) => `<polygon points="${area.map(([x, y]) => `${x},${y}`).join(' ')}"/>`)
    .join('');
  const largest = p.printAreas.reduce((a, b) => (polygonArea(b) > polygonArea(a) ? b : a));
  const [cx, cy] = centroid(largest);
  return (
    `<svg class="print-areas" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true" focusable="false">${polys}</svg>` +
    `<span class="print-chip" style="left:${(cx * 100).toFixed(1)}%;top:${(cy * 100).toFixed(1)}%" aria-hidden="true">Imprimeu la comandă</span>`
  );
}

/** @param {Photo} p @param {number} i */
function tile(p, i) {
  const { src, srcset } = photoSources(p);
  const sizes = p.featured ? '(max-width: 760px) 100vw, 50vw' : '(max-width: 760px) 50vw, 25vw';
  return `
    <li class="photo-tile photo-tile--${p.kind}${p.featured ? ' photo-tile--featured' : ''}" style="--tone:${esc(p.tone ?? '#1C1A17')};--ar:${(p.w / p.h).toFixed(4)}">
      <button type="button" class="photo-tile__btn" data-index="${i}" aria-label="Mărește: ${esc(p.caption)}">
        <span class="photo-tile__frame">
          <img src="${src}" srcset="${srcset}" sizes="${sizes}" alt="${esc(p.alt)}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async">
          ${printAreasOverlay(p)}
        </span>
        <span class="photo-tile__caption">
          <span class="photo-tile__kind">${KIND_LABEL[p.kind]}</span>
          <span class="photo-tile__title">${esc(p.caption)}</span>
        </span>
      </button>
    </li>`;
}

/** @param {HTMLElement} root */
export function initGallery(root) {
  root.innerHTML = `<ul class="photo-grid">${photos.map(tile).join('')}</ul>`;

  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-labelledby', 'lightbox-title');
  dialog.innerHTML = `
    <div class="lightbox__inner">
      <div class="lightbox__bar">
        <p class="lightbox__count" aria-live="polite"></p>
        <button type="button" class="lightbox__close" data-close aria-label="Închide fereastra">
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <figure class="lightbox__figure">
        <div class="lightbox__media"></div>
        <figcaption class="lightbox__caption">
          <span class="photo-tile__kind"></span>
          <strong id="lightbox-title"></strong>
          <span class="lightbox__desc"></span>
          <span class="lightbox__note" hidden>Imprimeul se personalizează la comandă. <a href="#personalizare" data-close data-tryon-link>Pune imaginea ta pe acest produs</a></span>
        </figcaption>
      </figure>
      <div class="lightbox__nav">
        <button type="button" class="btn btn--small btn--ghost" data-step="-1">← Anterioară</button>
        <button type="button" class="btn btn--small btn--ghost" data-step="1">Următoare →</button>
      </div>
    </div>`;
  document.body.append(dialog);

  // imaginea se adaugă în fereastră abia la prima deschidere (fără <img> gol în pagină)
  const img = document.createElement('img');
  const media = /** @type {HTMLElement} */ (dialog.querySelector('.lightbox__media'));
  const kind = /** @type {HTMLElement} */ (dialog.querySelector('.lightbox__caption .photo-tile__kind'));
  const title = /** @type {HTMLElement} */ (dialog.querySelector('#lightbox-title'));
  const desc = /** @type {HTMLElement} */ (dialog.querySelector('.lightbox__desc'));
  const count = /** @type {HTMLElement} */ (dialog.querySelector('.lightbox__count'));
  const note = /** @type {HTMLElement} */ (dialog.querySelector('.lightbox__note'));
  /** @type {HTMLElement | null} */
  let opener = null;
  let index = 0;
  let restoreFocus = true;

  /** @param {number} i */
  function show(i) {
    index = (i + photos.length) % photos.length;
    const p = photos[index];
    const { large } = photoSources(p);
    img.src = large;
    img.alt = p.alt;
    if (!img.isConnected) media.append(img);
    img.width = p.w;
    img.height = p.h;
    media.style.setProperty('--tone', p.tone ?? '#1C1A17');
    media.classList.toggle('is-cutout', p.kind === 'produs');
    kind.textContent = KIND_LABEL[p.kind];
    title.textContent = p.caption;
    desc.textContent = p.alt;
    count.textContent = `Fotografia ${index + 1} din ${photos.length}`;
    note.hidden = !p.tryon;
  }

  root.addEventListener('click', (e) => {
    const btn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('.photo-tile__btn'));
    if (!btn) return;
    opener = btn;
    show(Number(btn.dataset.index));
    dialog.showModal();
  });

  dialog.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target);
    if (t.closest('a[data-close]')) restoreFocus = false; // linkul duce în altă secțiune
    if (t.closest('[data-tryon-link]') && photos[index].tryon) {
      document.dispatchEvent(new CustomEvent('tryon:select', { detail: { product: photos[index].tryon } }));
    }
    if (t === dialog || t.closest('[data-close]')) dialog.close();
    const step = t.closest('[data-step]');
    if (step) show(index + Number(/** @type {HTMLElement} */ (step).dataset.step));
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
  });
  dialog.addEventListener('close', () => {
    if (!restoreFocus) {
      restoreFocus = true;
      return;
    }
    // la închidere, focusul revine pe fotografia deschisă ultima
    const target = /** @type {HTMLElement | null} */ (root.querySelector(`.photo-tile__btn[data-index="${index}"]`)) ?? opener;
    target?.focus();
  });
}
