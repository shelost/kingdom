---
title: The error page
korean: 없는 쪽
eyebrow: What a dead link shows, and the one thing it teaches
order: 12
---

**Built by Claude on 2026-12-12; the words are Claude's until Heewon changes them.** `src/routes/+error.svelte` is what any address the app cannot serve shows. Before it, a dead link showed SvelteKit's bare "404 Not Found".

It says which of three things happened, in English and Korean, and gives the ways back (Home, the chronicle, the wiki, the map):

| When | Mark | Says |
|---|---|---|
| The address is not ours (404) | 未詳 미상 | This page is not in the chronicle. |
| The device is offline | 不通 불통 | The road is cut. |
| The page failed (anything else) | 誤 오 | Something went wrong on our side. |

The marks are cut in Stele, as Korean hanja are (see [Stele](../art/stele-font.md)).

**RECORD:** the 404's note cites the Samguk Sagi, whose geography ends (book 37) with a list headed 三國有名未詳地分: places of the three kingdoms whose names remain but whose ground is unknown. The page gives no count of them, because none was checked. 不通 and 誤 are plain words, not quotations.

Keep it small. The page must draw when the rest of the app has failed, so it imports nothing from the story and fetches nothing.
