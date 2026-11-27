// @ts-check
import { site, infoPages } from '../config.js';
import { initLayout } from '../ui/layout.js';
import { esc } from '../lib/format.js';

initLayout({ current: 'info' });

const root = /** @type {HTMLElement | null} */ (document.querySelector('[data-info]'));
const page = infoPages[root?.dataset.info ?? ''];

if (root && page) {
  document.title = `${page.title} · ${site.brandName}`;
  const ready = page.status === 'ready' && page.body?.length;
  root.innerHTML = `
    <div class="wrap page-head page-head--narrow">
      <p class="eyebrow">Informații</p>
      <h1 class="page-title">${esc(page.title)}</h1>
      ${ready
        ? (page.body ?? []).map((p) => `<p>${esc(p)}</p>`).join('')
        : `<div class="notice notice--draft">
             <p class="notice__title"><span class="tag tag--draft">în lucru</span> Pagină în curs de completare</p>
             <p>${esc(page.summary)}</p>
             <p>Textul final va fi redactat și verificat înainte de lansare. Până atunci, pagina nu conține condiții valabile.</p>
           </div>`}
      <p class="page-actions"><a class="btn btn--ghost" href="index.html">Înapoi la pagina principală</a> <a class="link-arrow" href="index.html#intrebari">Întrebări frecvente <span aria-hidden="true">→</span></a></p>
    </div>`;
}
