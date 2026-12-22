# ADR-0020: The Skeuo redesign keeps the prototype's look but renders it differently

- **Status:** Accepted
- **Date:** 2026-12-21
- **Related:** NFR-03, NFR-04, ADR-0002, ADR-0008, ADR-0012, supersedes ADR-0019; owner decisions of 2026-12-21 in `CHANGELOG.md`

## Context

The owner chose a new look for the whole site ("Skeuo"): a sky that turns to night down the page, a turning planet, fog and clouds, glass surfaces, jelly "drop" buttons and a liquid particle blob that takes the shape of each feature. The design prototype shows the look and motion, and the owner wants both kept. The current app stays the source of truth for behaviour.

The prototype's technique does not meet our bar. Measured on 2026-12-21 with the CPU throttled 4×, it ran at **5 to 17 fps** (the blob section: 12 fps, p95 frame 339 ms). Two causes:

- The particle blob is shaded pixel by pixel in JavaScript on every frame.
- The planet re-initialises on every update.

It also runs SVG turbulence filters and CSS blur live, and a JS scroll handler for the hero. A spike with the same blob physics drawn in WebGL looked the same and ran at 61 to 93 fps.

The bar set for every animated section, on the production build with the CPU throttled 4×: an average of at least 60 fps, and 95 % of frames under 20 ms.

## Decision

Build the same look and motion with cheaper techniques:

- **WebGL2 blob engine on one frame loop.** The blob keeps the prototype's physics (1900 particles, the same springs and shapes), computed on the CPU in pure, tested modules (`lib/blob/*`). WebGL2 draws it in three passes: splats, blur, then threshold and lighting. One travelling blob moves between `[data-slot]` elements. The engine is lazy-loaded near the first blob, steps down quality tiers on weak devices, and stops drawing once a shape is calm. Every JS animation (blob, planet, drops, edge glow, clouds) shares one loop (`scripts/motion/frame-loop.ts`) that sleeps when nothing moves or the tab is hidden.
- **One planet canvas.** A single WebGL2 canvas per page moves to whichever planet is on screen, so the texture uploads once. Lighting comes from mipmaps, the fade and dimming happen in the shader, and it redraws only when the surface has moved half a device pixel.
- **Pre-rendered fog and clouds.** `tools/decor/render-decor.mjs` rasterises the prototype's SVG turbulence into WebP files at authoring time. At runtime only the current theme's image loads, and the drift is transform-only. Stars are tiled CSS gradients; the grain is a flat overlay.
- **CSS scroll-driven hero.** The planet and title sinking, the words sliding along the arc and the sky parallax use `animation-timeline: scroll()` with no JS. Browsers without it (Firefox) and reduced motion get a static hero.
- **Static fallbacks.** Without JS or WebGL2, in forced colours and under reduced motion, the blob and planet show static images.

## Alternatives considered

| Option                                    | Pros                           | Cons                                                           | Why not                                     |
| ----------------------------------------- | ------------------------------ | -------------------------------------------------------------- | ------------------------------------------- |
| Port the prototype's code as it is        | Exact match, least design work | 5 to 17 fps throttled; live filters; CSP-hostile inline styles | Fails the performance bar                   |
| A 3D or animation library (three.js etc.) | Less custom GL code            | Tens of KB gzip against NFR-03's budget; more than we need     | Load cost; ADR-0019's reasoning still holds |
| Pre-rendered video for blob and planet    | Cheapest at runtime            | Loses the interactive, shape-taking blob; large files          | Loses the behaviour the owner wants         |
| Drop the blob and planet                  | No cost                        | Not the chosen design                                          | Owner wants the look kept                   |

## Consequences

- Measured on the production build with the CPU throttled 4× (one machine with a strong GPU, so treat as upper bounds; `CHANGELOG.md` has the detail):
  - blob engine: 125 fps (the display cap), p95 frame 8.1 ms at 4× and 6×, desktop and mobile viewports;
  - drop buttons: p95 8.1 ms, and no frames requested once every drop settles;
  - planet, fog, clouds and stars: about 127 fps, p95 about 8.2 ms at 4× and 6×;
  - skills orbit: p95 8 to 15 ms;
  - hero: about 126 fps, p95 8.1 ms at 1440 and at 390 (DPR 3).
- Custom WebGL code to maintain (`scripts/motion/blob-*`, `planet-*`, `webgl.ts`), kept small by putting the physics and geometry in tested pure modules.
- The decor images must be re-rendered (and committed) when their art changes.
- Firefox shows a static hero and a still mobile skills ring until it ships `animation-timeline`.
- Small visual deviations from the prototype are recorded in `CHANGELOG.md` (for example a flat grain overlay, a calm blob stopping after 0.5 s).
- ADR-0019's paper city is removed with the old hero; that ADR is superseded.

## Sources

- Measurements and owner decisions: `CHANGELOG.md`, "Decisions (owner, 2026-12-21)" and the T04, T05, T05b, T07 and T09 entries.
- MDN, `animation-timeline` (browser support), accessed 2026-12-21.
