import { $, $$, reduced, ui } from '../shared/src/ui.js';
import { createSnd } from '../shared/src/snd.js';
import { rings } from './ring.js';
import { secrets } from './secrets.js';
import { play, shoot } from './play.js';
import { webs } from './web.js';
import { press } from './press.js';
import { journey } from './journey.js';

ui(); const spin = rings(), trip = journey(spin);
const home = $('.dive'), pad = $('.pad'), snd = createSnd($('#snd')), small = innerWidth < 768, web = () => { snd.rush(0.25, 0.25, 2600); snd.note(900, 0.08, 'sine', 0.05); };
play(snd); secrets(snd);
const net = webs(web);

// Opening
const art = press($('#gl'), () => { const r = home.getBoundingClientRect(), p = pad.getBoundingClientRect(); return { w: r.width, h: r.height, x: p.left - r.left + p.width / 2, y: p.top - r.top + p.height * 0.5, s: Math.max(p.width, p.height) * (small ? 0.62 : 0.56), edge: small ? -9999 : p.left - r.left - 30 }; }, reduced); if (!art) home.classList.add('flat'); else trip.onZoom?.((p) => art.zoom(p));
const fire = (x, y) => { const r = home.getBoundingClientRect(); shoot(x + scrollX, y + scrollY, r.left + r.width * (0.3 + Math.random() * 0.5)); art?.hit(x - r.left, y - r.top); if (scrollY < 4) net.shake(x, y, [...$$('.pad a'), $('.home h1')]); web(); };
home.addEventListener('pointermove', (e) => { const r = home.getBoundingClientRect(); art?.look((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); });
home.addEventListener('click', (e) => {
  const a = e.target.closest('.pad a'); if (a) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); const r = a.getBoundingClientRect(); fire(e.detail ? e.clientX : r.left + r.width / 2, e.detail ? e.clientY : r.top + r.height / 2); a.classList.add('hit'); setTimeout(() => { a.classList.remove('hit'); if (a.hash === '#resume') $('#res').click(); else trip.go(a.hash.slice(1)); }, reduced ? 0 : 330); return; }
  if (!e.target.closest('a,button')) fire(e.clientX, e.clientY);
});
$('#web').addEventListener('click', () => { const r = home.getBoundingClientRect(); fire(r.left + r.width * (0.1 + Math.random() * 0.8), r.top + r.height * (0.12 + Math.random() * 0.7)); });
// Get the design pictures ready early so scrolling to them is smooth
setTimeout(async () => { for (const i of $$('.reel img, .slap img, .pair img, .logo, .screen img, .sites img, .hand')) { i.loading = 'eager'; try { await i.decode(); } catch {} }
  // Then hand the big ones to the graphics chip one by one, unseen
  const box = document.createElement('div'); box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:fixed;inset:0;z-index:40;opacity:.004;pointer-events:none;overflow:hidden'; document.body.append(box);
  for (const i of $$('.screen img, .sites img, .pics img, .logo, .shot2, .duet img')) { const c = i.cloneNode(); c.className = ''; c.alt = ''; c.style.cssText = `position:absolute;left:0;top:0;width:${i.offsetWidth || 300}px;height:auto`; box.replaceChildren(c); await new Promise((r) => setTimeout(r, 60)); }
  box.replaceChildren(); box.hidden = true; }, 2500);
// The first ring picture, large web and hand each cost the graphics card a pause. Draw them once, unseen, during the opening.
setTimeout(() => { document.documentElement.classList.add('late'); const w = document.createElement('div'); w.setAttribute('aria-hidden', 'true'); w.inert = true; w.style.cssText = 'position:fixed;inset:0;z-index:40;opacity:.004;pointer-events:none;overflow:hidden'; const r = $('.reel'), web = $('#contact .web.big'); if (r) { const box = document.createElement('div'); box.className = 'ringed'; box.style.cssText = '--ih:56px;--rh:300px;height:100%'; const ul = r.cloneNode(false); r.querySelectorAll('li').forEach((li, i) => { if (i < 5) { const c = li.cloneNode(true); c.style.transform = `translate(-50%,-50%) translateX(${(i - 2) * 50}px) rotateY(${(i - 2) * 0.5}rad)`; c.style.opacity = 0.6 + i * 0.1; c.querySelectorAll('img').forEach((m) => { m.loading = 'eager'; }); ul.append(c); } }); box.append(ul); w.append(box); } if (web) { const c = web.cloneNode(true); c.style.cssText = 'left:50%;top:50%'; w.append(c); } $$('.arena svg').forEach((g) => { const c = g.cloneNode(true); c.style.cssText = 'position:absolute;left:40%;top:30%'; w.append(c); }); const papers = document.createElement('div'); papers.className = 'on'; papers.style.cssText = 'position:absolute;left:0;top:0;width:1200px;transform:scale(.3);transform-origin:0 0'; $$('.sheet, .die, .hash, .e3 .tracks, #projects .ghost').forEach((x) => papers.append(x.cloneNode(true))); w.append(papers); for (const n of new Set($$('.bg>i').map((i) => getComputedStyle(i).backgroundImage))) { const i = document.createElement('i'); i.style.cssText = 'position:absolute;inset:0'; i.style.background = `${n} 0 0/${small ? '1040px 650px' : '1600px 1000px'} no-repeat`; w.append(i); } document.body.append(w); setTimeout(() => w.remove(), 900); }, 900);

// The opening ends by itself. A click, key or scroll ends it early
const opening = $('.intro'); if (opening) { const end = () => { document.documentElement.classList.remove('intro-on'); opening.remove(); off.abort(); }, off = new AbortController(); for (const t of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(t, end, { signal: off.signal, passive: true }); opening.addEventListener('animationend', (e) => { if (e.animationName === 'tearb') end(); }); setTimeout(end, 4200); if (!document.documentElement.classList.contains('intro-on')) end(); }
