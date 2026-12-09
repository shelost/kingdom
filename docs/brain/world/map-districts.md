---
title: Inner divisions on the story-era map
korean: 나라 안의 구획
eyebrow: Faint shades, not frontiers
order: 13
---

**CANON (2026-12-09, replaces the cell shading of 2026-12-08):** in the story's years each kingdom's inner divisions are soft **gradient spots** in its own colour, clipped to its land, with no lines. Big divisions alternate a lighter and a darker spot so neighbours read apart. Data in `src/lib/districts.ts` (`paintDistrictSpots`), called from `cosmosLayer.ts`; labels in `MapScene.svelte`.

- **Goguryeo:** five large spots, roughly equal: the Inner (內部), Western, Northern, Eastern and Southern commanderies (~230–250 km each).
- **Baekje's great clans:** small warm spots (~20 km) on each clan's home seat. The label is only the clan's name in its own characters, written vertically, like a seal (沙宅, 苩, 眞牟, 木刕, 燕比, 安).
- **Baekje's provinces and Silla's ju:** medium spots.

**Goguryeo: the five bu (五部)**
- **RECORD:** the bu existed as lineages and as parts of the capital: Gyeru, Sono, Jeolno, Sunno and Gwanno, also named by direction (內·東·西·南·北部).
- **INVENTION:** the five equal regional commanderies drawn over the country are a reader's shorthand, not a recorded map.

**Baekje: the great clans' home seats, after the Namu Wiki article 대성팔족**
- **RECORD:** Sa at Sabi; Baek at Ungjin; Jin at Yeongi, from the 673 stele.
- **APPROX:** Mok at Jiksan; Yeon at Daedu.
- **INVENTION:** Ahn at Hanbat.
- **RECORD (approx):** the king's provinces (方) in the south, Gosa and Gujiha. Gujiha's site is disputed.
- **No seat drawn:** Hae's old seat was lost with Hanseong in 475, and Guk's is unrecorded.

**Silla: the ju of the 640s–670s**
- **RECORD (Samguk Sagi):** the Royal City, Sang-ju, Aryang-ju (642), Hansan-ju, Usu-ju (637) and Haseo-ju (639).

Spots never become borders: keep them vague rather than inventing lines.
