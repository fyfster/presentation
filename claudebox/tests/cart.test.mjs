import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCart, lineKey } from '../js/lib/cart.js';
import { products, getProduct, unitPrice, resolveOptions } from '../js/data/products.js';

/** Stocare în memorie, compatibilă cu localStorage. */
function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    raw: data,
  };
}

const KEY = 'test-cos';

test('adaugă produse și calculează totalul', () => {
  const cart = createCart(memoryStorage(), { storageKey: KEY });
  cart.add('taburet-muchie', {}, 2);
  cart.add('masa-strat', { finisaj: 'kraft' }, 1);
  const s = cart.summary();
  assert.equal(s.count, 3);
  assert.equal(s.subtotal, 189 * 2 + 229);
  assert.equal(s.lines.length, 2);
});

test('aceeași variantă se cumulează, variantele diferite rămân separate', () => {
  const cart = createCart(memoryStorage(), { storageKey: KEY });
  cart.add('taburet-muchie', { finisaj: 'kraft' }, 1);
  cart.add('taburet-muchie', { finisaj: 'kraft' }, 2);
  cart.add('taburet-muchie', { finisaj: 'alb' }, 1);
  const lines = cart.getLines();
  assert.equal(lines.length, 2);
  assert.equal(lines.find((l) => l.options.finisaj === 'kraft')?.qty, 3);
});

test('prețul depinde de opțiuni (numărul de module)', () => {
  const raft = getProduct('raft-fanta');
  assert.ok(raft);
  assert.equal(unitPrice(raft, resolveOptions(raft, { module: '2' })), 230);
  assert.equal(unitPrice(raft, resolveOptions(raft, { module: '4' })), 460);
  const cart = createCart(memoryStorage(), { storageKey: KEY });
  cart.add('raft-fanta', { module: '4', dispunere: 'vertical' }, 1);
  assert.equal(cart.summary().subtotal, 460);
});

test('modifică și elimină cantități', () => {
  const cart = createCart(memoryStorage(), { storageKey: KEY });
  const { key } = cart.add('taburet-muchie', {}, 1);
  cart.setQty(key, 5);
  assert.equal(cart.count(), 5);
  cart.setQty(key, 0);
  assert.equal(cart.count(), 0);
  const second = cart.add('masa-strat', {}, 1);
  cart.remove(second.key);
  assert.deepEqual(cart.getLines(), []);
});

test('limitează cantitatea la maximul configurat', () => {
  const cart = createCart(memoryStorage(), { storageKey: KEY, maxQuantity: 5 });
  const r1 = cart.add('taburet-muchie', {}, 4);
  assert.equal(r1.limited, false);
  const r2 = cart.add('taburet-muchie', {}, 4);
  assert.equal(r2.qty, 5);
  assert.equal(r2.added, 1);
  assert.equal(r2.limited, true);
  cart.setQty(r2.key, 99);
  assert.equal(cart.count(), 5);
});

test('persistă în stocare și se reîncarcă', () => {
  const storage = memoryStorage();
  const a = createCart(storage, { storageKey: KEY });
  a.add('raft-fanta', { module: '2' }, 3);
  const b = createCart(storage, { storageKey: KEY });
  assert.equal(b.count(), 3);
  assert.equal(b.getLines()[0].options.module, '2');
});

test('ignoră date corupte sau produse necunoscute din stocare', () => {
  const storage = memoryStorage({
    [KEY]: JSON.stringify([
      { productId: 'nu-exista', qty: 2 },
      { productId: 'taburet-muchie', options: { finisaj: 'roz' }, qty: 2.7 },
      { productId: 'masa-strat', qty: -3 },
      'gunoi',
    ]),
  });
  const cart = createCart(storage, { storageKey: KEY });
  const lines = cart.getLines();
  assert.equal(lines.length, 1);
  assert.equal(lines[0].options.finisaj, 'kraft');
  assert.equal(lines[0].qty, 2);
  const broken = createCart(memoryStorage({ [KEY]: '{nu e json' }), { storageKey: KEY });
  assert.equal(broken.count(), 0);
});

test('funcționează și fără stocare (localStorage indisponibil)', () => {
  const cart = createCart(null, { storageKey: KEY });
  cart.add('taburet-muchie', {}, 1);
  assert.equal(cart.count(), 1);
});

test('notifică abonații la fiecare modificare', () => {
  const cart = createCart(memoryStorage(), { storageKey: KEY });
  let calls = 0;
  const off = cart.subscribe(() => { calls++; });
  const { key } = cart.add('taburet-muchie', {}, 1);
  cart.setQty(key, 2);
  off();
  cart.remove(key);
  assert.equal(calls, 2);
});

test('cheia liniei nu depinde de ordinea opțiunilor', () => {
  assert.equal(lineKey('x', { b: '1', a: '2' }), lineKey('x', { a: '2', b: '1' }));
});

test('datele produselor sunt complete', () => {
  assert.equal(products.length, 3);
  for (const p of products) {
    assert.ok(p.images.length >= 1, p.id);
    assert.ok(p.images.every((i) => i.alt && i.src), p.id);
    for (const o of p.options) assert.ok(o.choices.some((c) => c.id === o.default), `${p.id}.${o.id}`);
  }
});
