// @ts-check
/**
 * Motor minimal 3D → SVG pentru ilustrațiile de concept.
 *
 * Fiecare piesă este o „placă”: un contur 2D (în cm) extrudat cu o grosime.
 * Plăcile se proiectează axonometric sau în perspectivă, se umbresc după
 * orientare și se ordonează cu teste de plan separator, ca să se suprapună corect.
 * Muchiile tăiate primesc un model ondulat, ca la cartonul real.
 *
 * Rulează identic în browser și în Node (scripts/generate-illustrations.mjs).
 */

/** @typedef {[number, number, number]} Vec3 */
/** @typedef {[number, number]} Vec2 */
/** @typedef {{ r: number[], t: Vec3 }} Transform */

/**
 * @typedef {Object} Decal
 * @property {'line' | 'shape'} kind
 * @property {Vec2[]} points       puncte în coordonatele locale ale plăcii
 * @property {'a' | 'b' | 'both'} [face]  'b' = fața din direcția u × v (implicit)
 * @property {string} [color]
 * @property {boolean} [dashed]
 * @property {boolean} [closed]
 * @property {number} [width]
 */

/**
 * @typedef {Object} Slab
 * @property {Vec2[]} outline       contur în coordonate locale (u, v), în cm
 * @property {Vec3} origin
 * @property {Vec3} u
 * @property {Vec3} v
 * @property {number} thickness     extrudare pe direcția u × v
 * @property {string} material      cheie din `materials`
 * @property {'cut' | 'smooth'} [sides]  'cut' = muchie de carton ondulat
 * @property {Decal[]} [decals]
 * @property {number} [opacity]
 * @property {boolean} [noShadow]
 */

/**
 * @typedef {Object} Material
 * @property {string} light   culoarea feței luminate complet
 * @property {string} dark    culoarea feței din umbră
 * @property {string} edge    conturul
 * @property {string} cut     umplutura muchiei tăiate
 * @property {string} flute   linia ondulată de pe muchie
 */

/** Paleta materialelor. Culorile sunt alese pentru fundalul crem al site-ului. */
/** @type {Record<string, Material>} */
export const materials = {
  kraft: { light: '#E6C597', dark: '#8A6339', edge: '#4E3520', cut: '#EBD2AA', flute: '#A07443' },
  kraftDeep: { light: '#D9AF7C', dark: '#7A5530', edge: '#47301C', cut: '#E2C292', flute: '#946638' },
  white: { light: '#FFFDF8', dark: '#BDB4A6', edge: '#6E6558', cut: '#F2ECE1', flute: '#B9AE9C' },
  ink: { light: '#4A443D', dark: '#141210', edge: '#0B0A09', cut: '#3A352F', flute: '#1F1C19' },
  orange: { light: '#FF9A5C', dark: '#B4441A', edge: '#6E260B', cut: '#F7B48A', flute: '#B4441A' },
  cream: { light: '#FFFAF0', dark: '#CDBFA8', edge: '#6E6253', cut: '#F4EBDC', flute: '#B8A88E' },
};

/** Direcția spre lumină (stânga-față-sus). */
const LIGHT = normalize([-0.3, -0.55, 0.95]);
/** Direcții pentru umbra purtată și pentru umbra de contact. */
const SHADOW_CAST = /** @type {Vec3} */ ([-0.28, -0.42, 1]);
const SHADOW_CONTACT = /** @type {Vec3} */ ([-0.06, -0.1, 1]);

/* ------------------------------------------------------------------ */
/* Vectori                                                             */
/* ------------------------------------------------------------------ */

/** @param {Vec3} a @param {Vec3} b @returns {Vec3} */
export function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
/** @param {Vec3} a @param {Vec3} b @returns {Vec3} */
export function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
/** @param {Vec3} a @param {number} k @returns {Vec3} */
export function scale(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
/** @param {Vec3} a @param {Vec3} b */
export function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
/** @param {Vec3} a @param {Vec3} b @returns {Vec3} */
export function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
/** @param {Vec3} a @returns {Vec3} */
export function normalize(a) {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
/** @param {Vec3} a @param {Vec3} b @param {number} t @returns {Vec3} */
export function lerp3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
/** @param {number} a @param {number} b @param {number} t */
export function lerp(a, b, t) { return a + (b - a) * t; }
/** @param {number} x @param {number} [min] @param {number} [max] */
export function clamp(x, min = 0, max = 1) { return Math.min(max, Math.max(min, x)); }
/** Progresul lui `x` în intervalul [a, b], limitat la 0..1. @param {number} x @param {number} a @param {number} b */
export function segment(x, a, b) { return clamp((x - a) / (b - a)); }
/** @param {number} t */
export function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
/** @param {number} t */
export function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

/* ------------------------------------------------------------------ */
/* Transformări rigide                                                 */
/* ------------------------------------------------------------------ */

/** @returns {Transform} */
export function identity() { return { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }; }

/** @param {Vec3} v @returns {Transform} */
export function translate(v) { return { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [v[0], v[1], v[2]] }; }

/**
 * Rotație în jurul unei axe care trece prin `pivot`.
 * @param {Vec3} axis @param {number} degrees @param {Vec3} [pivot] @returns {Transform}
 */
export function rotate(axis, degrees, pivot = [0, 0, 0]) {
  const [x, y, z] = normalize(axis);
  const a = (degrees * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const C = 1 - c;
  const r = [
    c + x * x * C, x * y * C - z * s, x * z * C + y * s,
    y * x * C + z * s, c + y * y * C, y * z * C - x * s,
    z * x * C - y * s, z * y * C + x * s, c + z * z * C,
  ];
  return { r, t: sub(pivot, mulRV(r, pivot)) };
}

/** @param {number[]} r @param {Vec3} v @returns {Vec3} */
function mulRV(r, v) {
  return [
    r[0] * v[0] + r[1] * v[1] + r[2] * v[2],
    r[3] * v[0] + r[4] * v[1] + r[5] * v[2],
    r[6] * v[0] + r[7] * v[1] + r[8] * v[2],
  ];
}

/**
 * Compune transformările: `compose(a, b)` aplică întâi `b`, apoi `a`.
 * @param {...Transform} ts @returns {Transform}
 */
export function compose(...ts) {
  return ts.reduce((acc, b) => {
    const a = acc.r;
    const c = b.r;
    /** @type {number[]} */
    const r = [];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        r.push(a[i * 3] * c[j] + a[i * 3 + 1] * c[3 + j] + a[i * 3 + 2] * c[6 + j]);
      }
    }
    return { r, t: add(mulRV(acc.r, b.t), acc.t) };
  }, identity());
}

/** @param {Transform} T @param {Vec3} p @returns {Vec3} */
export function applyPoint(T, p) { return add(mulRV(T.r, p), T.t); }
/** @param {Transform} T @param {Vec3} d @returns {Vec3} */
export function applyDir(T, d) { return mulRV(T.r, d); }

/**
 * @param {Slab} slab @param {Transform} T @returns {Slab}
 */
export function transformSlab(slab, T) {
  return { ...slab, origin: applyPoint(T, slab.origin), u: applyDir(T, slab.u), v: applyDir(T, slab.v) };
}

/** @param {Slab[]} slabs @param {Transform} T @returns {Slab[]} */
export function transformAll(slabs, T) { return slabs.map((s) => transformSlab(s, T)); }

/* ------------------------------------------------------------------ */
/* Constructori de plăci                                               */
/* ------------------------------------------------------------------ */

/** @param {number} w @param {number} h @returns {Vec2[]} */
export function rect(w, h) { return [[0, 0], [w, 0], [w, h], [0, h]]; }

/**
 * Dreptunghi cu colțuri rotunjite (pentru găuri, fante, mânere).
 * @param {number} x @param {number} y @param {number} w @param {number} h @param {number} r @param {number} [seg]
 * @returns {Vec2[]}
 */
export function roundedRect(x, y, w, h, r, seg = 5) {
  const rr = Math.min(r, w / 2, h / 2);
  /** @type {Vec2[]} */
  const pts = [];
  const corners = [
    [x + w - rr, y + rr, -90],
    [x + w - rr, y + h - rr, 0],
    [x + rr, y + h - rr, 90],
    [x + rr, y + rr, 180],
  ];
  for (const [cx, cy, start] of corners) {
    for (let i = 0; i <= seg; i++) {
      const a = ((start + (90 * i) / seg) * Math.PI) / 180;
      pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
  }
  return pts;
}

/** @param {number} cx @param {number} cy @param {number} rx @param {number} [ry] @param {number} [seg] @returns {Vec2[]} */
export function ellipse(cx, cy, rx, ry = rx, seg = 18) {
  /** @type {Vec2[]} */
  const pts = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return pts;
}

/**
 * Cutie paralelă cu axele: ocupă [x, x+w] × [y, y+d] × [z, z+h].
 * Decalurile se aplică pe fața de sus, în coordonate (x, y) locale.
 * @param {{ x?: number, y?: number, z?: number, w: number, d: number, h: number, material: string, sides?: 'cut' | 'smooth', decals?: Decal[] }} o
 * @returns {Slab}
 */
export function box({ x = 0, y = 0, z = 0, w, d, h, material, sides = 'cut', decals }) {
  return { outline: rect(w, d), origin: [x, y, z], u: [1, 0, 0], v: [0, 1, 0], thickness: h, material, sides, decals };
}

/**
 * Placă verticală în planul X (normală +x): ocupă [x, x+t] pe X.
 * Conturul este în (y, z) relativ la (y, z) dat.
 * @param {{ x: number, y?: number, z?: number, t: number, outline: Vec2[], material: string, decals?: Decal[] }} o
 * @returns {Slab}
 */
export function panelX({ x, y = 0, z = 0, t, outline, material, decals }) {
  return { outline, origin: [x, y, z], u: [0, 1, 0], v: [0, 0, 1], thickness: t, material, sides: 'cut', decals };
}

/**
 * Placă verticală în planul Y: ocupă [y, y+t] pe Y; fața 'b' privește spre −y (spre privitor).
 * Conturul este în (x, z) relativ la (x, z) dat.
 * @param {{ x?: number, y: number, z?: number, t: number, outline: Vec2[], material: string, decals?: Decal[] }} o
 * @returns {Slab}
 */
export function panelY({ x = 0, y, z = 0, t, outline, material, decals }) {
  return { outline, origin: [x, y + t, z], u: [1, 0, 0], v: [0, 0, 1], thickness: t, material, sides: 'cut', decals };
}

/**
 * Cilindru vertical (poligon regulat extrudat), cu fețe laterale netede.
 * @param {{ cx: number, cy: number, z?: number, r: number, h: number, material: string, segments?: number }} o
 * @returns {Slab}
 */
export function cylinder({ cx, cy, z = 0, r, h, material, segments = 22 }) {
  return { outline: ellipse(0, 0, r, r, segments), origin: [cx, cy, z], u: [1, 0, 0], v: [0, 1, 0], thickness: h, material, sides: 'smooth' };
}

/* ------------------------------------------------------------------ */
/* Cameră                                                              */
/* ------------------------------------------------------------------ */

/**
 * @typedef {Object} Camera
 * @property {(p: Vec3) => Vec2} project
 * @property {(p: Vec3) => number} depth      mai mare = mai departe
 * @property {(p: Vec3) => Vec3} towardEye
 */

/**
 * @param {{ azimuth?: number, elevation?: number, scale?: number, distance?: number, target?: Vec3 }} [o]
 * azimuth în grade (pozitiv = vedem latura dreaptă), elevation în grade (privire de sus),
 * scale = unități SVG pe cm, distance = distanța camerei în cm (Infinity = axonometric).
 * @returns {Camera}
 */
export function makeCamera({ azimuth = 32, elevation = 24, scale: s = 10, distance = Infinity, target = [0, 0, 0] } = {}) {
  const th = (azimuth * Math.PI) / 180;
  const ph = (elevation * Math.PI) / 180;
  const ct = Math.cos(th);
  const st = Math.sin(th);
  const cp = Math.cos(ph);
  const sp = Math.sin(ph);
  /** @type {Vec3} */ const right = [ct, st, 0];
  /** @type {Vec3} */ const view = [-st * cp, ct * cp, -sp];
  /** @type {Vec3} */ const up = [-st * sp, ct * sp, cp];
  const ortho = !Number.isFinite(distance);
  const eye = ortho ? null : sub(target, scale(view, distance));
  const toEyeOrtho = scale(view, -1);
  return {
    project(p) {
      const q = sub(p, target);
      const k = ortho ? s : (s * distance) / (distance + dot(q, view));
      return [dot(q, right) * k, -dot(q, up) * k];
    },
    depth(p) { return dot(sub(p, target), view); },
    towardEye(p) { return eye ? sub(eye, p) : toEyeOrtho; },
  };
}

/* ------------------------------------------------------------------ */
/* Culori                                                              */
/* ------------------------------------------------------------------ */

/** @param {string} hex @returns {[number, number, number]} */
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** @param {string} a @param {string} b @param {number} t */
export function mixColor(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** @param {Material} m @param {Vec3} normal */
function shade(m, normal) {
  const k = clamp(0.5 + 0.5 * dot(normal, LIGHT));
  return mixColor(m.dark, m.light, Math.pow(k, 0.85));
}

/* ------------------------------------------------------------------ */
/* Randare                                                             */
/* ------------------------------------------------------------------ */

/** @param {number} n */
function f(n) { return (Math.round(n * 10) / 10).toString(); }

/** @param {Vec2[]} pts @param {boolean} [closed] */
function pathD(pts, closed = true) {
  return 'M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + (closed ? 'Z' : '');
}

/** @param {Vec2[]} pts */
function signedArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

/** Înfășurătoarea convexă (monotone chain), în sens trigonometric. @param {Vec2[]} points @returns {Vec2[]} */
export function convexHull(points) {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  /** @param {Vec2} o @param {Vec2} a @param {Vec2} b */
  const crs = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  /** @type {Vec2[]} */ const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && crs(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  /** @type {Vec2[]} */ const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && crs(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

/**
 * @typedef {Object} Prepared
 * @property {Slab} slab
 * @property {Material} mat
 * @property {Vec2[]} outline
 * @property {Vec3} n
 * @property {Vec3[]} A
 * @property {Vec3[]} B
 * @property {{ m: Vec3, o: Vec3 }[]} planes
 * @property {number} depth
 * @property {[number, number, number, number]} box2d
 * @property {Vec2[]} pA
 * @property {Vec2[]} pB
 */

/** @param {Slab} slab @param {Camera} cam @returns {Prepared} */
function prepare(slab, cam) {
  const mat = materials[slab.material] ?? materials.kraft;
  const outline = signedArea(slab.outline) < 0 ? [...slab.outline].reverse() : slab.outline;
  const n = normalize(cross(slab.u, slab.v));
  /** @param {Vec2} p @returns {Vec3} */
  const toWorld = (p) => add(slab.origin, add(scale(slab.u, p[0]), scale(slab.v, p[1])));
  const A = outline.map(toWorld);
  const off = scale(n, slab.thickness);
  const B = A.map((p) => add(p, off));
  /** @type {{ m: Vec3, o: Vec3 }[]} */
  const planes = [
    { m: scale(n, -1), o: A[0] },
    { m: n, o: B[0] },
  ];
  const hull = convexHull(outline);
  for (let i = 0; i < hull.length; i++) {
    const p = toWorld(hull[i]);
    const q = toWorld(hull[(i + 1) % hull.length]);
    planes.push({ m: normalize(cross(sub(q, p), n)), o: p });
  }
  let depth = 0;
  for (const p of A) depth += cam.depth(p);
  for (const p of B) depth += cam.depth(p);
  depth /= A.length * 2;
  const pA = A.map(cam.project);
  const pB = B.map(cam.project);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pA.concat(pB)) {
    x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]);
    x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
  }
  return { slab, mat, outline, n, A, B, planes, depth, box2d: [x0, y0, x1, y1], pA, pB };
}

const EPS = 0.02;

/**
 * Relația de desenare dintre două plăci: -1 dacă `a` trebuie desenată înaintea lui `b`,
 * 1 dacă după, 0 dacă nu se poate decide prin plane separatoare.
 * @param {Prepared} a @param {Prepared} b @param {Camera} cam
 */
function relation(a, b, cam) {
  const r1 = separate(a, b, cam);
  if (r1 !== 0) return r1;
  return -separate(b, a, cam);
}

/** @param {Prepared} s @param {Prepared} x @param {Camera} cam */
function separate(s, x, cam) {
  const pts = x.A.concat(x.B);
  for (const pl of s.planes) {
    let outside = true;
    for (const p of pts) {
      if (dot(sub(p, pl.o), pl.m) < -EPS) { outside = false; break; }
    }
    if (!outside) continue;
    const facing = dot(cam.towardEye(pl.o), pl.m);
    if (facing > 1e-6) return -1; // x este în fața planului: s se desenează înainte
    if (facing < -1e-6) return 1; // x este în spatele planului: s se desenează după
  }
  return 0;
}

/** @param {Prepared[]} items @param {Camera} cam @returns {Prepared[]} */
function sortItems(items, cam) {
  const n = items.length;
  /** @type {number[][]} */
  const after = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = items[i].box2d;
      const b = items[j].box2d;
      if (a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1]) continue;
      const rel = relation(items[i], items[j], cam);
      if (rel < 0) { after[i].push(j); indeg[j]++; }
      else if (rel > 0) { after[j].push(i); indeg[i]++; }
    }
  }
  /** @type {Prepared[]} */
  const out = [];
  const done = new Array(n).fill(false);
  for (let k = 0; k < n; k++) {
    let pick = -1;
    for (let i = 0; i < n; i++) {
      if (done[i] || indeg[i] > 0) continue;
      if (pick < 0 || items[i].depth > items[pick].depth) pick = i;
    }
    if (pick < 0) {
      // ciclu: alegem cea mai îndepărtată placă rămasă
      for (let i = 0; i < n; i++) {
        if (!done[i] && (pick < 0 || items[i].depth > items[pick].depth)) pick = i;
      }
    }
    done[pick] = true;
    out.push(items[pick]);
    for (const j of after[pick]) indeg[j]--;
  }
  return out;
}

/**
 * @typedef {Object} RenderOptions
 * @property {boolean} [shadow]        umbră pe sol (implicit true)
 * @property {string} [idPrefix]       prefix pentru id-urile din <defs>
 * @property {number} [flutePitch]     pasul ondulației pe muchii, în cm
 */

/**
 * @typedef {Object} RenderResult
 * @property {string} shadow   elemente SVG pentru umbră (de pus într-un grup cu filtru)
 * @property {string} body     elementele SVG ale pieselor, în ordinea de desenare
 * @property {[number, number, number, number]} bounds  [minX, minY, maxX, maxY]
 */

/**
 * @param {Slab[]} slabs @param {Camera} cam @param {RenderOptions} [opts]
 * @returns {RenderResult}
 */
export function renderScene(slabs, cam, opts = {}) {
  const { shadow = true, flutePitch = 0.9 } = opts;
  const items = sortItems(slabs.map((s) => prepare(s, cam)), cam);
  /** @type {[number, number, number, number]} */
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  /** @param {Vec2} p */
  const grow = (p) => {
    bounds[0] = Math.min(bounds[0], p[0]); bounds[1] = Math.min(bounds[1], p[1]);
    bounds[2] = Math.max(bounds[2], p[0]); bounds[3] = Math.max(bounds[3], p[1]);
  };
  let body = '';
  for (const it of items) {
    it.pA.forEach(grow);
    it.pB.forEach(grow);
    body += drawSlab(it, cam, flutePitch);
  }
  let shadowSvg = '';
  if (shadow) {
    let cast = '';
    let contact = '';
    for (const it of items) {
      if (it.slab.noShadow) continue;
      const pts = it.A.concat(it.B);
      const op = it.slab.opacity ?? 1;
      if (op < 0.05) continue;
      const attr = op < 1 ? ` opacity="${f(op)}"` : '';
      // plăcile culcate își păstrează conturul (cu decupaje); celelalte folosesc înfășurătoarea convexă
      const flat = Math.abs(it.n[2]) > 0.95;
      const castHull = flat
        ? it.A.map((p) => cam.project(groundProject(p, SHADOW_CAST)))
        : convexHull(pts.map((p) => cam.project(groundProject(p, SHADOW_CAST))));
      castHull.forEach(grow);
      cast += `<path d="${pathD(castHull)}"${attr}/>`;
      const low = pts.filter((p) => p[2] < 6);
      if (low.length >= 2) {
        const contactHull = flat
          ? it.A.map((p) => cam.project(groundProject(p, SHADOW_CONTACT)))
          : convexHull(low.map((p) => cam.project(groundProject(p, SHADOW_CONTACT))));
        contact += `<path d="${pathD(contactHull)}"${attr}/>`;
      }
    }
    const id = opts.idPrefix ?? 'pl';
    shadowSvg =
      `<g fill="#2B1C10" opacity="0.16" filter="url(#${id}-blur-soft)">${cast}</g>` +
      `<g fill="#2B1C10" opacity="0.24" filter="url(#${id}-blur-hard)">${contact}</g>`;
  }
  return { shadow: shadowSvg, body, bounds };
}

/** @param {Vec3} p @param {Vec3} dir @returns {Vec3} */
function groundProject(p, dir) {
  const k = p[2] / dir[2];
  return [p[0] - dir[0] * k, p[1] - dir[1] * k, 0];
}

/** @param {Prepared} it @param {Camera} cam @param {number} pitch */
function drawSlab(it, cam, pitch) {
  const { slab, mat, A, B, pA, pB, n } = it;
  const len = A.length;
  let out = '';
  /** @type {{ d: number, svg: string }[]} */
  const sides = [];
  for (let i = 0; i < len; i++) {
    const j = (i + 1) % len;
    const m = normalize(cross(sub(A[j], A[i]), n));
    if (dot(m, cam.towardEye(A[i])) <= 1e-6) continue;
    const quad = [pA[i], pA[j], pB[j], pB[i]];
    const d = (cam.depth(A[i]) + cam.depth(A[j]) + cam.depth(B[i]) + cam.depth(B[j])) / 4;
    let svg;
    if (slab.sides === 'smooth') {
      const c = shade(mat, m);
      svg = `<path class="sm" d="${pathD(quad)}" fill="${c}" stroke="${c}"/>`;
    } else {
      svg = `<path d="${pathD(quad)}" fill="${mat.cut}" stroke="${mat.edge}"/>`;
      svg += flute(A[i], A[j], B[i], B[j], cam, mat, pitch);
    }
    sides.push({ d, svg });
  }
  sides.sort((a, b) => b.d - a.d);
  for (const s of sides) out += s.svg;

  const showA = dot(scale(n, -1), cam.towardEye(A[0])) > 1e-6;
  const showB = dot(n, cam.towardEye(B[0])) > 1e-6;
  if (showA) out += `<path d="${pathD(pA)}" fill="${shade(mat, scale(n, -1))}" stroke="${mat.edge}"/>`;
  if (showB) out += `<path d="${pathD(pB)}" fill="${shade(mat, n)}" stroke="${mat.edge}"/>`;
  if (slab.decals && (showA || showB)) out += drawDecals(it, cam, showA, showB);

  const op = slab.opacity ?? 1;
  if (op <= 0.001) return '';
  return op < 1 ? `<g opacity="${f(op)}">${out}</g>` : out;
}

/**
 * Linia ondulată de pe muchia tăiată a cartonului.
 * @param {Vec3} a0 @param {Vec3} a1 @param {Vec3} b0 @param {Vec3} b1
 * @param {Camera} cam @param {Material} mat @param {number} pitch
 */
function flute(a0, a1, b0, b1, cam, mat, pitch) {
  const p0 = cam.project(a0);
  const q0 = cam.project(b0);
  if (Math.hypot(p0[0] - q0[0], p0[1] - q0[1]) < 4) return '';
  const length = Math.hypot(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]);
  const count = Math.max(2, Math.round(length / (pitch / 2)));
  /** @type {Vec2[]} */
  const pts = [];
  for (let k = 0; k <= count; k++) {
    const t = k / count;
    const edgeA = lerp3(a0, a1, t);
    const edgeB = lerp3(b0, b1, t);
    pts.push(cam.project(lerp3(edgeA, edgeB, k % 2 ? 0.78 : 0.22)));
  }
  return `<path class="fl" d="${pathD(pts, false)}" fill="none" stroke="${mat.flute}"/>`;
}

/** @param {Prepared} it @param {Camera} cam @param {boolean} showA @param {boolean} showB */
function drawDecals(it, cam, showA, showB) {
  const { slab, n } = it;
  let out = '';
  for (const dec of slab.decals ?? []) {
    const face = dec.face ?? 'b';
    let offset;
    if (showB && (face === 'b' || face === 'both')) offset = slab.thickness + 0.02;
    else if (showA && (face === 'a' || face === 'both')) offset = -0.02;
    else continue;
    const pts = dec.points.map((p) =>
      cam.project(add(add(slab.origin, add(scale(slab.u, p[0]), scale(slab.v, p[1]))), scale(n, offset))),
    );
    if (dec.kind === 'shape') {
      out += `<path d="${pathD(pts)}" fill="${dec.color ?? '#2A1D12'}" stroke="none"/>`;
    } else {
      const dash = dec.dashed ? ' stroke-dasharray="5 4"' : '';
      out += `<path d="${pathD(pts, !!dec.closed)}" fill="none" stroke="${dec.color ?? '#2A1D12'}" style="stroke-width:${dec.width ?? 1.2}px"${dash} stroke-linecap="round"/>`;
    }
  }
  return out;
}

/**
 * Elementele <defs> necesare unei scene (filtrele umbrei).
 * @param {string} [idPrefix] @param {number} [s] unități SVG pe cm
 */
export function sceneDefs(idPrefix = 'pl', s = 10) {
  return (
    `<filter id="${idPrefix}-blur-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f(s * 1.6)}"/></filter>` +
    `<filter id="${idPrefix}-blur-hard" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f(s * 0.45)}"/></filter>`
  );
}

/** Stilul comun pentru contururi: grosime constantă indiferent de mărimea afișării. */
export const SCENE_STYLE =
  '.sc path{vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-width:1.15px}' +
  '.sc .fl{stroke-width:.7px}.sc .sm{stroke-width:.6px}';

/**
 * Document SVG complet, cu viewBox calculat din limitele scenei.
 * @param {{ result: RenderResult, title: string, idPrefix?: string, padding?: number, viewBox?: [number, number, number, number], s?: number, extra?: string }} o
 */
export function svgDocument({ result, title, idPrefix = 'pl', padding = 24, viewBox, s = 10, extra = '' }) {
  const [x0, y0, x1, y1] = viewBox
    ? [viewBox[0], viewBox[1], viewBox[0] + viewBox[2], viewBox[1] + viewBox[3]]
    : [result.bounds[0] - padding, result.bounds[1] - padding, result.bounds[2] + padding, result.bounds[3] + padding];
  const w = x1 - x0;
  const h = y1 - y0;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(x0)} ${f(y0)} ${f(w)} ${f(h)}" width="${Math.round(w)}" height="${Math.round(h)}" role="img">` +
    `<title>${escapeXml(title)}</title>` +
    `<defs><style>${SCENE_STYLE}</style>${sceneDefs(idPrefix, s)}</defs>` +
    `<g class="sc">${result.shadow}${result.body}${extra}</g>` +
    '</svg>'
  );
}

/** @param {string} s */
export function escapeXml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c] ?? c);
}
