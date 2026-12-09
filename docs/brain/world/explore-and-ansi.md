---
title: Explore, and Ansi's true size
korean: 탐험과 안시성
eyebrow: Walking every stage as one of the cast; Ansi made small, cold and Goguryeo
order: 20
---

## Explore (CANON, Heewon 2026-12-09)

Every 3D stage has a big white **Explore** button. It asks who to be (any figure of the hall of dress, `castAll()` in `src/lib/games/cast/kits.ts`), then drops that figure onto the place where the current view was looking. "We don't need gameplay, just simple environment interaction": run, sprint, jump, climb, swim and look about, like an open-world game, and nothing to win.

- **The body** is the games' actor (`makeActor`), so the clothes, head piece and weapon are the hall's: the hall stays the one place dress is decided.
- **Collision is read off the site**, so a new stage needs nothing of its own (`src/lib/stage/explore.ts`). The ground is the site's height field. Every solid mesh is cut into triangles on a 3 m grid, which is the floor and the walls. Not solid: trees, crowds, cloud, mist, water, flags, tents, ground cover. A small, finely made thing (a figure on its stand, a crown) is run into as its box, so the halls stay quick.
- **Climbing**: push into a wall for a moment and the body climbs it, pulling itself over the top. Space kicks off the wall. The land itself is never too steep to go up.
- **Controls**: W A S D or the arrows, Shift to sprint, Space to jump, drag to look, scroll to come closer, R to go back to the start, Esc to leave. On a touch screen the left half is a stick and a round button jumps.
- While exploring, the bars and the side panel step aside, and so does the assistant's button (the same `in-game` class the games use).

## Ansi (2026-12-09)

Heewon: it was "too wide and large and it loses realism", and should be colder.

- **RECORD**: the usual identification is the Yingchengzi (英城子) mountain fortress, about 7.5 km south-east of Haicheng, in the Qianshan foothills: walls on a horseshoe of ridges round a valley that opens to one side (Encyclopedia of Korean Culture; others place Ansi at Fenghuangcheng or Gaizhou). The Tang raised an earthen mound at the south-east corner and the defenders raised their wall against it.
- **RECORD**: Taizong turned back in the ninth month of 645 because the Liaodong cold came early, the grass withered and the water froze (Zizhi Tongjian 198). So the stage shows that autumn: oaks gone rust and brown, the grass straw, a cold blue haze, grey rock on the high ground behind.
- **INVENTION (estimate)**: the ring is now drawn a couple of kilometres round (it was about three), with a low battered wall, square bastions with no towers on them, and one plain gate. It had read as the Ming Great Wall. No measured circuit for Yingchengzi was found, so the exact size is ours.
- The summit's red halls stay the board's invention, as before.
