import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderScene, makeCamera } from '../js/lib/iso.js';
import { taburetAssembly, modelSlabs, raftPositions } from '../js/lib/models.js';

const cam = makeCamera({ azimuth: 30, elevation: 30, scale: 10, distance: 360, target: [20, 20, 10] });

test('montajul produce o scenă validă în orice punct', () => {
  for (let p = 0; p <= 1.0001; p += 0.05) {
    const slabs = taburetAssembly(p);
    const r = renderScene(slabs, cam);
    assert.ok(r.body.length > 100, `p=${p}`);
    assert.ok(r.bounds.every(Number.isFinite), `p=${p}`);
    assert.ok(!r.body.includes('NaN'), `NaN la p=${p}`);
  }
});

test('starea finală a montajului coincide cu taburetul montat', () => {
  const end = taburetAssembly(0.8);
  const assembled = modelSlabs('taburet');
  assert.equal(end.length, assembled.length);
  const key = (s) => s.origin.map((v) => v.toFixed(3)).join(',');
  assert.deepEqual(end.map(key).sort(), assembled.map(key).sort());
});

test('dispunerile raftului au numărul corect de module', () => {
  for (const layout of ['compact', 'orizontal', 'vertical']) {
    for (const n of [2, 3, 4]) assert.equal(raftPositions(n, layout).length, n);
  }
});
