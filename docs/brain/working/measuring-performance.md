---
title: Measuring performance
korean: 성능 재기
eyebrow: Per-route weight, the production preview, and what only a build shows
order: 4
---

The audit of 2026-12-05 and 2026-12-06 is written up in `docs/performance.md`: what changed, what it saves, and what is left. This note is how to get numbers again.

- **Per-route JavaScript weight:** `npx vite build` fails at the adapter (see [Checks and the build](checks-and-build.md)) but still writes the client bundle. Then `pnpm budget` (`scripts/route-budget.mjs`) prints each page's gzip JavaScript against the saved baseline.
- **Production preview:** the failed build still leaves the server output, so `vite preview` works. Launch entries `prod-preview` (port 4173) and `dev-perf` are in `.claude/launch.json`. Images under `/r2/` 404 in the preview because it has no proxy.
- **Only a build shows the real loading path.** In dev the whole story script is loaded, so dev always looks heavier. The reader's one-episode-at-a-time path (`$lib/storyScript`), the icon-font subset and the service worker run only in a build. Check them in `prod-preview`, not in dev.
- **R2 from the shell:** this network's DNS can sink `pub-….r2.dev`. Resolve through 1.1.1.1 and pass `curl --resolve <host>:443:<ip>`.
- **Load times in the report are arithmetic from sizes, not stopwatch readings.** The report lists what was not measured.
