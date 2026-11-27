// @ts-check
/**
 * Datele DEMONSTRATIVE ale produselor.
 *
 * Prețurile, dimensiunile și textele sunt orientative și trebuie confirmate înainte de lansare.
 * Câmpurile cu `pending: true` sunt afișate ca „în curs de confirmare”.
 *
 * Pentru fotografii reale:
 *   1. pune fișierele în assets/ (de ex. assets/foto/taburet-1.jpg);
 *   2. schimbă `images[].src` și `alt`, apoi setează `concept: false`;
 *   3. opțional, setează `model: null` ca să ascunzi vizualizarea interactivă.
 */
import { raftPositions, RAFT } from '../lib/models.js';

export const IMAGE_DIR = 'assets/ilustratii/';

/** @typedef {{ id: string, label: string, priceDelta?: number }} OptionChoice */
/** @typedef {{ id: string, label: string, default: string, choices: OptionChoice[] }} ProductOption */
/** @typedef {{ src: string, alt: string, label: string, concept: boolean }} ProductImage */
/** @typedef {{ label: string, value: string, pending?: boolean }} Spec */
/** @typedef {{ w: number, d: number, h: number }} Dimensions */

/**
 * @typedef {Object} Product
 * @property {string} id                 identificator folosit în URL (produs.html?id=...)
 * @property {string} name
 * @property {string} type
 * @property {string} summary            descriere scurtă (carduri)
 * @property {string[]} description      paragrafe pentru pagina produsului
 * @property {number} price              preț demonstrativ pentru varianta implicită, în lei
 * @property {ProductOption[]} options
 * @property {ProductImage[]} images     prima imagine apare pe carduri și în coș
 * @property {import('../lib/models.js').ModelKey | null} model  modelul interactiv (null = fără)
 * @property {(options: Record<string, string>) => Dimensions} dimensions
 * @property {string} dimensionsNote
 * @property {Spec[]} specs
 * @property {string} tone               culoarea de fundal pentru ilustrații
 * @property {boolean} [showAssembly]    afișează linkul către animația de montaj
 */

const PENDING = 'În curs de confirmare';

/** @param {string} base @param {string} name @returns {ProductImage[]} */
function conceptImages(base, name) {
  return [
    { src: `${IMAGE_DIR}${base}-perspectiva.svg`, label: 'Perspectivă', concept: true, alt: `Ilustrație de concept: ${name}, văzut din față și din dreapta` },
    { src: `${IMAGE_DIR}${base}-unghi.svg`, label: 'Alt unghi', concept: true, alt: `Ilustrație de concept: ${name}, văzut din stânga` },
    { src: `${IMAGE_DIR}${base}-plat.svg`, label: 'Piese plate', concept: true, alt: `Ilustrație de concept: piesele plate pentru ${name}, cu liniile de pliere marcate` },
    { src: `${IMAGE_DIR}${base}-detaliu.svg`, label: 'Detaliu', concept: true, alt: `Ilustrație de concept: detaliu de îmbinare la ${name}` },
  ];
}

/** @type {Product[]} */
export const products = [
  {
    id: 'taburet-muchie',
    name: 'Muchie',
    type: 'Taburet',
    summary: 'Taburet compact cu șezutul pliat peste două laturi și o nervură care le ține la distanță.',
    description: [
      'Muchie pornește de la o idee simplă: o foaie de carton cu marginile pliate își ține forma mai bine decât una dreaptă. Clapele din față și din spate coboară peste laturi și închid structura.',
      'Nervura centrală trece prin fantele laturilor, iar urechile ei rămân vizibile pe exterior, ca un detaliu de construcție. Fiecare latură are un decupaj pentru prindere.',
    ],
    price: 189,
    options: [
      { id: 'finisaj', label: 'Finisaj șezut', default: 'kraft', choices: [{ id: 'kraft', label: 'Kraft natural' }, { id: 'alb', label: 'Alb mat' }] },
    ],
    images: conceptImages('taburet', 'taburetul Muchie'),
    model: 'taburet',
    dimensions: () => ({ w: 40, d: 34, h: 45 }),
    dimensionsNote: 'Dimensiuni demonstrative, în centimetri.',
    specs: [
      { label: 'Piese în cutie', value: '4 plăci: șezut, două laturi, nervură' },
      { label: 'Material', value: 'Carton ondulat' },
      { label: 'Tip și grosime carton', value: PENDING, pending: true },
      { label: 'Sarcină maximă', value: PENDING, pending: true },
      { label: 'Întreținere', value: PENDING, pending: true },
    ],
    tone: '#EAD7BA',
    showAssembly: true,
  },
  {
    id: 'masa-strat',
    name: 'Strat',
    type: 'Masă laterală',
    summary: 'Masă laterală cu blat-capac și o latură perforată. Corpul este o singură bandă pliată în patru.',
    description: [
      'Corpul mesei Strat este o bandă de carton pliată în patru și închisă cu o clapă. Blatul se așază deasupra ca un capac, cu bordura coborâtă pe toate laturile.',
      'Perforațiile de pe o latură formează un model în diagonală. Masa se poate roti, ca latura perforată să privească spre cameră sau spre perete.',
    ],
    price: 229,
    options: [
      { id: 'finisaj', label: 'Finisaj blat', default: 'alb', choices: [{ id: 'alb', label: 'Alb mat' }, { id: 'kraft', label: 'Kraft natural' }] },
    ],
    images: conceptImages('masa', 'masa laterală Strat'),
    model: 'masa',
    dimensions: () => ({ w: 44, d: 32, h: 52 }),
    dimensionsNote: 'Dimensiuni demonstrative, în centimetri.',
    specs: [
      { label: 'Piese în cutie', value: '2 piese: corp pliat și blat cu bordură' },
      { label: 'Material', value: 'Carton ondulat' },
      { label: 'Tip și grosime carton', value: PENDING, pending: true },
      { label: 'Sarcină maximă', value: PENDING, pending: true },
      { label: 'Întreținere', value: PENDING, pending: true },
    ],
    tone: '#EFE6D8',
  },
  {
    id: 'raft-fanta',
    name: 'Fantă',
    type: 'Raft modular',
    summary: 'Module deschise care se așază în rând, în coloană sau compact. Pornești de la două.',
    description: [
      'Fiecare modul Fantă este o cutie deschisă în față: bază, capac, două laturi și un spate. Urechile laturilor trec prin fantele capacului și ale bazei.',
      'Modulele se pot așeza în rând, în coloană sau compact, câte două pe nivel. Configuratorul arată doar dispunerea; stabilitatea fiecărei combinații și recomandările de fixare sunt în curs de confirmare.',
    ],
    price: 345,
    options: [
      {
        id: 'module', label: 'Număr de module', default: '3',
        choices: [{ id: '2', label: '2 module', priceDelta: -115 }, { id: '3', label: '3 module' }, { id: '4', label: '4 module', priceDelta: 115 }],
      },
      {
        id: 'dispunere', label: 'Dispunere', default: 'compact',
        choices: [{ id: 'compact', label: 'Compact' }, { id: 'orizontal', label: 'În rând' }, { id: 'vertical', label: 'În coloană' }],
      },
    ],
    images: [
      { src: `${IMAGE_DIR}raft-perspectiva.svg`, label: 'Perspectivă', concept: true, alt: 'Ilustrație de concept: raftul Fantă, trei module în dispunere compactă, cu cărți și obiecte' },
      { src: `${IMAGE_DIR}raft-unghi.svg`, label: 'În rând', concept: true, alt: 'Ilustrație de concept: raftul Fantă, patru module așezate în rând, văzute din stânga' },
      { src: `${IMAGE_DIR}raft-plat.svg`, label: 'Piese plate', concept: true, alt: 'Ilustrație de concept: cele cinci plăci plate ale unui modul Fantă' },
      { src: `${IMAGE_DIR}raft-detaliu.svg`, label: 'Detaliu', concept: true, alt: 'Ilustrație de concept: urechile laturilor trecute prin fantele capacului' },
    ],
    model: 'raft',
    dimensions: (options) => {
      const pos = raftPositions(Number(options.module ?? 3), /** @type {import('../lib/models.js').RaftLayout} */ (options.dispunere ?? 'compact'));
      const cols = new Set(pos.map((p) => p[0])).size;
      const rows = new Set(pos.map((p) => p[2])).size;
      return { w: cols * RAFT.W, d: RAFT.D, h: rows * RAFT.H };
    },
    dimensionsNote: 'Dimensiuni demonstrative pentru configurația aleasă; un modul are 36 × 30 × 34 cm.',
    specs: [
      { label: 'Piese pe modul', value: '5 plăci: bază, capac, două laturi, spate' },
      { label: 'Material', value: 'Carton ondulat' },
      { label: 'Tip și grosime carton', value: PENDING, pending: true },
      { label: 'Sarcină maximă pe modul', value: PENDING, pending: true },
      { label: 'Fixare de perete', value: PENDING, pending: true },
    ],
    tone: '#E6CFAC',
  },
];

/** @param {string | null | undefined} id @returns {Product | undefined} */
export function getProduct(id) {
  return products.find((p) => p.id === id);
}

/**
 * Completează opțiunile lipsă cu valorile implicite și elimină valorile necunoscute.
 * @param {Product} product @param {Record<string, unknown>} [input] @returns {Record<string, string>}
 */
export function resolveOptions(product, input = {}) {
  /** @type {Record<string, string>} */
  const out = {};
  for (const opt of product.options) {
    const value = input[opt.id];
    out[opt.id] = typeof value === 'string' && opt.choices.some((c) => c.id === value) ? value : opt.default;
  }
  return out;
}

/** Prețul unitar demonstrativ pentru opțiunile date. @param {Product} product @param {Record<string, string>} options */
export function unitPrice(product, options) {
  let price = product.price;
  for (const opt of product.options) {
    const choice = opt.choices.find((c) => c.id === options[opt.id]);
    price += choice?.priceDelta ?? 0;
  }
  return price;
}

/** Descrierea opțiunilor alese, de ex. „3 module · Compact”. @param {Product} product @param {Record<string, string>} options */
export function optionSummary(product, options) {
  return product.options
    .map((opt) => opt.choices.find((c) => c.id === options[opt.id])?.label)
    .filter(Boolean)
    .join(' · ');
}

/** Cel mai mic preț posibil (pentru „de la …”). @param {Product} product */
export function minPrice(product) {
  let price = product.price;
  for (const opt of product.options) {
    price += Math.min(0, ...opt.choices.map((c) => c.priceDelta ?? 0));
  }
  return price;
}
