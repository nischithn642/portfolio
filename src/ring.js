// A ring of pictures floating in 3D. It turns by itself, can be thrown with a finger or mouse, and works from the keyboard.
import { $, $$, reduced } from '../shared/src/ui.js';
const TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU);
export function ring(row, { buttons = [], front = () => {} } = {}) {
  const items = $$('li', row).map((el, i) => ({ el, i, a: 0, w: 0 })), stage = row.parentElement; stage.classList.add('ringed'); row.removeAttribute('tabindex');
  let R = 500, rot = 0, v = 0, to = null, hold = null, on = false, raf = 0, last = 0, now = -1, idle = 0;
  const size = () => { let sum = 0; items.forEach((t) => { t.w = t.el.offsetWidth + (innerWidth < 768 ? 22 : 40); sum += t.w; }); R = Math.max(sum / TAU, items[0].w * 0.95); let s = 0; items.forEach((t) => { t.a = ((s + t.w / 2) / sum) * TAU; s += t.w; }); if (now < 0) rot = -items[0].a; draw(performance.now() / 1000); };
  function draw(t) {
    let best = 0, near = 9; for (const q of items) { const a = wrap(q.a + rot), c = Math.cos(a), bob = reduced ? 0 : Math.sin(t * 0.9 + q.i * 1.7) * 7; q.el.style.transform = `translate(-50%,-50%) translateY(${(bob - (1 - c) * 46).toFixed(1)}px) translateX(${(Math.sin(a) * R).toFixed(1)}px) translateZ(${((c - 1) * R).toFixed(1)}px) rotateY(${a.toFixed(4)}rad)`; const op = (0.16 + 0.84 * Math.max(0, (c + 0.55) / 1.55)).toFixed(2), zi = Math.round(c * 8) + 10; if (op !== q.op) q.el.style.opacity = q.op = op; if (zi !== q.zi) q.el.style.zIndex = q.zi = zi; q.back = c < 0; if (Math.abs(a) < near) { near = Math.abs(a); best = q.i; } }
    if (best !== now) { now = best; items.forEach((q) => q.el.classList.toggle('front', q.i === best)); front(items[best].el); }
  }
  const step = (ms) => { raf = 0; const dt = Math.min(0.04, (ms - last) / 1000 || 0.016); last = ms; if (to !== null) { const d = wrap(to - rot); rot += d * (1 - Math.exp(-8 * dt)); if (Math.abs(d) < 0.002) { to = null; idle = 3.5; } } else if (!hold) { rot += v * dt; v *= Math.exp(-1.7 * dt); if ((idle -= dt) < 0 && Math.abs(v) < 0.12) v = -0.12; } draw(ms / 1000); if (on) raf = requestAnimationFrame(step); };
  const go = (i) => { const q = items[(i + items.length) % items.length]; v = 0; if (reduced) { rot = -q.a; draw(0); } else to = -q.a; };
  new IntersectionObserver(([e]) => { on = e.isIntersecting && !reduced; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(step); } }).observe(row); new ResizeObserver(size).observe(row); $$('img', row).forEach((m) => m.complete || m.addEventListener('load', size)); size();
  buttons.forEach((b) => b.addEventListener('click', () => go(now + +b.dataset.go)));
  row.addEventListener('dragstart', (e) => e.preventDefault());
  row.addEventListener('pointerdown', (e) => { if (e.button) return; hold = { x: e.clientX, at: rot, far: 0, px: e.clientX, pt: e.timeStamp }; to = null; v = 0; });
  addEventListener('pointermove', (e) => { if (!hold) return; const d = e.clientX - hold.x; hold.far = Math.max(hold.far, Math.abs(d)); rot = hold.at + (d / R) * 1.15; const dt = (e.timeStamp - hold.pt) / 1000; if (dt > 0.008) { v = Math.max(-5, Math.min(5, ((e.clientX - hold.px) / R / dt) * 1.1)); hold.px = e.clientX; hold.pt = e.timeStamp; } if (hold.far > 6) row.classList.add('held'); if (reduced) draw(0); });
  let moved = false; const up = (e) => { if (!hold) return; moved = hold.far > 6; if (e.timeStamp - hold.pt > 90) v = 0; hold = null; idle = 2.5; row.classList.remove('held'); setTimeout(() => { moved = false; }, 30); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  // A tap on the front picture opens it, a tap on another one brings it round
  row.addEventListener('click', (e) => { const li = e.target.closest('li'), i = items.findIndex((q) => q.el === li); if (moved || (li && i !== now && e.detail)) { e.stopPropagation(); e.preventDefault(); if (!moved) go(i); } });
  row.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) go(items.findIndex((q) => q.el.contains(e.target))); });
  return (r) => { if (hold) return; rot += r; to = null; v = 0; idle = 1.6; };
}
export function rings() {
  const reel = $('.reel'), spin = reel && ring(reel, { buttons: $$('#design [data-go]') });
  const rail = $('.rail'), panel = $('.panel'); if (!rail) return spin; panel.hidden = false; let raf = 0; const big = $('.p-big', panel), unit = $('.p-unit', panel), name = $('h4', panel), D = $$('dd', panel), nf = (n) => Math.round(n).toLocaleString('en-IN');
  ring(rail, { buttons: $$('[data-go]', panel), front: (li) => { const m = JSON.parse(li.dataset.m); name.textContent = m.n; unit.textContent = m.u; const t0 = performance.now(); cancelAnimationFrame(raf); const f = (t) => { const k = reduced ? 1 : Math.min(1, (t - t0) / 500), e = 1 - (1 - k) ** 3; big.textContent = (m.b * e).toFixed(m.d) + m.s; [m.i, m.c, m.l].forEach((x, i) => { D[i].textContent = nf(x * e); }); D[3].textContent = 'Rs. ' + nf(m.p * e); if (k < 1) raf = requestAnimationFrame(f); }; f(t0); } });
  return spin;
}
