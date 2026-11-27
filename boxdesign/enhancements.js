// Small, dependency-free presentation features. All state stays in this page.
export function initEnhancements(win, { products, media, brand, notify }) {
  const doc = win.document;
  const viewer = doc.createElement('dialog');
  viewer.id = 'image-viewer';
  viewer.className = 'image-viewer';
  viewer.setAttribute('aria-labelledby', 'viewer-title');
  viewer.innerHTML = `
    <div class="viewer-toolbar">
      <h2 id="viewer-title">Privire de aproape</h2>
      <div class="viewer-actions">
        <button type="button" data-viewer-zoom aria-pressed="false">Mărește</button>
        <button type="button" data-viewer-close aria-label="Închide imaginea">Închide ✕</button>
      </div>
    </div>
    <div class="viewer-viewport" tabindex="0" aria-label="Imagine de produs; la mărire, derulează pentru a explora detaliile">
      <img id="viewer-image" alt="">
    </div>
    <div class="viewer-footer">
      <button type="button" data-viewer-prev aria-label="Imaginea precedentă">Precedenta</button>
      <p id="viewer-caption" role="status" aria-live="polite"></p>
      <button type="button" data-viewer-next aria-label="Imaginea următoare">Următoarea</button>
    </div>`;
  doc.body.append(viewer);
  const viewport = viewer.querySelector('.viewer-viewport');
  let items = [];
  let index = 0;
  let trigger;

  function updateViewer() {
    const item = items[index];
    const img = viewer.querySelector('img');
    img.src = item.src;
    img.alt = item.alt;
    viewport.classList.remove('is-zoomed');
    viewport.scrollTop = viewport.scrollLeft = 0;
    const zoom = viewer.querySelector('[data-viewer-zoom]');
    zoom.setAttribute('aria-pressed', 'false');
    zoom.textContent = 'Mărește';
    viewer.querySelector('#viewer-caption').textContent = `${index + 1} / ${items.length} · ${item.alt}`;
    viewer.querySelectorAll('[data-viewer-prev], [data-viewer-next]').forEach(button => {
      button.hidden = items.length < 2;
    });
  }

  function closeViewer() {
    if (viewer.open) viewer.close();
  }

  function openViewer(button) {
    const container = button.closest('.detail-art, .story-images, .hero-art');
    const current = [...container.querySelectorAll('img')].find(img => !img.hidden);
    if (!current) return;
    trigger = button;
    const product = products.find(p => p.id === container.dataset.product);
    const storyKeys = [...container.querySelectorAll('[data-story-image]')].map(img => img.dataset.storyImage);
    const keys = product && container.dataset.currentView === 'photo' ? product.gallery : storyKeys;
    items = keys?.length ? keys.map(key => media[key]) : [{src: current.getAttribute('src'), alt: current.alt}];
    index = Math.max(0, items.findIndex(item => item.src === current.getAttribute('src')));
    updateViewer();
    viewer.showModal();
    doc.body.classList.add('modal-open');
  }

  viewer.addEventListener('close', () => {
    if (!doc.querySelector('dialog[open]')) doc.body.classList.remove('modal-open');
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  });
  viewer.addEventListener('click', event => {
    if (event.target.closest('[data-viewer-close]')) closeViewer();
    if (event.target.closest('[data-viewer-prev]')) {
      index = (index - 1 + items.length) % items.length;
      updateViewer();
    }
    if (event.target.closest('[data-viewer-next]')) {
      index = (index + 1) % items.length;
      updateViewer();
    }
    if (event.target.closest('[data-viewer-zoom]')) {
      const zoomed = viewport.classList.toggle('is-zoomed');
      const button = viewer.querySelector('[data-viewer-zoom]');
      button.setAttribute('aria-pressed', String(zoomed));
      button.textContent = zoomed ? 'Încadrează' : 'Mărește';
    }
    if (event.target === viewer) {
      const rect = viewer.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeViewer();
    }
  });
  viewer.addEventListener('keydown', event => {
    // Keep arrow keys available for panning while the image is enlarged.
    if (viewport.classList.contains('is-zoomed') || items.length < 2) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      index = (index + (event.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
      updateViewer();
    }
  });

  function hydrate() {
    doc.querySelectorAll('.detail-art, .story-images, .hero-art').forEach(container => {
      if (container.querySelector('[data-enlarge]')) return;
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'enlarge-image';
      button.dataset.enlarge = '';
      button.textContent = 'Privește de aproape';
      button.setAttribute('aria-haspopup', 'dialog');
      container.append(button);
    });
    const detail = doc.querySelector('.detail-copy');
    if (detail && !detail.querySelector('.product-actions')) {
      const actions = doc.createElement('div');
      actions.className = 'product-actions';
      actions.innerHTML = `<button type="button" data-share-product>Copiază linkul produsului</button>
        <a href="#contact">Despre acest produs</a>
        <label class="share-fallback" hidden>Linkul produsului — selectează și copiază
          <input readonly type="url" aria-label="Linkul produsului">
        </label>`;
      detail.append(actions);
    }
    const closing = doc.querySelector('.closing');
    if (closing) {
      closing.id = 'contact';
      if (!closing.querySelector('.contact-panel')) {
        const panel = doc.createElement('div');
        panel.className = 'contact-panel';
        const text = doc.createElement('p');
        text.textContent = brand.contactEmail || brand.contactPhone
          ? 'Ai un spațiu în minte? Spune-ne ce obiect te interesează și unde vrei să îl folosești.'
          : brand.contactNote;
        panel.append(text);
        if (brand.contactEmail) {
          const link = doc.createElement('a');
          link.className = 'button dark';
          link.href = `mailto:${brand.contactEmail}?subject=${encodeURIComponent('Interes pentru mobilier din carton')}`;
          link.textContent = 'Hai să vorbim';
          panel.append(link);
        }
        if (brand.contactPhone) {
          const phone = doc.createElement('a');
          phone.className = 'contact-phone';
          phone.href = `tel:${brand.contactPhone.replace(/[^+\d]/g, '')}`;
          phone.textContent = brand.contactPhone;
          panel.append(phone);
        }
        closing.append(panel);
      }
    }
    const productId = win.location.hash.split('/')[1];
    const product = win.location.hash.startsWith('#produs/') && products.find(p => p.id === productId);
    doc.title = product ? `${product.name} · ${brand.name}` : `${brand.name} — Mobilier din carton, cu imaginea ta.`;
    const siteName = doc.querySelector('meta[property="og:site_name"]');
    const shareTitle = doc.querySelector('meta[property="og:title"]');
    if (siteName) siteName.content = brand.name;
    if (shareTitle) shareTitle.content = doc.title;
    if (brand.siteUrl) {
      doc.querySelector('link[rel="canonical"]').href = brand.siteUrl;
      doc.querySelector('meta[property="og:url"]').content = brand.siteUrl;
    }
    doc.querySelectorAll('header nav a').forEach(link => {
      if (link.getAttribute('href') === win.location.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  doc.addEventListener('click', async event => {
    const button = event.target.closest('[data-enlarge]');
    if (button) openViewer(button);
    const share = event.target.closest('[data-share-product]');
    if (!share) return;
    try {
      if (!win.navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await win.navigator.clipboard.writeText(win.location.href);
      share.closest('.product-actions').querySelector('.share-fallback').hidden = true;
      notify('Linkul produsului a fost copiat.');
    } catch {
      const fallback = share.closest('.product-actions').querySelector('.share-fallback');
      fallback.hidden = false;
      const input = fallback.querySelector('input');
      input.value = win.location.href;
      input.focus();
      input.select();
    }
  });
  doc.addEventListener('pliu:route', () => {
    closeViewer();
    hydrate();
  });
  hydrate();
}
