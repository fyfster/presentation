# PLIU — mobilier din carton

Site demonstrativ în română, construit în HTML, CSS și JavaScript modular, conform convențiilor proiectului existent. Nu are dependențe de runtime, plăți, backend sau trimitere de comenzi.

## Pornire

Din acest folder:

```bash
npm install
npm run dev
```

Deschide http://localhost:3000. Pentru simpla vizualizare nu este necesară instalarea pachetelor: `python3 -m http.server 3000` este suficient. Modulele JavaScript necesită servire HTTP, nu deschidere directă prin `file://`.

## Verificări și distribuire

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Build-ul copiază fișierele statice în `dist/`. Verificarea tipurilor acoperă configurația de date JavaScript; codul DOM este verificat de lint, verificarea sintaxei și testele funcționale JSDOM. Testele DOM nu înlocuiesc verificarea vizuală într-un browser real.

## Personalizare

- `config.js`: numele brandului, contactul, produsele, prețurile, dimensiunile, căile SVG, întrebările și titlurile paginilor informative.
- `assets/`: trei ilustrații SVG originale, reutilizate în toate reprezentările produselor.
- `style.css`: identitatea vizuală și layouturile responsive, cu fallback de font local și suport pentru `prefers-reduced-motion`.
- `app.js`: pagini prin hash (`#produs/taburet`, `#produs/masa`, `#produs/raft`), galerie, montaj, meniu mobil, coș și persistență locală.

Coșul folosește cheia `pliu-cart` din localStorage; nu transmite date. Cantitățile sunt limitate la 1–99. Dacă salvarea locală nu este disponibilă, coșul funcționează în sesiunea curentă și afișează un mesaj.

Montajul este o explorare conceptuală, cu trei etape actualizate la derulare și butoane native accesibile din tastatură. Nu preia controlul derulării. Preferința de mișcare redusă dezactivează tranzițiile.

## Înainte de lansare

Înlocuiește ilustrațiile cu materiale aprobate și confirmă prețurile, dimensiunile, materialele, finisajele, instrucțiunile de montaj, sarcina maximă, comportamentul la umezeală, întreținerea și reciclarea cu producătorul. Completează contactul, condițiile de livrare și retur, confidențialitatea și termenii folosind informațiile reale. Paginile curente sunt marcate explicit ca necompletate.

Fontul DM Sans este încărcat opțional din Google Fonts. Pentru găzduire fără această cerere externă, elimină importul sau găzduiește local fișierele licențiate ale fontului. Ilustrațiile produselor sunt integral locale.

Referințe consultate: [Room in a Box](https://www.roominabox.com/), [Tylko](https://tylko.com/), [USM Configurator](https://www.usm.com/en-uk/how-to-buy/configurator). Nu au fost copiate imagini sau texte.

## Direcția vizuală actualizată

Prima secțiune prezintă un obiect mare într-o scenă stilizată. Colecția are o compoziție asimetrică, iar atelierul interactiv permite alegerea produsului, a vederii (montat, piese separate, studiu de îmbinare) și a trei aranjamente conceptuale ale raftului. Aranjamentele nu modifică prețul sau produsul din coș. Studiul de îmbinare este o schemă comună colecției, nu documentație de fabricație.

Ilustrațiile locale pot fi regenerate cu `python3 scripts/render-products.py`. Căile vederilor și aranjamentele sunt definite în `config.js`. Nu este necesar Python pentru rularea site-ului sau build.

## Imagini furnizate

Cele șapte PNG-uri furnizate la 26 noiembrie 2026 sunt integrate în `assets/photos/` prin codare WebP fără pierderi, la rezoluția originală, cu transparența și inscripțiile păstrate. Metadatele și căile sunt centralizate în `media`, în `config.js`. Nu sunt folosite pentru a deduce specificații tehnice. Numele produselor, dimensiunile și prețurile rămân demonstrative.

- `09_11_27 PM.png` → `taburet-fata.webp`
- `09_11_35 PM.png` → `taburet-perspectiva.webp`
- `09_11_43 PM.png` → `scaun-imprimat.webp`
- `09_11_50 PM.png` → `masa-structura.webp`
- `09_12_07 PM.png` → `pupitru.webp`
- `09_12_19 PM.png` → `receptie-structura.webp`
- `09_13_16 PM.png` → `receptie-fata.webp`

Fotografiile apar în prima secțiune, catalog, coș, pagini de produs și secțiunea de aplicații. Studiile SVG și animația reprezintă concepte separate; nu descriu montajul produselor fotografiate. Inscripțiile Everest Ropack nu au fost înlocuite cu numele temporar PLIU.
