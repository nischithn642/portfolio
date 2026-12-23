// The things a visitor can play with. Each one only runs while it is on screen.
import { $, $$, reduced } from '../shared/src/ui.js';

const NS = 'http://www.w3.org/2000/svg', TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const seen = (el, fn, rootMargin = '0px') => new IntersectionObserver(([e]) => fn(e.isIntersecting), { rootMargin }).observe(el);
let warm = 0; // each scene draws one picture early, so its first real one is not a pause
// Calls step(dt, t) every frame while el is on screen. With reduced motion it only draws when asked
function loop(el, step) { let raf = 0, last = 0, on = false; const beat = document.documentElement.classList.contains('journey') && el.closest('.beat'), f = (n) => { raf = 0; const dt = Math.min(0.04, (n - last) / 1000 || 0.016); last = n; if (!beat || beat.classList.contains('on')) step(dt, n / 1000); if (on && !reduced) raf = requestAnimationFrame(f); }; seen(el, (v) => { on = v; if (v && !raf) { last = performance.now(); raf = requestAnimationFrame(f); } }); if (beat && !reduced) setTimeout(() => { if (!on) step(0.016, 0); }, 3600 + 250 * warm++); return () => { if (reduced) for (let i = 0; i < 160; i++) step(0.033, i * 0.033); }; }
function canvas(el, draw) { const g = el.getContext('2d'), s = { g, w: 1, h: 1 }; new ResizeObserver(() => { const r = Math.min(innerWidth < 768 ? 1.5 : 2, devicePixelRatio || 1); s.w = el.clientWidth; s.h = el.clientHeight; el.width = s.w * r; el.height = s.h * r; g.setTransform(r, 0, 0, r, 0, 0); draw?.(); }).observe(el); return s; }

// One web: spokes with sagging threads between them
export function web(size = 90, n = 10) { const a = Array.from({ length: n }, (_, i) => ((i + rnd(0.22, -0.22)) / n) * TAU), l = a.map(() => size * rnd(1, 0.68)), P = (i, k) => [Math.cos(a[i]) * l[i] * k, Math.sin(a[i]) * l[i] * k]; let d = ''; for (let i = 0; i < n; i++) { const j = (i + 1) % n; d += `M0 0L${P(i, 1).map(Math.round)}`; for (const k of [0.2, 0.4, 0.61, 0.82]) { const p = P(i, k), q = P(j, k); d += `M${p.map(Math.round)}Q${[(p[0] + q[0]) * 0.4, (p[1] + q[1]) * 0.4].map(Math.round)} ${q.map(Math.round)}`; } } return d; }

// Shoots a web at a point on the page, from the top of the screen
const shots = []; export function shoot(x, y, fromX = innerWidth / 2) {
  if (reduced) return; const dx = x - fromX, dy = y - (scrollY - 10), len = Math.hypot(dx, dy), s = document.createElement('div'); s.className = 'shot'; s.setAttribute('aria-hidden', 'true'); s.style.cssText = `left:${x - scrollX}px;top:${y - scrollY}px`;
  s.innerHTML = `<i style="width:${len}px;transform:rotate(${Math.atan2(-dy, -dx)}rad)"><b></b></i><svg viewBox="-100 -100 200 200"><path d="${web()}"/></svg>`; document.body.append(s); shots.push(s); if (shots.length > 7) shots.shift().remove(); setTimeout(() => s.remove(), 4600);
}

// SHA-256, so the mining demo does the same work as the chip
const K = [], H0 = []; for (let n = 2; K.length < 64; n++) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) p = false; if (p) { if (H0.length < 8) H0.push((n ** 0.5 * 2 ** 32) | 0); K.push((n ** (1 / 3) * 2 ** 32) | 0); } }
const W = new Int32Array(64), rot = (x, n) => (x >>> n) | (x << (32 - n));
function sha(b) { const L = b.length, m = new Uint8Array(((L + 72) >> 6) << 6); m.set(b); m[L] = 128; new DataView(m.buffer).setUint32(m.length - 4, L * 8); const v = new DataView(m.buffer), h = H0.slice(); for (let o = 0; o < m.length; o += 64) { for (let i = 0; i < 16; i++) W[i] = v.getInt32(o + i * 4); for (let i = 16; i < 64; i++) { const x = W[i - 15], y = W[i - 2]; W[i] = (W[i - 16] + (rot(x, 7) ^ rot(x, 18) ^ (x >>> 3)) + W[i - 7] + (rot(y, 17) ^ rot(y, 19) ^ (y >>> 10))) | 0; } let [a, c, d, e, f, g, j, k] = h; for (let i = 0; i < 64; i++) { const t = (k + (rot(f, 6) ^ rot(f, 11) ^ rot(f, 25)) + ((f & g) ^ (~f & j)) + K[i] + W[i]) | 0, u = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0; k = j; j = g; g = f; f = (e + t) | 0; e = d; d = c; c = a; a = (t + u) | 0; } [a, c, d, e, f, g, j, k].forEach((x, i) => { h[i] = (h[i] + x) | 0; }); } const r = new Uint8Array(32), q = new DataView(r.buffer); h.forEach((x, i) => q.setInt32(i * 4, x)); return r; }
export const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); export { sha };
function mine(snd) {
  const box = $('.mine .in'); if (!box) return; const out = $('.hash', box), say = $('.say2', box), btn = $('button', box), head = new TextEncoder(); let run = 0;
  const cells = $$('i', out), chain = $('.chain', box); let was = ''; const show = (h, z) => { for (let i = 0; i < 64; i++) { if (h[i] !== was[i]) cells[i].textContent = h[i]; cells[i].className = i < z ? 'hit' : h[i] < '4' ? 'lo' : ''; } was = h; }; show(hex(sha(sha(head.encode('Nischith')))), 0);
  btn.addEventListener('click', () => { const id = ++run, block = 'Nischith ' + Date.now() + ' '; let n = 0; btn.disabled = true; box.classList.remove('won'); const go = () => { if (id !== run) return; const end = performance.now() + 9; let h; do { h = sha(sha(head.encode(block + n))); n++; if (!h[0] && !h[1]) { show(hex(h), 4); say.textContent = `Found one after ${n.toLocaleString('en-IN')} tries. It starts with four zeros.`; btn.disabled = false; btn.textContent = 'Mine another'; box.classList.add('won'); { const li = document.createElement('li'); li.textContent = hex(h).slice(0, 8); chain.append(li); if (chain.children.length > 4) chain.firstChild.remove(); } snd.note(660, 0.3); snd.note(990, 0.5); return; } } while (performance.now() < end); show(hex(h), 0); say.textContent = `${n.toLocaleString('en-IN')} tries so far`; requestAnimationFrame(go); }; go(); });
}

// Two channels moving sixteen blocks from one memory to the other
function dma(snd) {
  const box = $('.dma .in'); if (!box) return; const el = $('canvas', box), btn = $('button', box), say = $('.say2', box), s = canvas(el, () => paint()); let t = -1; const N = 16;
  const paint = () => { const { g, w, h } = s, c = Math.min(74, h / 5.4, w / 13), gap = c * 1.24, y0 = h / 2 - gap * 2 + gap / 2, slot = (side, i) => [side ? w - 24 - c / 2 - (1 - (i % 2)) * gap : 24 + c / 2 + (i % 2) * gap, y0 + (i >> 1) % 4 * gap]; g.clearRect(0, 0, w, h); g.lineWidth = 1.5; g.strokeStyle = '#f1f1ef3d'; for (const y of [h * 0.32, h * 0.68]) { g.beginPath(); g.moveTo(24 + gap * 2, y); g.lineTo(w - 24 - gap * 2, y); g.stroke(); } for (const side of [0, 1]) for (let i = 0; i < 8; i++) { const [x, y] = slot(side, i); g.strokeRect(x - c / 2, y - c / 2, c, c); }
    let done = 0; for (let i = 0; i < N; i++) { const k = t < 0 ? 0 : clamp(t * 1.5 - (i >> 1) * 0.34), q = i % 8, a = slot(0, q), b = slot(1, q), y = i % 2 ? h * 0.68 : h * 0.32; if (k >= 1) done++; if (i >= 8 && k <= 0) continue; if (i < 8 && t > 0 && k >= 1 && i + 8 < N && false) continue; const e = k * k * (3 - 2 * k), x = a[0] + (b[0] - a[0]) * e, m = Math.sin(Math.min(1, Math.max(0, k)) * Math.PI), yy = a[1] + (b[1] - a[1]) * e + (y - a[1]) * Math.min(1, m * 1.8); g.fillStyle = i % 2 ? '#f1f1ef' : '#ff3d81'; const z = c * 0.72; g.fillRect(x - z / 2, yy - z / 2, z, z); } return done; };
  loop(box, (dt) => { if (t < 0) return; t += dt; const d = paint(); say.textContent = d < N ? `${d} of ${N} blocks moved` : `All ${N} blocks moved over two channels. Send again to replay.`; if (d >= N) { t = -2; btn.disabled = false; snd.note(660, 0.25); } });
  btn.addEventListener('click', () => { t = 0; btn.disabled = true; if (reduced) { t = 9; paint(); say.textContent = `All ${N} blocks moved over two channels.`; btn.disabled = false; } });
}

// Rain on glass. The wiper speeds up by itself as the rain gets heavier
function wiper() {
  const box = $('.wipe .in'); if (!box) return; const card = $('.fit', box), el = $('canvas', box), input = $('input', box), say = $('.say2', box), D = [], cv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  // out: the road outside. small: the same picture blurred by water. wet: how much water is on the glass. film: the blur, only where it is wet
  const out = cv(1, 1), small = cv(1, 1), wet = cv(1, 1), film = cv(1, 1), og = out.getContext('2d'), sg = small.getContext('2d'), wg = wet.getContext('2d'), fg = film.getContext('2d'), Q = 3; let ph = 0, due = 0, mist = 0, t = 0, low = 0;
  const s = canvas(el, () => { const { w, h } = s; out.width = Math.ceil(w); out.height = Math.ceil(h); small.width = Math.ceil(w / 22); small.height = Math.ceil(h / 22); wet.width = film.width = Math.ceil(w / Q); wet.height = film.height = Math.ceil(h / Q); wg.fillStyle = '#ffffffb0'; wg.fillRect(0, 0, wet.width, wet.height); D.length = 0; low = card.offsetTop + card.offsetHeight; });
  // One drop of water: dark at the top, bright at the bottom, like a lens that turns the light upside down
  const bead = cv(48, 48), b2 = bead.getContext('2d'); let gr = b2.createLinearGradient(0, 4, 0, 44); gr.addColorStop(0, '#0c0a1cd0'); gr.addColorStop(0.5, '#5b7fc466'); gr.addColorStop(1, '#dcecffe6'); b2.fillStyle = gr; b2.beginPath(); b2.ellipse(24, 24, 18, 21, 0, 0, TAU); b2.fill(); b2.strokeStyle = '#0c0a1c80'; b2.lineWidth = 2; b2.stroke(); b2.fillStyle = '#ffffff'; b2.beginPath(); b2.ellipse(17, 14, 4, 5, 0.5, 0, TAU); b2.fill();
  const glow = (c) => { const k = cv(64, 64), q = k.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.16, c); r.addColorStop(0.3, c + '66'); r.addColorStop(1, c + '00'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return k; }, G = { y: glow('#ffd22e'), b: glow('#1ccbe0'), p: glow('#ff3d81'), w: glow('#f6f5f2') };
  const lamp = (k, x, y, r) => og.drawImage(G[k], x - r, y - r, r * 2, r * 2);
  // The road outside
  function road(w, h, vx, vy) {
    let q = og.createLinearGradient(0, 0, 0, vy); q.addColorStop(0, '#0c0a1c'); q.addColorStop(0.7, '#17164a'); q.addColorStop(1, '#8a1c5e'); og.fillStyle = q; og.fillRect(0, 0, w, vy + 1); og.fillStyle = '#120f2b'; og.fillRect(0, vy, w, h - vy); og.fillStyle = '#221f48'; og.beginPath(); og.moveTo(vx - 3, vy); og.lineTo(vx + 3, vy); og.lineTo(vx + w * 0.75, h); og.lineTo(vx - w * 0.75, h); og.fill();
    const D2 = h - vy, W = Math.max(w * 0.62, 420); og.fillStyle = '#ffd22e'; for (let i = 0; i < 7; i++) { const z = (i / 7 + t * 0.16) % 1, a = z ** 3, b = Math.min(1.2, (z + 0.06) ** 3), y = vy + a * D2, y2 = vy + b * D2; og.beginPath(); og.moveTo(vx - 9 * a, y); og.lineTo(vx + 9 * a, y); og.lineTo(vx + 9 * b, y2); og.lineTo(vx - 9 * b, y2); og.fill(); }
    for (let i = 0; i < 8; i++) { const a = ((i / 8 + t * 0.16) % 1) ** 3; for (const e of [-1, 1]) { const x = vx + e * (6 + a * W * 1.25), y = vy - a * h * 0.62; og.strokeStyle = '#0c0a1c'; og.lineWidth = 1 + a * 9; og.beginPath(); og.moveTo(x, vy + a * D2 * 0.8); og.lineTo(x, y); og.stroke(); lamp(e < 0 ? 'y' : 'b', x, y, 7 + a * 150); } }
    for (let i = 0; i < 3; i++) { const a = ((i / 3 + t * 0.09) % 1) ** 3, x = vx + 8 + a * W * 0.75, y = vy + 4 + a * D2 * 0.62, k = 3 + a * 80; lamp('w', x - k, y, 6 + a * 95); lamp('w', x + k, y, 6 + a * 95); }
    for (const [a, o] of [[0.1, 0], [0.028, 2]]) { const n = a * (1 + Math.sin(t * 0.7 + o) * 0.12), x = vx - n * W * 0.95, y = vy + n * D2 * 0.85, k = 4 + n * 190; lamp('p', x - k, y, 9 + n * 230); lamp('p', x + k, y, 9 + n * 230); }
    sg.drawImage(out, 0, 0, small.width, small.height);
  }
  const tell = () => { const r = +input.value; say.textContent = r < 8 ? 'Dry. The wiper rests.' : r < 45 ? 'Light rain. Slow wipes.' : r < 78 ? 'Steady rain. Faster wipes.' : 'Heavy rain. Full speed.'; }; input.addEventListener('input', tell); tell();
  const kick = loop(box, (dt) => {
    const { g, w, h } = s; if (w < 2) return; const r = input.value / 100, wide = w > 767, px = w * (wide ? 0.64 : 0.5), py = h + 12, R = wide ? Math.min(h * 0.96, w * 0.62) : Math.min(h - low - 14, w * 0.98), was = ph; t += dt; { road(w, h, px, wide ? h * 0.5 : low + (h - low) * 0.42); }
    if (r >= 0.08 || Math.abs(Math.sin(ph / 2)) > 0.03) ph += dt * (1.2 + r * 6.5); const A = (p) => -Math.PI + 0.12 + (1 - Math.cos(p)) / 2 * (Math.PI - 0.24), a = A(ph), b = A(was), lo = Math.min(a, b), hi = Math.max(a, b);
    // Water builds up on the glass, or slowly dries when the rain stops
    mist += dt * (r >= 0.08 ? 0.2 + r * 1.1 : -0.12); if (Math.abs(mist) > 0.03) { wg.globalCompositeOperation = mist > 0 ? 'source-over' : 'destination-out'; wg.fillStyle = `rgba(255,255,255,${Math.abs(mist)})`; wg.fillRect(0, 0, wet.width, wet.height); mist = 0; }
    wg.globalCompositeOperation = 'destination-out'; wg.fillStyle = wg.strokeStyle = '#000'; wg.lineCap = 'round';
    due += dt * r * 130 * Math.max(1, Math.min(3.4, (w * h) / 260000)); while (due > 1) { due--; const z = Math.random(); D.push([rnd(w), rnd(h), z < 0.1 ? rnd(11, 7) : rnd(5.5, 1.8), 0, 0]); } const most = wide ? 620 : 300; if (D.length > most) D.splice(0, D.length - most);
    for (let i = D.length; i--;) { const d = D[i], q = Math.atan2(d[1] - py, d[0] - px), f = Math.hypot(d[0] - px, d[1] - py); if (f < R && f > R * 0.16 && q > lo - 0.03 && q < hi + 0.03) { D[i] = D[D.length - 1]; D.pop(); continue; } d[3] += dt; if (d[2] > 6.5) { d[4] = Math.min(340, d[4] + dt * 240 * Math.random()); const y = d[1]; d[1] += d[4] * dt; d[0] += Math.sin(d[1] * 0.05) * d[4] * dt * 0.12; if (d[1] > h + 20) { D[i] = D[D.length - 1]; D.pop(); continue; } wg.lineWidth = d[2] * 1.3 / Q; wg.beginPath(); wg.moveTo(d[0] / Q, y / Q); wg.lineTo(d[0] / Q, d[1] / Q); wg.stroke(); } }
    // The blade clears everything between where it was and where it is
    if (hi > lo) { wg.beginPath(); wg.arc(px / Q, py / Q, R / Q, lo - 0.02, hi + 0.02); wg.arc(px / Q, py / Q, R * 0.18 / Q, hi + 0.02, lo - 0.02, true); wg.fill(); }
    fg.globalCompositeOperation = 'copy'; fg.imageSmoothingQuality = 'high'; fg.drawImage(small, 0, 0, film.width, film.height); fg.globalCompositeOperation = 'source-over'; fg.fillStyle = '#a8c8ff40'; fg.fillRect(0, 0, film.width, film.height); fg.globalCompositeOperation = 'destination-in'; fg.drawImage(wet, 0, 0);
    g.imageSmoothingQuality = 'high'; g.drawImage(out, 0, 0, w, h); g.drawImage(film, 0, 0, w, h); for (const d of D) { const k = d[2] * Math.min(1, 0.4 + d[3] * 8), l = 1 + Math.min(0.9, d[4] / 260); g.drawImage(bead, d[0] - k * 1.2, d[1] - k * 1.2 * l, k * 2.4, k * 2.4 * l); }
    const P = (a, k) => [px + Math.cos(a) * R * k, py + Math.sin(a) * R * k], bar = (c, m, i, o, a) => { g.strokeStyle = c; g.lineWidth = m; g.beginPath(); g.moveTo(...P(a, i)); g.lineTo(...P(a, o)); g.stroke(); }; g.lineCap = 'round';
    // A line of pushed water runs in front of the blade
    if (r >= 0.08) bar('#dcecff70', 9, 0.2, 0.99, a + Math.sign(a - b) * 0.022); bar('#0c0a1c', 11, 0, 0.62, a); bar('#0c0a1c', 17, 0.19, 1, a); bar('#f1f1ef', 5, 0, 0.6, a); bar('#f1f1ef', 9, 0.2, 0.99, a);
  }); input.addEventListener('change', kick);
}

// Guess which ad had the higher click rate

export function play(snd) { for (const f of [mine, dma, wiper]) f(snd); }
