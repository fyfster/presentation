// @ts-check
/**
 * Fotografiile reale și zonele imprimabile ale produselor.
 *
 * Fișierele sunt generate de scripts/prepare-photos.py în assets/foto/ ca <file>-640.webp și <file>-1280.webp.
 * `w` și `h` sunt dimensiunile imaginii mari (după decupare), folosite pentru proporții.
 * Coordonatele zonelor sunt fracții din lățimea și înălțimea fotografiei (0–1),
 * în ordinea: stânga-sus, dreapta-sus, dreapta-jos, stânga-jos.
 */

export const PHOTO_DIR = 'assets/foto/';

/** @typedef {[number, number]} Point */

/**
 * @typedef {Object} Photo
 * @property {string} id
 * @property {string} file
 * @property {number} w
 * @property {number} h
 * @property {'produs' | 'targ'} kind     produs decupat sau fotografie de la târg
 * @property {string} caption
 * @property {string} alt
 * @property {string} [tone]               fundalul pentru produsele decupate
 * @property {boolean} [featured]          ocupă o celulă mare în galerie
 * @property {Point[][]} [printAreas]      zonele cu imprimeu personalizabil
 * @property {string} [tryon]              produsul din secțiunea Personalizare (id din printProducts)
 */

const AREAS = {
  pupitru: /** @type {Point[]} */ ([[0.1445, 0.2168], [0.7279, 0.3047], [0.7246, 0.7617], [0.1471, 0.6465]]),
  taburetBanda: /** @type {Point[]} */ ([[0.343, 0.372], [0.9253, 0.2569], [0.9169, 0.4437], [0.3445, 0.5755]]),
  taburetSezut: /** @type {Point[]} */ ([[0.0686, 0.1435], [0.5983, 0.0434], [0.9253, 0.2569], [0.343, 0.372]]),
  scaunSpatar: /** @type {Point[]} */ ([[0.5046, 0.035], [0.7851, 0.0217], [0.6753, 0.5421], [0.4093, 0.4721]]),
  scaunSezut: /** @type {Point[]} */ ([[0.4093, 0.4721], [0.6738, 0.5438], [0.3354, 0.6606], [0.1258, 0.5213]]),
  scaunMargine: /** @type {Point[]} */ ([[0.1258, 0.5213], [0.3354, 0.6606], [0.2668, 0.7481], [0.096, 0.5838]]),
  masutaBlat: /** @type {Point[]} */ ([[0.3841, 0.0977], [0.7786, 0.1445], [0.7044, 0.3564], [0.2552, 0.293]]),
};

/** @type {Photo[]} */
export const photos = [
  {
    id: 'targ-stand', file: 'targ-stand', w: 1030, h: 924, kind: 'targ', featured: true,
    caption: 'Mobilierul la standul de la târg',
    alt: 'Fotografie de la un târg: standul Everest Ropack mobilat cu un pupitru cu blat alb, taburete și un scaun cu imprimeuri colorate, o măsuță în grilă și o masă înaltă, toate din carton',
  },
  {
    id: 'pupitru', file: 'pupitru-sigla', w: 1536, h: 1024, kind: 'produs', tone: '#EFE6D8',
    caption: 'Pupitru cu blat alb și sigla în relief',
    alt: 'Pupitru din carton kraft cu blat alb; pe panoul din față, sigla Everest Ropack în litere argintii',
    printAreas: [AREAS.pupitru], tryon: 'pupitru',
  },
  {
    id: 'scaun', file: 'scaun-imprimat', w: 1312, h: 1199, kind: 'produs', tone: '#EAD7BA',
    caption: 'Scaun lounge cu imprimeu',
    alt: 'Scaun lounge din carton cu imprimeu colorat cu forme geometrice și sigla Everest Ropack pe spătar',
    printAreas: [AREAS.scaunSpatar, AREAS.scaunSezut, AREAS.scaunMargine], tryon: 'scaun',
  },
  {
    id: 'taburet', file: 'taburet-imprimat', w: 1312, h: 1199, kind: 'produs', tone: '#E6CFAC',
    caption: 'Taburet cu imprimeu',
    alt: 'Taburet din carton cu șezut pliat, imprimeu geometric colorat și sigla Everest Ropack pe banda din față',
    printAreas: [AREAS.taburetSezut, AREAS.taburetBanda], tryon: 'taburet',
  },
  {
    id: 'masuta', file: 'masuta-grila', w: 1536, h: 1024, kind: 'produs', tone: '#EFE6D8',
    caption: 'Măsuță în grilă cu blat imprimat',
    alt: 'Măsuță din plăci de carton îmbinate în grilă, cu un blat imprimat cu forme colorate',
    printAreas: [AREAS.masutaBlat], tryon: 'masuta',
  },
  {
    id: 'scaun-targ', file: 'targ-scaun-fata', w: 1080, h: 1540, kind: 'targ',
    caption: 'Scaunul lounge la târg', tryon: 'scaun',
    alt: 'Fotografie de la târg: scaun lounge din carton cu imprimeu colorat și sigla Everest Ropack, așezat pe mocheta standului',
  },
  {
    id: 'masa', file: 'masa-inalta', w: 1312, h: 1199, kind: 'produs', tone: '#EAD7BA',
    caption: 'Masă înaltă cu blat alb și perforații',
    alt: 'Masă înaltă din carton kraft cu blat alb și un model de perforații pe lateral',
  },
  {
    id: 'scaun-lateral', file: 'targ-scaun-lateral', w: 1080, h: 1540, kind: 'targ',
    caption: 'Scaunul văzut din lateral',
    alt: 'Fotografie de la târg: scaunul lounge din carton văzut din lateral, cu muchiile ondulate vizibile',
  },
  {
    id: 'taburet-2', file: 'taburet-imprimat-2', w: 1312, h: 1199, kind: 'produs', tone: '#E6CFAC',
    caption: 'Taburet cu imprimeu, alt unghi', tryon: 'taburet',
    alt: 'Același taburet din carton cu imprimeu, văzut dintr-un unghi apropiat',
  },
];

/**
 * Suprafețele imprimabile ale fiecărui produs din secțiunea Personalizare.
 * `aspect` = lățime / înălțime pentru suprafața reală; `base` = culoarea cartonului din fotografie;
 * `start` = imaginea afișată la început ('original' = imprimeul din fotografie).
 * @typedef {{ id: string, label: string, area: Point[], aspect: number, base: string, start?: string }} PrintZone
 * @typedef {{ id: string, label: string, photo: string, zones: PrintZone[] }} PrintProduct
 */
/** @type {PrintProduct[]} */
export const printProducts = [
  {
    id: 'pupitru', label: 'Pupitru', photo: 'pupitru',
    zones: [{ id: 'panou', label: 'Panoul din față', area: AREAS.pupitru, aspect: 2, base: '#B08760', start: 'sigla' }],
  },
  {
    id: 'taburet', label: 'Taburet', photo: 'taburet',
    zones: [
      { id: 'banda', label: 'Banda din față', area: AREAS.taburetBanda, aspect: 3.1, base: '#B88A5C', start: 'sigla' },
      { id: 'sezut', label: 'Șezutul', area: AREAS.taburetSezut, aspect: 1.05, base: '#DAAC7C' },
    ],
  },
  {
    id: 'scaun', label: 'Scaun', photo: 'scaun',
    zones: [
      { id: 'spatar', label: 'Spătarul', area: AREAS.scaunSpatar, aspect: 0.78, base: '#D19C6D', start: 'sigla' },
      { id: 'sezut', label: 'Șezutul', area: AREAS.scaunSezut, aspect: 1.1, base: '#ECB181' },
      { id: 'margine', label: 'Marginea șezutului', area: AREAS.scaunMargine, aspect: 3, base: '#DFA779' },
    ],
  },
  {
    id: 'masuta', label: 'Măsuță', photo: 'masuta',
    zones: [{ id: 'blat', label: 'Blatul', area: AREAS.masutaBlat, aspect: 1.35, base: '#F1EEE8', start: 'sigla' }],
  },
];

/** @param {string} id */
export function getPhoto(id) {
  return photos.find((p) => p.id === id);
}

/** Atributele `src` și `srcset` pentru o fotografie. @param {Photo} p */
export function photoSources(p) {
  const large = Math.min(1280, p.w);
  return {
    src: `${PHOTO_DIR}${p.file}-640.webp`,
    srcset: `${PHOTO_DIR}${p.file}-640.webp 640w, ${PHOTO_DIR}${p.file}-1280.webp ${large}w`,
    large: `${PHOTO_DIR}${p.file}-1280.webp`,
  };
}
