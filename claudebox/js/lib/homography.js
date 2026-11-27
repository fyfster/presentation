// @ts-check
/**
 * Transformare proiectivă (omografie) dintr-un dreptunghi W×H în patrulaterul dat.
 * Folosită ca să așezăm o imagine pe o suprafață fotografiată în perspectivă.
 *
 * Punctele patrulaterului sunt, în ordine: stânga-sus, dreapta-sus, dreapta-jos, stânga-jos.
 */

/** @typedef {[number, number]} Point */

/**
 * Coeficienții maparea pătratului unitate → patrulater (Heckbert).
 * @param {Point[]} quad
 * @returns {{ a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number }}
 */
export function squareToQuad(quad) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;
  let g = 0;
  let h = 0;
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
    const den = dx1 * dy2 - dx2 * dy1;
    g = (dx3 * dy2 - dx2 * dy3) / den;
    h = (dx1 * dy3 - dx3 * dy1) / den;
  }
  return {
    a: x1 - x0 + g * x1, b: x3 - x0 + h * x3, c: x0,
    d: y1 - y0 + g * y1, e: y3 - y0 + h * y3, f: y0,
    g, h,
  };
}

/**
 * Valoarea CSS `matrix3d(...)` care duce un element W×H (cu transform-origin 0 0) pe patrulater.
 * @param {number} width @param {number} height @param {Point[]} quad
 */
export function quadMatrix3d(width, height, quad) {
  const { a, b, c, d, e, f, g, h } = squareToQuad(quad);
  const m = [a / width, d / width, 0, g / width, b / height, e / height, 0, h / height, 0, 0, 1, 0, c, f, 0, 1];
  return `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`;
}

/**
 * Aplică omografia unui punct din dreptunghiul W×H (pentru teste și calcule).
 * @param {number} width @param {number} height @param {Point[]} quad @param {Point} p @returns {Point}
 */
export function mapPoint(width, height, quad, [x, y]) {
  const { a, b, c, d, e, f, g, h } = squareToQuad(quad);
  const u = x / width;
  const v = y / height;
  const w = g * u + h * v + 1;
  return [(a * u + b * v + c) / w, (d * u + e * v + f) / w];
}
