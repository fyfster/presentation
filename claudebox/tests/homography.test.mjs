import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapPoint, quadMatrix3d } from '../js/lib/homography.js';
import { printProducts } from '../js/data/photos.js';

const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('colțurile dreptunghiului ajung exact în colțurile patrulaterului', () => {
  const quad = [[222, 222], [1118, 312], [1113, 780], [226, 662]];
  const W = 1000;
  const H = 500;
  const corners = [[0, 0], [W, 0], [W, H], [0, H]];
  corners.forEach((c, i) => {
    const [x, y] = mapPoint(W, H, quad, c);
    assert.ok(close(x, quad[i][0]) && close(y, quad[i][1]), `colțul ${i}: ${x},${y}`);
  });
});

test('pentru un paralelogram transformarea rămâne afină', () => {
  const quad = [[0, 0], [100, 10], [120, 60], [20, 50]];
  const css = quadMatrix3d(100, 50, quad);
  const values = css.slice(9, -1).split(',').map(Number);
  assert.equal(values[3], 0);
  assert.equal(values[7], 0);
});

test('suprafețele imprimabile sunt patrulatere convexe în interiorul fotografiei', () => {
  for (const p of printProducts) {
    assert.ok(p.zones.length >= 1, p.id);
    assert.equal(new Set(p.zones.map((z) => z.id)).size, p.zones.length, `${p.id}: id-uri unice`);
    for (const z of p.zones) {
      const name = `${p.id}.${z.id}`;
      assert.equal(z.area.length, 4, name);
      for (const [x, y] of z.area) assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1, `${name}: ${x},${y}`);
      assert.ok(z.aspect > 0.2 && z.aspect < 5, name);
      // convex, cu același sens de parcurgere (altfel perspectiva s-ar întoarce pe dos)
      const signs = z.area.map((a, i) => {
        const b = z.area[(i + 1) % 4];
        const c = z.area[(i + 2) % 4];
        return Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]));
      });
      assert.ok(signs.every((sg) => sg === signs[0]), `${name}: patrulater convex`);
    }
  }
});
