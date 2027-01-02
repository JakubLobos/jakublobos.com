# Design system

The site's look ("Skeuo", redesigned 2026-12): a sky that turns to night as the page scrolls, glass surfaces, liquid "drop" buttons and a particle blob that takes the shape of whatever is next to it. This file is a reference for agents: what exists, where it lives and the rules for using it. The code is the source of truth; paths are relative to `apps/web/src/`. Why it is built this way: [ADR-0020](decisions/0020-skeuo-redesign-rendering.md).

Reference screenshots of the built site are in [`design/screenshots/`](design/screenshots/): every home section, `/privacy` and the 404, at 1440 × 900 (`d-`) and 390 × 844 (`m-`), in light and dark, with reduced motion. Names read `<viewport>-<theme>-<section>.webp`, for example `d-light-hero.webp`.

## 1. Styles

```
styles/
  tokens.css      custom properties only, on :root
  base.css        reset, color-scheme per theme, element defaults, focus ring, smooth scroll
  utilities.css   .visually-hidden, .chip-button, .mono-label
  keyframes.css   shared @keyframes (type-in, spin)
  motion/         motion CSS shared by several components
```

- Global CSS is imported once, in `layouts/BaseLayout.astro`. Component styles live in the component's scoped `<style>`; use `:global()` only for slotted or polymorphic markup, with a comment.
- No CSS framework and no CSS-in-JS ([ADR-0008](decisions/0008-plain-css-with-design-tokens.md)).

## 2. Tokens (`styles/tokens.css`)

| Group             | Prefixes                                                                                                                                                                                        | Notes                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Page and text     | `--surface-page`, `--ink-primary`, `--ink-body`, `--ink-subtle`, `--ink-label`, `--ink-strong`, `--ink-faint`, `--ink-danger`, `--accent`, `--focus-color`                                      | `--ink-faint` is for separators only, never body text          |
| Lines             | `--line-faint` … `--line-strong`                                                                                                                                                                | the text colour at low alpha                                   |
| Glows and shadows | `--glow-*`, `--shadow-tint*`                                                                                                                                                                    |                                                                |
| Glass             | `--glass-*`, `--surface-glass`, `--shadow-glass`; fields `--field-*`, `--surface-field*`; chips `--chip-*`, `--surface-chip`, `--shadow-chip`; night `--night-glass-*`, `--surface-night-glass` | see §5                                                         |
| Drop buttons      | `--drop-blue-*`, `--drop-clear-*`, `--surface-drop-*`, `--shadow-drop-*`, `--drop-live-*`                                                                                                       | see §6                                                         |
| Paints            | `--paint-<name>`, `-tint`, `-text`; `--paint-bead-*`, `--paint-ring-inner`                                                                                                                      | guestbook colours, see §2.1                                    |
| Blob              | `--blob-fill`, `--blob-shade`, `--blob-lit`, `--blob-rim`, `--blob-shadow`                                                                                                                      | read by the WebGL renderer through the canvas's computed style |
| Decor             | `--stars-sky`, `--stars-night`, `--star-*`, `--grain-tone`, `--grain-size`, `--hero-glow`                                                                                                       |                                                                |
| Section gradients | `--gradient-sky`, `-floor`, `-intro`, `-experience`, `-skills`, `-outside`, `-guestbook`, `-contact`, `-contact-floor`, `-menu`                                                                 | see §10                                                        |
| Hero geometry     | `--hero-*`                                                                                                                                                                                      | the prototype's stage and sky sizes                            |
| Type              | `--type-*`, `--leading-*`, `--weight-*`, `--tracking-*`                                                                                                                                         | see §4                                                         |
| Spacing           | `--space-2` … `--space-80`                                                                                                                                                                      | named by px value                                              |
| Layout            | `--content-max`, `--section-max`, `--scroll-offset`, `--control-*`, `--icon-size*`, `--heading-max-*`, `--contact-floor`, `--measure-reading`, …                                                |                                                                |
| Shape             | `--radius-pill`, `--radius-round`, `--radius-panel`, `--radius-field-multiline`, `--radius-dialog`, `--border-*`, `--focus-outline`, `--focus-offset`                                           |                                                                |
| Motion            | `--duration-*`, `--ease-*`                                                                                                                                                                      |                                                                |
| Stacking          | `--z-content` 2 · `--z-float` 3 · `--z-header` 4 · `--z-scrollbar` 5 · `--z-cookie` 8 · `--z-menu` 9 · `--z-skip` 10                                                                            | dialogs use the native top layer                               |

### 2.1 Paints

API paint IDs never change (`packages/contracts`); only the UI names and colours do. `lib/paints.ts` maps them:

| API ID   | UI name  | Tokens                                                |
| -------- | -------- | ----------------------------------------------------- |
| `blue`   | Sky      | `--paint-sky`, `--paint-sky-tint`, `--paint-sky-text` |
| `violet` | Lavender | `--paint-lavender*`                                   |
| `coral`  | Peach    | `--paint-peach*` (preselected)                        |
| `red`    | Blush    | `--paint-blush*`                                      |
| `yellow` | Mint     | `--paint-mint*`                                       |
| `purple` | Ink      | `--paint-ink*`                                        |

The pastels are fills only. Text in a paint colour uses the `-text` variant, which passes AA on the guestbook gradient.

### 2.2 Rules

1. **Tokens only.** No raw hex, `rgb()` or font family outside `tokens.css`. Allowed literals: `0`, `1px` hairlines, `100%`, `auto`, and illustration geometry kept in a local custom-property block at the top of a decor component's `<style>`.
2. **No `style="…"` and no `define:vars`** (the CSP blocks them, [ADR-0012](decisions/0012-content-security-policy.md)). Dynamic values go through `element.style.setProperty('--x', …)` or `data-*` attributes plus CSS.
3. **Changing a token is a shared-surface change** ([`agent-workflow.md`](agent-workflow.md#shared-surfaces)).

## 3. Themes

- **Every themed colour is a `light-dark()` pair.** It resolves against the element's `color-scheme`, set in `base.css`: `light dark` by default (the system's setting), `light` or `dark` once `:root[data-theme]` is set.
- **Night scheme.** `[data-scheme='night']` forces `color-scheme: dark` on a subtree in either theme. The contact section and the home footer are always night. A gradient that must keep its light stops (`--gradient-contact`) is painted outside the night scope.
- **Choice and storage.** `lib/theme.ts` owns the key `jl-theme` (`light` | `dark`; nothing stored means "follow the system"). An inline script in `BaseLayout.astro` applies the stored choice before first paint; its CSP hash is computed from the layout source at build. `scripts/theme-toggle.ts` writes the choice and syncs it across tabs through the `storage` event. The toggle (`site/ThemeToggle.astro`) sits in the desktop nav pill and in the mobile header. The privacy policy lists `jl-theme` as strictly necessary.
- **AA in dark.** Where the prototype's dark colours missed AA, tokens are lighter (`--focus-color` and `--accent` `#9dbbff`, `--ink-danger`, `--ink-label`, `--ink-subtle`); light `--ink-faint` and `--ink-danger` are darker. Changes are recorded in `CHANGELOG.md`.

## 4. Type

| Family                                  | Token            | Use                                                      |
| --------------------------------------- | ---------------- | -------------------------------------------------------- |
| Instrument Serif 400, normal and italic | `--font-display` | headings, the hero arc, quotes, serif asides, menu links |
| Poppins 400/500/600                     | `--font-body`    | body, nav, buttons                                       |
| JetBrains Mono 400                      | `--font-mono`    | `.mono-label`: eyebrows, captions, counters              |

- The Astro Fonts API (`astro.config.ts`) self-hosts every family with `latin` + `latin-ext` subsets. Preloaded: Instrument Serif 400 and Poppins 500.
- Sizes are rem, and fluid sizes run from 390 to 1440 px wide: `--type-display-xl` (contact), `--type-quote*` (guestbook quote, three steps by length), `--type-display` (intro), `--type-section`, `--type-chapter`, `--type-menu`, `--type-feature`, `--type-aside*`, then fixed `--type-lead` … `--type-micro`.
- Mono labels are upper-cased in the messages, not with `text-transform`, so Polish keeps its exact letters.
- `components/ui/SectionHeading.astro` is the one section heading: eyebrow, title, `lead` (sans) or `aside` (italic serif), sizes `section | display`.

## 5. Glass surfaces

- **`ui/GlassCard.astro`**: the one glass panel. Tones `glass` and `night` (forces the dark scheme), shapes `panel | dialog | pill`, padding `none | md | lg`, polymorphic `as`. Used by the cookie banner and other floating panels.
- Never nest glass cards: stacked blur and rims turn to mud.
- Text fields (`ui/TypingField.astro`, `contact/FormField.astro`) are glass pills with no visible label: the placeholder is the hint, and a visually hidden `<label>` spanning the pill names the control (a click anywhere on the pill lands in it). They have an optional counter and an error state, and keep the typing mirror: newly typed characters settle in with `type-in`; in forced colours the native text shows instead.
  - **Light.** `::before` is a `--field-ring-w` ring on the border and `::after` a soft glow that fades out over `--field-glow-fade` outside it, both radial gradients (`--field-light-*`, `--field-glow-*`) in the drop buttons' blue, centred on `--mx`/`--my`. Hover shows both (`(hover: hover)` only); a touch shows them until shortly after the finger lifts (`data-touch`). The glow's mask applies after its blur, so the box around the field has to leave room for the fade.
  - **Focus** shows the full conic ring `--surface-field-ring-focus` (blue, violet, white) on both, the outer copy blurred to a glow; keyboard focus adds the pill outline (D-31). **Invalid** is an inset `--field-invalid-ring`. Dark and night take the light-dark() sides.
  - `scripts/motion/field-glow.ts` (loaded lazily by `field-glow-loader.ts`, never in forced colours) writes `--mx`/`--my` once a frame from one delegated, passive `pointermove`, only while a field is hovered. Under reduced motion the light stays centred. Forced colours: a `CanvasText` border, a `Highlight` focus outline, no light.
- Raised chips (`.chip-button`, the nav indicator, skill chips) use `--surface-chip` and `--shadow-chip`.
- Small floating pills outside a card (the skip link, the "Copied" tag) use GlassCard's tokens directly: `--surface-glass`, `--shadow-glass`, `--glass-blur` and `--radius-pill`.

## 6. Drop buttons

- **`ui/Button.astro`** is the one button: a "drop" pill. Variants `primary` (blue drop) and `secondary` (clear drop); sizes `lg | sm | adaptive`; renders `<a>` with `href`, else `<button>`. Faces: hover, press, focus, busy (`busy` → `data-busy`, `aria-busy`; see §9), sent (`disabled` → `data-done`, `aria-disabled`, still focusable) and icon-only (needs `aria-label`; the build throws otherwise).
- **Jelly motion.** `data-drop` is the hook for `scripts/motion/drops.ts`: an SVG layer whose outline springs, with a sheen that follows the pointer, a dent on press and a bulge on release. The springs and the outline are pure and tested in `lib/motion/drop-physics.ts`. The script loads lazily after first paint, runs on the shared frame loop only while a drop moves, and never loads under reduced motion or forced colours. Touch devices get a press bounce; a busy drop holds the jelly's press at its centre, and sent and disabled buttons keep their static faces.
- The menu and close controls use the `.chip-button` utility.

## 7. The blob engine

A liquid blob of 1900 particles, drawn by WebGL2, that takes the shape of an illustration.

| Part                                                        | File                                                                            |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Markup hook and static SVG placeholder                      | `components/motion/Blob.astro`                                                  |
| Lazy loader (near the first blob)                           | `scripts/motion/blob-loader.ts`                                                 |
| Engine, travelling blob, quality steps                      | `scripts/motion/blob.ts`                                                        |
| Renderer and shaders (splats, blur, threshold and lighting) | `scripts/motion/blob-renderer.ts`, `blob-shaders.ts`, `webgl.ts`                |
| Physics, shapes, travel rules, quality tiers (pure, tested) | `lib/blob/physics.ts`, `shapes.ts`, `travel.ts`, `quality.ts`, `placeholder.ts` |

**Slot or in place.**

- `<Blob name="intro" shape="blob" />` makes a **slot** of the one travelling blob: the engine moves it to whichever `[data-slot]` is in view and forms that slot's shape. `lock` marks a slot in a sticky stage, where the blob glides instead of drifting (the experience chapters); `anchor="top"` centres it at the parent's top padding.
- `<Blob shape="notfound" />` without `name` is drawn **in place** on its own canvas (the contact heading, the 404). An in-place blob may take `res` (0 to 1): its density buffer is that share of full size on every quality tier, which draws it softer and more lit. The contact heading uses `res={0.4}`, as the prototype did.
- The section sizes and places `.blob-stage` (zero specificity, 16:10 by default).

**Shapes.** `lib/blob/shapes.ts` draws each illustration as a point cloud in a 160 × 100 box, y down, with a small pen (`line`, `arc`, `circle`, `rect`, `fill`, `dot`, `tri`, `poly`, `bez`). To add a shape:

1. Add the key to `SHAPE_KEYS`.
2. Add its drawing to `DRAW` (the `Record<ShapeKey, …>` makes a missing one a type error).
3. Add a test in `lib/blob/shapes.test.ts` (each shape has its own drawing; add a geometry check if legibility matters, as `notfound` does).
4. Use it: `<Blob shape="key" />`, or `shape` on an experience feature in `content/experience.ts`.

**Fallbacks.** Without JS, without WebGL2 or in forced colours, the static SVG placeholder shows. Under reduced motion, shapes are static. Weak devices start at a lower quality tier, and a device that keeps missing frames steps down at runtime. A formed shape stops drawing after 0.5 s of calm. The dev test bed is `/__motion` (dev server only).

## 8. Decor

All decor lives in `components/decor/`, is `aria-hidden` and never takes pointer events.

| Component | Props                        | What it is                                                                                                                                                                                                                                                                                                         |
| --------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Planet`  | `placement` `hero \| footer` | A static image (no JS, no WebGL2, reduced motion). With WebGL2, `scripts/motion/planet.ts` draws the turning sphere on **one canvas per page** that moves to whichever planet is on screen, so the texture uploads once. It redraws only when the surface moved half a device pixel; pixel ratio is capped at 1.5. |
| `Fog`     | `layer` `back \| front`      | Pre-rendered fog banks; only the current theme's image loads; drift is transform-only.                                                                                                                                                                                                                             |
| `Clouds`  |                              | The guestbook's pre-rendered puffs, swaying by transform, with a small pointer parallax (`scripts/motion/cloud-parallax.ts`). Hidden in dark.                                                                                                                                                                      |
| `Stars`   | `variant` `sky \| night`     | Tiled CSS dots from `--stars-*`. `sky` paints only in dark; `night` always (contact).                                                                                                                                                                                                                              |
| `Grain`   | `layer` `tone \| film`       | `tone`: a flat `--grain-tone` overlay that lifts the sky. `film`: film grain for phones and tablets, a pre-rendered noise tile on the sky only, behind the planet and the text, with no blend mode.                                                                                                                |

**Pre-render.** `tools/decor/render-decor.mjs` rasterises the prototype's SVG turbulence (fog, clouds, the dimmed night planet) and the grain tile into WebP files in `assets/decor/`, so the site never runs an SVG or CSS filter at runtime. Run it by hand (`node tools/decor/render-decor.mjs`) and commit the output; `astro:assets` re-encodes the images at build.

## 9. Motion

- **One frame loop.** Every JS animation subscribes to `scripts/motion/frame-loop.ts` (pure core: `lib/motion/frame-scheduler.ts`). A tick returns `false` to sleep; the loop requests no frame while all subscribers sleep or the tab is hidden. Never call `requestAnimationFrame` in a loop of your own.
- **Read little, write transforms.** Per-frame code reads cached values or `scrollY`, and writes only `transform`, `opacity` or custom properties. Layout is read on events (pointer, resize), not per frame. Visibility comes from `IntersectionObserver`, not scroll handlers.
- **CSS scroll-driven motion** where it fits: the hero (planet and title sink and fade, the words slide along the arc, the sky moves slower) and the mobile skills ring run on `animation-timeline`, inside `@supports`, with no JS. Where it is unsupported (Firefox) they stay static. Use longhand properties: the minifier folded the shorthand into one browsers reject.
- **Separate modules.** Motion code lives in its own module (`scripts/motion/*`, `scripts/guestbook-status-motion.ts`), never inside form or logic scripts. `scripts/motion.ts` gives Web Animations the token timings and the reduced-motion check.
- **Reduced motion.** Wrap movement in `@media (prefers-reduced-motion: no-preference)`. Under `reduce`: no jelly drops, no scroll-driven motion, no orbit rotation, no edge glow, static planet and blob shapes, `scroll-behavior: auto`. Colour and opacity fades may stay.
- **Forced colours.** Decor and canvases hide or fall back to static markup; controls use system colours (`ButtonText`, `ButtonFace`, `Highlight`, `LinkText`) and keep a border where meaning depended on a shadow.
- **Busy and pending.** Every drop that waits on a request (Resume, Send message, Leave a mark) shows one busy state: the press face held still (the jelly's dent, or the CSS press shading when the jelly is not loaded) with a soft light circling inside, in the prototype's focus-ring colours (`--busy-light-*`, `--drop-blue-busy-*`). The light is a conic comet on a squashed orbit that only rotates, so it runs on the compositor with no frame-loop work; the width never changes and the label stays as it is. Under reduced motion the light rests at the top left; in forced colours a dashed `Highlight` border marks busy. Pending status lines ("Checking that you are human…", "Verifying…", "Your note is being checked…") put `ui/Spinner.astro` before the text: the same light on a faint ring, `aria-hidden`, shown only while the state is pending. Both turn once per `--duration-busy-light`.
- **Performance bar** for every animated section, on the production build with the CPU throttled 4×: an **average of at least 60 fps** and a **p95 frame time of at most 20 ms**, at 1440 and 390 wide. Measured results are in `CHANGELOG.md` and ADR-0020.

## 10. Layout

- **Full-bleed sections.** Each home section (`components/sections/*`) spans the viewport on its own (the page has no width wrapper) and paints its own background; content inside is centred at `--content-max` or `--section-max`. The order is Hero, Intro, Experience, Skills, Outside (hidden for now: not rendered since 2026-12-22), Guestbook, Contact, with the night footer inside the contact's planet band.
- **Gradients and seams.** Each section has a `--gradient-*` token. A section's gradient starts on the colour the previous one ends on, in both themes, so the seams are invisible (`--gradient-outside`, for example, starts and ends on the Skills/Guestbook seam colour). When you add or reorder a section, match its first and last stops to its neighbours in light and dark.
- **Status text needs no row of its own.** A status that is empty most of the time sits where the page already has room, so it leaves no hole while idle and moves nothing when it appears: the guestbook's review status fills the gap under the quote, the contact form's outcome replaces the privacy notice next to the button, and the phone reveal keeps one width for all its states.
- **Breakpoints** are constants, mirrored in `lib/breakpoints.ts` for `matchMedia`: `mobile` `(width < 760px)` (menu sheet instead of the nav pill, no custom scrollbar) and `narrow` `(width < 980px)`. Prefer intrinsic layout (`clamp`, `auto-fit`, `flex-wrap`) over new breakpoints.
- **Frame.** The desktop nav pill (`site/DesktopNav.astro`) is transparent at the top and turns to glass after 24 px of scroll; a chip slides under the current section's link. On phones the header has the theme toggle and a Menu chip, and `site/MobileMenu.astro` is a gradient sheet with numbered serif links and the language switcher. Subpages get a "Home" / "Strona główna" link with an arrow on the left, set like the nav links; it turns to glass with the pill. The theme toggle is hidden by `@media (scripting: none)`, not by JS, so the pill never shifts as scripts run.

## 11. Icons

UI icons are inline SVG components in `components/ui/`: `aria-hidden`, `focusable="false"`, drawn in `currentColor`. Use `ui/Icon.astro` with a name from `ui/icons.ts` (stroke paths on a 24 px grid); add a new icon there. The accessible name belongs to the control around the icon. Never use emoji or glyphs such as "↗" as icons.

## 12. Accessibility

- `:focus-visible` uses `--focus-outline` and `--focus-offset`; never remove an outline without replacing it.
- Text in colour must pass WCAG AA on its actual background in both themes; `e2e/contrast.spec.ts` checks the section gradients.
- Decorative layers (blob, planet, orbit, curved text) are `aria-hidden`, with a text alternative where they carry content (the skills list is a visually hidden list; the hero `<h1>` holds the plain title).
- Without JS every section still reads and works: static placeholders, visible content, native controls.
