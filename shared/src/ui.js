// Viewer, menu and reveal behaviour shared by every version
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function ui() {
  const view = $('#view'), img = $('img', view), name = $('b', view), desc = $('span', view); let set = [], at = 0;
  const show = (i) => { at = (i + set.length) % set.length; const b = set[at]; img.src = b.dataset.full; img.alt = $('img', b).alt; name.textContent = b.dataset.name; desc.textContent = b.dataset.for; if (!view.open) view.showModal(); };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-g]'); if (!b || b.dataset.dragged) return;
    const seen = new Set(); set = $$(`[data-g="${b.dataset.g}"]`).filter((x) => !seen.has(x.dataset.full) && seen.add(x.dataset.full)); show(set.findIndex((x) => x.dataset.full === b.dataset.full));
  });
  view.addEventListener('click', (e) => { const d = e.target.closest('[data-d]'); if (d) show(at + +d.dataset.d); else if (e.target === view || e.target.closest('[data-x]')) view.close(); });
  view.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
  $$('#menu a').forEach((a) => a.addEventListener('click', () => $('#menu').hidePopover?.()));
  const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) $$('.links a').forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section').forEach((s) => spy.observe(s));
}
