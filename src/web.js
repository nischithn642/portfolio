// Webs that hold on. A shot sticks to the thing it hits: tap to tug it, or hold and drag to swing it, and it springs back.
// Everything near the hit shakes. Only `translate` and `rotate` are used, so the scroll scenes keep their own transforms.
import { $$, reduced } from '../shared/src/ui.js';
import { shoot, web } from './play.js';
const GRAB = '.slap,.tell,.fix li,.msr,.steps tr,.kits>li,.early li,.jobs li,.sum,.rev li,.sheet,.die,.hash,.logo,.screen,.pic,.pick,.btn,.panel,.over,.sites li a,.dialbox,.join,.half h3,.half>b,.cups li>div,.patches li,.facts li,.wipe .fit,.ways a,.act button,.act a,.duo .txt,.team .txt,.guess .verdict,.beat h3,.home h1';
const SKIP = 'input,label,dialog,[popover],.nav,.arena,.ringed,.hop,.pad,.shy,.home .opts';
const NS = 'http://www.w3.org/2000/svg', clamp = (v, m) => Math.max(-m, Math.min(m, v));

export function webs(sound) {
  if (reduced) return { shake: () => {} };
  const B = new Map(); let raf = 0, last = 0, held = null, line = null, muted = 0;
  const body = (el) => { let b = B.get(el); if (!b) { b = { el, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, hold: false, base: parseFloat(getComputedStyle(el).rotate) || 0 }; B.set(el, b); } return b; };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  function step(now) {
    raf = 0; const dt = Math.max(0, Math.min(0.032, (now - last) / 1000)) / 2; last = now;
    for (const b of B.values()) {
      const k = b.hold ? 260 : 190, c = b.hold ? 20 : 8.5;
      for (let i = 0; i < 2; i++) { b.vx += ((b.tx - b.x) * k - b.vx * c) * dt; b.vy += ((b.ty - b.y) * k - b.vy * c) * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
      if (!b.hold && Math.abs(b.x) + Math.abs(b.y) < 0.25 && Math.abs(b.vx) + Math.abs(b.vy) < 6) { b.el.style.translate = b.el.style.rotate = b.el.style.zIndex = ''; B.delete(b.el); continue; }
      b.el.style.translate = `${b.x.toFixed(2)}px ${b.y.toFixed(2)}px`; b.el.style.rotate = `${(b.base + clamp(b.x * 0.03, 8)).toFixed(2)}deg`;
    }
    if (line) draw(now);
    if (B.size || line) raf = requestAnimationFrame(step);
  }
  // The web itself: one thread from the top of the screen, and a small net where it landed
  function tie(b, x, y) {
    line?.svg.remove(); const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'tether'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<path/><g><path d="${web()}"/></g>`; document.body.append(svg); const t0 = performance.now();
    line = { svg, b, x: x - b.x, y: y - b.y, from: innerWidth * (0.25 + Math.random() * 0.5), top: scrollY, t0, free: b.hold ? 0 : t0, t: svg.firstChild, g: svg.lastChild };
  }
  function draw(now) {
    const l = line, age = now - l.t0, gone = l.free ? now - l.free : 0, x = l.x + l.b.x, y = l.y + l.b.y, k = Math.max(0, Math.min(1, age / 110)), ex = l.from + (x - l.from) * k, ey = -10 + (y + 10) * k;
    if (gone > 1500 || Math.abs(scrollY - l.top) > 60) { l.svg.remove(); line = null; return; }
    // The thread hangs a little when loose and goes straight when pulled
    const sag = l.b.hold ? 0 : Math.min(40, gone * 0.06); l.t.setAttribute('d', `M${l.from} -10Q${(l.from + ex) / 2} ${(ey - 10) / 2 + sag} ${ex} ${ey}`);
    l.g.setAttribute('transform', `translate(${x} ${y}) scale(${k < 1 ? 0 : Math.min(0.8, 0.3 + (age - 110) / 200)})`); l.svg.style.opacity = gone > 900 ? 1 - (gone - 900) / 600 : 1;
  }
  const push = (el, x, y, force) => { const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y, d = Math.hypot(dx, dy) || 1, f = force * Math.max(0, 1 - d / 760); if (f < 12 || r.bottom < 0 || r.top > innerHeight || !r.width) return; const b = body(el); b.vx += (dx / d) * f; b.vy += (dy / d) * f; };
  function shake(x, y, list, skip) { for (const el of list) if (el !== skip && !(skip && (el.contains(skip) || skip.contains(el)))) push(el, x, y, 300); wake(); }
  // Things that sit inside another thing that can be grabbed move with it, so only the outer one shakes
  const near = (el) => { const scene = el.closest('.beat'); return scene ? $$(GRAB, scene).filter((e) => !e.parentElement.closest(GRAB)) : []; };
  const find = (e) => (e.target.closest(SKIP) ? null : e.target.closest(GRAB));
  const tug = (b, x) => { b.vx += clamp((line.from - x) * 1.6, 620); b.vy -= 520; };
  const hit = (el, e, hold) => { const b = body(el); b.hold = hold; el.style.zIndex = 5; tie(b, e.clientX, e.clientY); if (!hold) tug(b, e.clientX); shake(e.clientX, e.clientY, near(el), el); sound(); wake(); return b; };

  document.addEventListener('pointerdown', (e) => {
    muted = 0; if (e.pointerType !== 'mouse' || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; const el = find(e); if (!el) return;
    held = { b: hit(el, e, true), x: e.clientX, y: e.clientY, far: 0, link: !!e.target.closest('a,button') };
  });
  // Stop text and pictures from being dragged by the browser while the web pulls them
  document.addEventListener('mousedown', (e) => { if (held && !held.link) e.preventDefault(); }); document.addEventListener('dragstart', (e) => { if (held) e.preventDefault(); });
  addEventListener('pointermove', (e) => { if (!held) return; const dx = e.clientX - held.x, dy = e.clientY - held.y; held.far = Math.max(held.far, Math.hypot(dx, dy)); held.b.tx = clamp(dx, 420); held.b.ty = clamp(dy, 320); wake(); }, { passive: true });
  const drop = () => { if (!held) return; const { b, far, x } = held; b.hold = false; b.tx = b.ty = 0; if (line) { if (far < 8) tug(b, x); line.free = performance.now(); } muted = far > 8 ? 2 : 1; held = null; wake(); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('blur', drop);
  // After a drag, letting go must not open the link that was dragged
  document.addEventListener('click', (e) => { if (muted === 2 && e.detail) { e.preventDefault(); e.stopPropagation(); muted = 0; } }, true);
  document.addEventListener('click', (e) => {
    if (!e.detail || e.target.closest(SKIP)) return; if (muted) { muted = 0; return; }
    const el = find(e); if (el) { hit(el, e, false); return; }
    if (e.target.closest('a,button,canvas,.home') || String(getSelection())) return;
    shoot(e.pageX, e.pageY, innerWidth * (0.2 + Math.random() * 0.6)); shake(e.clientX, e.clientY, near(e.target)); sound();
  });
  return { shake };
}
