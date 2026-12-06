---
title: Long runs and known leaks
korean: 긴 작업과 알려진 누수
eyebrow: Things that silently stop, and one that silently grows
order: 7
---

## Parallel sessions

- **A sleeping Mac does no work.** On 2026-12-03 five side sessions were started and the lid closed five minutes later; nothing happened for seven hours (`pmset -g log` shows it). Before leaving a long run going, say that it runs only while the Mac is awake and the lid is open, and count awake time, not wall-clock time, when giving timings. The app's keep-awake setting is Heewon's to change.
- **A batch of parallel sessions burns usage many times faster than one.** On the same day five builders ran the account out mid-run and every session stopped, the lead included. Before starting or resuming more than one, check usage (`get_usage`), tell Heewon what is left and what a builder has been costing, and let him choose how many run at once. Ask builders to land a first pass early so a stop loses nothing.

## The crow-cap texture leak

**As of 2026-12-03,** the hall's crow-feather cap (Haemosu's head piece, `head: { relic: 'crow-cap' }` in `src/lib/stage/build/attireHall.ts`) paints a new 256×512 normal map for every figure, and the shared `cast/actor.ts` `dispose()` does not free it. In any game that builds Haemosu, `renderer.info.memory.textures` rises by one on every Again.

Games work round it themselves: the Pavilion (`src/lib/games/pavilion/game.ts`) collects every texture its figures' materials hold and disposes them all. The real fix belongs in the shared actor or hall code, with the author's OK. If a game's texture count climbs, check for the crow-cap, or another relic that paints textures, before hunting elsewhere.
