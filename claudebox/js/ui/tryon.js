// @ts-check
/**
 * Previzualizarea imprimeului. Fiecare produs are una sau mai multe suprafețe imprimabile;
 * pe fiecare se poate pune altă imagine (presetată sau încărcată de vizitator), așezată în
 * perspectivă pe fotografia reală, peste imprimeul original. Imaginile încărcate nu părăsesc browserul.
 */
import { printProducts, getPhoto, photoSources } from '../data/photos.js';
import { quadMatrix3d } from '../lib/homography.js';
import { esc } from '../lib/format.js';

/** @typedef {import('../data/photos.js').PrintProduct} PrintProduct */
/** @typedef {import('../data/photos.js').PrintZone} PrintZone */
/** @typedef {'cover' | 'contain'} Fit */
/** @typedef {{ id: string, label: string, fit?: Fit, url?: string }} Design */
/** @typedef {{ design: string, fit: Fit }} Choice */

/** @param {string} svg */
const svgUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** Imagini de exemplu, desenate în cod. */
const PRESETS = /** @type {Design[]} */ ([
  { id: 'original', label: 'Originală' },
  {
    id: 'sigla', label: 'Sigla ta', fit: 'contain',
    url: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 200">
      <circle cx="100" cy="100" r="66" fill="none" stroke="#1C1A17" stroke-width="16"/>
      <path d="M100 34a66 66 0 0 1 66 66h-66z" fill="#E8541C"/>
      <text x="196" y="110" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="70" fill="#1C1A17">SIGLA TA</text>
      <text x="200" y="152" font-family="Arial, Helvetica, sans-serif" font-size="26" letter-spacing="5" fill="#1C1A17">NUMELE FIRMEI</text>
    </svg>`),
  },
  {
    id: 'geometric', label: 'Model geometric', fit: 'cover',
    url: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice">
      <circle cx="480" cy="86" r="74" fill="#2E6E73"/>
      <path d="M30 360 190 214 246 380z" fill="#D9472B"/>
      <rect x="236" y="58" width="170" height="36" transform="rotate(-14 321 76)" fill="#E3A92B"/>
      <rect x="320" y="250" width="200" height="30" transform="rotate(16 420 265)" fill="#7B3B5A"/>
      <circle cx="140" cy="112" r="50" fill="none" stroke="#1F2A44" stroke-width="16"/>
      <path d="M430 352 492 290 554 352z" fill="#6E8B3D"/>
      <rect x="56" y="230" width="34" height="34" fill="#E8541C"/>
      <path d="M270 180c40-46 100-46 140 0" fill="none" stroke="#1F2A44" stroke-width="12" stroke-linecap="round"/>
      <circle cx="560" cy="210" r="18" fill="#E8541C"/>
    </svg>`),
  },
  {
    id: 'dungi', label: 'Dungi', fit: 'cover',
    url: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="400" fill="#F4EDE1"/>
      <g transform="rotate(-30 200 200)">
        <rect x="-200" y="20" width="800" height="44" fill="#E8541C"/>
        <rect x="-200" y="110" width="800" height="22" fill="#1C1A17"/>
        <rect x="-200" y="178" width="800" height="44" fill="#2E6E73"/>
        <rect x="-200" y="268" width="800" height="22" fill="#E3A92B"/>
        <rect x="-200" y="336" width="800" height="44" fill="#E8541C"/>
      </g>
    </svg>`),
  },
  {
    id: 'peisaj', label: 'Peisaj', fit: 'cover',
    url: svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2A76E"/><stop offset=".65" stop-color="#F8DDB0"/></linearGradient></defs>
      <rect width="600" height="400" fill="url(#c)"/>
      <circle cx="410" cy="176" r="62" fill="#EE7D3E"/>
      <path d="M0 292 118 186l100 86 112-110 132 118 138-86v206H0z" fill="#7A5A48"/>
      <path d="M0 334q150-56 300 0t300-12v78H0z" fill="#4A372D"/>
    </svg>`),
  },
]);

const FIT_LABEL = { cover: 'Acoperă suprafața', contain: 'Centrată, pe carton' };
const PRINT_WIDTH = 1000;
const MAX_UPLOAD = 20 * 1024 * 1024;

/** @param {HTMLElement} root */
export function initTryOn(root) {
  /** @type {Design[]} */
  const uploads = [];
  /** Alegerile pentru fiecare suprafață, cheie „produs:suprafață”. @type {Map<string, Choice>} */
  const choices = new Map();
  let product = printProducts[0];
  let zoneId = product.zones[0].id;

  root.innerHTML = `
    <div class="tryon">
      <div class="tryon__stage">
        <div class="tryon__fit">
          <div class="tryon__frame">
            <img class="tryon__photo" alt="" decoding="async">
            <div class="tryon__prints" aria-hidden="true"></div>
            <svg class="tryon__zones" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true" focusable="false"></svg>
          </div>
        </div>
        <span class="concept-tag">Previzualizare orientativă</span>
        <p class="tryon__hint" aria-hidden="true">Apasă pe o suprafață ca s-o alegi</p>
      </div>
      <form class="tryon__controls" novalidate>
        <fieldset class="choice">
          <legend class="choice__legend">1. Produs</legend>
          <div class="choice__list">
            ${printProducts.map((p, i) => `<label class="choice__item"><input type="radio" name="produs" value="${p.id}" ${i === 0 ? 'checked' : ''}><span>${esc(p.label)}</span></label>`).join('')}
          </div>
        </fieldset>
        <fieldset class="choice">
          <legend class="choice__legend">2. Suprafață</legend>
          <div class="choice__list" data-zones></div>
        </fieldset>
        <fieldset class="choice">
          <legend class="choice__legend">3. Imagine pentru <span data-zone-name></span></legend>
          <div class="choice__list" data-designs></div>
        </fieldset>
        <div class="tryon__upload">
          <input class="visually-hidden" id="tryon-file" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif">
          <label class="btn btn--ink" for="tryon-file"><span>Încarcă o imagine pentru <span data-zone-name></span></span></label>
          <p class="fine-print">PNG, JPG, WebP sau SVG. Imaginile rămân în browserul tău și nu se trimit nicăieri.</p>
        </div>
        <fieldset class="choice" data-fit>
          <legend class="choice__legend">Încadrare</legend>
          <div class="choice__list">
            ${/** @type {Fit[]} */ (['cover', 'contain']).map((f) => `<label class="choice__item"><input type="radio" name="incadrare" value="${f}"><span>${FIT_LABEL[f]}</span></label>`).join('')}
          </div>
        </fieldset>
        <div class="tryon__actions" data-actions>
          <button type="button" class="btn btn--small btn--ghost" data-apply-all>Aceeași imagine pe toate suprafețele</button>
          <button type="button" class="btn btn--small btn--ghost" data-reset>Toate la original</button>
        </div>
        <p class="tryon__status" data-status aria-live="polite"></p>
      </form>
    </div>`;

  const stage = /** @type {HTMLElement} */ (root.querySelector('.tryon__stage'));
  const frame = /** @type {HTMLElement} */ (root.querySelector('.tryon__frame'));
  const photo = /** @type {HTMLImageElement} */ (root.querySelector('.tryon__photo'));
  const prints = /** @type {HTMLElement} */ (root.querySelector('.tryon__prints'));
  const zonesSvg = /** @type {SVGSVGElement} */ (root.querySelector('.tryon__zones'));
  const form = /** @type {HTMLFormElement} */ (root.querySelector('form'));
  const zoneList = /** @type {HTMLElement} */ (root.querySelector('[data-zones]'));
  const designList = /** @type {HTMLElement} */ (root.querySelector('[data-designs]'));
  const fitSet = /** @type {HTMLFieldSetElement} */ (root.querySelector('[data-fit]'));
  const actions = /** @type {HTMLElement} */ (root.querySelector('[data-actions]'));
  const status = /** @type {HTMLElement} */ (root.querySelector('[data-status]'));
  const file = /** @type {HTMLInputElement} */ (root.querySelector('#tryon-file'));

  const designs = () => [...PRESETS, ...uploads];
  /** @param {string} id */
  const findDesign = (id) => designs().find((d) => d.id === id) ?? PRESETS[0];
  const zone = () => product.zones.find((z) => z.id === zoneId) ?? product.zones[0];
  /** @param {PrintZone} z */
  const key = (z) => `${product.id}:${z.id}`;

  /** Alegerea curentă pentru o suprafață (implicit: imaginea de start din date). @param {PrintZone} z @returns {Choice} */
  function choiceFor(z) {
    const existing = choices.get(key(z));
    if (existing) return existing;
    const start = findDesign(z.start ?? 'original');
    return { design: start.id, fit: start.fit ?? 'cover' };
  }
  /** @param {PrintZone} z @param {Choice} c */
  function setChoice(z, c) { choices.set(key(z), c); }

  /** @param {HTMLElement} list @param {string} name @param {{ value: string, label: string }[]} items @param {string} checked */
  function radios(list, name, items, checked) {
    list.innerHTML = items
      .map((it) => `<label class="choice__item"><input type="radio" name="${name}" value="${esc(it.value)}" ${it.value === checked ? 'checked' : ''}><span>${esc(it.label)}</span></label>`)
      .join('');
  }

  /** Reconstruiește straturile de imprimeu și contururile pentru produsul curent. */
  function buildProduct() {
    const p = getPhoto(product.photo);
    if (!p) return;
    const { src, srcset } = photoSources(p);
    photo.src = src;
    photo.srcset = srcset;
    photo.sizes = '(max-width: 900px) 100vw, 60vw';
    photo.width = p.w;
    photo.height = p.h;
    frame.style.setProperty('--ar', (p.w / p.h).toFixed(4));
    stage.style.setProperty('--tone', p.tone ?? '#EAD7BA');
    prints.innerHTML = product.zones
      .map((z) => `<div class="tryon__print" data-zone="${z.id}" style="--base:${z.base}"><div class="tryon__design"></div><div class="tryon__shade"></div></div>`)
      .join('');
    zonesSvg.innerHTML = product.zones
      .map((z) => `<polygon data-zone="${z.id}" points="${z.area.map(([x, y]) => `${x},${y}`).join(' ')}"><title>${esc(z.label)}</title></polygon>`)
      .join('');
    stage.classList.toggle('has-zones', product.zones.length > 1);
    actions.hidden = false;
    /** @type {HTMLButtonElement} */ (actions.querySelector('[data-apply-all]')).hidden = product.zones.length < 2;
    place();
  }

  /** Așază fiecare strat peste suprafața lui din fotografie. */
  function place() {
    const w = frame.clientWidth;
    const h = frame.clientHeight;
    if (!w || !h) return;
    for (const z of product.zones) {
      const el = /** @type {HTMLElement | null} */ (prints.querySelector(`[data-zone="${z.id}"]`));
      if (!el) continue;
      const height = PRINT_WIDTH / z.aspect;
      const quad = /** @type {[number, number][]} */ (z.area.map(([x, y]) => [x * w, y * h]));
      el.style.width = `${PRINT_WIDTH}px`;
      el.style.height = `${height}px`;
      el.style.transform = quadMatrix3d(PRINT_WIDTH, height, quad);
    }
  }

  function render() {
    const active = zone();
    const current = choiceFor(active);
    const isOriginal = current.design === 'original';

    for (const z of product.zones) {
      const c = choiceFor(z);
      const d = findDesign(c.design);
      const el = /** @type {HTMLElement | null} */ (prints.querySelector(`[data-zone="${z.id}"]`));
      if (!el) continue;
      el.classList.toggle('is-hidden', d.id === 'original');
      el.classList.toggle('is-contain', c.fit === 'contain');
      /** @type {HTMLElement} */ (el.querySelector('.tryon__design')).style.backgroundImage = d.url ? `url("${d.url}")` : 'none';
    }
    zonesSvg.querySelectorAll('polygon').forEach((poly) => poly.classList.toggle('is-active', poly.dataset.zone === active.id));

    radios(zoneList, 'suprafata', product.zones.map((z) => ({ value: z.id, label: z.label })), active.id);
    radios(designList, 'imagine', designs().map((d) => ({ value: d.id, label: d.label })), current.design);
    root.querySelectorAll('[data-zone-name]').forEach((el) => { el.textContent = active.label.toLowerCase(); });
    fitSet.disabled = isOriginal;
    form.querySelectorAll('input[name="incadrare"]').forEach((el) => {
      const input = /** @type {HTMLInputElement} */ (el);
      input.checked = input.value === current.fit;
    });

    const summary = product.zones
      .map((z) => {
        const c = choiceFor(z);
        const d = findDesign(c.design);
        return `${z.label.toLowerCase()}: ${d.id === 'original' ? 'imprimeul original' : `„${d.label}”`}`;
      })
      .join('; ');
    status.textContent = `${product.label}. ${summary}.`;
    const p = getPhoto(product.photo);
    photo.alt = p ? `${p.alt}. Previzualizare: ${summary}.` : '';
  }

  /** @param {string} id */
  function selectProduct(id) {
    const next = printProducts.find((p) => p.id === id);
    if (!next) return;
    product = next;
    zoneId = product.zones[0].id;
    form.querySelectorAll('input[name="produs"]').forEach((el) => {
      const input = /** @type {HTMLInputElement} */ (el);
      input.checked = input.value === id;
    });
    buildProduct();
    render();
  }

  form.addEventListener('change', (e) => {
    const input = /** @type {HTMLInputElement} */ (e.target);
    if (input.name === 'produs') {
      selectProduct(input.value);
      return;
    }
    if (input.name === 'suprafata') {
      zoneId = input.value;
    } else if (input.name === 'imagine') {
      const d = findDesign(input.value);
      setChoice(zone(), { design: d.id, fit: d.fit ?? choiceFor(zone()).fit });
    } else if (input.name === 'incadrare') {
      setChoice(zone(), { ...choiceFor(zone()), fit: /** @type {Fit} */ (input.value) });
    } else {
      return;
    }
    render();
    // după redesenare, focusul rămâne pe opțiunea aleasă
    /** @type {HTMLInputElement | null} */ (form.querySelector(`input[name="${input.name}"][value="${CSS.escape(input.value)}"]`))?.focus();
  });

  // clic pe o suprafață din fotografie
  zonesSvg.addEventListener('click', (e) => {
    const poly = /** @type {Element} */ (e.target).closest('polygon');
    const id = poly?.getAttribute('data-zone');
    if (!id) return;
    zoneId = id;
    render();
  });

  actions.addEventListener('click', (e) => {
    const t = /** @type {Element} */ (e.target);
    if (t.closest('[data-apply-all]')) {
      const c = choiceFor(zone());
      for (const z of product.zones) setChoice(z, { ...c });
      render();
      status.textContent = `Am pus aceeași imagine pe toate suprafețele. ${status.textContent}`;
    } else if (t.closest('[data-reset]')) {
      for (const z of product.zones) setChoice(z, { design: 'original', fit: 'cover' });
      render();
    }
  });

  file.addEventListener('change', () => {
    const f = file.files?.[0];
    file.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      status.textContent = 'Fișierul ales nu este o imagine. Alege un fișier PNG, JPG, WebP sau SVG.';
      return;
    }
    if (f.size > MAX_UPLOAD) {
      status.textContent = 'Imaginea are peste 20 MB. Alege un fișier mai mic.';
      return;
    }
    const name = f.name.length > 22 ? `${f.name.slice(0, 19)}…` : f.name;
    /** @type {Design} */
    const d = { id: `incarcata-${uploads.length + 1}`, label: name || `Imaginea ${uploads.length + 1}`, fit: 'cover', url: URL.createObjectURL(f) };
    uploads.push(d);
    setChoice(zone(), { design: d.id, fit: 'cover' });
    render();
  });

  // din galerie: „Încearcă” deschide direct produsul fotografiat
  document.addEventListener('tryon:select', (e) => {
    const id = /** @type {CustomEvent<{ product: string }>} */ (e).detail?.product;
    if (id) selectProduct(id);
  });

  new ResizeObserver(place).observe(frame);
  photo.addEventListener('load', place);
  buildProduct();
  render();
}
