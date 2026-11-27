# PLIU — mobilier din carton (site demonstrativ)

Site static de prezentare și vânzare demonstrativă pentru un brand de mobilier din carton.
HTML + CSS + JavaScript (module ES), fără framework și fără pas de build, la fel ca celelalte
prezentări din acest repository. Numele „PLIU” este temporar.

## Pornire

```bash
cd claudebox
npm install          # doar pentru uneltele de verificare (lint, tipuri, teste, browser)
npm start            # http://localhost:4173
```

Site-ul folosește module ES, deci trebuie servit prin HTTP (nu merge deschis direct ca fișier).
Orice server static funcționează, de exemplu `python3 -m http.server` din folderul `claudebox`,
sau GitHub Pages.

## Verificări

| Comandă | Ce face |
| --- | --- |
| `npm run lint` | ESLint pe tot codul |
| `npm run typecheck` | TypeScript în mod `checkJs` (tipuri din JSDoc) |
| `npm test` | teste unitare: coș, prețuri, persistență, geometria montajului |
| `npm run check:browser -- --out .screenshots` | Chrome headless: toate paginile la 390 / 820 / 1440 px, derulare orizontală, erori în consolă, linkuri, flux complet de coș, animația de montaj, mișcare redusă, meniu mobil, tastatură, acordeon. Salvează capturi. Executabilul Chrome se poate schimba cu `CHROME_PATH`. |
| `npm run illustrations` | regenerează SVG-urile din `assets/ilustratii/` după modificarea modelelor |

## Structură

```
index.html            prima pagină: hero, montaj, produse, material, întrebări
produse.html          catalog
produs.html?id=…      pagina de produs (galerie, vizualizare interactivă, variante, coș)
cos.html              coș demonstrativ
livrare.html, retur.html, confidentialitate.html, termeni.html   pagini marcate „în lucru”
css/styles.css        toate stilurile
js/config.js          numele brandului, contact, navigare, paginile informative, cheia coșului
js/data/products.js   datele demonstrative ale produselor și căile imaginilor
js/lib/iso.js         motorul care desenează plăcile de carton în SVG
js/lib/models.js      geometria produselor și secvența de montaj a taburetului
js/lib/cart.js        logica coșului (localStorage)
js/ui/*.js            antet/subsol, carduri, montaj, vizualizare interactivă, acordeon
js/pages/*.js         scriptul fiecărei pagini
assets/ilustratii/    ilustrațiile de concept generate (SVG)
scripts/              server local, generator de ilustrații, verificări în browser
tests/                teste unitare (node --test)
```

## De înlocuit înainte de lansare

1. **Numele brandului**: `site.brandName` în `js/config.js`. Mai trebuie înlocuit textul „PLIU” din
   `<title>`, `meta description` și din `README`; scriptul îl înlocuiește automat în titlu și în
   elementele `data-brand`.
2. **Contact**: `contact` în `js/config.js` (e-mail, telefon, oraș, program). Cât timp sunt goale,
   subsolul afișează mesajul „în lucru”.
3. **Fotografii reale**: în `js/data/products.js`, la fiecare produs schimbă `images[].src` și `alt`,
   apoi setează `concept: false`. Eticheta „Ilustrație de concept” dispare automat. Vizualizarea
   interactivă se ascunde cu `model: null`. Prima imagine apare pe carduri, în catalog și în coș.
   Imaginea din hero și cea din secțiunea „Despre material” sunt în `index.html`.
4. **Prețuri și dimensiuni**: `price`, `priceDelta` și `dimensions` în `js/data/products.js`; toate
   sunt demonstrative.
5. **Date de la producător** (marcate „în curs de confirmare” pe site): tipul și grosimea cartonului,
   sarcina maximă, comportamentul la umezeală, întreținerea, reciclarea și fixarea de perete a
   raftului. Apar în `specs` (produse), în secțiunea „Despre material” și în întrebările frecvente
   din `index.html`.
6. **Instrucțiuni de montaj**: animația este o ilustrație de concept pentru taburet, nu o
   instrucțiune verificată.
7. **Pagini legale**: Livrare, Retur, Confidențialitate, Termeni. În `js/config.js` → `infoPages`,
   setează `status: 'ready'` și completează `body` cu textul aprobat.
8. **Comenzi și plăți**: nu sunt implementate intenționat. Coșul este doar demonstrativ.

## Note de implementare

- Ilustrațiile sunt desenate prin cod. Fiecare piesă e o placă de carton (contur extrudat), cu
  muchii ondulate, umbre și îmbinări vizibile. Același motor generează SVG-urile statice, animația de
  montaj și vizualizarea rotibilă, deci reprezentările sunt identice peste tot.
- Montajul folosește `position: sticky` într-o secțiune mai înaltă decât ecranul: derularea rămâne
  normală, iar progresul ei controlează ilustrația. Cu `prefers-reduced-motion`, secțiunea are
  înălțime normală, iar butoanele schimbă direct între trei cadre fixe.
- Coșul păstrează doar `id`, opțiunile și cantitatea; prețurile se recalculează din date.
  Datele invalide din localStorage sunt ignorate, iar coșul se sincronizează între taburi.
