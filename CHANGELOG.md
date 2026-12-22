# Changelog

The redesign to the "Skeuo" look lands on the `redesign` branch, one pull request per task. The orchestrator updates this file after every merge into `redesign`: what changed, the PR, what was removed, and the decisions and deviations from the prototype.

## Unreleased: redesign

### Decisions (owner, 2026-12-21)

The prototype shows the look only; the current app stays the source of truth for behaviour.

**Content**

- The Projects section goes. Its links move into the experience chapters.
- "Outside of work" with the photos stays, restyled, between Skills and Guestbook.
- Experience uses the prototype's short texts: Archon (2026 to now), Vitresoft (2023 to 2026), Fundacja Peryskop, WSB-NLU.
- Skills use one list on every screen size: the prototype's desktop list.
- Removed with the old design: the marquee bands, logo, mascot, paint drips, paper city, side social links, and the hero paragraph.
- The Polish arc title is "Inżynieria skupiona wokół użytkownika". The orchestrator drafts the rest of the Polish copy, and the final PR lists it for the owner's review.

**Behaviour kept where the prototype differs**

- The phone number stays behind the Turnstile check ("Show number"); the prototype's plain `tel:` link is not built.
- The resume download keeps its Turnstile flow and status messages.
- The contact form keeps its failure state, draft, copy-email links, privacy notice, and "Send another".
- The cookie banner keeps the current, accurate wording.
- The LinkedIn link comes from `content/profile.ts`.
- External-link arrows are SVG icons, not "↗" glyphs.

**Changes the prototype introduces**

- Guestbook status shows inline where the quote is, instead of a dialog. All five review outcomes stay, as do loading, empty and error with retry, and resuming after a reload.
- Guestbook colours: the API keeps its paint IDs (`red`, `coral`, `yellow`, `purple`, `violet`, `blue`). Only the colours and names shown in the UI change, so stored notes take the new colours.
- Dark theme: follows the system setting by default. The header toggle stores the visitor's choice in the browser, which the privacy policy mentions. The contact section is always night.

**Additions the prototype lacks**

- Language switcher in the navigation pill (desktop) and in the menu (mobile).
- Footer links to the privacy policy and cookie settings.
- Privacy and 404 pages in the new style.
- The favicon and the share image are redone after the redesign.

**Animation**

The prototype's look and motion stay; the technique changes. On 2026-12-21, with the CPU throttled 4×, the prototype ran at 5 to 17 fps. Two things caused it: the particle blob is shaded pixel by pixel in JavaScript, and the planet re-initialises on every update. A spike with the same physics drawn in WebGL looked the same and ran at 61 to 93 fps.

The bar for every animated section, with the CPU throttled 4×: an average of at least 60 fps, and 95 % of frames under 20 ms.

**Process**

Implementers are Opus agents at medium effort, each in its own worktree. They open one PR per task to `redesign`; the orchestrator reviews and merges. The PR from `redesign` to `main` is left for the owner to merge.

### Baseline before the redesign (`main` at 912b7fb)

Checked on 2026-12-21 before any change:

- `pnpm verify` passes: format, lint, typecheck, 957 unit tests (contracts 154, server 422, web 381), build, budgets (critical JS 18.0 of 35 KB, CSS 13.5 of 25 KB on `/pl`).
- `pnpm test:e2e` passes locally on Chromium desktop, Chromium mobile and WebKit: 154 passed, 38 skipped by design (single-engine and real-send journeys).
- CI on `main` is green for this commit.
- Already failing: the Nightly workflow, every run since 2026-10-27.
  - Stability job: the real-server guestbook journey hits the API's global cap of 20 notes an hour when repeated 5 times, and gets a 503.
  - Firefox job: 2 failed and 3 flaky (CORS console errors, font downloads, focus).
  - T01 fixes the stability job; Firefox is left for a separate fix.

### Merged into `redesign`

#### T01b: Vite security fix (#50)

- Transitive `vite` 8.3.5 → 8.3.8 in `pnpm-lock.yaml` for the critical advisory GHSA-p4f5-76q4-ffq7. That advisory made the CI `audit` job fail on every branch.
- `rolldown` stays at 1.2.18: 1.2.19 pulls a beta `@emnapi/runtime` that breaks `astro check`.
- Left for T14: moderate and low findings in `astro` (≤ 7.4.6, needs an Astro upgrade), `css-what` and `semver`.

#### T01: E2E safety net (#49)

- Nightly stability fixed: the real-server guestbook journey runs once per invocation (`repeatEachIndex`), so `--repeat-each=5` no longer hits the API's global cap of 20 notes an hour. Server limits are unchanged.
- New flow coverage:
  - resume download: success, 429 and 503, against a generated fixture PDF in the e2e temp dir;
  - copy email (Chromium only, where Playwright grants clipboard permissions);
  - contact draft across a reload, and after "Send another";
  - guestbook review status resumed after a reload.
- Looks are no longer tested:
  - removed: the guestbook "keeps its height" test, and the privacy page's "readable measure" and "no overflow" checks;
  - replaced: inline tint `style` checks, now done through a new `data-paint` hook on the quote and echo; class selectors (`.panel-static`) and pixel positions (`toBeInViewport`).
- Still look-based, adapted by later tasks: `contrast.spec.ts` (T02) and `motion.spec.ts` (T06).
- Follow-up for T14: `docs/testing.md` §4 still lists the deleted height check.

#### T02: design tokens, light and dark theme, fonts (#51)

- `styles/tokens.css` is the new design system: ink roles, accent, lines, glows, glass, field and chip surfaces, eight section gradients, type scale, radii, motion and z-index.
  - Every themed colour is a `light-dark()` pair, so `[data-scheme='night']` gives a dark subtree in either theme.
  - Old tokens moved unchanged to `styles/legacy-tokens.css` until T14 removes them.
- Theme:
  - It follows the system until the visitor chooses; the choice is stored in `jl-theme` and synced across tabs.
  - An inline script in `<head>` applies the stored choice before first paint. Its CSP hash is computed from the BaseLayout source at build time.
  - The toggle sits in the header for now; T06 moves it into the nav pill.
- Privacy policy: new `jl-theme` row (strictly necessary), dated 2026-12-21. The PL wording awaits owner review.
- Fonts: Instrument Serif (normal and italic) replaces Rubik Doodle Shadow as `--font-display`. Preloaded: Instrument Serif 400 and Poppins 500.
- Deviations from the prototype, for WCAG AA:
  - focus colour `#9dbbff` in dark;
  - light `--ink-faint` `#7c859a`;
  - light `--ink-danger` `#b8354a`;
  - dark `--ink-label` and `--ink-subtle` alpha 0.66 and 0.68.
- Temporary: in dark mode the old components (logo, capsules, paper city) look wrong until their views are redesigned.
- Left for T14: `legacy-tokens.css`, `tools/fonts/`, `subset-font`, the old focus offset and grid, and a stale comment in `tools/check-budgets.mjs`.

#### T03: base components and paint palette (#52)

- `ui/Button.astro` is the "drop" pill, restyled in place:
  - variants: `primary` (blue drop) and `secondary` (clear drop);
  - faces: hover, press, focus, sending (`data-busy`) and sent (`data-done`), plus icon-only;
  - `data-drop` is the hook for the jelly motion (T05b).
- `ui/TypingField.astro` and `contact/FormField.astro` are glass pills with a mono tag label, a counter slot and an error state. The typing mirror is unchanged.
- New `ui/GlassCard.astro` (tones `glass` and `night`), `ui/Icon.astro` (13 typed icons) and a shared `.mono-label` utility. `ui/SectionHeading.astro` gets eyebrow, lead, aside and size variants.
- Paints: API ids are unchanged, and the UI names follow the prototype.
  - Mapping: blue → Sky, violet → Lavender, coral → Peach, red → Blush, yellow → Mint, purple → Ink.
  - The picker follows the prototype's order and preselects Peach. Text-safe variants pass AA on the guestbook gradient.
- Deviations from the prototype:
  - **Visible labels.** Fields show the mono tag as a visible label. The prototype's markup uses placeholder-only fields, but its CSS has the tag style, and visible labels keep the forms accessible.
  - **Darker blue drop.** The blue drop is deeper so its white label passes AA (the prototype's is 3.4:1).
  - **Label font.** The drop label is Poppins 500, as the prototype's own override sets it.
- Left for T14: `CheckIcon.astro`, `ExternalLinkIcon.astro`, `ChromeButton.astro` (after T06), the legacy paint tokens and `PAINT_ORDER`.

#### T04: frame loop and WebGL blob engine (#53)

- One shared frame loop (`scripts/motion/frame-loop.ts`, pure core in `lib/motion/frame-scheduler.ts`). It stops when nothing animates or the tab is hidden.
- The liquid blob keeps the prototype's physics: 1900 particles, the same springs and shapes.
  - Physics and shapes run on the CPU (`lib/blob/*`, tested). WebGL2 draws: splats, blur, then threshold and lighting.
  - The travelling blob follows `[data-slot]` elements.
  - `components/motion/Blob.astro` is the markup hook.
  - The engine is lazy-loaded (10.9 KB gzip) when the first blob nears the viewport.
- Fallbacks:
  - without JS, without WebGL2, or in forced colours, a static SVG blob;
  - under reduced motion, shapes stay static;
  - weak devices get lower quality tiers.
- Performance: 125 fps (the display cap) with a p95 frame of 8.1 ms at 4× and 6× CPU throttling, on desktop and mobile viewports. The prototype manages 12 fps with a p95 frame of 339 ms. Measured on one machine with a strong GPU.
- Deviations from the prototype:
  - A formed shape stops after 0.5 s of calm. The prototype's ~1 px idle drift would keep the loop running forever.
  - A resting pointer doesn't keep the loop awake.
- Dev test bed: `/__motion` (dev server only).

#### T08: experience chapters (#54)

- Experience is rebuilt to the prototype as four chapters:
  - Archon, 2026–now
  - Vitresoft, 2023–2026
  - Fundacja Peryskop, 2023–now
  - WSB-NLU, 2023–2027
- Each chapter uses the prototype's short copy and has 11 features in total.
- On desktop, each chapter has a sticky stage with a locked blob slot that takes the shape of the feature in view. On mobile, each feature has its own slot.
- The feature in view is picked by one IntersectionObserver, with no scroll handlers and no layout reads.
- The removed Projects section's links now sit in the chapters:
  - each chapter's site sits in its role line;
  - Peryskop's two repositories sit under "Shared UI library".
- Features out of view fade to 0.32, as in the prototype. Everything stays at full opacity when focused, for `prefers-contrast: more`, in forced colours, under reduced motion and without JS.
- Removed: `scripts/experience-timeline.ts`, `lib/timeline.ts` with its test, and `breakpoints.compactExperience`.
- Deviation: WSB-NLU's role line links wsb-nlu.edu.pl, so "Nowy Sącz" moved into the summary.
- Left for T14: `docs/architecture.md` and `docs/implementation-plan.md` still mention `lib/timeline.ts`.

#### T05b: drop button jelly motion (#57)

- `[data-drop]` buttons get the prototype's live jelly face. The press mode is "balloon", the only one the prototype uses:
  - the outline springs and a sheen follows the pointer;
  - pressing dents the drop;
  - releasing makes it bulge, then settle.
- `lib/motion/drop-physics.ts` holds the springs and outline, pure and tested. `scripts/motion/drops.ts` builds the SVG layer with DOM APIs.
- It runs on the shared frame loop only while a drop moves. Layout is read only on pointer events, cached per scroll position.
- `Button.astro` loads the code lazily after first paint. It never loads under reduced motion or forced colours.
  - Touch devices get a press bounce.
  - Busy, sent and disabled buttons keep their static faces.
- Performance: p95 frame 8.1 ms with the CPU throttled 4×, and 0 rAF calls once every drop settles.
- Deviations from the prototype:
  - The live blue uses T03's deeper, AA-safe blue.
  - Space on links keeps its native behaviour.

#### T05: planet, fog, clouds, stars and grain (#58)

- New decor components in `components/decor/`: `Planet` (`placement` hero|footer), `Fog` (`layer` back|front), `Clouds`, `Stars` (`variant` sky|night) and `Grain`.
- **Planet:**
  - One WebGL2 canvas per page moves to whichever planet is on screen, so the texture uploads once.
  - The light map comes from mipmaps, and the fade and dimming happen in the shader.
  - It redraws only when the surface has moved half a device pixel. Pixel ratio is capped at 1.5, and context loss is handled.
  - Without JS or WebGL2, or under reduced motion, a masked static image shows instead.
- **Fog and clouds** are pre-rendered from the prototype's SVG turbulence by `tools/decor/render-decor.mjs`. Only the current theme's image loads, and the drift is transform-only.
- **Stars** are CSS gradients from tokens, and cost nothing in light.
- Performance: about 127 fps (the display cap) with a p95 frame of about 8.2 ms at 4× and 6× CPU throttling. The texture uploads once, and the loop sleeps with no planet in view.
- Deviations from the prototype:
  - Grain is a flat tone overlay, because the prototype's noise renders flat in Chromium.
  - There is no guestbook fog, because the prototype has no element for it.
- Left for T07: the hero glow band.

#### T09: skills orbit (#56)

- Skills is rebuilt to the prototype: "Everything orbits the user".
  - **Desktop:** three rings of clay chips turn slowly around the user blob, with the chip text kept level.
  - **Mobile:** the same list runs as curved text around the blob, turning with scroll on a CSS scroll-driven animation, so Firefox shows it still.
- **List:** one list on every screen, the prototype's desktop list of 19 items.
  - Gone from the page: Tamagui, MUI, styled-components, react-email, Formik, Yup, Superstruct, i18next, Chart.js, ts-money, gRPC, PostHog, monorepo, Playwright and React Native.
  - The prototype's mobile "SSG" is Ruby on Rails, as on desktop.
- Screen readers get one visually hidden list; the orbit and the curved text are `aria-hidden`.
- Chip positions are computed at build time by `lib/skill-orbit.ts`, a pure helper with tests.
- Rotation runs on CSS transforms only. It pauses off screen, through an IntersectionObserver flag, and stops under reduced motion.
- Performance: p95 frame 8–15 ms with the CPU throttled 4×.

#### T10: outside of work (#59)

- The prototype has no such section. It is designed from the system, between Skills and Guestbook.
- **Background:** a new `--gradient-outside` token that starts and ends on the Skills/Guestbook seam colour, so the seams are invisible in both themes.
- **Text:** a `SectionHeading` with the owner's EN body, unchanged, as the lead.
- **Photos:** three tilted prints in a 12-column grid, placed straight on the section background with no panel. Each is a `<figure>` with a mono place caption. The responsive AVIF/WebP pipeline is kept, with corrected `sizes`.
- **Motion:** a 6 px hover lift on fine pointers only, and nothing under reduced motion.
- Left for T14:
  - add `--gradient-outside` to `e2e/contrast.spec.ts`;
  - export the captions in `tools/i18n/export-copy.ts`;
  - replace " - " with an en dash in the PL body.

#### T06: site frame (#55)

- **Nav pill:**
  - Transparent at the top; it turns to glass after 24 px of scroll.
  - A chip slides under the current section's link (scroll-spy) and follows hover.
  - EN/PL and the theme toggle sit inside the pill.
- **Mobile header:** the theme toggle and a glass Menu chip. Subpages get a serif "Jakub Łobos" home link.
- **Menu:** a gradient sheet with numbered serif links, a Close chip and the language switcher. The mascot and drips are gone.
- **Cookie banner:** rebuilt on `GlassCard`, with small buttons. The copy is unchanged.
- **Scrollbar:** a white glass thumb. The wobble is gone.
- **Edge glow:**
  - Runs on the frame loop and reads only `scrollY`.
  - Ignores jumps larger than a viewport (anchors, Home/End).
  - Is off under reduced motion and in forced colours.
- **Footer:** the credit line, Privacy policy, Cookie settings, a new "Source code" link to the site's repository, and Back to top.
  - The home page uses `tone="night"`.
- **Removed:** MarqueeBands with its script, messages and content; Projects; DecorLayer with the drips parallax; SocialAside; Logo; the `.capsule` utility; unused `common` keys.
- **Interim layout:** `<main>` has no container. Old sections keep a `container` wrapper in `HomePage` until each one is restyled.
- **Fix:** page scripts with no imports or exports now end with `export {};`. T08 and T09 merged back to back had clashed on a top-level `const section` (TS2451).
- **Left for later:**
  - T13: the 404 secondary button label, and the privacy body in dark mode.
  - T12: the footer seam and the phone link style.
  - T14: `ChromeButton`, `CookieIcon`, the marquee keyframes and legacy tokens, `content/projects.ts` and `messages/projects.ts`.

#### T11: guestbook with inline status (#61)

- The guestbook is rebuilt to the prototype: full-bleed `--gradient-guestbook` with clouds, the serif prompt, and a big italic quote figure. Below it are a glass field with a `NOTE`/`WPIS` tag and counter, the paint chips and the "Leave a mark" drop.
- **Live preview:** typing shows the note in the quote, in the chosen paint. An empty field brings back the last visitor's quote.
- **Moderation status:** shown inline under the quote, with no modal. Each of the five outcomes has a mono note line and a short explanation, announced through a status region:
  - in review;
  - approved;
  - rejected;
  - superseded;
  - slow, with "Check again".
- "It now greets the next visitor" shows only after approval.
- Rejected and superseded notes lose their paint and offer "Try again".
- Send errors (field, rate limit, retry) stay under the field and keep the typed text.
- **Logic:** the controller, polling, time budget, reload resume and approval event are unchanged. Motion accents live in their own module.
- **Removed:**
  - `GuestbookModal.astro`;
  - `decor/PaintDrips.astro`, with its showcase row;
  - the modal copy helpers in `lib/guestbook-status.ts`.
- **Deviation:** the last visitor's quote is shown in its paint's AA text colour, not ink.
- Left for T14:
  - modal references in `docs/architecture.md`, `docs/design-analysis.md`, `docs/design-system.md` and `docs/guestbook-moderation.md` §10;
  - the `--guestbook-modal-*` and `--guestbook-visitor-*` legacy tokens;
  - the modal shots in `tools/design/`.

#### T13: privacy and 404 pages (#62)

- **404:**
  - A full-height `--gradient-sky` page, with stars in dark, and an in-place `<Blob shape="notfound">` that draws "404".
  - Below the blob: the mono eyebrow "404 · NOT FOUND", the serif title and the lead.
  - Two drops: "Take me home" (blue) and "See my experience" (clear).
  - The new `notfound` shape is tested in `shapes.test.ts`.
- **Privacy:**
  - A reading column on `--surface-page` with no card: the `SectionHeading`, then a mono "Last updated" label, serif h2s and a 68ch measure.
  - Tables use mono header cells and scroll inside their own focusable region. Below 760 px the first column stays put while the table scrolls sideways.
  - The policy text is unchanged.
- **Header:**
  - On subpages, the "Jakub Łobos" home link gets the pill's glass chip once the header turns solid.
  - It stays transparent at the top, so the name no longer runs over body text.
- **Removed:** `Mascot.astro`, `scripts/mascot.ts` and `lib/pupil.ts` with its test.
- **Deviations:**
  - Without WebGL, the 404 shows the plain static blob, not "404". The eyebrow carries the meaning.
  - On mobile, tables scroll sideways rather than stacking rows.
- **Left for later:**
  - T14: the `[data-pupil]` mask in `tools/design/compare.mjs`.
  - T15: at 390 px the home chip sits 2 px from the screen edge.

#### T07: hero and intro (#63)

- **Hero:**
  - `--gradient-sky` with stars in dark, grain, the back fog and the planet.
  - The arc title: one line on desktop and two on phones. The size is fitted per locale by measurement; PL desktop is set at 62 instead of 66.
  - The front fog and floor, then a mono caption built from `profile.ts` (plus a new `city`) and `hero.focus`.
  - Two drops: "Reach me out" (blue, `#contact`) and "Resume" / "CV" (clear, document icon).
- **Hero details:**
  - The resume logic is unchanged, and its accessible name is still "Get my resume" / "Pobierz moje CV".
  - The `<h1>` holds the plain title, visually hidden; the SVG arc is `aria-hidden`.
  - The glow band is a masked static gradient, rotated −8°, instead of a live blur.
- **Scroll motion** is CSS scroll-driven only, with no JS:
  - the planet and title sink, shrink and fade;
  - the words slide along the arc;
  - the sky moves slower than the page.
  - It is static in Firefox (no `animation-timeline`) and under reduced motion.
  - It uses longhand properties, because the minifier folded the shorthand into one that browsers reject.
- **Intro:** a new section with the serif heading, the italic line and the `intro` blob slot. Two columns on desktop, stacked on phones.
- **Performance:** with the CPU throttled 4× on the production build, p95 is 8.1 ms at 1440 and at 390 (DPR 3), at about 126 fps, the display cap.
- **Removed:**
  - the paper city: `PaperCity.astro`, its scripts, and `lib/paper-city/` with its tests;
  - `styles/motion/hero.css`;
  - the hero, city and entrance legacy tokens;
  - the hero paragraph keys.
- **Deviations:**
  - The hero does not clip its bottom edge, so the resume status and a Turnstile challenge stay visible.
  - The visible EN resume label is "Resume".
- **Left for T14:**
  - paper-city mentions in `docs/architecture.md`, ADR-0019 and `tasks/T-096`;
  - the `intro` messages in `tools/i18n/export-copy.ts`.

#### T12: contact night section (#60)

- **The contact section is always night,** on a navy sky with stars, the planet band at its foot and fog.
- **Heading:** the serif heading with an in-place lit blob next to its last word, then the prototype's lead.
- **Form:** a glass form whose fields keep the visible mono tags (`YOUR NAME` / `TWOJE IMIĘ`, `EMAIL`, `MESSAGE`). Placeholders are hints only.
- **Send row:** the "Send message" drop, with a "⌘/Ctrl + Enter" hint on desktop and the privacy note on its own line.
- **Logic kept:** the failure state with a focused "Try again", the rate-limit state, the draft across reloads, copy-email, "Send another", and the phone behind Turnstile ("Show number").
- **Details:** email, phone, GitHub and LinkedIn in a centred row of mono labels, one column on phones. The languages row is dropped because the footer already shows the languages.
- **Footer seam:**
  - A new `--contact-floor` token. The planet band runs under the night footer.
  - The night footer has no background; it fills the band, with its content at the bottom.
  - Privacy and 404 keep the plain footer.
- **Small fix:** the night layer uses `overflow: clip`, so focus after a send no longer scrolls it sideways on phones.
- **Tests:** a new e2e test covers the rate limit.
- **Left for T15:** the heading blob is drawn at the engine's single resolution. The prototype drew it at 0.4, so it is slightly flatter there; matching that needs a per-blob resolution option in T04.

#### T14b: docs describe the redesigned site (#64)

- **Removed:** the old design source (`docs/design/design.html`, `extracted/`, `fidelity-report.md`, 42 old screenshots) and `docs/design-analysis.md`. `docs/design/` went from 5.7 MB to 1.1 MB.
- **New screenshots:** 40 WebP files in `docs/design/screenshots/`, taken from the production build with reduced motion. They cover each home section plus privacy and 404, at 1440 and 390, light and dark.
- **`docs/design-system.md`** is rewritten for the Skeuo system and cites the source files: tokens, themes, type, glass, drops, the blob engine (and how to add a shape), decor, motion rules and the performance bar, layout and seams, icons, and accessibility.
- **ADRs:** new ADR-0020 (redesign rendering), and ADR-0019 (paper city) is marked superseded. In `open-questions.md`, the superseded rows are marked and D-39 records the 2026-12-21 decisions.
- **`docs/requirements.md`:** removed features are marked with a reason, changed FRs are updated, and FR-17 (theme), FR-30 (Intro) and FR-31 (Outside) are new. The IDs are stable.
- **Other docs:** `architecture.md` (motion and rendering, file tree), `guestbook-moderation.md` §10, `testing.md`, `api.md`, `security.md`, `implementation-plan.md`, `research.md`, the agent briefs, `AGENTS.md`, `CLAUDE.md` and `README.md` now match the code.
- **`docs/content/pl-copy-review.md`:** stale rows removed, and a new "Redesign drafts (2026-12)" table (key / EN / PL), built by diffing the message modules against `main`.

#### T14a: old design removed from the code (#65)

- **Dead modules removed** (found with an import-graph sweep):
  - `ChromeButton`, `CookieIcon`, `Highlight` and `lib/inline-link`;
  - `content/projects.ts`, `messages/projects.ts` and `messages/errors.ts`;
  - the server's unused `domain/shared/result.ts`.
- **Legacy tokens:**
  - `styles/legacy-tokens.css` is gone. Its consumers use the new tokens, or new properly named ones with the same values (`--marker*`, `--tag-*`, `--icon-size-text`, `--duration-instant` and `--duration-quick`).
  - Also removed: unused tokens, `PAINT_ORDER`, the tint helpers, and the marquee and brush keyframes.
- **Layout:** `HomePage` is a plain list of full-bleed sections. The interim `container` wrappers, the `.container` and `.full-bleed` utilities, and the breakouts are gone.
- **Tools:**
  - `tools/design/` and `tools/fonts/` are removed, with the `subset-font` dependency. All fonts come from the Astro Fonts API.
  - `export-copy.ts` now covers `intro`, `theme` and the Outside captions.
  - The PL drafts table moved to a hand-written `docs/content/pl-redesign-drafts.md`, so regenerating `pl-copy-review.md` no longer wipes it.
- **Dependencies:**
  - Astro is 7.4.11, which fixes the advisory. 7.4.12 and later pull a beta `@emnapi/runtime` that breaks `astro check`.
  - `css-what` 8.1.0 and `semver` 7.8.6 are set as overrides in `pnpm-workspace.yaml`.
  - `pnpm audit --prod` is clean.
- **Small fixes:**
  - the PL Outside en dash;
  - `--gradient-outside` added to `contrast.spec`;
  - focus rings use the 2 px `--focus-offset`;
  - stale comments.
- **Checks:**
  - Screenshots before and after (174 shots) are identical except the en dash.
  - Budgets: CSS went from 19.0 KB to 17.4 KB, and critical JS from 19.1 KB to 19.0 KB.
- **Left:**
  - 14 dev-only audit findings (wrangler, eslint), all pre-existing.
  - For T15: the skip link and copy tag still have the old sketch look.

#### T15: performance, accessibility and consistency pass (#66)

- **Performance:**
  - Measured on the production build with the CPU throttled 4×, at 1440 (DPR 1) and 390 (DPR 3), in light and dark.
  - Every section is at about 125 fps with a p95 of 8.1 ms, on one machine with a strong GPU, so these are upper bounds. No perf fix was needed.
  - The frame loop sleeps when nothing moves. Under reduced motion it sleeps everywhere.
  - At most 3 live WebGL contexts.
- **Load:**
  - CLS on `/` and `/pl` went from 0.0003–0.002 to 0. The theme toggle now hides with `@media (scripting: none)` instead of being revealed by JS.
  - LCP is the hero planet or fog image, at 1.3–1.9 s with 4× CPU on Fast 4G.
- **Flakes, fixed at the cause:**
  - Lazy imports (drops, analytics) catch a load cut short by a navigation; this was the WebKit "Importing a module script failed".
  - The auto-grow field resizes on the next frame, not inside its own ResizeObserver; this was the ResizeObserver loop error.
- **Firefox `theme.spec` in the nightly:** an emulation artefact. Our `Cross-Origin-Opener-Policy` makes Playwright's Firefox drop the `colorScheme` emulation. Real Firefox with a dark system theme goes dark, with and without JS. The tests stay unskipped.
- **Accessibility:**
  - axe now runs on every page and on the open mobile menu in the dark theme too.
  - "Back to top" uses an SVG arrow instead of the "↑" glyph.
  - Checked keyboard order and focus, hidden content, headings, forced colours, reduced motion, and reflow at 320 px and at 200 %.
- **Consistency:**
  - The skip link and the "Copied!" tag are glass pills. The sketch-era `--tag-*` tokens and the Ubuntu font are removed; Ubuntu was only used by those two.
  - At 390, the subpage home chip's edges are even.
  - The privacy table headers use `.mono-label`.
  - `<Blob res>` exists, and the contact heading blob is drawn at 0.4, as in the prototype.

#### T18: loading states (#71)

- **Busy drops:** Resume, Send message and Leave a mark hold the jelly's press (or the CSS press face) with a soft light circling inside. It only rotates, so it costs no frame-loop work. The in-button spinners are gone.
- **Status loader:** `ui/Spinner.astro` shows the same light on a ring next to "Checking that you are human…", "Verifying…" and "Your note is being checked…", only while pending.
- **Removed:** the "⌘/Ctrl + Enter" hint; the shortcut still works.
- **Performance:** with the CPU throttled 4×, p95 is 6.2–16.7 ms at 1440 and 390; the held busy state adds no rAF calls.
