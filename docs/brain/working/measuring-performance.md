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
- **3D cost needs a real GPU.** `node scripts/cdp-profile.mjs <url> --ready --gl --prof out.cpuprofile` drives headless Chrome on Metal over the DevTools protocol: build time from `__perf`, how long until frames run smooth, shader programs linked, and a CPU profile; `node scripts/cpuprofile-top.mjs out.cpuprofile` lists the hot functions. A run's own Chrome profile is fresh, but after the first run of the day the system's Metal cache is warm, so a first visit's shader stall (19.8 s in the crowns hall) shows only once.
- **To prove a build change draws nothing new,** hash every built site's geometry in Node before and after (the halls build under Vitest with a stand-in canvas; the hall of dress needs `loadBodies`, and `GLTFLoader.loadAsync` hangs in Node, so patch it to `fetch` plus `parseAsync`). For canvas work, compare pixel hashes in the browser against the old code. Found on 2026-12-09.

## Scrubbing the map's year (2026-12-10)

Heewon found the bottom timeline slow and clunky. What a year step cost, and the rules that came out of it (all CANON for this codebase):

- **Never read a drawn canvas in a loop.** `getImageData` stalls on the GPU every call. The river colour (`seaAtMouths` in `cosmosLayer.ts`) read one pixel at a time, up to ~40 reads a river on every repaint; it now reads its few pixels in one go and is cached per sheet, since it follows the sea, not the year. The rim walls' colour reads (`CosmosLayer.svelte`) run only when their inputs change, and never while the knob is held.
- **Scene props pass through one memo each** (`KitStage.svelte`). A spread (`<Scene {...props} />`) hands a scene one object; a new object on every change made every prop look changed, so a year step rebuilt the map's ground, water and close relief meshes (a third of a second, mostly GPU upload). The proxy must check keys untracked: a spread asks `key in props` before every read, and a tracked check brings the whole-object dependency back.
- **A gesture's knob never waits on the map.** While the knob is held (or the year plays), `scrub.active` (`$lib/scrub.svelte`) is on: the knob, year, era and event follow the pointer at once, the map is handed a year only after the knob's frame has painted, at most every other frame, and it draws only the years the borders change in (`settledYear`). On release it lands on the exact year.
- **Measured on Metal** (headless Chrome, `--use-angle=metal`, synthetic drag): a pointer move now costs under 1 ms; a year handed to the 3D map went from ~380 ms of main thread to ~130 ms, and steady steps do no canvas reads. SwiftShader numbers are useless for this; it serializes every readback.
