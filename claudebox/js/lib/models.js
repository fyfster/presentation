// @ts-check
/**
 * Geometria produselor demonstrative, în centimetri.
 * Modelele sunt ilustrații de concept, nu desene tehnice verificate.
 *
 * Axe: x spre dreapta, y în adâncime (dinspre privitor), z în sus.
 */
import {
  box, panelX, panelY, rect, roundedRect, ellipse, cylinder,
  rotate, translate, compose, transformAll, transformSlab,
  segment, easeInOut, easeOut, lerp, lerp3, makeCamera,
} from './iso.js';

/** @typedef {import('./iso.js').Slab} Slab */
/** @typedef {import('./iso.js').Vec2} Vec2 */
/** @typedef {import('./iso.js').Vec3} Vec3 */
/** @typedef {import('./iso.js').Decal} Decal */
/** @typedef {import('./iso.js').Transform} Transform */

/** Grosimea plăcii de carton (demonstrativă). */
export const T = 1.2;

const FOLD_COLOR = '#E2531E';
const HOLE_COLOR = '#2A1C10';

/**
 * Contur dreptunghiular cu o arcadă decupată jos (picioare).
 * @param {number} len @param {number} height
 * @param {{ leg: number, spring: number, rise: number, seg?: number }} o
 * @returns {Vec2[]}
 */
function archOutline(len, height, { leg, spring, rise, seg = 16 }) {
  /** @type {Vec2[]} */
  const pts = [[0, 0], [leg, 0], [leg, spring]];
  const cx = len / 2;
  const rx = len / 2 - leg;
  for (let i = 1; i < seg; i++) {
    const a = Math.PI - (i / seg) * Math.PI;
    pts.push([cx + rx * Math.cos(a), spring + rise * Math.sin(a)]);
  }
  pts.push([len - leg, spring], [len - leg, 0], [len, 0], [len, height], [0, height]);
  return pts;
}

/** @param {Vec2[]} points @returns {Decal} */
function hole(points) { return { kind: 'shape', points, face: 'both', color: HOLE_COLOR }; }

/** @param {Vec2} a @param {Vec2} b @returns {Decal} */
function foldLine(a, b) { return { kind: 'line', points: [a, b], dashed: true, color: FOLD_COLOR, width: 1.6 }; }

/**
 * Semn de ureche/fantă pe o față: o zonă puțin mai închisă, conturată.
 * @param {number} x @param {number} y @param {number} w @param {number} h @returns {Decal[]}
 */
function tabMark(x, y, w, h) {
  const pts = rect(w, h).map(([a, b]) => /** @type {Vec2} */ ([x + a, y + b]));
  return [
    { kind: 'shape', points: pts, face: 'b', color: '#C99B66' },
    { kind: 'line', points: pts, face: 'b', closed: true, color: '#5B3D22', width: 0.9 },
  ];
}

/* ================================================================== */
/* Taburet „Muchie”                                                    */
/* ================================================================== */

export const TABURET = { W: 40, D: 34, H: 45, lip: 9, inset: 2.5, ribZ: 12, tabZ: 17, tabH: 10, tabOut: 1.6 };

/**
 * Piesele taburetului în poziția montată, grupate pe componente.
 * @param {{ finish?: string, showFolds?: boolean }} [o]
 */
export function taburetPieces({ finish = 'kraft', showFolds = false } = {}) {
  const { W, D, H, lip: L, inset, ribZ, tabZ, tabH, tabOut } = TABURET;
  const seatMat = finish === 'alb' ? 'white' : 'kraft';
  const Hs = H - T;
  const Ds = D - 2 * T;
  const sideOutline = archOutline(Ds, Hs, { leg: 6.5, spring: 7, rise: 11 });
  const ribLocalY = D / 2 - T / 2 - T; // poziția fantei în coordonatele laturii
  /** @type {Decal[]} */
  const sideDecals = [
    hole(roundedRect(Ds / 2 - 5.5, Hs - 8.8, 11, 3.4, 1.7)),
    hole(rect(T + 0.5, tabH + 0.5).map(([a, b]) => /** @type {Vec2} */ ([ribLocalY - 0.25 + a, tabZ - 0.25 + b]))),
  ];
  const left = panelX({ x: inset, y: T, t: T, outline: sideOutline, material: 'kraft', decals: sideDecals });
  const right = panelX({ x: W - inset - T, y: T, t: T, outline: sideOutline, material: 'kraft', decals: sideDecals });

  const ribW = W - 2 * (inset + T);
  const ribH = Hs - ribZ;
  const rib = panelY({
    x: inset + T, y: D / 2 - T / 2, z: ribZ, t: T, material: 'kraftDeep',
    outline: archOutline(ribW, ribH, { leg: 6, spring: 2, rise: 6 }),
  });
  const tabL = panelY({ x: inset - tabOut, y: D / 2 - T / 2, z: tabZ, t: T, outline: rect(tabOut, tabH), material: 'kraftDeep' });
  const tabR = panelY({ x: W - inset, y: D / 2 - T / 2, z: tabZ, t: T, outline: rect(tabOut, tabH), material: 'kraftDeep' });

  const topDecals = showFolds ? [foldLine([0, 0.35], [W, 0.35]), foldLine([0, D - 2 * T - 0.35], [W, D - 2 * T - 0.35])] : undefined;
  const top = box({ x: 0, y: T, z: H - T, w: W, d: D - 2 * T, h: T, material: seatMat, decals: topDecals });
  const lipF = panelY({ x: 0, y: 0, z: H - L, t: T, outline: rect(W, L), material: seatMat });
  const lipB = panelY({ x: 0, y: D - T, z: H - L, t: T, outline: rect(W, L), material: seatMat });

  return { left: [left], right: [right], rib: [rib, tabL, tabR], top: [top], lipF: [lipF], lipB: [lipB] };
}

/** Obiectele puse pe taburet în etapa „Folosești”. @returns {Slab[]} */
function taburetObjects() {
  const { H } = TABURET;
  const book1 = transformSlab(box({ x: 5, y: 8, z: H, w: 22, d: 16, h: 2.8, material: 'ink', sides: 'smooth' }), rotate([0, 0, 1], 7, [16, 16, 0]));
  const book2 = transformSlab(box({ x: 7, y: 10, z: H + 2.8, w: 19, d: 13, h: 2.2, material: 'orange', sides: 'smooth' }), rotate([0, 0, 1], -5, [16, 16, 0]));
  const mug = cylinder({ cx: 32.5, cy: 21, z: H, r: 3.7, h: 9.5, material: 'cream' });
  return [book1, book2, mug];
}

/**
 * Starea taburetului la un anumit progres al montajului.
 * 0 – pachet plat; ~0.33 – piese desfăcute; ~0.8 – montat; 1 – în folosință.
 * @param {number} p progres 0..1
 * @param {{ finish?: string }} [o]
 * @returns {Slab[]}
 */
export function taburetAssembly(p, { finish = 'kraft' } = {}) {
  const { W, D, H, lip: L, inset, ribZ } = TABURET;
  const u = easeInOut(segment(p, 0.04, 0.3));
  const s = easeInOut(segment(p, 0.36, 0.5));
  const r = segment(p, 0.47, 0.64);
  const q = segment(p, 0.6, 0.79);
  const use = segment(p, 0.84, 0.98);
  const folds = q < 0.5;
  const pieces = taburetPieces({ finish, showFolds: folds });

  // laturile se ridică din poziția culcată, ca o carte pop-up
  const leftT = rotate([0, 1, 0], -90 * (1 - s), [inset, 0, 0]);
  const rightT = rotate([0, 1, 0], 90 * (1 - s), [W - inset, 0, 0]);

  // nervura: se ridică în față, trece pe deasupra și coboară în fante
  const ribPivot = /** @type {Vec3} */ ([0, D / 2 - T / 2, ribZ]);
  /** @type {Vec3} */ const k0 = [0, -(D / 2 - T / 2 + 6), -ribZ];
  /** @type {Vec3} */ const k1 = [0, -(D / 2 + 12), 10];
  /** @type {Vec3} */ const k2 = [0, 0, 32];
  /** @type {Vec3} */ const k3 = [0, 0, 0];
  const r1 = easeInOut(segment(r, 0, 0.42));
  const r2 = easeInOut(segment(r, 0.42, 0.72));
  const r3 = easeOut(segment(r, 0.72, 1));
  const ribPos = r < 0.42 ? lerp3(k0, k1, r1) : r < 0.72 ? lerp3(k1, k2, r2) : lerp3(k2, k3, r3);
  const ribT = compose(translate(ribPos), rotate([1, 0, 0], 90 * (1 - r1), ribPivot));

  // șezutul: se ridică din spate, se pliază și coboară pe laturi
  /** @type {Vec3} */ const s0 = [0, D + 6 - T + L, -(H - T)];
  /** @type {Vec3} */ const s1 = [0, D + 6 - T + L, 18];
  /** @type {Vec3} */ const s2 = [0, 0, 18];
  const q1 = easeInOut(segment(q, 0, 0.32));
  const q2 = easeInOut(segment(q, 0.32, 0.68));
  const q3 = easeOut(segment(q, 0.68, 1));
  const seatPos = q < 0.32 ? lerp3(s0, s1, q1) : q < 0.68 ? lerp3(s1, s2, q2) : lerp3(s2, [0, 0, 0], q3);
  const fold = easeInOut(segment(q, 0.12, 0.6));
  const seatT = translate(seatPos);
  const lipFT = compose(seatT, translate([0, 0, -T * (1 - fold)]), rotate([1, 0, 0], -90 * (1 - fold), [0, T, H]));
  const lipBT = compose(seatT, translate([0, 0, -T * (1 - fold)]), rotate([1, 0, 0], 90 * (1 - fold), [0, D - T, H]));

  /** @type {[Slab[], Transform][]} */
  const groups = [
    [[...pieces.top], seatT],
    [pieces.lipF, lipFT],
    [pieces.lipB, lipBT],
    [pieces.left, leftT],
    [pieces.right, rightT],
    [pieces.rib, ribT],
  ];

  // pachetul plat: piesele culcate, stivuite în centru, apoi întinse pe podea
  const stackCenter = /** @type {Vec3} */ ([W / 2, D / 2, 0]);
  /** @type {Slab[]} */
  const out = [];
  if (u < 1) {
    const flatGroups = flatTaburetGroups(pieces);
    // blatul și cele două clape formează o singură foaie: au același centru în stivă
    const seatCenter = centroid(flatGroups.slice(0, 3).flatMap((g) => transformAll(g.slabs, g.T)));
    groups.forEach(([slabs, M], i) => {
      const flat = flatGroups[i];
      const c = i < 3 ? seatCenter : centroid(transformAll(flat.slabs, flat.T));
      const level = STACK_ORDER[i] * (T + 0.08);
      /** @type {Vec3} */
      const delta = [(stackCenter[0] - c[0]) * (1 - u), (stackCenter[1] - c[1]) * (1 - u), level * (1 - u)];
      out.push(...transformAll(slabs, compose(translate(delta), M)));
    });
  } else {
    for (const [slabs, M] of groups) out.push(...transformAll(slabs, M));
  }

  if (use > 0) {
    const e = easeOut(use);
    for (const obj of taburetObjects()) {
      const moved = transformSlab(obj, translate([0, 0, 16 * (1 - e)]));
      moved.opacity = Math.min(1, use * 2.5);
      out.push(moved);
    }
  }
  return out;
}

/** Ordinea în stivă: șezut, clape, laturi, nervură. */
const STACK_ORDER = [0, 0, 0, 1, 2, 3];

/**
 * Transformările pieselor în starea complet desfăcută (u = 1, nimic montat).
 * @param {ReturnType<typeof taburetPieces>} pieces
 */
function flatTaburetGroups(pieces) {
  const { W, D, H, lip: L, inset, ribZ } = TABURET;
  const seatT = translate([0, D + 6 - T + L, -(H - T)]);
  return [
    { slabs: pieces.top, T: seatT },
    { slabs: pieces.lipF, T: compose(seatT, translate([0, 0, -T]), rotate([1, 0, 0], -90, [0, T, H])) },
    { slabs: pieces.lipB, T: compose(seatT, translate([0, 0, -T]), rotate([1, 0, 0], 90, [0, D - T, H])) },
    { slabs: pieces.left, T: rotate([0, 1, 0], -90, [inset, 0, 0]) },
    { slabs: pieces.right, T: rotate([0, 1, 0], 90, [W - inset, 0, 0]) },
    { slabs: pieces.rib, T: compose(translate([0, -(D / 2 - T / 2 + 6), -ribZ]), rotate([1, 0, 0], 90, [0, D / 2 - T / 2, ribZ])) },
  ];
}

/** Centrul de greutate aproximativ (media originilor plăcilor). @param {Slab[]} slabs @returns {Vec3} */
function centroid(slabs) {
  /** @type {Vec3} */
  let c = [0, 0, 0];
  let n = 0;
  for (const s of slabs) {
    for (const [a, b] of s.outline) {
      c = [c[0] + s.origin[0] + s.u[0] * a + s.v[0] * b, c[1] + s.origin[1] + s.u[1] * a + s.v[1] * b, c[2] + s.origin[2] + s.u[2] * a + s.v[2] * b];
      n++;
    }
  }
  return [c[0] / n, c[1] / n, c[2] / n];
}

/** @param {{ finish?: string }} [o] @returns {Slab[]} */
export function taburetAssembled(o) {
  const p = taburetPieces(o);
  return [...p.top, ...p.lipF, ...p.lipB, ...p.left, ...p.right, ...p.rib];
}

/** @param {{ finish?: string }} [o] @returns {Slab[]} */
export function taburetFlat({ finish = 'kraft' } = {}) {
  const pieces = taburetPieces({ finish, showFolds: true });
  return flatTaburetGroups(pieces).flatMap((g) => transformAll(g.slabs, g.T));
}

/* ================================================================== */
/* Masă laterală „Strat”                                               */
/* ================================================================== */

export const MASA = { W: 44, D: 32, H: 52, over: 1.6, skirt: 4.6 };

/** Perforațiile de pe latura dreaptă, în coordonatele plăcii (u = adâncime, v = înălțime). @param {number} len @param {number} height */
function masaHoles(len, height) {
  /** @type {Decal[]} */
  const holes = [];
  for (let c = 0; c < 7; c++) {
    for (let k = 0; k < 9; k++) {
      if (c + k > 8) continue;
      const u = len - 3.6 - c * 3.1;
      const v = height - 6.5 - k * 3.1 - (c % 2) * 1.55;
      holes.push(hole(ellipse(u, v, 0.72, 0.72, 12)));
    }
  }
  return holes;
}

/** @param {{ finish?: string }} [o] @returns {Slab[]} */
export function masaAssembled({ finish = 'alb' } = {}) {
  const { W, D, H, over, skirt } = MASA;
  const topMat = finish === 'kraft' ? 'kraft' : 'white';
  const bodyH = H - T;
  const bw = W - 2 * over;
  const bd = D - 2 * over;
  const sideLen = bd - 2 * T;
  return [
    // corpul: o bandă pliată în patru
    panelY({ x: over, y: over, t: T, outline: rect(bw, bodyH), material: 'kraft' }),
    { ...panelY({ x: over, y: D - over - T, t: T, outline: rect(bw, bodyH), material: 'kraft' }) },
    panelX({ x: over, y: over + T, t: T, outline: rect(sideLen, bodyH), material: 'kraft' }),
    panelX({ x: W - over - T, y: over + T, t: T, outline: rect(sideLen, bodyH), material: 'kraft', decals: masaHoles(sideLen, bodyH) }),
    // blatul-capac, cu bordură pliată pe patru laturi
    box({ x: 0, y: 0, z: H - T, w: W, d: D, h: T, material: topMat }),
    panelY({ x: 0, y: 0, z: H - skirt, t: T, outline: rect(W, skirt - T), material: topMat }),
    panelY({ x: 0, y: D - T, z: H - skirt, t: T, outline: rect(W, skirt - T), material: topMat }),
    panelX({ x: 0, y: T, z: H - skirt, t: T, outline: rect(D - 2 * T, skirt - T), material: topMat }),
    panelX({ x: W - T, y: T, z: H - skirt, t: T, outline: rect(D - 2 * T, skirt - T), material: topMat }),
  ];
}

/** Piesele plate ale mesei: blatul desfăcut și banda corpului. @param {{ finish?: string }} [o] @returns {Slab[]} */
export function masaFlat({ finish = 'alb' } = {}) {
  const { W, D, H, over, skirt } = MASA;
  const topMat = finish === 'kraft' ? 'kraft' : 'white';
  const f = skirt - T;
  const bodyH = H - T;
  const bw = W - 2 * over;
  const sideLen = D - 2 * over - 2 * T;
  const gap = 0.25;
  /** @type {Slab[]} */
  const out = [
    box({ x: 0, y: 0, w: W, d: D, h: T, material: topMat, decals: [
      foldLine([0, 0.3], [W, 0.3]), foldLine([0, D - 0.3], [W, D - 0.3]),
      foldLine([0.3, 0], [0.3, D]), foldLine([W - 0.3, 0], [W - 0.3, D]),
    ] }),
    box({ x: 0, y: -f - gap, w: W, d: f, h: T, material: topMat }),
    box({ x: 0, y: D + gap, w: W, d: f, h: T, material: topMat }),
    box({ x: -f - gap, y: 0, w: f, d: D, h: T, material: topMat }),
    box({ x: W + gap, y: 0, w: f, d: D, h: T, material: topMat }),
  ];
  // banda corpului: față, lateral, spate, lateral (cu perforații), clapă de prindere
  const widths = [bw, sideLen, bw, sideLen, 3];
  const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
  let x = W / 2 - total / 2;
  const y = -f - 10 - bodyH;
  widths.forEach((w, i) => {
    /** @type {Decal[]} */
    const decals = [];
    if (i === 3) {
      for (const h of masaHoles(sideLen, bodyH)) {
        decals.push({ ...h, points: h.points.map(([a, b]) => /** @type {Vec2} */ ([a, bodyH - b])), face: 'b' });
      }
    }
    if (i < widths.length - 1) decals.push(foldLine([w - 0.3, 0], [w - 0.3, bodyH]));
    out.push(box({ x, y, w, d: bodyH, h: T, material: 'kraft', decals }));
    x += w + gap;
  });
  return out;
}

/* ================================================================== */
/* Raft modular „Fantă”                                                */
/* ================================================================== */

export const RAFT = { W: 36, D: 30, H: 34 };

/** @typedef {'orizontal' | 'vertical' | 'compact'} RaftLayout */

/**
 * @param {number} count @param {RaftLayout} layout @returns {Vec3[]}
 */
export function raftPositions(count, layout) {
  const { W, H } = RAFT;
  /** @type {Vec3[]} */
  const out = [];
  for (let i = 0; i < count; i++) {
    if (layout === 'orizontal') out.push([i * W, 0, 0]);
    else if (layout === 'vertical') out.push([0, 0, i * H]);
    else out.push([(i % 2) * W, 0, Math.floor(i / 2) * H]);
  }
  return out;
}

/** Un modul deschis în față, cu urechile laturilor trecute prin capac. @param {Vec3} o @returns {Slab[]} */
function raftModule([ox, oy, oz]) {
  const { W, D, H } = RAFT;
  const inner = H - 2 * T;
  const topDecals = [
    ...tabMark(0, D * 0.22, T, 4), ...tabMark(0, D * 0.68, T, 4),
    ...tabMark(W - T, D * 0.22, T, 4), ...tabMark(W - T, D * 0.68, T, 4),
  ];
  const sideDecals = [...tabMark(D - T, inner * 0.25, T, 4), ...tabMark(D - T, inner * 0.62, T, 4)];
  return [
    box({ x: ox, y: oy, z: oz, w: W, d: D, h: T, material: 'kraft' }),
    box({ x: ox, y: oy, z: oz + H - T, w: W, d: D, h: T, material: 'kraft', decals: topDecals }),
    panelX({ x: ox, y: oy, z: oz + T, t: T, outline: rect(D, inner), material: 'kraft' }),
    panelX({ x: ox + W - T, y: oy, z: oz + T, t: T, outline: rect(D, inner), material: 'kraft', decals: sideDecals }),
    panelY({ x: ox + T, y: oy + D - T, z: oz + T, t: T, outline: rect(W - 2 * T, inner), material: 'kraftDeep' }),
  ];
}

/** Obiecte demonstrative în primele module. @param {Vec3[]} positions @returns {Slab[]} */
function raftDecor(positions) {
  /** @type {Slab[]} */
  const out = [];
  const [a, b, c, d] = positions;
  if (a) {
    const books = [
      { w: 2.6, h: 24, m: 'ink' }, { w: 3.2, h: 22, m: 'orange' }, { w: 2.2, h: 25, m: 'cream' }, { w: 3.4, h: 21, m: 'ink' },
    ];
    let x = a[0] + T + 2.2;
    for (const bk of books) {
      out.push(box({ x, y: a[1] + 7, z: a[2] + T, w: bk.w, d: 17, h: bk.h, material: bk.m, sides: 'smooth' }));
      x += bk.w + 0.15;
    }
  }
  if (b) out.push(cylinder({ cx: b[0] + 24, cy: b[1] + 15, z: b[2] + T, r: 4.2, h: 15, material: 'orange' }));
  if (b) out.push(box({ x: b[0] + 5, y: b[1] + 9, z: b[2] + T, w: 12, d: 12, h: 8, material: 'kraftDeep' }));
  if (c) out.push(box({ x: c[0] + 6, y: c[1] + 6, z: c[2] + T, w: 22, d: 16, h: 2.6, material: 'ink', sides: 'smooth' }),
    box({ x: c[0] + 7.5, y: c[1] + 7.5, z: c[2] + T + 2.6, w: 19, d: 13, h: 2.2, material: 'cream', sides: 'smooth' }));
  if (d) out.push(cylinder({ cx: d[0] + 12, cy: d[1] + 14, z: d[2] + T, r: 3.6, h: 9, material: 'cream' }));
  return out;
}

/**
 * @param {{ modules?: number, layout?: RaftLayout, decor?: boolean }} [o]
 * @returns {Slab[]}
 */
export function raftAssembled({ modules = 3, layout = 'compact', decor = true } = {}) {
  const positions = raftPositions(modules, layout);
  const slabs = positions.flatMap(raftModule);
  return decor ? slabs.concat(raftDecor(positions)) : slabs;
}

/** Piesele plate ale unui modul. @returns {Slab[]} */
export function raftFlat() {
  const { W, D, H } = RAFT;
  const inner = H - 2 * T;
  const g = 3;
  return [
    box({ x: 0, y: 0, w: W, d: D, h: T, material: 'kraft', decals: [...tabMark(0.6, D * 0.22, T, 4), ...tabMark(0.6, D * 0.68, T, 4), ...tabMark(W - T - 0.6, D * 0.22, T, 4), ...tabMark(W - T - 0.6, D * 0.68, T, 4)] }),
    box({ x: 0, y: D + g, w: W, d: D, h: T, material: 'kraft' }),
    box({ x: W + g, y: 0, w: inner, d: D, h: T, material: 'kraft' }),
    box({ x: W + g, y: D + g, w: inner, d: D, h: T, material: 'kraft' }),
    box({ x: W + inner + 2 * g, y: 0, w: inner, d: W - 2 * T, h: T, material: 'kraftDeep' }),
  ];
}

/* ================================================================== */
/* Cutie deschisă (coș gol) și eșantion de carton (despre material)    */
/* ================================================================== */

/** @returns {Slab[]} */
export function openBox() {
  const W = 40, D = 30, H = 22, F = 13, beta = 118;
  const flap = (/** @type {Slab} */ s, /** @type {Transform} */ M) => transformSlab(s, M);
  return [
    box({ x: 0, y: 0, w: W, d: D, h: T, material: 'kraftDeep' }),
    panelY({ x: 0, y: 0, z: T, t: T, outline: rect(W, H - T), material: 'kraft' }),
    panelY({ x: 0, y: D - T, z: T, t: T, outline: rect(W, H - T), material: 'kraft' }),
    panelX({ x: 0, y: T, z: T, t: T, outline: rect(D - 2 * T, H - T), material: 'kraft' }),
    panelX({ x: W - T, y: T, z: T, t: T, outline: rect(D - 2 * T, H - T), material: 'kraft' }),
    flap(panelY({ x: 0, y: 0, z: H, t: T, outline: rect(W, F), material: 'kraft' }), rotate([1, 0, 0], beta, [0, 0, H])),
    flap(panelY({ x: 0, y: D - T, z: H, t: T, outline: rect(W, F), material: 'kraft' }), rotate([1, 0, 0], -beta, [0, D, H])),
    flap(panelX({ x: 0, y: T, z: H, t: T, outline: rect(D - 2 * T, F - 2), material: 'kraft' }), rotate([0, 1, 0], -beta, [0, 0, H])),
    flap(panelX({ x: W - T, y: T, z: H, t: T, outline: rect(D - 2 * T, F - 2), material: 'kraft' }), rotate([0, 1, 0], beta, [W, 0, H])),
  ];
}

/**
 * Eșantion de carton ondulat, cu straturile depărtate: fața de jos, miezul ondulat, fața de sus.
 * Miezul ondulat este aproximat prin fâșii subțiri înclinate.
 * @param {number} spread distanța de separare dintre straturi, în cm
 * @returns {{ bottom: Slab[], core: Slab[], top: Slab[], profile: Vec3[] }}
 */
export function corrugatedSample(spread = 6) {
  const L = 30, Dp = 20, liner = 0.5, amp = 2.2, wave = 6, seg = 10;
  const coreZ = liner + spread;
  /** @type {Slab[]} */
  const core = [];
  /** @type {Vec3[]} */
  const profile = [];
  const z = (/** @type {number} */ x) => coreZ + amp + amp * Math.sin((x / wave) * Math.PI * 2);
  const steps = Math.round((L / wave) * seg);
  for (let i = 0; i < steps; i++) {
    const x0 = (i / steps) * L;
    const x1 = ((i + 1) / steps) * L;
    const a = /** @type {Vec3} */ ([x0, 0, z(x0)]);
    const b = /** @type {Vec3} */ ([x1, 0, z(x1)]);
    const dir = [b[0] - a[0], 0, b[2] - a[2]];
    const len = Math.hypot(dir[0], dir[2]);
    core.push({
      outline: rect(len, Dp), origin: a, u: [dir[0] / len, 0, dir[2] / len], v: [0, 1, 0],
      thickness: 0.35, material: 'kraftDeep', sides: 'smooth', noShadow: true,
    });
    profile.push(a);
    if (i === steps - 1) profile.push(b);
  }
  return {
    bottom: [box({ x: 0, y: 0, z: 0, w: L, d: Dp, h: liner, material: 'kraft' })],
    core,
    top: [box({ x: 0, y: 0, z: coreZ + 2 * amp + spread, w: L, d: Dp, h: liner, material: 'kraft' })],
    profile,
  };
}

/* ================================================================== */
/* Scene pentru fiecare produs și unghi                                */
/* ================================================================== */

/**
 * @typedef {Object} SceneSpec
 * @property {Slab[]} slabs
 * @property {import('./iso.js').Camera} camera
 */

/** @typedef {'taburet' | 'masa' | 'raft'} ModelKey */
/** @typedef {Record<string, string>} ModelOptions */

/**
 * Plăcile unui produs montat, după opțiunile alese.
 * @param {ModelKey} key @param {ModelOptions} [options]
 * @returns {Slab[]}
 */
export function modelSlabs(key, options = {}) {
  if (key === 'taburet') return taburetAssembled({ finish: options.finisaj ?? 'kraft' });
  if (key === 'masa') return masaAssembled({ finish: options.finisaj ?? 'alb' });
  return raftAssembled({
    modules: Number(options.module ?? 3),
    layout: /** @type {RaftLayout} */ (options.dispunere ?? 'compact'),
  });
}

/**
 * Centrul aproximativ al unui produs montat (ținta camerei).
 * @param {ModelKey} key @param {ModelOptions} [options] @returns {Vec3}
 */
export function modelCenter(key, options = {}) {
  if (key === 'taburet') return [TABURET.W / 2, TABURET.D / 2, TABURET.H / 2];
  if (key === 'masa') return [MASA.W / 2, MASA.D / 2, MASA.H / 2];
  const pos = raftPositions(Number(options.module ?? 3), /** @type {RaftLayout} */ (options.dispunere ?? 'compact'));
  const maxX = Math.max(...pos.map((p) => p[0])) + RAFT.W;
  const maxZ = Math.max(...pos.map((p) => p[2])) + RAFT.H;
  return [maxX / 2, RAFT.D / 2, maxZ / 2];
}

/**
 * Camera standard a ilustrațiilor de produs.
 * @param {ModelKey} key @param {ModelOptions} [options]
 * @param {{ azimuth?: number, elevation?: number, scale?: number }} [view]
 */
export function productCamera(key, options = {}, view = {}) {
  return makeCamera({
    azimuth: view.azimuth ?? 32,
    elevation: view.elevation ?? 22,
    scale: view.scale ?? 10,
    distance: 320,
    target: modelCenter(key, options),
  });
}

export { lerp };
