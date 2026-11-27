// @ts-check
/**
 * Acordeon accesibil: butoane cu aria-expanded care controlează panouri.
 * În HTML toate panourile sunt deschise (funcționează și fără JavaScript);
 * scriptul le închide pe toate, cu excepția primului.
 * @param {ParentNode} root
 */
export function initAccordion(root) {
  const triggers = /** @type {HTMLButtonElement[]} */ ([...root.querySelectorAll('[data-accordion-trigger]')]);
  triggers.forEach((btn, i) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls') ?? '');
    if (!panel) return;
    /** @param {boolean} open */
    const set = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
    };
    set(i === 0);
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  });
}
