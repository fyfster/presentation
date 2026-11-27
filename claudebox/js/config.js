// @ts-check
/**
 * Configurația site-ului. Tot ce ține de identitate, contact și navigare
 * se schimbă de aici; restul codului citește aceste valori.
 */

export const site = {
  /**
   * Numele brandului. Apare în logo, titluri și texte.
   * În logo, o majusculă din interiorul numelui („CartonDesign”) separă cele două tonuri.
   * Dacă îl schimbi, înlocuiește și „CartonDesign” din <title> și meta description în fișierele .html.
   */
  brandName: 'CartonDesign',
  /** Descriere scurtă folosită în subsol și în meta description. */
  tagline: 'Mobilier din carton pentru viața de zi cu zi.',
  /** Limba și moneda afișată. */
  locale: 'ro-RO',
  currencyLabel: 'lei',
  /** Magazinul este demonstrativ: nu se pot plasa comenzi. */
  demoStore: true,
  /** Cheia folosită în localStorage pentru coș. Schimb-o dacă structura coșului se modifică. */
  cartStorageKey: 'cartondesign-cos-v1',
  /** Cantitatea maximă pentru o linie din coș. */
  maxQuantity: 20,
};

/**
 * Datele de contact. Câmpurile goale nu se afișează; dacă toate sunt goale,
 * subsolul arată mesajul `pendingMessage`.
 */
export const contact = {
  email: '',
  phone: '',
  city: '',
  hours: '',
  pendingMessage: 'Datele de contact vor fi publicate înainte de lansare.',
};

/** Linkurile din antet. `href` relativ la rădăcina site-ului. */
export const mainNav = [
  { label: 'Produse', href: 'index.html#produse' },
  { label: 'Fotografii', href: 'index.html#fotografii' },
  { label: 'Personalizare', href: 'index.html#personalizare' },
  { label: 'Cum se montează', href: 'index.html#montaj' },
  { label: 'Despre material', href: 'index.html#material' },
  { label: 'Întrebări', href: 'index.html#intrebari' },
];

/**
 * Paginile informative din subsol. `status: 'draft'` afișează mesajul
 * de pagină necompletată; schimbă în `'ready'` și completează `body` când textul este aprobat.
 * @type {Record<string, { title: string, href: string, status: 'draft' | 'ready', summary: string, body?: string[] }>}
 */
export const infoPages = {
  livrare: {
    title: 'Livrare',
    href: 'livrare.html',
    status: 'draft',
    summary: 'Zonele, costurile și termenele de livrare sunt în curs de stabilire.',
  },
  retur: {
    title: 'Retur',
    href: 'retur.html',
    status: 'draft',
    summary: 'Politica de retur va fi publicată înainte de deschiderea comenzilor.',
  },
  confidentialitate: {
    title: 'Confidențialitate',
    href: 'confidentialitate.html',
    status: 'draft',
    summary: 'Politica de confidențialitate va fi redactată și verificată înainte de lansare.',
  },
  termeni: {
    title: 'Termeni și condiții',
    href: 'termeni.html',
    status: 'draft',
    summary: 'Termenii și condițiile de vânzare vor fi redactați și verificați înainte de lansare.',
  },
};
