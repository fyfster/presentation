# CartonDesign — mobilier din carton (site demonstrativ)

Site static de prezentare și vânzare demonstrativă pentru mobilier din carton ondulat.
HTML + CSS + JavaScript (module ES), fără framework și fără pas de build, la fel ca celelalte
prezentări din acest repository.

## Pornire

```bash
cd claudebox
npm install          # doar pentru uneltele de verificare (lint, tipuri, teste, browser)
npm start            # http://localhost:4173
```

Site-ul folosește module ES, deci trebuie servit prin HTTP (nu merge deschis direct ca fișier).
Orice server static funcționează: `python3 -m http.server`, Apache, GitHub Pages.

### Publicare pe puslapunct.ro

Folderul `demo/` de pe server este o clonă a acestui repository. După commit și push:
`cd ~/web/demo && git pull`. Site-ul apare la adresa folderului (de ex. `/claudebox/`).
Toate căile sunt relative, deci folderul poate fi redenumit. `node_modules/` nu intră în git.

## Verificări

| Comandă | Ce face |
| --- | --- |
| `npm run lint` | ESLint pe tot codul |
| `npm run typecheck` | TypeScript în mod `checkJs` (tipuri din JSDoc) |
| `npm test` | teste unitare: coș, prețuri, persistență, geometria montajului, perspectiva imprimeului |
| `npm run check:browser -- --out .screenshots` | Chrome headless: toate paginile la 390 / 820 / 1440 px, derulare orizontală, erori, linkuri, coș, montaj, mișcare redusă, meniu mobil, tastatură, acordeon, galerie, fereastra de mărire, previzualizarea imprimeului (inclusiv încărcare de fișier). Executabilul Chrome se poate schimba cu `CHROME_PATH`. |
| `npm run illustrations` | regenerează SVG-urile din `assets/ilustratii/` după modificarea modelelor |
| `python3 scripts/prepare-photos.py <dir>` | regenerează fotografiile din `assets/foto/` din originale (necesită Pillow) |

## Pagina principală

1. Prima secțiune, valorile (ingenios, frumos, practic)
2. **Cum se montează**: animație legată de derulare, cu butoane pe etape (mod fără animație pentru `prefers-reduced-motion`)
3. **Produse**: cele trei produse demonstrative (ilustrații de concept)
4. **Fotografii** (`#fotografii`): produse reale și fotografii de la târg, cu zonele imprimabile conturate și fereastră de mărire
5. **Personalizare** (`#personalizare`): vizitatorul alege un produs și o imagine (sau încarcă una) și o vede așezată în perspectivă pe fotografia reală, în locul siglei Everest Ropack. Imaginea încărcată rămâne în browser (`URL.createObjectURL`), nu se trimite nicăieri.
6. Despre material, Întrebări frecvente, subsol

## Structură

```
index.html, produse.html, produs.html?id=…, cos.html, livrare/retur/confidentialitate/termeni.html
css/styles.css         toate stilurile
js/config.js           numele brandului, contact, navigare, paginile informative, cheia coșului
js/data/products.js    produsele demonstrative (prețuri, dimensiuni, ilustrații)
js/data/photos.js      fotografiile reale și zonele imprimabile (coordonate 0–1)
js/lib/iso.js          motorul care desenează plăcile de carton în SVG
js/lib/models.js       geometria produselor și secvența de montaj
js/lib/homography.js   transformarea în perspectivă pentru previzualizarea imprimeului
js/lib/cart.js         logica coșului (localStorage)
js/ui/*.js             antet/subsol, carduri, montaj, vizualizare 3D, galerie, personalizare, acordeon
js/pages/*.js          scriptul fiecărei pagini
assets/ilustratii/     ilustrații de concept (SVG generat)
assets/foto/           fotografii reale (WebP, 640 și 1280 px)
scripts/               server local, generatoare, verificări în browser
tests/                 teste unitare (node --test)
```

## De înlocuit sau confirmat înainte de lansare

1. **Numele brandului**: `site.brandName` în `js/config.js`, plus „CartonDesign” din `<title>` și
   `meta description` în fișierele `.html`. În logo, a doua parte a numelui („Design”) apare în alt ton.
2. **Contact**: `contact` în `js/config.js`. Cât timp e gol, subsolul afișează mesajul „în lucru”.
3. **Fotografii**: imaginile de produs decupate provin din fișiere numite „ChatGPT Image …”. Dacă au
   fost modificate cu AI dincolo de decupare, eticheta „Produs real” din `js/ui/gallery.js` trebuie
   ajustată. Fotografia cu o persoană la stand nu a fost folosită.
4. **Personalizarea**: formatul fișierelor, rezoluția minimă, suprafețele imprimabile și costul sunt
   marcate „în curs de confirmare”. Zonele din `js/data/photos.js` sunt aproximate manual pe fotografii.
5. **Produsele demonstrative** (Muchie, Strat, Fantă): prețuri, dimensiuni și ilustrații de concept în
   `js/data/products.js`. Pentru fotografii: schimbă `images[].src`, apoi `concept: false`.
6. **Date de la producător** (marcate „în curs de confirmare”): tipul și grosimea cartonului, sarcina
   maximă, umezeala, întreținerea, reciclarea, fixarea raftului.
7. **Instrucțiuni de montaj** verificate (animația e o ilustrație de concept).
8. **Pagini legale**: `infoPages` în `js/config.js` → `status: 'ready'` și textul aprobat în `body`.
9. **Comenzi și plăți**: neimplementate intenționat; coșul este demonstrativ.
