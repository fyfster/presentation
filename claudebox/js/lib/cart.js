// @ts-check
/**
 * Coșul demonstrativ: păstrat în localStorage, fără plăți și fără trimiterea comenzilor.
 * Se păstrează doar id-ul produsului, opțiunile și cantitatea; prețul se recalculează
 * mereu din datele produselor, ca modificările de preț să se vadă imediat.
 */
import { site } from '../config.js';
import { getProduct, resolveOptions, unitPrice, optionSummary } from '../data/products.js';

/** @typedef {{ key: string, productId: string, options: Record<string, string>, qty: number }} CartLine */
/** @typedef {import('../data/products.js').Product} Product */
/**
 * @typedef {CartLine & { product: Product, unitPrice: number, total: number, optionText: string }} CartLineView
 */
/** @typedef {{ getItem(k: string): string | null, setItem(k: string, v: string): void }} StorageLike */

/** @param {string} productId @param {Record<string, string>} options */
export function lineKey(productId, options) {
  const parts = Object.keys(options).sort().map((k) => `${k}=${options[k]}`);
  return parts.length ? `${productId}|${parts.join('&')}` : productId;
}

/**
 * @param {StorageLike | null} storage
 * @param {{ storageKey?: string, maxQuantity?: number }} [o]
 */
export function createCart(storage, { storageKey = site.cartStorageKey, maxQuantity = site.maxQuantity } = {}) {
  /** @type {Set<(lines: CartLine[]) => void>} */
  const listeners = new Set();
  /** @type {CartLine[]} */
  let lines = load();

  /** @param {unknown} q */
  function clampQty(q) {
    const n = Math.floor(Number(q));
    if (!Number.isFinite(n)) return 1;
    return Math.min(maxQuantity, Math.max(1, n));
  }

  /** @returns {CartLine[]} */
  function load() {
    if (!storage) return [];
    try {
      const raw = storage.getItem(storageKey);
      return sanitize(raw ? JSON.parse(raw) : []);
    } catch {
      return [];
    }
  }

  /** Acceptă doar produse existente, opțiuni valide și cantități întregi. @param {unknown} data @returns {CartLine[]} */
  function sanitize(data) {
    if (!Array.isArray(data)) return [];
    /** @type {Map<string, CartLine>} */
    const merged = new Map();
    for (const item of data) {
      if (!item || typeof item !== 'object') continue;
      const product = getProduct(/** @type {any} */ (item).productId);
      if (!product) continue;
      const options = resolveOptions(product, /** @type {any} */ (item).options ?? {});
      const key = lineKey(product.id, options);
      const qty = Number(/** @type {any} */ (item).qty);
      if (!Number.isFinite(qty) || qty < 1) continue;
      const prev = merged.get(key);
      merged.set(key, { key, productId: product.id, options, qty: clampQty((prev?.qty ?? 0) + qty) });
    }
    return [...merged.values()];
  }

  function persist() {
    if (storage) {
      try {
        storage.setItem(storageKey, JSON.stringify(lines));
      } catch {
        // stocarea poate fi plină sau blocată; coșul rămâne valabil în pagina curentă
      }
    }
    const snapshot = lines.map((l) => ({ ...l }));
    listeners.forEach((fn) => fn(snapshot));
  }

  return {
    /** @returns {CartLine[]} */
    getLines() { return lines.map((l) => ({ ...l, options: { ...l.options } })); },

    /**
     * Adaugă un produs. Întoarce linia rezultată și dacă s-a atins limita de cantitate.
     * @param {string} productId @param {Record<string, string>} [options] @param {number} [qty]
     */
    add(productId, options = {}, qty = 1) {
      const product = getProduct(productId);
      if (!product) throw new Error(`Produs necunoscut: ${productId}`);
      const resolved = resolveOptions(product, options);
      const key = lineKey(productId, resolved);
      const wanted = Math.max(1, Math.floor(Number(qty)) || 1);
      const existing = lines.find((l) => l.key === key);
      const before = existing?.qty ?? 0;
      const after = Math.min(maxQuantity, before + wanted);
      if (existing) existing.qty = after;
      else lines.push({ key, productId, options: resolved, qty: after });
      persist();
      return { key, qty: after, added: after - before, limited: before + wanted > maxQuantity };
    },

    /** Setează cantitatea; valorile sub 1 elimină linia. @param {string} key @param {number} qty */
    setQty(key, qty) {
      const line = lines.find((l) => l.key === key);
      if (!line) return;
      if (Number(qty) < 1) {
        lines = lines.filter((l) => l.key !== key);
      } else {
        line.qty = clampQty(qty);
      }
      persist();
    },

    /** @param {string} key */
    remove(key) {
      lines = lines.filter((l) => l.key !== key);
      persist();
    },

    clear() {
      lines = [];
      persist();
    },

    count() { return lines.reduce((sum, l) => sum + l.qty, 0); },

    /** Liniile cu prețuri calculate și totalul. */
    summary() {
      /** @type {CartLineView[]} */
      const views = [];
      for (const line of lines) {
        const product = getProduct(line.productId);
        if (!product) continue;
        const price = unitPrice(product, line.options);
        views.push({ ...line, product, unitPrice: price, total: price * line.qty, optionText: optionSummary(product, line.options) });
      }
      return {
        lines: views,
        count: views.reduce((s, l) => s + l.qty, 0),
        subtotal: views.reduce((s, l) => s + l.total, 0),
      };
    },

    /** Recitește stocarea (de ex. după o modificare din alt tab). */
    reload() {
      lines = load();
      const snapshot = lines.map((l) => ({ ...l }));
      listeners.forEach((fn) => fn(snapshot));
    },

    /** @param {(lines: CartLine[]) => void} fn */
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    maxQuantity,
    storageKey,
  };
}

/** @returns {StorageLike | null} */
function safeLocalStorage() {
  try {
    if (typeof window === 'undefined') return null;
    const s = window.localStorage;
    const probe = '__pliu_probe__';
    s.setItem(probe, probe);
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

/** Coșul paginii curente. */
export const cart = createCart(safeLocalStorage());

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === cart.storageKey) cart.reload();
  });
}
