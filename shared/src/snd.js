// Small synth. Silent until the visitor turns it on
export function createSnd(btn) {
  let ac, out, on = false; const phone = matchMedia('(pointer:coarse)').matches;
  const wake = () => { if (on && ac && ac.state !== 'running') ac.resume().catch(() => {}); };
  for (const t of ['pointerup', 'touchend', 'click']) document.addEventListener(t, wake, { passive: true, capture: true }); document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : wake(); });
  // Everything runs through one volume control and a limiter, louder on phones
  function start() { if (ac) return; const s = navigator.audioSession; if (s) try { s.type = 'playback'; } catch {} ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = phone ? 2.2 : 1; const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination); }
  btn.addEventListener('click', () => { on = !on; if (on) { start(); ac.resume().then(() => note(660, 0.4)).catch(() => {}); } btn.textContent = on ? 'Sound on' : 'Sound off'; btn.setAttribute('aria-pressed', on); });
  const gain = (v, len) => { const g = ac.createGain(); g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0008, ac.currentTime + len); g.connect(out); return g; };
  const note = (f, len = 0.4, type = 'triangle', v = 0.16) => { if (!on) return; const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(gain(v, len)); o.start(); o.stop(ac.currentTime + len); };
  const rush = (len = 1, v = 0.2, f = 500) => { if (!on) return; const n = ac.sampleRate * len, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), k = ac.createBiquadFilter(); s.buffer = b; k.type = 'lowpass'; k.frequency.value = phone ? Math.max(f, 1400) : f; s.connect(k); k.connect(gain(v, len)); s.start(); };
  return { note, rush };
}
