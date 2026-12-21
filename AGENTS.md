# AGENTS.md: rules for every coding agent in this repository

This repo is built by AI coding agents. Each agent implements one task from an orchestrator brief and opens a pull request; the orchestrator reviews it on GitHub and merges it. Read this file completely before any work.

> **Redesign in progress.** The site is being rebuilt to the new "Skeuo" design on the `redesign` branch. Until that branch merges into `main`, every task branch starts from `origin/redesign` and every PR targets `redesign`. `CHANGELOG.md` lists what has landed and the decisions behind it. Where an older doc disagrees with this file, this file wins.

## Where things are

| Need                       | Go to                                                                                                                      |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Your assignment            | The orchestrator's brief: task number, goal, scope, files, logic to keep, definition of done                               |
| What has landed, decisions | `CHANGELOG.md`                                                                                                             |
| How it should look         | The prototype and screenshots outside the repo named in your brief (its `README.md` says how to serve it and what to skip) |
| How it should behave       | The current code: it is the source of truth for logic. `docs/requirements.md` (FR/NFR IDs)                                 |
| How it is structured       | `docs/architecture.md`, `docs/api.md`, `docs/guestbook-moderation.md`                                                      |
| Security and testing rules | `docs/security.md`, `docs/testing.md`                                                                                      |
| Why decisions were made    | `docs/decisions/` (ADRs), `docs/decisions/open-questions.md`, and the decisions in `CHANGELOG.md`                          |

`docs/design-system.md`, `docs/design-analysis.md`, `docs/design/` and `tasks/` describe the previous design and its task history; they are rewritten or archived at the end of the redesign. Don't add to `tasks/`. **Never open `docs/design/design.html`** (a 1.9 MB bundle).

## Stack (pinned; don't change without an ADR)

Node ≥ 24.11 · pnpm workspaces (one monorepo, two deployables) · TypeScript 6.0.x (not 7) · Astro 7 static output on **Cloudflare Workers static assets** (+ a tiny Worker for `/` and `/set-language`) · Express 5 API on **Railway** (`api.jakublobos.com`, CORS) · better-sqlite3 · zod 4 · Resend (HTTPS email) · OpenAI moderation + gpt-5-nano suitability · Vitest 5 · Playwright 1.64 · wrangler 4. No UI framework: Astro components plus framework-free custom elements. Approved dependencies: `docs/architecture.md#10-approved-dependencies`.

## Commands

```
pnpm install --frozen-lockfile   # install (once per worktree)
pnpm dev                         # web :4321 (proxies /api) + server :3000
pnpm verify                      # format:check · lint · typecheck · test · build · budgets  ← must pass before a PR
pnpm preview                     # build + production topology: site+Worker on :8787 (Node edge emulator), API on :3000
pnpm test:e2e                    # Playwright + axe against the built site; E2E_SITE_PORT / E2E_API_PORT override the ports
```

**Ports.** Several agents run at once. Use only the ports your brief gives you: pass them to `E2E_SITE_PORT`/`E2E_API_PORT` and to anything you start yourself. Don't use 3000, 4321 or 8787 unless your brief says so.

**Windows.** `wrangler dev` crashes on this host; use the Node edge emulator. Stopping a server from a background shell can orphan child processes: kill only the PIDs you started (`taskkill /PID <pid> /T /F`) and check the port is free (`netstat -ano | findstr :<port>`).

## How a task flows

1. **Worktree.** Work only in your own git worktree, on the branch `task/<number>-<name>` created from the current `origin/redesign` (`git fetch origin && git checkout -b task/T03-ui-base origin/redesign`). Never touch the main working directory or another agent's worktree. Install dependencies in your worktree.
2. **Baseline.** Run `pnpm verify` before changing anything. If it is red, stop and report it.
3. **Build it.** Stay inside the brief's scope and files. Test while you go.
4. **Check it.** `pnpm verify` and the e2e specs the brief names must pass. For UI, compare your page with the prototype yourself at 390 and 1440 px wide, in both themes and both languages.
5. **Pull request.** Stage explicit paths (never `git add -A`: unrelated tools drop folders in the repo root), push, and open a PR to `redesign` with `gh` (`C:\Program Files\GitHub CLI\gh.exe` if it is not on PATH). The description covers the scope, what you checked (summaries of real command output), and how to verify it (pages, viewports, states, steps). Don't commit screenshots. Don't edit `CHANGELOG.md`: the orchestrator keeps it.
6. **Review rounds.** The orchestrator reviews on GitHub: comments on lines plus one summary whose first line is the verdict. In a fix round, read every open thread, fix, push, and reply in each thread: what you changed, with the commit hash, or why you disagree. Never resolve threads yourself.
7. **Signatures.** Everyone writes from the same GitHub account, so every comment starts with a signature: `[coding-agent T03]` (your task number) for you, `[orchestrator]` for the orchestrator.
8. **Never merge** and never rewrite pushed history. To pick up newer `redesign` work, merge `origin/redesign` into your branch.

## Non-negotiable rules

1. **Scope.** Do only your task and edit only the files your brief allows. Shared surfaces (`styles/tokens.css`, `astro.config.ts`, `package.json`, the lockfile, `layouts/`, `HomePage.astro`, CI, shared components owned by another task) change only when your brief says so; otherwise ask in the PR.
2. **No `any`.** Parse untrusted data (HTTP, env, provider responses, storage, `data-*` JSON) with zod or explicit narrowing.
3. **Layering.** `apps/server/src/domain` has no Express, SQLite, `fetch`, or `process.env`. `apps/web/src/lib` has no DOM. `web` and `server` never import each other; both may import `@portfolio/contracts` (web: no `/schemas`). UI, logic and data stay apart: components render, `scripts/` wire the DOM, `lib/` decides, `content/` and `i18n/` hold the words.
4. **Server TypeScript runs with Node type stripping.** Erasable syntax only: no `enum`, `namespace`, or constructor parameter properties. Relative imports end in `.ts`. Use `import type` for types.
5. **Security.** No `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`set:html`/`eval` (one approved exception: JSON-LD in `components/seo/Seo.astro`, `docs/security.md` §3). Untrusted text goes in via `textContent`. Prepared SQL statements only. Never log message bodies, emails, names, IPs, or secrets. **Never put the owner's real phone number anywhere in the repo, a PR or a comment** (code, content, fixtures, docs, screenshots); it exists only in the API env (`CONTACT_PHONE`, ADR-0015) and is shown only after the Turnstile check. Use `+48000000000` in fixtures. Secrets never go in `PUBLIC_*` vars or client code.
6. **CSP compatibility.** No `style="…"` attributes, no `define:vars`, no inline event handlers. Dynamic styling via `element.style.setProperty('--var', …)` or `data-*` attributes.
7. **Design.** Match the prototype's look, but never copy its code, structure or styles: it is a mock with weak code, and the current app's behaviour, states and data flow stay. If the prototype lacks a state the app has (loading, empty, error, disabled), keep the state and design it in the same style. Tokens only (`styles/tokens.css`): no hard-coded colours, spacing, type sizes, radii, shadows or durations; every colour must work in the light and the dark theme. **Never nest cards**: no card, panel or framed element inside another. Reuse the existing components and helpers before writing new ones.
8. **Animation and performance.** Motion code lives in its own modules (`scripts/` for the DOM, `lib/` for the maths), never inside form or data scripts. Use the shared frame loop: it stops when nothing moves, nothing is visible, or the tab is hidden. Animate `transform` and `opacity`; no layout reads inside a frame loop; no per-pixel work in JavaScript (drawing that heavy belongs in WebGL); static decoration is a pre-rendered image, not a live filter. Every animation has a reduced-motion version and a version without WebGL or JavaScript. The bar for every animated section: with the CPU throttled 4×, an average of at least 60 fps and 95 % of frames under 20 ms. Text and controls render before any decoration loads.
9. **i18n.** No hard-coded UI strings. Add EN **and** PL to the area's message module or content file.
10. **Accessibility.** Semantic HTML, keyboard support, visible focus, reduced-motion and forced-colors support, AA contrast in both themes, axe clean.
11. **Tests.** Deterministic. Unit tests next to the code (`*.test.ts`) for logic in `lib/`. E2E tests check user and data flows (e.g. a visitor leaves a note, it appears, and it survives a reload), never looks (colours, sizes, positions, stretching). No real network, credentials, or paid APIs.
12. **Dependencies.** Only those your brief lists, with exact versions (`pnpm add -E`). Remove what nothing uses.
13. **Honesty.** Never claim a check passed or a file exists without verifying it in this session. Report gaps in the PR.
14. **Comments only where they are needed**: where the code is not obvious, e.g. a function whose purpose, reason or trick isn't clear from its name and body. Keep them short: one line, two at most. Explain _why_, not _what_. No comments that repeat the code, no commented-out code, no dead code.
15. **Commits.** Conventional Commits with the task number, e.g. `feat(web): orbiting skills [T09]`. Commit messages in English.
