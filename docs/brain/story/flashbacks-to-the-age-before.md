---
title: Every series looks back at the age before it
korean: 앞 시대의 회상
eyebrow: Flashbacks for parallels, one era back
---

**CANON** (Heewon, 2026-12-17): each story carries flashbacks and tales of the previous era, to make the story more interesting and to offer parallels.

| Series | Flashbacks to |
|---|---|
| **King for All** (삼한왕검) | Korean history up to that point: the founders, Gojoseon, the early kings of each kingdom |
| **The God King** (후삼제왕, outline `husam`) | Unified Silla, and a few from Balhae (Jang Bogo and the like) |
| **Kingmaker** (태종대왕, outline `reignmaker`) | Goryeo |
| **Breaking** (대한사람, outline `our-land`) | Joseon: Yi Sun-sin, Danjong, Sejong the Great, the Imjin War, the Byeongja war and more |
| **Kingdom of YHWH** (야훼의 나라, outline `kingdom`; first called Kings, then Kingdom of the Lord) | Back through Creation, Genesis, Exodus, the Judges, Ruth and David |

**Why.** A flashback set beside the episode it echoes lets the reader see a pattern no single age shows: a calf at Sinai beside Yarobam's calves, Munmu's sea tomb beside the God King's coronation.

**How it shows in the code.** An outline episode with `flashback: true` (`src/lib/outlines/types.ts`) is told as memory from inside the surrounding episode. It is placed right after the episode it parallels, and its last beat names the parallel. The timeline puts flashback events under the group `Before`.

**Kingdom of YHWH** is framed by an exile. Yehoyakin, carried to Babylon in 597 BC at eighteen, tells a guard the story from the first light. Its last flashback is the promise of a house for David forever (2 Samuel 7): every king fails, and the promise stands. The frame is INVENTION. The flashbacks keep to the biblical text, quoted from the King James Version.
