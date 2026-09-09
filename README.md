# Nischith N. — Portfolio

A single-page portfolio built around one idea: **most teams don't lack data, they lack
the layer that turns it into a decision.** The hero runs that sentence as a live GPU
particle field, and the rest of the page is the evidence.

Positioned for founder's-office / operations-design work first, with the hardware and
VLSI background present but deliberately not leading.

## The hero — "the decision layer"

18,000 points (6,000 on mobile) in a single WebGL draw call, cycling through four
formations:

| # | Formation | Reads as |
|---|-----------|----------|
| 0 | scatter   | raw signal, unsorted |
| 1 | grid      | the layer — everything lands in one lattice |
| 2 | bars      | the report |
| 3 | curve     | the outcome |

Every formation is computed in the vertex shader from a single `aId` float attribute —
no CPU per-particle work, no texture ping-pong, no ready-made library. Points carry a
per-particle hash delay so the field visibly *sorts itself* between formations instead
of teleporting. The cursor pushes points aside and tints them with the accent.

Each formation is a **volume, not a plane**: the shader returns `vec3`, pitches and
yaws the whole cloud as one solid, and applies a weak perspective divide clamped well
short of its singularity. Depth reads as weight — near points are larger and brighter,
far points recede — rather than as blur, which keeps the dot itself crisp at every
distance.

## The name, and where it goes

The headline is one word: the name, set to the exact measure of the page. JS measures
the string once at a reference size and solves the font-size linearly (tracking and
padding both scale with it), so the name is edge-to-edge at any viewport; the CSS
`clamp()` is only the no-JS fallback. Every glyph is its own clip, so the name arrives
a letter at a time when the loader lifts.

Scroll then drives everything from one number — `S.hp`, hero-exit progress:

- the nameplate comes apart, each glyph on a deterministic offset and rotation,
- the field tips onto its back and pushes its sort a stage further,
- the small wordmark **arrives in the top bar**, a letter at a time.

The bar is bare while the hero is holding the name — it only takes it once the big one
lets go, so it reads as one movement between two places rather than two effects.

## Features

- **Zero dependencies.** No Three.js, no GSAP, no smooth-scroll library. One `rAF`
  loop, one shared frame-state object, `IntersectionObserver` for everything else.
- **Sticky-stacking work cards** — six projects that stack and release on scroll.
- **Pinned horizontal gallery** — vertical scroll drives horizontal travel; becomes a
  native swipe carousel below 900px.
- **Scroll-lit statement** — the thesis paragraph lights word by word as it enters.
- **Count-up metrics**, line-mask heading reveals, magnetic buttons, 3D card tilt,
  keyboard-navigable lightbox.
- **Mobile parity.** Same particle system at a reduced count with a frame-skip for
  ~30fps ambient rendering, DPR clamped, pin effects swapped for native scrolling.
- **`prefers-reduced-motion`** disables the field, the pin and every transform-based
  reveal — the travelling wordmark still arrives, by opacity rather than motion.
  Print styles included.

## Tech

Hand-written HTML5, CSS3 and vanilla ES2020. Raw WebGL 1 for the particle field.
Google Fonts: **Archivo** (variable width axis, 75–125) and **JetBrains Mono**.

## Design system

| Token | Dark (default) | Light |
|-------|----------------|-------|
| `--paper`  | `#08080A` | `#EFEFEA` |
| `--ink`    | `#F4F5F2` | `#0A0A0B` |
| `--accent` | `#CCFF00` | `#4C6B00` |

Dark is the designed state; light is an opt-in, stored in `localStorage` under
`nn-theme`. The accent is rationed — full lime is reserved for one word per heading.

## Running it locally

Entirely client-side, no build step. It must be served over HTTP (the WebGL context
and module ordering do not survive `file://`):

```bash
python -m http.server 5173
```

Then open <http://localhost:5173>. VS Code Live Server works too.

## Layout

```
index.html      markup, 8 numbered sections
style.css       tokens, components, responsive, motion preferences
script.js       13 numbered modules behind one rAF loop
assets/work/    gallery imagery (webp)
Projects/       hardware project reports (PDF)
design portfolio/  source decks referenced from the Decks list
```
