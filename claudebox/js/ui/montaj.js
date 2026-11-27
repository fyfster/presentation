// @ts-check
/**
 * Secțiunea „Cum se montează”.
 *
 * Mod derulare: secțiunea este mai înaltă decât ecranul, iar scena rămâne fixată
 * (position: sticky) cât timp o parcurgi. Progresul derulării controlează ilustrația;
 * pagina se derulează normal, nimic nu blochează sau forțează derularea.
 *
 * Mod etape (prefers-reduced-motion): secțiunea are înălțime normală, iar butoanele
 * schimbă direct între trei cadre fixe, fără animație.
 */
import { renderScene, sceneDefs, makeCamera, segment, easeInOut, clamp, lerp } from '../lib/iso.js';
import { taburetAssembly } from '../lib/models.js';

/** @typedef {[number, number, number, number]} Box */

/**
 * `scrollTo` – progresul la care duce butonul în modul derulare;
 * `still` – cadrul afișat în modul etape; `until` – limita superioară a etapei.
 */
const STEPS = [
  { name: 'Desfaci', scrollTo: 0.32, still: 0.33, until: 0.35 },
  { name: 'Îmbini', scrollTo: 0.8, still: 0.69, until: 0.82 },
  { name: 'Folosești', scrollTo: 1, still: 1, until: Infinity },
];

const camera = makeCamera({ azimuth: 30, elevation: 30, scale: 10, distance: 360, target: [20, 20, 10] });

/** @param {number} p @returns {Box} */
function boundsAt(p) { return renderScene(taburetAssembly(p), camera, { idPrefix: 'mj' }).bounds; }

/** @param {Box[]} boxes @returns {Box} */
function union(boxes) {
  return boxes.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
}

/** @param {Box} b @param {number} k @returns {Box} */
function pad(b, k) { return [b[0] - k, b[1] - k, b[2] + k, b[3] + k]; }

/** @param {Box} a @param {Box} b @param {number} t @returns {Box} */
function lerpBox(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; }

/** @param {HTMLElement} section */
export function initMontaj(section) {
  const stage = /** @type {HTMLElement | null} */ (section.querySelector('[data-montaj-stage]'));
  const sticky = /** @type {HTMLElement | null} */ (section.querySelector('.montaj__sticky'));
  const bar = /** @type {HTMLElement | null} */ (section.querySelector('[data-montaj-progress]'));
  const tabs = /** @type {HTMLButtonElement[]} */ ([...section.querySelectorAll('[role="tab"]')]);
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls') ?? ''));
  if (!stage || !sticky || tabs.length !== STEPS.length) return;

  stage.innerHTML =
    `<svg class="montaj__svg" role="img" preserveAspectRatio="xMidYMid meet">` +
    `<defs>${sceneDefs('mj')}</defs><g class="sc"></g></svg>`;
  const svg = /** @type {SVGSVGElement} */ (stage.querySelector('svg'));
  const scene = /** @type {SVGGElement} */ (svg.querySelector('g'));

  // Încadrarea camerei: aproape de pachet, larg pentru piesele întinse, strâns pe taburetul montat.
  const vbPack = pad(boundsAt(0), 150);
  const vbFlat = pad(union([0.3, 0.36, 0.42, 0.48].map(boundsAt)), 30);
  const vbFinal = pad(union([0.6, 0.66, 0.72, 0.78, 1].map(boundsAt)), 40);

  /** @param {number} p */
  function viewBox(p) {
    if (p < 0.34) return lerpBox(vbPack, vbFlat, easeInOut(segment(p, 0.02, 0.3)));
    return lerpBox(vbFlat, vbFinal, easeInOut(segment(p, 0.4, 0.86)));
  }

  let drawn = -1;
  /** @param {number} p */
  function draw(p) {
    if (Math.abs(p - drawn) < 0.0004) return;
    drawn = p;
    const result = renderScene(taburetAssembly(p), camera, { idPrefix: 'mj' });
    scene.innerHTML = result.shadow + result.body;
    const [x0, y0, x1, y1] = viewBox(p);
    svg.setAttribute('viewBox', `${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)}`);
    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
  }

  let active = -1;
  /** @param {number} i @param {boolean} [focus] */
  function setActive(i, focus = false) {
    if (focus) tabs[i].focus();
    if (i === active) return;
    active = i;
    tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === i));
      t.tabIndex = k === i ? 0 : -1;
    });
    panels.forEach((panel, k) => { if (panel) panel.hidden = k !== i; });
    svg.setAttribute('aria-label', `Ilustrație de concept: montajul taburetului Muchie, etapa ${i + 1} din 3, ${STEPS[i].name}`);
    section.dataset.step = String(i + 1);
  }

  /** @param {number} p */
  const stepFor = (p) => STEPS.findIndex((s) => p < s.until);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollMode = () => !reduceMotion.matches;

  function headerOffset() {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 0;
  }

  function scrollRange() {
    const total = section.offsetHeight - /** @type {HTMLElement} */ (sticky).offsetHeight;
    return Math.max(1, total);
  }

  function progress() {
    const rect = section.getBoundingClientRect();
    return clamp((headerOffset() - rect.top) / scrollRange());
  }

  let ticking = false;
  function update() {
    ticking = false;
    if (!scrollMode()) return;
    const rect = section.getBoundingClientRect();
    if (rect.bottom < -50 || rect.top > window.innerHeight + 50) return;
    const p = progress();
    draw(p);
    setActive(stepFor(p));
  }
  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  /** @param {number} i @param {boolean} [focus] */
  function selectStep(i, focus = false) {
    setActive(i, focus);
    if (scrollMode()) {
      const docTop = window.scrollY + section.getBoundingClientRect().top;
      const top = docTop - headerOffset() + STEPS[i].scrollTo * scrollRange();
      window.scrollTo({ top: Math.round(top), behavior: 'smooth' });
    } else {
      draw(STEPS[i].still);
    }
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectStep(i));
    tab.addEventListener('keydown', (e) => {
      /** @type {Record<string, number>} */
      const moves = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in moves)) return;
      e.preventDefault();
      const next = (moves[e.key] + tabs.length) % tabs.length;
      selectStep(next, true);
    });
  });

  function applyMode() {
    const scroll = scrollMode();
    section.classList.toggle('is-scroll', scroll);
    section.classList.toggle('is-steps', !scroll);
    drawn = -1;
    if (scroll) {
      const p = progress();
      draw(p);
      setActive(stepFor(p));
    } else {
      const i = Math.max(0, active);
      draw(STEPS[i].still);
      setActive(i);
    }
  }

  section.classList.add('is-enhanced');
  setActive(0);
  applyMode();
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  reduceMotion.addEventListener('change', applyMode);
}
