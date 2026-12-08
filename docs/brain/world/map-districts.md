---
title: Inner divisions on the story-era map
korean: 나라 안의 구획
eyebrow: Faint shades, not frontiers
order: 13
---

**CANON (2026-12-08):** in the story's years the politics map shows each kingdom's inner divisions, but vaguely and subtly. Each map cell goes to the nearest seed of its own kingdom and takes a slightly lighter or darker shade of that kingdom's colour. No lines are drawn. Small italic names appear only when the map is zoomed in. The data lives in `src/lib/districts.ts`, the shading in `cosmosLayer.ts` (`districtShade`) and the labels in `MapScene.svelte`.

**Goguryeo: the five bu (五部)**
- **RECORD:** the bu existed as lineages and as parts of the capital: Gyeru, Sono, Jeolno, Sunno and Gwanno.
- **INVENTION (approx):** spreading them over the country as regions is shorthand.

**Baekje: the great clans' home seats, after the Namu Wiki article 대성팔족**
- **RECORD:** Sa at Sabi; Baek at Ungjin; Jin at Yeongi, from the 673 stele.
- **APPROX:** Mok at Jiksan; Yeon at Daedu.
- **INVENTION:** Ahn at Hanbat.
- **RECORD (approx):** the king's provinces (方) in the south, Gosa and Gujiha. Gujiha's site is disputed.
- **No seat drawn:** Hae's old seat was lost with Hanseong in 475, and Guk's is unrecorded.

**Silla: the ju of the 640s–670s**
- **RECORD (Samguk Sagi):** the Royal City, Sang-ju, Aryang-ju (642), Hansan-ju, Usu-ju (637) and Haseo-ju (639).

Cells are coarse, so a seed too close to another (Jin, Yeon) may win no cell and shows as a name only. Keep it that way rather than inventing borders.
