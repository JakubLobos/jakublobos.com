@AGENTS.md

## Claude Code specifics

- Subagents: `task-implementer` (Opus, medium effort) implements one task in its own worktree and opens a PR; the orchestrator (Opus, xhigh effort) writes the briefs, reviews on GitHub, merges into the integration branch and keeps `CHANGELOG.md`. Dispatch implementers with `isolation: "worktree"`.
- UI icons are inline SVG components (`aria-hidden`, `currentColor`, e.g. `components/ui/CheckIcon.astro`), never emoji or emoji-style glyphs.
