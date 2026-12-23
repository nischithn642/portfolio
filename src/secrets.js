// Three small surprises: a negative print, a shy spider and a rain of stickers
import { $, $$, reduced } from '../shared/src/ui.js';
export function secrets(snd) {
  const found = new Set(), bar = document.createElement('p'); bar.className = 'toast'; bar.setAttribute('role', 'status'); document.body.append(bar); let hide = 0;
  const say = (k, text) => { found.add(k); bar.textContent = `${text} ${found.size} of 3 secrets found.`; bar.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => bar.classList.remove('on'), 4200); snd.note(660, 0.18); snd.note(880, 0.3); };
  const flip = () => { const on = document.documentElement.classList.toggle('neg'); say('neg', on ? 'You flipped the print. Do it again to flip it back.' : 'Back to normal.'); };
  // Five quick taps on the logo, or typing "glitch"
  let taps = []; $('.me').addEventListener('click', (e) => { taps = [...taps.filter((t) => e.timeStamp - t < 2200), e.timeStamp]; if (taps.length > 1) e.preventDefault(); if (taps.length === 5) { taps = []; flip(); } });
  let typed = ''; addEventListener('keydown', (e) => { if (e.key.length > 1 || e.target.matches('input')) return; typed = (typed + e.key.toLowerCase()).slice(-6); if (typed === 'glitch') { typed = ''; flip(); } });
  const sp = $('.shy'); sp?.addEventListener('click', () => { if (sp.classList.contains('gone')) return; sp.classList.add('gone'); say('spider', 'You scared the spider.'); setTimeout(() => sp.classList.remove('gone'), 9000); });
  const rain = () => { say('rain', 'You caught every tool.'); if (reduced) return; const names = ['education', 'projects', 'leadership', 'design', 'work', 'skills', 'contact'], box = document.createElement('div'); box.className = 'rain'; box.setAttribute('aria-hidden', 'true'); for (let i = 0; i < 26; i++) { const m = new Image(); m.src = `stickers/${names[i % 7]}.webp`; m.alt = ''; m.style.cssText = `left:${Math.random() * 96 - 4}%;width:${110 + Math.random() * 110}px;--r:${Math.random() * 500 - 250}deg;animation-delay:${Math.random() * 1.6}s;animation-duration:${1.7 + Math.random() * 1.3}s`; box.append(m); } document.body.append(box); setTimeout(() => box.remove(), 5200); };
  document.addEventListener('allcaught', rain, { once: true });
  console.log('%cHi. Type "glitch" on the page.', 'font:700 16px sans-serif;color:#ff3d81');
}
