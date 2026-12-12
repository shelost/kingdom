---
title: The stage's index
korean: 무대 색인
eyebrow: One panel to find every hall, place and piece
order: 14
---

**Built by Claude on 2026-12-12 at Heewon's ask ("all halls and objects easy to find"); the layout is Claude's until Heewon changes it.**

The 3D stage (`/stage`) has **one** place to browse and search: the panel on the right (a sheet from the foot on a phone). It replaced the Places/Halls card tabs (2026-12-12), the left Guide and the pills for sort, layout and filter.

- **Search at its head.** `/` or ⌘K opens it. It finds sites, a hall's rows ("Money", "Helmets"), pieces in every hall, battles and cameras, in English or Korean, and jumps there: a row opens its hall under the category sort and flies to it; a piece opens its hall and brings it forward.
- **Three tabs: Places, Things, Culture** (CANON, Heewon 2026-12-12; see [a lived-in world](../world/a-lived-in-world.md)). `StageIndex.svelte` lists one at a time:
  - **Places**: the grounds by the kingdom whose banner flies over them (Silla, Baekje, Goguryeo, Gaya, Buyeo and Jolbon, Tamla, abroad, the realms of myth), oldest first. The docked map (`StageAtlas`) is one tap away, and the full-screen map of towns stays.
  - **Things**: the halls in the museum's order with their counts. The open hall is a page of its own under Things, with "All halls" to go back.
  - **Culture**: the scenes of how people lived, by topic (food, rites, crafts, trade, stores, roads, Tamla). The Royal Guilds, Gukdong Daehyeol, the ironworks, the kiln, the post station and the farmstead are here, not under Places.
- **The open hall**: its name, count, years and the Record/Invented mark; the arrange controls (sort as one menu, stairs or museum, all or the one-of-a-kind); the plan; then its rows, folded, each with its nations' dots and count. A row opens to its pieces and flies the camera there.

## Why it takes new things without changes

- A new **site** shows from `src/lib/stage/sites.ts` alone. Its tab is its `category` (`'places' | 'things' | 'culture'`); without one, `categoryOf()` reads `group` (halls and studios are Things, every other ground a Place). A Culture scene also takes a `topic` from `CULTURE_TOPICS`; one not listed there shows under Other. A place whose banner no shelf names yet lands under "Elsewhere".
- A new **hall** shows when it is in `sites.ts` with `group: 'halls'`, and its pieces once its builder is listed in `hallIndex()` (`src/lib/stage/build/index.ts`).
- A new **row** is a new key in the hall's `categories` (`HallSpec`): `hallNames()` in `hall.ts` reads the rows from there, for the index and the search.

## Type scale

Everything that floats over the scene uses five sizes, set on `.stage`: `--t-title` 1.25rem, `--t-name` 0.92rem (Korean names, serif), `--t-piece` 0.86rem, `--t-ui` 0.8rem, `--t-meta` 0.7rem. Korean name first in the serif, English quiet beneath or beside it. No all-caps labels.
