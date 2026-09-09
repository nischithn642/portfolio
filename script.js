/* ═══════════════════════════════════════════════════════════
   NISCHITH N — PORTFOLIO
   Zero dependencies. Raw WebGL field + custom scroll engine.
   ═══════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp  = (a, b, t) => a + (b - a) * t;

  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE    = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isSmall = () => innerWidth <= 640;

  /* Shared frame state ─────────────────────────────────────── */
  const S = {
    y: scrollY, prevY: scrollY, vel: 0,
    vw: innerWidth, vh: innerHeight,
    ptr: { x: innerWidth / 2, y: innerHeight / 2 },
    ptrSmooth: { x: innerWidth / 2, y: innerHeight / 2 },
    ptrOn: 0, t: 0,
    hp: 0            // hero-exit progress, 0 → 1, smoothed
  };

  const tasks = [];
  const onFrame = fn => tasks.push(fn);

  addEventListener('scroll', () => { S.y = scrollY; }, { passive: true });
  addEventListener('resize', () => { S.vw = innerWidth; S.vh = innerHeight; }, { passive: true });
  if (FINE) {
    addEventListener('pointermove', e => {
      S.ptr.x = e.clientX; S.ptr.y = e.clientY; S.ptrOn = 1;
    }, { passive: true });
    addEventListener('pointerleave', () => { S.ptrOn = 0; }, { passive: true });
  }

  /* ══════════════════════════════════════════════════════════
     1 · THE DECISION LAYER — GPU particle field
     18k points cycle: scatter → grid → bars → growth curve.
     Raw signal sorting itself into a report. One draw call.
     ═════════════════════════════════════════════════════════ */
  const VERT = `
attribute float aId;

uniform vec2  uRes;
uniform float uTime;
uniform float uCount;
uniform float uMorph;
uniform vec2  uPtr;
uniform float uPtrOn;
uniform float uFade;
uniform float uDpr;
uniform vec2  uRot;

varying float vShade;
varying float vAcc;

vec3 hash31(float p){
  vec3 p3 = fract(vec3(p) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xxy + p3.yzz) * p3.zyx);
}
float A(){ return uRes.x / uRes.y; }

/* 0 — raw signal, unsorted: a volume, not a plane */
vec3 fScatter(float id, vec3 h){
  vec2 p = (h.xy * 2.0 - 1.0) * vec2(A() * 1.06, 1.06);
  float t = uTime * 0.16;
  p += 0.10 * vec2(sin(t + h.z * 41.0), cos(t * 0.87 + h.x * 33.0));
  return vec3(p, (h.z - 0.5) * 1.9 + 0.12 * sin(t * 1.4 + h.y * 27.0));
}
/* 1 — the layer: everything lands in one lattice, and the sheet breathes */
vec3 fGrid(float id, vec3 h){
  float cols = floor(sqrt(uCount * A()));
  float rows = ceil(uCount / cols);
  float ix = mod(id, cols), iy = floor(id / cols);
  vec2 p = vec2((ix / max(cols - 1.0, 1.0) - 0.5) * 1.88 * A(),
                (iy / max(rows - 1.0, 1.0) - 0.5) * 1.34);
  p.y += 0.032 * sin(p.x * 2.1 + uTime * 0.55);
  float z = 0.30 * sin(p.x * 1.55 - uTime * 0.38)
          + 0.17 * sin(p.y * 2.60 + uTime * 0.29);
  return vec3(p, z);
}
/* 2 — the report: live bars, with sides you can see */
vec3 fBars(float id, vec3 h){
  float nb = 18.0;
  float per = uCount / nb;
  float b = floor(id / per);
  float u = fract(id / per);
  float hh = 0.20 + 0.88 * pow(hash31(b * 7.31 + 3.0).x, 1.3);
  hh *= 0.74 + 0.26 * sin(uTime * 0.6 + b * 0.75);
  float w = (1.82 * A() / nb) * 0.36;
  float x = ((b + 0.5) / nb - 0.5) * 1.82 * A();
  return vec3(x + (h.x - 0.5) * w * 2.0, -0.80 + u * hh * 1.42,
              (h.y - 0.5) * w * 3.4);
}
/* 3 — the outcome: a curve that trends up, banked like a ribbon */
vec3 fCurve(float id, vec3 h){
  float u = id / uCount;
  float x = (u - 0.5) * 1.88 * A();
  float y = 0.26 * sin(u * 6.2 + uTime * 0.45)
          + 0.13 * sin(u * 14.1 - uTime * 0.75)
          + (u - 0.5) * 0.78;
  float fill = step(0.55, h.z);
  y = mix(y, mix(-0.82, y, h.y * h.y), fill);
  return vec3(x, y - 0.04, (h.x - 0.5) * 0.36 + 0.10 * sin(u * 9.0));
}

vec3 shape(float k, float id, vec3 h){
  if (k < 0.5) return fScatter(id, h);
  if (k < 1.5) return fGrid(id, h);
  if (k < 2.5) return fBars(id, h);
  return fCurve(id, h);
}

/* pitch, then yaw — the whole formation turns as one solid */
vec3 orient(vec3 p, vec2 r){
  float cx = cos(r.y), sx = sin(r.y);
  p.yz = vec2(p.y * cx - p.z * sx, p.y * sx + p.z * cx);
  float cy = cos(r.x), sy = sin(r.x);
  p.xz = vec2(p.x * cy + p.z * sy, -p.x * sy + p.z * cy);
  return p;
}

void main(){
  vec3 h = hash31(aId * 0.61803 + 11.7);

  float k0 = floor(uMorph);
  float f  = fract(uMorph);

  // per-point delay — the field sorts itself instead of teleporting
  float d = h.z * 0.55;
  float e = clamp((f - d) / 0.45, 0.0, 1.0);
  e = e * e * (3.0 - 2.0 * e);

  vec3 p = mix(shape(mod(k0, 4.0), aId, h),
               shape(mod(k0 + 1.0, 4.0), aId, h), e);

  // release back into noise once the hero is behind you
  p = mix(fScatter(aId, h) * 1.3, p, uFade);

  p = orient(p, uRot);

  // weak perspective — enough to read as a solid, never enough to diverge
  float z = clamp(p.z, -2.4, 2.4);
  float persp = 1.0 / (1.0 - z * 0.13);
  vec2 pp = p.xy * persp;

  vec2 dv = pp - uPtr;
  float dl = length(dv);
  float push = uPtrOn * exp(-dl * dl * 5.5);
  pp += normalize(dv + 1e-5) * push * 0.24;

  gl_Position = vec4(pp.x / A(), pp.y, 0.0, 1.0);

  // depth reads as weight, not blur: near points carry, far points recede
  float dep = clamp(p.z / 1.6, -1.0, 1.0) * 0.5 + 0.5;

  float s = (0.85 + h.x * 1.55) * uDpr;
  gl_PointSize = s * persp * (1.0 + push * 3.4) * mix(0.5, 1.0, uFade);

  vShade = (0.26 + 0.74 * h.y) * mix(0.44, 1.42, dep);
  vAcc   = clamp(push * 2.4 + smoothstep(0.30, 1.0, e) * 0.30, 0.0, 1.0);
}`;

  const FRAG = `
precision mediump float;
uniform vec3  uInk;
uniform vec3  uAcc;
uniform float uAlpha;
varying float vShade;
varying float vAcc;

void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c);
  float a = smoothstep(0.25, 0.015, d);
  if (a <= 0.002) discard;
  float al = a * vShade * uAlpha;
  gl_FragColor = vec4(mix(uInk, uAcc, vAcc) * al, al);
}`;

  function initField() {
    const cv = $('#field');
    if (!cv || REDUCED) return null;

    let gl;
    try {
      gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false,
        stencil: false, powerPreference: 'high-performance' });
    } catch (e) { return null; }
    if (!gl) return null;

    const mobile = innerWidth < 820;
    const N = mobile ? 6000 : 18000;

    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn(gl.getShaderInfoLog(s)); return null;
      }
      return s;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);

    const ids = new Float32Array(N);
    for (let i = 0; i < N; i++) ids[i] = i;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, ids, gl.STATIC_DRAW);
    const aId = gl.getAttribLocation(prog, 'aId');
    gl.enableVertexAttribArray(aId);
    gl.vertexAttribPointer(aId, 1, gl.FLOAT, false, 0, 0);

    const U = n => gl.getUniformLocation(prog, n);
    const u = {
      res: U('uRes'), time: U('uTime'), count: U('uCount'), morph: U('uMorph'),
      ptr: U('uPtr'), ptrOn: U('uPtrOn'), fade: U('uFade'), dpr: U('uDpr'),
      rot: U('uRot'),
      ink: U('uInk'), acc: U('uAcc'), alpha: U('uAlpha')
    };
    gl.uniform1f(u.count, N);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    let dpr = 1, W = 0, H = 0;
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
      W = Math.round(innerWidth * dpr); H = Math.round(innerHeight * dpr);
      cv.width = W; cv.height = H;
      gl.viewport(0, 0, W, H);
    }
    resize();
    addEventListener('resize', resize, { passive: true });

    // palette from CSS custom properties
    let ink = [1, 1, 1], acc = [0.8, 1, 0.24];
    const rgb = name => {
      const v = getComputedStyle(document.documentElement)
        .getPropertyValue(name).split(',').map(Number);
      return (v.length === 3 && v.every(n => !isNaN(n))) ? v.map(n => n / 255) : null;
    };
    function readInk() {
      ink = rgb('--field-ink') || ink;
      acc = rgb('--field-acc') || acc;
    }
    readInk();

    // formation timeline
    const HOLD = 2400, MOVE = 1900, CYCLE = HOLD + MOVE;
    const t0 = performance.now();

    const hero = $('#hero');
    let alpha = 0, alphaTarget = 1, fade = 1;
    let visible = true;
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; });

    const zoneAlpha = { hero: 1, quiet: 0.34, dense: 0.72 };
    const zoneObs = new IntersectionObserver(es => {
      es.forEach(en => {
        if (en.isIntersecting) alphaTarget = zoneAlpha[en.target.dataset.field] ?? 0.34;
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    $$('[data-field]').forEach(z => zoneObs.observe(z));

    let frame = 0, rotY = 0, rotX = 0;
    function render(t) {
      if (!visible) return;
      if (mobile && (++frame & 1)) return;

      const el = t - t0;
      const within = el % CYCLE;
      const morph = Math.floor(el / CYCLE) + (within < HOLD ? 0 : (within - HOLD) / MOVE);

      // hold formation while the hero is on screen, dissolve past it
      const hb = hero ? hero.getBoundingClientRect().bottom : innerHeight;
      fade = lerp(fade, clamp(hb / (innerHeight * 0.8), 0, 1), 0.05);
      alpha = lerp(alpha, alphaTarget, 0.04);

      /* Scroll is the camera. Leaving the hero tips the formation onto its
         back and pushes the sort a stage further — the data resolves as you
         move, then releases into noise behind you. */
      const hp = S.hp;
      rotY = lerp(rotY, 0.16 * Math.sin(t * 0.00017)
                      + (S.ptrSmooth.x / innerWidth  - 0.5) * 0.30 * S.ptrOn
                      + hp * 0.36, 0.06);
      rotX = lerp(rotX, -(S.ptrSmooth.y / innerHeight - 0.5) * 0.15 * S.ptrOn
                      + hp * 0.44, 0.06);

      const aspect = W / H;
      gl.uniform2f(u.res, W, H);
      gl.uniform1f(u.time, t * 0.001);
      gl.uniform1f(u.morph, morph + hp * 1.2);
      gl.uniform2f(u.rot, rotY, rotX);
      gl.uniform2f(u.ptr,
        (S.ptrSmooth.x / innerWidth * 2 - 1) * aspect,
        -(S.ptrSmooth.y / innerHeight * 2 - 1));
      gl.uniform1f(u.ptrOn, S.ptrOn);
      gl.uniform1f(u.fade, fade);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform3f(u.ink, ink[0], ink[1], ink[2]);
      gl.uniform3f(u.acc, acc[0], acc[1], acc[2]);
      gl.uniform1f(u.alpha, alpha);

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, N);
    }

    cv.classList.add('is-ready');
    render.readInk = readInk;
    return render;
  }

  const fieldRender = initField();

  /* ══════════════════════════════════════════════════════════
     2 · THEME
     ═════════════════════════════════════════════════════════ */
  (() => {
    const root = document.documentElement;
    const btn = $('#theme');
    // Dark is the designed state; light is an opt-in, not a system default.
    root.dataset.theme = localStorage.getItem('nn-theme') || 'dark';

    btn?.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('nn-theme', root.dataset.theme); } catch (e) {}
      // let CSS custom props settle, then re-read ink for the shader
      requestAnimationFrame(() => setTimeout(() => fieldRender?.readInk?.(), 40));
    });
  })();

  /* ══════════════════════════════════════════════════════════
     3 · PRELOADER
     ═════════════════════════════════════════════════════════ */
  (() => {
    const el = $('#loader'), num = $('#loader-num'), fill = $('#loader-fill');
    if (!el) return;
    document.documentElement.classList.add('is-locked');

    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      clearTimeout(safety);
      el.classList.add('is-done');
      document.documentElement.classList.remove('is-locked');
      document.body.classList.add('is-live');
      dispatchEvent(new CustomEvent('nn:live'));
      setTimeout(() => el.remove(), 1100);
    };
    // rAF is frozen in a background tab: never let the lock outlive the loader
    const safety = setTimeout(done, 2600);

    if (REDUCED) { done(); return; }

    const start = performance.now();
    const DUR = 950;
    (function tick(t) {
      const p = clamp((t - start) / DUR, 0, 1);
      const eased = 1 - Math.pow(1 - p, 2.2);
      const v = Math.round(eased * 100);
      if (num) num.textContent = String(v).padStart(2, '0');
      if (fill) fill.style.width = eased * 100 + '%';
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(done, 130);
    })(start);
  })();

  /* ══════════════════════════════════════════════════════════
     4 · REVEALS — fade, line-clip, word-lit
     ═════════════════════════════════════════════════════════ */
  (() => {
    // stagger siblings inside a shared parent
    const groups = new Map();
    $$('[data-reveal]').forEach(el => {
      const p = el.parentElement;
      if (!groups.has(p)) groups.set(p, 0);
      const i = groups.get(p);
      if (i) el.style.setProperty('--d', (i * 0.06).toFixed(2) + 's');
      groups.set(p, i + 1);
    });

    $$('[data-lines]').forEach(el => {
      $$('.ln', el).forEach((ln, i) => ln.querySelector('span')?.style.setProperty('--i', i));
    });

    /* Nothing reveals behind the loader: the observer banks its hits and
       plays them the moment the curtain lifts. Anything already on screen
       at that point comes in too — the -12% margin is for arrivals from
       below, and it was quietly stranding the hero buttons on short
       laptops, where they sat inside the viewport but under the margin. */
    let live = document.body.classList.contains('is-live');
    const pending = [];

    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        obs.unobserve(en.target);
        if (live) en.target.classList.add('is-in');
        else pending.push(en.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

    $$('[data-reveal], [data-lines]').forEach(el => io.observe(el));

    const go = () => {
      live = true;
      $$('[data-reveal]:not(.is-in), [data-lines]:not(.is-in)').forEach(el => {
        if (el.getBoundingClientRect().top < innerHeight) {
          io.unobserve(el);
          pending.push(el);
        }
      });
      pending.forEach(el => el.classList.add('is-in'));
      pending.length = 0;
    };
    if (live) go();
    else {
      addEventListener('nn:live', go, { once: true });
      setTimeout(go, 3200);   // never depend on the loader existing
    }
  })();

  /* Word-by-word statement ─────────────────────────────────── */
  (() => {
    const el = $('[data-words]');
    if (!el) return;
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'w'; s.textContent = w;
      el.append(s, document.createTextNode(' '));
    });
    const spans = $$('.w', el);
    if (REDUCED) { spans.forEach(s => s.classList.add('is-lit')); return; }

    onFrame(() => {
      const r = el.getBoundingClientRect();
      const p = clamp((S.vh * 0.86 - r.top) / (r.height + S.vh * 0.3), 0, 1);
      const n = Math.round(p * spans.length * 1.25);
      spans.forEach((s, i) => s.classList.toggle('is-lit', i < n));
    });
  })();

  /* Nameplate — solve the size, split the glyphs, take it apart ─
     One name, set to the exact measure of the page. Every glyph is
     its own clip: they arrive one at a time when the loader lifts,
     and scroll pulls them back apart into the field. */
  (() => {
    const h1 = $('#nameplate');
    const nm = h1 && $('.nm', h1);
    if (!nm) return;

    const PAD = 0.07;   // matches .nm__c padding-inline
    const REF = 200;

    const raw = nm.textContent.trim();
    nm.textContent = '';
    const glyphs = [];
    for (const ch of raw) {
      if (ch === ' ') {
        const sp = document.createElement('span');
        sp.className = 'nm__sp';
        nm.append(sp);
        continue;
      }
      const c = document.createElement('span');
      c.className = ch === '.' ? 'nm__c is-acc' : 'nm__c';
      const b = document.createElement('b');
      b.textContent = ch;
      b.style.setProperty('--i', glyphs.length);
      c.append(b); nm.append(c); glyphs.push(c);
    }

    /* fit: measure the string once at a reference size, then solve.
       Tracking and padding both scale with font-size, so it is linear. */
    const range = document.createRange();
    function fit() {
      nm.style.fontSize = REF + 'px';
      range.selectNodeContents(nm);
      const w = range.getBoundingClientRect().width - PAD * 2 * REF;
      const avail = h1.clientWidth;
      nm.style.fontSize = (w > 1 && avail > 1)
        ? Math.min(REF * avail / w, innerHeight * 0.36).toFixed(2) + 'px'
        : '';
    }
    fit();
    document.fonts && document.fonts.ready.then(fit);
    let queued = false;
    addEventListener('resize', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; fit(); });
    }, { passive: true });

    // the name lands when the curtain lifts, not behind it
    const reveal = () => h1.classList.add('is-in');
    if (document.body.classList.contains('is-live')) reveal();
    else {
      addEventListener('nn:live', reveal, { once: true });
      setTimeout(reveal, 3200);
    }

    if (REDUCED) return;

    // deterministic per-glyph exit — the name comes apart into the field
    const seed = glyphs.map((_, i) => {
      const r = k => Math.abs(Math.sin((i + 1) * k) * 43758.5453) % 1;
      return { dy: 34 + r(12.9898) * 205, rz: (r(78.233) - 0.5) * 14 };
    });
    const cue = $('.hero__scroll');
    let last = -1;
    onFrame(() => {
      const p = S.hp;
      if (Math.abs(p - last) < 0.0015) return;
      last = p;
      const e = p * p;
      for (let i = 0; i < glyphs.length; i++) {
        const q = seed[i];
        glyphs[i].style.transform =
          `translate3d(0,${(-e * q.dy).toFixed(1)}px,0) rotate(${(e * q.rz).toFixed(2)}deg)`;
        glyphs[i].style.opacity = Math.max(0, 1 - e * 1.3).toFixed(3);
      }
      if (cue) cue.style.opacity = Math.max(0, 1 - p * 5).toFixed(3);
    });
  })();

  /* ══════════════════════════════════════════════════════════
     5 · COUNTERS
     ═════════════════════════════════════════════════════════ */
  (() => {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        obs.unobserve(el);
        const target = parseFloat(el.dataset.count);
        const dec = parseInt(el.dataset.dec || '0', 10);
        const suffix = el.dataset.suffix || '';
        if (REDUCED) { el.textContent = target.toFixed(dec) + suffix; return; }
        const t0 = performance.now(), DUR = 1500;
        (function step(t) {
          const p = clamp((t - t0) / DUR, 0, 1);
          const e = 1 - Math.pow(1 - p, 3);
          el.textContent = (target * e).toFixed(dec) + (p === 1 ? suffix : '');
          if (p < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.5 });
    $$('[data-count]').forEach(el => io.observe(el));
  })();

  /* ══════════════════════════════════════════════════════════
     6 · NAV — stick, auto-hide, active section, mobile menu
     ═════════════════════════════════════════════════════════ */
  (() => {
    const nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
    let lastY = S.y;

    $$('.nav__link').forEach(a => {
      const s = a.querySelector('span');
      if (s) a.dataset.t = s.textContent;
    });

    /* The name travels. It is not in the bar while the hero is holding
       it; as the big nameplate breaks up on scroll, the small one
       arrives here a letter at a time. Same hero-exit progress drives
       both, so it reads as one movement rather than two effects. */
    const mark = $('[data-navname]');
    if (mark) {
      const raw = mark.textContent.trim();
      mark.textContent = '';
      let n = 0;
      for (const ch of raw) {
        const box = document.createElement('i');
        if (ch === ' ') { box.className = 'sp'; mark.append(box); continue; }
        const b = document.createElement('b');
        b.textContent = ch;
        b.style.setProperty('--i', n++);
        box.append(b);
        mark.append(box);
      }
      let named = false;
      onFrame(() => {
        // hysteresis, so parking the scroll on the threshold cannot flicker
        const on = S.hp > (named ? 0.34 : 0.52);
        if (on === named) return;
        named = on;
        nav.classList.toggle('is-named', on);
      });
    }

    onFrame(() => {
      const y = S.y;
      nav.classList.toggle('is-stuck', y > 40);
      const open = menu?.classList.contains('is-open');
      nav.classList.toggle('is-hidden', !open && y > 320 && y > lastY + 4);
      lastY = y;
    });

    // active link
    const links = new Map($$('.nav__link').map(a => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        const a = links.get(en.target.id);
        if (a && en.isIntersecting) {
          links.forEach(l => l.classList.remove('is-active'));
          a.classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });

    // mobile menu
    const setMenu = open => {
      menu.classList.toggle('is-open', open);
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-hidden', String(!open));
      document.documentElement.classList.toggle('is-locked', open);
    };
    burger?.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu?.classList.contains('is-open')) setMenu(false);
    });
  })();

  /* ══════════════════════════════════════════════════════════
     7 · CURSOR + MAGNETIC
     ═════════════════════════════════════════════════════════ */
  (() => {
    if (!FINE || REDUCED) return;
    const cur = $('#cursor'), label = $('#cursor-label');
    let cx = S.ptr.x, cy = S.ptr.y;

    addEventListener('pointermove', () => cur.classList.add('is-on'), { once: true, passive: true });

    const mags = $$('[data-magnetic]');
    mags.forEach(el => {
      el.addEventListener('pointerenter', () => cur.classList.add('is-mag'));
      el.addEventListener('pointerleave', () => {
        cur.classList.remove('is-mag');
        el.style.transform = '';
      });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.32;
        el.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
      });
    });

    $$('[data-view]').forEach(el => {
      el.addEventListener('pointerenter', () => { cur.classList.add('is-view'); label.textContent = 'View'; });
      el.addEventListener('pointerleave', () => cur.classList.remove('is-view'));
    });

    onFrame(() => {
      cx = lerp(cx, S.ptr.x, 0.19);
      cy = lerp(cy, S.ptr.y, 0.19);
      cur.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
    });
  })();

  /* ══════════════════════════════════════════════════════════
     8 · MARQUEE — velocity reactive
     ═════════════════════════════════════════════════════════ */
  (() => {
    const track = $('#marquee-track');
    if (!track || REDUCED) return;
    track.innerHTML += track.innerHTML;      // seamless loop
    let x = 0, half = track.scrollWidth / 2;
    addEventListener('resize', () => { half = track.scrollWidth / 2; }, { passive: true });

    onFrame(() => {
      x -= 0.55 + Math.min(Math.abs(S.vel) * 0.06, 5);
      if (-x >= half) x += half;
      track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    });
  })();

  /* ══════════════════════════════════════════════════════════
     9 · GALLERY — vertical scroll drives horizontal travel
     ═════════════════════════════════════════════════════════ */
  (() => {
    const pin = $('#gal-pin'), vp = $('#gal-viewport'), track = $('#gal-track'), bar = $('#gal-bar');
    if (!pin || !track) return;

    let maxX = 0, active = false;

    function measure() {
      active = !isSmall() && !REDUCED;
      if (!active) { pin.style.height = ''; track.style.transform = ''; return; }
      maxX = Math.max(0, track.scrollWidth - vp.clientWidth + 32);
      // 1px of scroll buys ~1.6px of travel: long enough to read, short enough to leave
      pin.style.height = (innerHeight + maxX * 0.62) + 'px';
    }
    measure();
    addEventListener('resize', measure, { passive: true });
    addEventListener('load', measure);

    let cx = 0;
    onFrame(() => {
      if (!active) return;
      const r = pin.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - S.vh), 0, 1);
      cx = lerp(cx, -p * maxX, 0.12);
      track.style.transform = `translate3d(${cx.toFixed(2)}px,0,0)`;
      if (bar) bar.style.width = (p * 100).toFixed(2) + '%';
    });
  })();

  /* ══════════════════════════════════════════════════════════
     10 · CARD TILT (3D)
     ═════════════════════════════════════════════════════════ */
  (() => {
    if (!FINE || REDUCED) return;
    $$('[data-tilt]').forEach(card => {
      let raf = 0;
      card.addEventListener('pointermove', e => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          card.style.transform =
            `perspective(1100px) rotateX(${(-py * 2.6).toFixed(2)}deg) rotateY(${(px * 3.2).toFixed(2)}deg) translateZ(0)`;
        });
      });
      card.addEventListener('pointerleave', () => {
        card.style.transition = 'transform .7s cubic-bezier(.16,1,.3,1)';
        card.style.transform = '';
        setTimeout(() => { card.style.transition = ''; }, 720);
      });
      card.addEventListener('pointerenter', () => { card.style.transition = ''; });
    });
  })();

  /* ══════════════════════════════════════════════════════════
     11 · LIGHTBOX
     ═════════════════════════════════════════════════════════ */
  (() => {
    const tiles = $$('[data-view]');
    if (!tiles.length) return;

    const box = document.createElement('div');
    box.className = 'lb';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML =
      '<button class="lb__x" aria-label="Close">&times;</button>' +
      '<button class="lb__nav lb__prev" aria-label="Previous">&#8592;</button>' +
      '<figure class="lb__fig"><img alt="" /><figcaption class="mono"></figcaption></figure>' +
      '<button class="lb__nav lb__next" aria-label="Next">&#8594;</button>';
    document.body.appendChild(box);

    const img = $('img', box), cap = $('figcaption', box);
    let i = 0, open = false;

    const show = n => {
      i = (n + tiles.length) % tiles.length;
      const src = $('img', tiles[i]);
      img.src = src.src; img.alt = src.alt;
      cap.textContent = $('figcaption b', tiles[i])?.textContent || '';
    };
    const setOpen = v => {
      open = v;
      box.classList.toggle('is-open', v);
      box.setAttribute('aria-hidden', String(!v));
      document.documentElement.classList.toggle('is-locked', v);
    };

    tiles.forEach((t, n) => {
      t.style.cursor = 'pointer';
      t.addEventListener('click', () => { show(n); setOpen(true); });
    });
    $('.lb__x', box).addEventListener('click', () => setOpen(false));
    $('.lb__prev', box).addEventListener('click', e => { e.stopPropagation(); show(i - 1); });
    $('.lb__next', box).addEventListener('click', e => { e.stopPropagation(); show(i + 1); });
    box.addEventListener('click', e => { if (e.target === box || e.target.tagName === 'FIGURE') setOpen(false); });
    addEventListener('keydown', e => {
      if (!open) return;
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'ArrowRight') show(i + 1);
      if (e.key === 'ArrowLeft') show(i - 1);
    });
  })();

  /* ══════════════════════════════════════════════════════════
     12 · CLOCK + YEAR
     ═════════════════════════════════════════════════════════ */
  (() => {
    const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
    const clock = $('#clock'); if (!clock) return;
    const tick = () => {
      clock.textContent = new Date().toLocaleTimeString('en-GB', {
        timeZone: 'Asia/Kolkata', hour12: false
      }) + ' IST';
    };
    tick(); setInterval(tick, 1000);
  })();

  /* ══════════════════════════════════════════════════════════
     13 · MASTER LOOP
     ═════════════════════════════════════════════════════════ */
  (function loop(t) {
    requestAnimationFrame(loop);
    S.t = t;
    S.vel = S.y - S.prevY;
    S.prevY = S.y;
    S.ptrSmooth.x = lerp(S.ptrSmooth.x, S.ptr.x, 0.08);
    S.ptrSmooth.y = lerp(S.ptrSmooth.y, S.ptr.y, 0.08);
    /* Hero-exit progress. Guard the divide: if the viewport reports zero
       height for even one frame — a hidden tab, a zero-size embed, a phone
       mid-rotation — this is 0/0, and NaN is contagious. It would stay NaN
       for the life of the page and freeze the nameplate, the field camera
       and the wordmark with it. Recover instead of latching. */
    const hpTarget = S.vh > 0 ? clamp(S.y / (S.vh * 0.9), 0, 1) : 0;
    S.hp = Number.isFinite(S.hp) ? lerp(S.hp, hpTarget, 0.14) : hpTarget;
    for (let i = 0; i < tasks.length; i++) tasks[i](t);
    fieldRender?.(t);
  })(performance.now());

})();
