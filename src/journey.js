// The page is a row of chapters. Each chapter pins to the screen and scrolling plays its scenes, like moving a camera across comic panels.
// Section lengths come from the page itself (--len), so nothing jumps when this script starts.
import { $, $$, reduced } from '../shared/src/ui.js';
const T = 0.7, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => x * x * x * (x * (x * 6 - 15) + 10), ph = (p, a, b) => ease(clamp((p - a) / (b - a)));
const nf = (v, d) => v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
function count(el) { const { n, s, p, d } = el.dataset, t0 = performance.now(), id = (el.run = (el.run || 0) + 1); const f = (t) => { if (id !== el.run) return; const k = clamp((t - t0) / 1000), e = 1 - (1 - k) ** 4; el.textContent = p + nf(n * e, +d) + s; if (k < 1) requestAnimationFrame(f); }; f(t0); }

export function journey(spinRing) {
  const live = document.documentElement.classList.contains('journey');
  if (!live) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); enter(e.target); } }), { rootMargin: '0px 0px -20% 0px' }); $$('.beat').forEach((b) => io.observe(b)); }
  function enter(b) { b.classList.add('on'); $$('.slap', b).forEach((x) => x.classList.add('on')); if (!reduced) $$('.n', b).forEach(count); }
  if (!live) return { go: (id) => { location.hash = id; }, home: () => 0 };

  const home = $('.home'), nav = $('.nav'), links = $$('.links a'), thread = $('.thread'), walker = $('.walker'), hop = $('.hop');
  // Sizes are read once, when the screen changes, and never while scrolling
  const sizes = []; let W = innerWidth, span = 1;
  const C = $$('.stop').map((el) => { const c = { el, id: el.id, name: el.dataset.name, top: 0, end: 0, stage: $('.stage', el), beats: [] }; let a = 0; $$('.beat', el).forEach((b, i) => { const w = +b.dataset.w; c.beats.push({ el: b, inn: $('.in', b), fit: $('.fit', b), w, a, from: b.dataset.in, on: false, was: '', p: -1, scene: scene(b) }); a += w + T; }); c.end = a - T; return c; });
  let vh = 1, posts = [], y = scrollY, last = 0, at = -2, moving = 0;

  // Small scripted moves for the scenes that change while they are held on screen
  function scene(b) {
    if (b.classList.contains('des')) { let was = null; return (p) => { if (was !== null) spinRing((was - p) * 6); was = p; }; }
    if (b.classList.contains('rev')) { const sum = $('.sum', b), li = $$('li', b), paths = $$('path', b); return (p) => { const m = ph(p, 0.12, 0.38), d = ph(p, 0.22, 0.46), o = ph(p, 0.32, 0.56); sum.style.transform = `translateY(${((1 - m) * 24).toFixed(2)}svh) scale(${(1.25 - m * 0.25).toFixed(3)})`; paths.forEach((q) => { q.style.strokeDashoffset = (100 - d * 100).toFixed(1); }); li.forEach((x) => { x.style.opacity = o.toFixed(3); x.style.transform = `translateY(${((o - 1) * 70).toFixed(1)}px) scale(${(0.7 + o * 0.3).toFixed(3)})`; }); }; }
    if (b.classList.contains('jobs')) { const L = $$('li', b), ul = $('ul', b), box = $('.fit', b); let over = 0; sizes.push(() => { over = ul.offsetHeight - box.clientHeight; }); return (p) => { L.forEach((li, i) => li.classList.toggle('lit', p >= (i - 1) * 0.075)); ul.style.transform = over > 1 ? `translate3d(0,${(-over * clamp((p - 0.22) / 0.62)).toFixed(1)}px,0)` : ''; }; }
    if (b.classList.contains('web9')) { const L = $$('.sites li', b), G = 1500; L.forEach((li, i) => li.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) hold(b, (i + 0.55) / (L.length - 0.45)); })); return (p) => { const f = -0.55 + p * (L.length - 0.45), w = W, wide = w > 767; L.forEach((li, i) => { const z = (f - i) * G, side = i % 2 ? 1 : -1, op = z > 0 ? 1 - clamp((z - 60) / 420) : 1 - clamp((-z - G * 1.6) / (G * 1.6)); if (!op && li.gone) return; li.gone = !op; li.style.willChange = op ? 'transform,opacity' : 'auto'; li.style.opacity = op.toFixed(3); li.style.pointerEvents = op > 0.35 ? 'auto' : 'none'; if (op > 0) li.style.transform = `translate(-50%,-50%) translate3d(${(side * w * (wide ? 0.17 : 0.04)).toFixed(1)}px,${((i % 3) - 1) * (wide ? 26 : 60)}px,${z.toFixed(1)}px) rotateY(${side * (wide ? -13 : -5)}deg)`; }); }; }
    const g = $('.ghost', b); return g ? (p) => { g.style.transform = `translate3d(${(4 - p * 8).toFixed(2)}vw,0,0)`; } : null;
  }
  const hold = (b, p) => { for (const c of C) for (const q of c.beats) if (q.el === b) scrollTo({ top: c.top + (q.a + p * q.w) * vh, behavior: 'instant' }); };

  function measure() {
    W = innerWidth; span = document.documentElement.scrollHeight - innerHeight; const small = C[0].beats[0].inn.offsetHeight, root = document.documentElement.classList; root.toggle('short', W < 768 && small < 830); root.toggle('tiny', W < 768 && small < 600); vh = C[0].stage.offsetHeight; C.forEach((c) => { c.top = c.el.offsetTop; });
    const box = nav.getBoundingClientRect().left; posts = links.map((l) => { const r = l.getBoundingClientRect(); return r.width ? r.left - box + r.width / 2 : 0; });
    // A scene taller than the screen is scaled to fit
    for (const c of C) for (const b of c.beats) { const s = getComputedStyle(b.inn), room = b.inn.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom), h = b.fit.offsetHeight; b.fit.style.scale = b.el.classList.contains('range') || b.el.classList.contains('jobs') || h <= room + 1 ? '' : Math.max(0.6, room / h).toFixed(3); }
    sizes.forEach((f) => f()); y = -1;
  }

  function draw() {
    let now = -1;
    C.forEach((c, k) => {
      const u = (y - c.top) / vh; if (u > -0.5) now = k; const near = u > -1.15 && u < c.end + 1.2; if (!near && c.off) return; c.off = !near;
      c.beats.forEach((b, i) => {
        const next = c.beats[i + 1], e = i ? ease(clamp((u - b.a + T) / T)) : 1, l = next ? ease(clamp((u - b.a - b.w) / T)) : 0, out = 1 - e, key = `${out.toFixed(4)}|${l.toFixed(4)}`;
        if (key !== b.was) { b.was = key; const dir = out > 0 ? b.from : next?.from, m = (out > 0 ? out : -l) * 100, s = dir === 'left' ? -1 : 1; b.inn.style.transform = m ? (dir === 'up' ? `translate3d(0,${m.toFixed(3)}%,0)` : `translate3d(${(m * s).toFixed(3)}%,0,0)`) : 'none'; b.el.classList.toggle('away', Math.abs(m) >= 100); }
        const on = near && (i ? e > 0.55 : u > -0.45) && l < 0.98; if (on !== b.on) { b.on = on; if (on) enter(b.el); else { b.el.classList.remove('on'); $$('.slap', b.el).forEach((x) => x.classList.remove('on')); } }
        if (b.scene && near) { const p = clamp(b.w ? (u - b.a) / b.w : 0); if (p !== b.p) { b.p = p; b.scene(p); } }
      });
    });
    const p = clamp(y / vh, 0, 1.3); if (p !== home.p) { home.p = p; home.classList.toggle('past', p >= 1); dive(p); }
    if (now !== at) { at = now; links.forEach((l, i) => l.toggleAttribute('aria-current', i === at)); const n = C[at + 1]; hop.hidden = !n; if (n) { hop.hash = n.id; hop.textContent = `Skip to ${n.name}`; } }
    const c = C[at], f = c ? clamp((y - c.top) / vh / (c.end + 1)) : 0, wide = posts[0] > 0; let x;
    if (wide) { const a = c ? posts[at] : posts[0] - 90, b = posts[at + 1] ?? a; x = a + (b - a) * f; } else x = W * (0.04 + 0.9 * clamp(y / span));
    walker.style.transform = `translate3d(${x.toFixed(1)}px,0,0) rotate(90deg)`; thread.style.transform = `scaleX(${(x / W).toFixed(4)})`;
  }
  // Leaving the first screen: the stickers fly past the reader and the print rushes up
  const pads = $$('.pad a'), say = $('.home .say'); let zoom = () => {};
  function dive(p) { const q = p * p; pads.forEach((a, i) => { const s = a.style, dx = parseFloat(s.getPropertyValue('--x')) + parseFloat(s.getPropertyValue('--w')) / 2 - 50, dy = parseFloat(s.getPropertyValue('--y')) - 42; s.translate = p ? `${(dx * q * (1.6 + (i % 3) * 0.6)).toFixed(1)}vw ${(dy * q * (1.5 + (i % 2))).toFixed(1)}vh` : ''; s.scale = p ? (1 + q * (1.4 + (i % 3))).toFixed(3) : ''; }); say.style.transform = p ? `translate3d(${(-60 * q).toFixed(2)}vw,0,0)` : ''; zoom(p); }

  const tick = (t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; const goal = scrollY, d = goal - y; if (d) { y = Math.abs(d) < 0.4 || Math.abs(d) > vh * 2.5 ? goal : y + d * (1 - Math.exp(-13 * dt)); draw(); moving = 8; walker.classList.add('go'); } else if (moving && !--moving) walker.classList.remove('go'); requestAnimationFrame(tick); };
  measure(); let w0 = innerWidth, h0 = C[0].stage.offsetHeight; new ResizeObserver(() => { const h = C[0].stage.offsetHeight; if (innerWidth !== w0 || h !== h0) { w0 = innerWidth; h0 = h; measure(); } }).observe(C[0].stage); document.fonts?.ready.then(measure); addEventListener('load', measure); requestAnimationFrame(tick);

  // Skipping: strips of ink cover the screen, the page moves underneath, and the strips slide away
  let busy = false; const goTo = (id, push = true) => {
    const c = C.find((q) => q.id === id), top = c ? c.top : 0; if (busy) return; busy = true; const cut = document.createElement('div'); cut.className = 'cut'; cut.setAttribute('aria-hidden', 'true'); cut.innerHTML = '<i></i>'.repeat(7); document.body.append(cut);
    setTimeout(() => { scrollTo({ top, behavior: 'instant' }); if (push) history.pushState(null, '', c ? '#' + id : location.pathname); cut.classList.add('off'); busy = false; if (c) { c.el.tabIndex = -1; c.el.focus({ preventScroll: true }); } }, 300); setTimeout(() => cut.remove(), 760);
  };
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || a.hash === '#resume') return; e.preventDefault(); goTo(a.hash.slice(1)); });
  addEventListener('popstate', () => goTo(location.hash.slice(1), false));
  // Tabbing into a scene that is off to the side brings the camera to it
  document.addEventListener('focusin', (e) => { const el = e.target.closest?.('.beat'); if (!el || !e.target.matches(':focus-visible') || el.classList.contains('web9')) return; for (const c of C) for (const b of c.beats) if (b.el === el) { const u = (scrollY - c.top) / vh; if (u < b.a - 0.05 || u > b.a + b.w + 0.05) hold(el, 0.5); } });
  if (location.hash.length > 1) { const c = C.find((q) => q.id === location.hash.slice(1)); if (c) scrollTo({ top: c.top, behavior: 'instant' }); }
  return { go: goTo, onZoom: (fn) => { zoom = fn; } };
}
