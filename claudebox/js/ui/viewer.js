// @ts-check
/**
 * Vizualizare interactivă a unui produs: se rotește prin tragere sau cu glisorul
 * și se redesenează când se schimbă opțiunile (finisaj, module, dispunere).
 */
import { renderScene, sceneDefs } from '../lib/iso.js';
import { modelSlabs, productCamera } from '../lib/models.js';

/** @typedef {import('../lib/models.js').ModelKey} ModelKey */
/** @typedef {[number, number, number, number]} Box */

const AZ_MIN = -55;
const AZ_MAX = 60;
const AZ_DEFAULT = 32;
let uid = 0;

/**
 * @param {HTMLElement} root
 * @param {{ model: ModelKey, options: Record<string, string>, name: string }} o
 */
export function createViewer(root, { model, options, name }) {
  const id = `vw${++uid}`;
  root.innerHTML = `
    <div class="viewer__canvas" data-canvas>
      <svg class="viewer__svg" role="img" preserveAspectRatio="xMidYMid meet"><defs>${sceneDefs(id)}</defs><g class="sc"></g></svg>
    </div>
    <div class="viewer__controls">
      <label class="viewer__label" for="${id}-az">Rotește</label>
      <input class="viewer__range" id="${id}-az" type="range" min="${AZ_MIN}" max="${AZ_MAX}" step="1" value="${AZ_DEFAULT}">
      <button class="viewer__reset btn btn--small btn--ghost" type="button">Unghi inițial</button>
    </div>
    <p class="viewer__hint">Trage de ilustrație sau folosește glisorul ca să o rotești.</p>`;
  const svg = /** @type {SVGSVGElement} */ (root.querySelector('svg'));
  const scene = /** @type {SVGGElement} */ (svg.querySelector('g'));
  const canvas = /** @type {HTMLElement} */ (root.querySelector('[data-canvas]'));
  const range = /** @type {HTMLInputElement} */ (root.querySelector('input[type="range"]'));
  const reset = /** @type {HTMLButtonElement} */ (root.querySelector('.viewer__reset'));

  let azimuth = AZ_DEFAULT;
  let current = { ...options };
  let slabs = modelSlabs(model, current);
  /** @type {Map<string, Box>} */
  const boxes = new Map();

  /** Încadrare stabilă pentru toate unghiurile, ca obiectul să nu „sară” la rotire. */
  function frame() {
    const key = JSON.stringify(current);
    let box = boxes.get(key);
    if (!box) {
      box = [Infinity, Infinity, -Infinity, -Infinity];
      for (const az of [AZ_MIN, -30, 0, 30, AZ_MAX]) {
        const b = renderScene(slabs, productCamera(model, current, { azimuth: az }), { idPrefix: id }).bounds;
        box = [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])];
      }
      // spațiu în plus sus pentru etichetele suprapuse și jos pentru umbră
      const w = box[2] - box[0];
      box = [box[0] - w * 0.06, box[1] - w * 0.14, box[2] + w * 0.06, box[3] + w * 0.05];
      boxes.set(key, box);
    }
    return box;
  }

  let queued = false;
  function render() {
    queued = false;
    const result = renderScene(slabs, productCamera(model, current, { azimuth }), { idPrefix: id });
    scene.innerHTML = result.shadow + result.body;
    const [x0, y0, x1, y1] = frame();
    svg.setAttribute('viewBox', `${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)}`);
    const side = azimuth > 8 ? 'din dreapta' : azimuth < -8 ? 'din stânga' : 'din față';
    svg.setAttribute('aria-label', `Ilustrație de concept interactivă: ${name}, văzut ${side}`);
    range.setAttribute('aria-valuetext', `${Math.round(azimuth)} de grade, văzut ${side}`);
  }
  function schedule() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(render);
    }
  }

  /** @param {number} value */
  function setAzimuth(value) {
    azimuth = Math.min(AZ_MAX, Math.max(AZ_MIN, value));
    range.value = String(Math.round(azimuth));
    schedule();
  }

  range.addEventListener('input', () => setAzimuth(Number(range.value)));
  reset.addEventListener('click', () => setAzimuth(AZ_DEFAULT));

  // Tragere cu mouse-ul sau degetul; derularea verticală pe mobil rămâne liberă (touch-action: pan-y).
  /** @type {{ x: number, az: number, id: number } | null} */
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, az: azimuth, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    setAzimuth(drag.az - (e.clientX - drag.x) * 0.35);
  });
  const end = () => {
    drag = null;
    canvas.classList.remove('is-dragging');
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  render();

  return {
    /** @param {Record<string, string>} next */
    setOptions(next) {
      current = { ...next };
      slabs = modelSlabs(model, current);
      schedule();
    },
  };
}
