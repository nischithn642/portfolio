// Small synth. Silent until the visitor turns it on
export function createSnd(btn) {
  let ac, on = false;
  btn.addEventListener('click', () => { on = !on; if (on) { ac ||= new AudioContext(); ac.resume(); } btn.textContent = on ? 'Sound on' : 'Sound off'; btn.setAttribute('aria-pressed', on); if (on) note(660, 0.3); });
  const gain = (v, len) => { const g = ac.createGain(); g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0008, ac.currentTime + len); g.connect(ac.destination); return g; };
  const note = (f, len = 0.4, type = 'triangle', v = 0.16) => { if (!on) return; const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(gain(v, len)); o.start(); o.stop(ac.currentTime + len); };
  const rush = (len = 1, v = 0.2, f = 500) => { if (!on) return; const n = ac.sampleRate * len, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), k = ac.createBiquadFilter(); s.buffer = b; k.type = 'lowpass'; k.frequency.value = f; s.connect(k); k.connect(gain(v, len)); s.start(); };
  return { note, rush };
}
