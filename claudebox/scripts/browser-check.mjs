// Verificări în browser (Chrome headless prin playwright-core).
// Rulare: npm run check:browser -- [--out director-capturi]
// Variabila CHROME_PATH poate indica alt executabil Chrome/Chromium.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, devices } from 'playwright-core';
import { startServer } from './serve.mjs';

const outArg = process.argv.indexOf('--out');
const outDir = outArg > 0 ? process.argv[outArg + 1] : '.screenshots';
await mkdir(outDir, { recursive: true });

const PORT = 4321;
const BASE = `http://localhost:${PORT}/`;
const server = await startServer(PORT);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' });

let failures = 0;
/** @param {boolean} ok @param {string} label @param {unknown} [detail] */
function check(ok, label, detail) {
  console.log(`${ok ? '✓' : '✗'} ${label}${!ok && detail !== undefined ? ` → ${JSON.stringify(detail)}` : ''}`);
  if (!ok) failures++;
}

const viewports = {
  mobil: { width: 390, height: 844 },
  tableta: { width: 820, height: 1180 },
  desktop: { width: 1440, height: 900 },
};
const pages = [
  ['acasa', 'index.html'],
  ['produse', 'produse.html'],
  ['taburet', 'produs.html?id=taburet-muchie'],
  ['masa', 'produs.html?id=masa-strat'],
  ['raft', 'produs.html?id=raft-fanta'],
  ['negasit', 'produs.html?id=nu-exista'],
  ['cos', 'cos.html'],
  ['livrare', 'livrare.html'],
];

/** @param {import('playwright-core').Page} page */
function collectErrors(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('requestfailed', (r) => { if (r.url().startsWith(BASE)) errors.push(`request failed: ${r.url()}`); });
  return errors;
}

/** @param {import('playwright-core').Page} page */
async function overflowX(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

// 1. Toate paginile, la toate dimensiunile: fără erori, fără derulare orizontală
for (const [vpName, vp] of Object.entries(viewports)) {
  const context = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  for (const [name, path] of pages) {
    const page = await context.newPage();
    const errors = collectErrors(page);
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    const ox = await overflowX(page);
    check(ox <= 0, `[${vpName}] ${name}: fără derulare orizontală`, ox);
    const filtered = errors.filter((e) => !/fonts\.(googleapis|gstatic)/.test(e));
    check(filtered.length === 0, `[${vpName}] ${name}: fără erori în consolă`, filtered);
    const brokenImages = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && !i.loading?.includes('lazy')).map((i) => i.src));
    check(brokenImages.length === 0, `[${vpName}] ${name}: imagini încărcate`, brokenImages);
    await page.screenshot({ path: join(outDir, `${vpName}-${name}.png`), fullPage: true });
    await page.close();
  }
  await context.close();
}

// 1b. Telefoane și tablete reale (emulare mobilă): pagina nu are voie să fie lărgită de niciun element.
// Pe Android, un element prea lat face browserul să micșoreze pagina și lasă un gol în dreapta.
for (const name of ['Galaxy S9+', 'iPhone SE', 'Pixel 7', 'iPhone 14 Pro Max', 'Pixel 7 landscape', 'iPad Mini']) {
  const d = devices[name];
  const context = await browser.newContext({ ...d });
  await context.addInitScript(() => localStorage.setItem('cartondesign-cos-v1', JSON.stringify([
    { productId: 'raft-fanta', options: { module: '4', dispunere: 'vertical' }, qty: 12 },
    { productId: 'taburet-muchie', options: { finisaj: 'alb' }, qty: 2 },
  ])));
  const page = await context.newPage();
  for (const [pageName, path] of pages) {
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    const r = await page.evaluate(() => {
      const cw = document.documentElement.clientWidth;
      const header = [...document.querySelectorAll('.site-header__inner > *')]
        .filter((el) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().right > cw + 0.5)
        .map((el) => el.className);
      return { iw: innerWidth, header };
    });
    check(r.iw === d.viewport.width && r.header.length === 0, `[${name}] ${pageName}: pagina are lățimea ecranului, antetul încape`, r);
  }
  if (d.viewport.width <= 1120) {
    await page.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
    await page.locator('.menu-toggle').click();
    check((await page.evaluate(() => innerWidth)) === d.viewport.width, `[${name}] meniul deschis nu lărgește pagina`);
  }
  if (name === 'Pixel 7') {
    await page.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
    await page.screenshot({ path: join(outDir, 'telefon-pixel7.png') });
  }
  await context.close();
}

// 2. Linkuri interne: toate țintele există
{
  const context = await browser.newContext();
  const page = await context.newPage();
  const seen = new Set();
  for (const [, path] of pages) {
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')));
    for (const href of hrefs) {
      if (!href || href.startsWith('mailto:') || href.startsWith('tel:') || /^https?:/.test(href)) continue;
      const [file, hash] = href.split('#');
      const target = file || path.split('?')[0];
      const key = `${target}#${hash ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const res = await context.request.get(BASE + target.split('?')[0]);
      check(res.ok(), `link ${href} → fișier existent`, res.status());
      if (hash) {
        const p2 = await context.newPage();
        await p2.goto(BASE + target, { waitUntil: 'networkidle' });
        const exists = await p2.evaluate((id) => !!document.getElementById(id), hash);
        check(exists, `link ${href} → ancora #${hash} există`);
        await p2.close();
      }
    }
  }
  await context.close();
}

// 3. Coșul: adăugare, opțiuni, cantitate, total, eliminare, persistență, stare goală
{
  const context = await browser.newContext({ viewport: viewports.desktop });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await page.goto(BASE + 'produs.html?id=taburet-muchie', { waitUntil: 'networkidle' });
  const badge = page.locator('[data-cart-count]');
  check((await badge.textContent()) === '0', 'coș gol la început');
  await page.getByRole('radio', { name: 'Alb mat' }).check();
  await page.locator('.qty__btn[data-step="1"]').click();
  check((await page.inputValue('#pdp-qty')) === '2', 'butonul + crește cantitatea');
  await page.getByRole('button', { name: 'Adaugă în coș' }).click();
  await page.waitForTimeout(400);
  check((await badge.textContent()) === '2', 'contorul din antet arată 2 după adăugare', await badge.textContent());
  const toastText = await page.locator('.toast-region').textContent();
  check(/Adăugat în coș: 2 × Taburet Muchie \(Alb mat\)/.test(toastText ?? ''), 'notificare vizibilă și anunțată (role=status)', toastText);
  check((await page.locator('.toast-region').getAttribute('role')) === 'status', 'regiunea de notificare are role=status');
  await page.screenshot({ path: join(outDir, 'flux-adaugare-toast.png') });

  await page.goto(BASE + 'produs.html?id=raft-fanta', { waitUntil: 'networkidle' });
  await page.getByRole('radio', { name: /^4 module/ }).check();
  check((await page.locator('[data-price]').textContent())?.includes('460'), 'prețul se actualizează la 4 module (460 lei)', await page.locator('[data-price]').textContent());
  await page.getByRole('radio', { name: 'În coloană' }).check();
  check((await page.locator('[data-dims]').textContent()) === '36 × 30 × 136 cm', 'dimensiunile se actualizează după dispunere', await page.locator('[data-dims]').textContent());
  await page.screenshot({ path: join(outDir, 'flux-configurator-raft.png') });
  await page.getByRole('button', { name: 'Adaugă în coș' }).click();
  await page.waitForTimeout(300);
  check((await badge.textContent()) === '3', 'contorul ajunge la 3');

  await page.goto(BASE + 'cos.html', { waitUntil: 'networkidle' });
  check((await page.locator('.cart-line').count()) === 2, 'coșul are 2 linii');
  const total = () => page.locator('[data-cart-total]').textContent();
  check((await total())?.replace(/\s/g, ' ') === '838 lei', 'total corect: 2 × 189 + 460 = 838 lei', await total());
  await page.locator('.cart-line').first().getByRole('button', { name: /Crește cantitatea/ }).click();
  check((await total()) === '1.027 lei', 'total după +1: 1.027 lei', await total());
  const focused = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  check(/Crește cantitatea/.test(focused ?? ''), 'focusul rămâne pe buton după actualizare', focused);
  const input = page.locator('.cart-line').first().locator('.qty__input');
  await input.fill('5');
  await input.press('Enter');
  await page.waitForTimeout(100);
  check((await total()) === '1.405 lei', 'cantitate introdusă manual (5): 1.405 lei', await total());
  await input.fill('0');
  await input.press('Enter');
  await page.waitForTimeout(100);
  check((await page.locator('.cart-line').count()) === 2 && (await input.inputValue()) === '5', 'cantitatea 0 introdusă manual nu șterge linia', await input.inputValue());
  await page.screenshot({ path: join(outDir, 'flux-cos-plin.png'), fullPage: true });
  await page.reload({ waitUntil: 'networkidle' });
  check((await total()) === '1.405 lei', 'coșul persistă după reîncărcare (localStorage)', await total());
  await page.locator('.cart-line').first().getByRole('button', { name: /Elimină/ }).click();
  check((await page.locator('.cart-line').count()) === 1, 'eliminarea unei linii');
  const focusAfterRemove = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  check(/Elimină/.test(focusAfterRemove ?? ''), 'focusul trece pe linia următoare după eliminare', focusAfterRemove);
  await page.locator('.cart-line').first().getByRole('button', { name: /Elimină/ }).click();
  check(await page.getByRole('heading', { name: 'Coșul este gol' }).isVisible(), 'starea de coș gol');
  check((await badge.textContent()) === '0', 'contorul revine la 0');
  check(await page.getByText('Nu se pot plasa încă comenzi').isVisible(), 'mesajul de magazin demonstrativ este vizibil');
  check((await page.getByRole('button', { name: /Finalizează|Plasează|Trimite comanda/ }).count()) === 0, 'nu există buton de finalizare a comenzii');
  await page.screenshot({ path: join(outDir, 'flux-cos-gol.png'), fullPage: true });

  await page.goto(BASE + 'produse.html', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Adaugă în coș: Masă laterală Strat/ }).click();
  check((await badge.textContent()) === '1', 'adăugare rapidă din catalog');
  check(errors.length === 0, 'flux coș: fără erori în consolă', errors);
  await context.close();
}

// 4. Montajul: derulare, butoane, rămâne în secțiune, mișcare redusă
{
  for (const [vpName, vp] of [['desktop', viewports.desktop], ['mobil', viewports.mobil]]) {
    const context = await browser.newContext({ viewport: vp, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    const errors = collectErrors(page);
    await page.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
    const info = await page.evaluate(() => {
      const s = /** @type {HTMLElement} */ (document.querySelector('#montaj'));
      return { top: s.getBoundingClientRect().top + scrollY, height: s.offsetHeight, sticky: /** @type {HTMLElement} */ (s.querySelector('.montaj__sticky')).offsetHeight };
    });
    check(info.height > vp.height * 2, `[${vpName}] montaj: secțiune înaltă în modul derulare`, info);
    const range = info.height - info.sticky;
    const frames = [];
    for (const p of [0, 0.15, 0.33, 0.5, 0.62, 0.7, 0.8, 1]) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(info.top - 64 + p * range));
      await page.waitForTimeout(120);
      const state = await page.evaluate(() => ({
        selected: [...document.querySelectorAll('#montaj [role="tab"]')].findIndex((t) => t.getAttribute('aria-selected') === 'true'),
        viewBox: document.querySelector('.montaj__svg')?.getAttribute('viewBox'),
        paths: document.querySelectorAll('.montaj__svg path').length,
        stickyTop: document.querySelector('.montaj__sticky')?.getBoundingClientRect().top,
      }));
      frames.push({ p, ...state });
      await page.locator('.montaj__sticky').screenshot({ path: join(outDir, `montaj-${vpName}-${String(p).replace('.', '_')}.png`) });
    }
    check(frames[0].selected === 0 && frames[2].selected === 0, `[${vpName}] etapa 1 activă la început`, frames.map((f) => f.selected));
    check(frames[4].selected === 1 && frames[5].selected === 1, `[${vpName}] etapa 2 activă la mijloc`, frames.map((f) => f.selected));
    check(frames[7].selected === 2, `[${vpName}] etapa 3 activă la final`, frames.map((f) => f.selected));
    check(new Set(frames.map((f) => f.viewBox)).size >= 5, `[${vpName}] ilustrația se schimbă la derulare`);
    check(frames.every((f) => f.paths > 20), `[${vpName}] ilustrația are conținut în fiecare cadru`);
    check(frames.slice(1, -1).every((f) => Math.abs((f.stickyTop ?? 0) - 64) < 2), `[${vpName}] scena rămâne fixată în secțiune`, frames.map((f) => f.stickyTop));

    // după secțiune, pagina continuă normal (derularea nu e blocată)
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), info.top + info.height + 200);
    await page.waitForTimeout(150);
    const after = await page.evaluate(() => ({ y: scrollY, produse: document.querySelector('#produse')?.getBoundingClientRect().top }));
    check(after.y > info.top + info.height, `[${vpName}] derularea continuă după secțiune`, after);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(300);
    const afterWheel = await page.evaluate(() => scrollY);
    check(afterWheel > after.y, `[${vpName}] rotița mouse-ului derulează pagina normal`, { before: after.y, afterWheel });

    // butoanele de etapă: clic și tastatură
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), info.top);
    await page.waitForTimeout(200);
    await page.getByRole('tab', { name: /Folosești/ }).click();
    await page.waitForTimeout(1800);
    const afterClick = await page.evaluate(() => ({
      selected: document.querySelector('#montaj [aria-selected="true"]')?.textContent?.trim(),
      panelVisible: !document.getElementById('etapa-3')?.hidden,
    }));
    check(/Folosești/.test(afterClick.selected ?? '') && afterClick.panelVisible, `[${vpName}] butonul „Folosești” duce la etapa 3`, afterClick);
    await page.getByRole('tab', { name: /Folosești/ }).focus();
    await page.keyboard.press('Home');
    await page.waitForTimeout(1800);
    const afterKey = await page.evaluate(() => ({
      focused: document.activeElement?.textContent?.trim(),
      selected: document.querySelector('#montaj [aria-selected="true"]')?.textContent?.trim(),
    }));
    check(/Desfaci/.test(afterKey.focused ?? '') && /Desfaci/.test(afterKey.selected ?? ''), `[${vpName}] tastatura (Home) selectează etapa 1`, afterKey);
    check(errors.length === 0, `[${vpName}] montaj: fără erori`, errors);
    await context.close();
  }

  const context = await browser.newContext({ viewport: viewports.desktop, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(BASE + 'index.html#montaj', { waitUntil: 'networkidle' });
  const h = await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector('#montaj')).offsetHeight);
  check(h < 900 * 1.6, 'mișcare redusă: secțiune de înălțime normală, fără derulare legată de animație', h);
  const y0 = await page.evaluate(() => scrollY);
  const vb1 = await page.locator('.montaj__svg').getAttribute('viewBox');
  await page.getByRole('tab', { name: /Îmbini/ }).click();
  await page.waitForTimeout(100);
  const vb2 = await page.locator('.montaj__svg').getAttribute('viewBox');
  const y1 = await page.evaluate(() => scrollY);
  check(vb1 !== vb2, 'mișcare redusă: butonul schimbă direct cadrul');
  check(y0 === y1, 'mișcare redusă: butonul nu derulează pagina', { y0, y1 });
  await page.locator('#montaj').screenshot({ path: join(outDir, 'montaj-miscare-redusa.png') });
  await context.close();
}

// 5. Meniul mobil și tastatura
{
  const context = await browser.newContext({ viewport: viewports.mobil });
  const page = await context.newPage();
  await page.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
  const toggle = page.getByRole('button', { name: /Meniu/ });
  check(!(await page.locator('#site-nav').isVisible()), 'meniul mobil e închis inițial');
  await toggle.click();
  check(await page.locator('#site-nav').isVisible(), 'meniul mobil se deschide');
  check((await page.locator('.menu-toggle').getAttribute('aria-expanded')) === 'true', 'aria-expanded=true când e deschis');
  await page.screenshot({ path: join(outDir, 'mobil-meniu-deschis.png') });
  await page.keyboard.press('Escape');
  check(!(await page.locator('#site-nav').isVisible()), 'Escape închide meniul');
  const focusedClass = await page.evaluate(() => document.activeElement?.className);
  check(focusedClass === 'menu-toggle', 'focusul revine pe butonul de meniu', focusedClass);
  await page.locator('.menu-toggle').click();
  await page.locator('#site-nav').getByRole('link', { name: 'Despre material' }).click();
  // așteptăm terminarea derulării line
  let last = -1;
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(250);
    const y = await page.evaluate(() => scrollY);
    if (y > 0 && y === last) break;
    last = y;
  }
  check(!(await page.locator('#site-nav').isVisible()), 'clic pe link închide meniul');
  const top = await page.evaluate(() => document.getElementById('material')?.getBoundingClientRect().top);
  check(top !== undefined && Math.abs(top - 76) < 40, 'linkul duce la secțiune, sub antet', top);

  await page.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
  check(first === 'Sari la conținut', 'primul element focusabil: „Sari la conținut”', first);
  await page.screenshot({ path: join(outDir, 'mobil-focus-skip.png') });
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const outline = await page.evaluate(() => getComputedStyle(/** @type {Element} */ (document.activeElement)).outlineStyle);
  check(outline !== 'none', 'focus vizibil pe linkuri', outline);

  // acordeonul
  await page.goto(BASE + 'index.html#intrebari', { waitUntil: 'networkidle' });
  const q2 = page.getByRole('button', { name: 'Ce greutate suportă?' });
  check((await q2.getAttribute('aria-expanded')) === 'false', 'acordeon: întrebarea 2 închisă inițial');
  await q2.focus();
  await page.keyboard.press('Enter');
  check((await q2.getAttribute('aria-expanded')) === 'true' && (await page.locator('#faq-2').isVisible()), 'acordeon: Enter deschide răspunsul');
  await page.keyboard.press('Space');
  check(!(await page.locator('#faq-2').isVisible()), 'acordeon: Space închide răspunsul');
  await context.close();
}

// 6. Brandul, galeria de fotografii reale și previzualizarea imprimeului
{
  const context = await browser.newContext({ viewport: viewports.desktop });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await page.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
  check((await page.title()).includes('CartonDesign'), 'titlul conține CartonDesign', await page.title());
  check((await page.locator('.site-header .logo').textContent())?.includes('CartonDesign'), 'logo-ul afișează CartonDesign');
  check(!(await page.evaluate(() => document.body.innerText.includes('PLIU'))), 'nu mai apare numele vechi PLIU');
  const navFits = await page.evaluate(() => {
    const nav = document.querySelector('.site-nav__list')?.getBoundingClientRect();
    const cartLink = document.querySelector('.cart-link')?.getBoundingClientRect();
    return !!nav && !!cartLink && nav.right <= cartLink.left;
  });
  check(navFits, 'antet desktop: cele 6 linkuri încap lângă coș');

  // galeria: toate fotografiile se încarcă după derulare
  await page.locator('#fotografii').scrollIntoViewIfNeeded();
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(120); }
  await page.waitForLoadState('networkidle');
  const tiles = await page.locator('.photo-tile').count();
  const loaded = await page.$$eval('.photo-tile img', (imgs) => imgs.filter((i) => i.complete && i.naturalWidth > 0).length);
  check(tiles === 9 && loaded === 9, 'galeria: 9 fotografii încărcate', { tiles, loaded });
  check((await page.locator('.print-areas polygon').count()) >= 5, 'galeria: zonele imprimabile sunt marcate');

  // fereastra de mărire: deschidere, navigare cu săgeți, Escape, focus înapoi
  await page.locator('.photo-tile__btn').nth(1).click();
  const dialog = page.locator('dialog.lightbox');
  check(await dialog.evaluate((d) => d.open), 'mărire: fereastra se deschide');
  await page.waitForTimeout(300);
  check(await dialog.locator('img').evaluate((i) => i.complete && i.naturalWidth > 0), 'mărire: imaginea mare se încarcă');
  check((await dialog.locator('.lightbox__count').textContent()) === 'Fotografia 2 din 9', 'mărire: contor corect');
  await page.keyboard.press('ArrowRight');
  check((await dialog.locator('.lightbox__count').textContent()) === 'Fotografia 3 din 9', 'mărire: săgeata dreapta trece la următoarea');
  await page.screenshot({ path: join(outDir, 'galerie-marire.png') });
  await page.keyboard.press('Escape');
  check(!(await dialog.evaluate((d) => d.open)), 'mărire: Escape închide fereastra');
  const focusedTile = await page.evaluate(() => document.activeElement?.getAttribute('data-index'));
  check(focusedTile === '2', 'mărire: focusul revine pe fotografia vizualizată', focusedTile);

  // previzualizarea imprimeului: produse cu una sau mai multe suprafețe
  await page.locator('#personalizare').scrollIntoViewIfNeeded();
  const radio = (/** @type {string} */ name) => page.getByRole('radio', { name, exact: true });
  const printOf = (/** @type {string} */ zone) => page.locator(`.tryon__print[data-zone="${zone}"]`);
  check((await page.locator('[data-status]').textContent())?.includes('„Sigla ta”'), 'personalizare: pornește cu „Sigla ta” pe pupitru');
  const t1 = await printOf('panou').evaluate((el) => getComputedStyle(el).transform);
  check(t1.startsWith('matrix3d'), 'personalizare: imprimeul e așezat în perspectivă', t1.slice(0, 20));

  await radio('Scaun').check();
  check((await page.locator('input[name="suprafata"]').count()) === 3, 'personalizare: scaunul are 3 suprafețe');
  await radio('Spătarul').check(); await radio('Peisaj').check();
  await radio('Șezutul').check(); await radio('Model geometric').check();
  await radio('Marginea șezutului').check(); await radio('Dungi').check();
  const st = await page.locator('[data-status]').textContent();
  check(/spătarul: „Peisaj”; șezutul: „Model geometric”; marginea șezutului: „Dungi”/.test(st ?? ''), 'personalizare: fiecare suprafață are imaginea ei', st);
  const visible = await page.$$eval('.tryon__print', (els) => els.filter((e) => !e.classList.contains('is-hidden')).length);
  check(visible === 3, 'personalizare: trei straturi vizibile pe scaun', visible);

  await radio('Taburet').check();
  const poly = page.locator('.tryon__zones polygon[data-zone="sezut"]');
  const pb = await poly.boundingBox();
  if (pb) await page.mouse.click(pb.x + pb.width * 0.5, pb.y + pb.height * 0.45);
  check((await page.locator('input[name="suprafata"]:checked').getAttribute('value')) === 'sezut', 'personalizare: clic pe fotografie alege suprafața');
  const sample = join(outDir, 'imagine-test.svg');
  await writeFile(sample, '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#2D5DA8"/><circle cx="200" cy="100" r="70" fill="#F7C548"/></svg>');
  await page.setInputFiles('#tryon-file', sample);
  await page.waitForTimeout(200);
  const bg = await printOf('sezut').locator('.tryon__design').evaluate((el) => el.style.backgroundImage);
  check(bg.includes('blob:'), 'personalizare: imaginea încărcată se pune pe suprafața aleasă (blob:)', bg.slice(0, 30));
  check(await radio('imagine-test.svg').isChecked(), 'personalizare: imaginea încărcată apare în listă, selectată');
  check(await printOf('banda').evaluate((el) => !el.classList.contains('is-hidden')), 'personalizare: banda își păstrează imaginea separată');
  await page.getByRole('button', { name: 'Aceeași imagine pe toate suprafețele' }).click();
  const bandBg = await printOf('banda').locator('.tryon__design').evaluate((el) => el.style.backgroundImage);
  check(bandBg.includes('blob:'), 'personalizare: „Aceeași imagine pe toate” copiază imaginea');
  await page.locator('.tryon__stage').screenshot({ path: join(outDir, 'personalizare-incarcare.png') });
  await page.getByRole('button', { name: 'Toate la original' }).click();
  const hidden = await page.$$eval('.tryon__print', (els) => els.every((e) => e.classList.contains('is-hidden')));
  check(hidden, 'personalizare: „Toate la original” arată fotografia neschimbată');
  check(await page.locator('[data-fit]').evaluate((el) => /** @type {HTMLFieldSetElement} */ (el).disabled), 'personalizare: încadrarea e dezactivată pe original');
  await radio('Scaun').check();
  check(/„Peisaj”/.test((await page.locator('[data-status]').textContent()) ?? ''), 'personalizare: alegerile se păstrează la revenirea pe produs');

  // din galerie direct în personalizare, cu produsul fotografiat
  await page.locator('.photo-tile__btn').nth(3).click();
  await page.locator('[data-tryon-link]').click();
  await page.waitForTimeout(800);
  check((await page.locator('input[name="produs"]:checked').getAttribute('value')) === 'taburet', 'galerie → personalizare: se deschide produsul din fotografie');
  check(errors.length === 0, 'fotografii și personalizare: fără erori', errors);
  await context.close();
}

await browser.close();
server.close();
console.log(failures ? `\n${failures} verificări eșuate.` : '\nToate verificările au trecut.');
process.exit(failures ? 1 : 0);
