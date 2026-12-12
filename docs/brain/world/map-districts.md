---
title: Inner divisions on the story-era map
korean: 나라 안의 구획
eyebrow: Faint shades, not frontiers
order: 13
---

**CANON (2026-12-09, replaces the cell shading of 2026-12-08):** in the story's years each kingdom's inner divisions are soft **gradient spots** in its own colour, clipped to its land, with no lines. Big divisions alternate a lighter and a darker spot so neighbours read apart. Data in `src/lib/districts.ts` (`paintDistrictSpots`), called from `cosmosLayer.ts`; labels in `MapScene.svelte`.

- **Goguryeo:** five large spots: the Inner (內部), Western, Northern, Eastern and Southern commanderies (150–260 km each), each seated on a great city of its quarter of the late kingdom (below).
- **Baekje's great clans:** small warm spots (~20 km) on each clan's home seat. The label is only the clan's name in its own characters, written vertically, like a seal (沙宅, 苩, 眞牟, 木刕, 燕比, 安).
- **Baekje's provinces and Silla's ju:** medium spots.

**Goguryeo: the five bu (五部)**
- **RECORD:** the bu existed as lineages and as parts of the capital: Gyeru, Sono, Jeolno, Sunno and Gwanno, also named by direction (內·東·西·南·北部).
- **RECORD:** after Jangsu moved the court to Pyongyang in 427, the five bu were the five quarters of Pyongyang where their nobles lived.
- **INVENTION:** the five regional commanderies drawn over the country are a reader's shorthand, not a recorded map. The record names provinces under fortress governors (褥薩), but does not tie them to the bu.
- **The Inner bu holds Onyeosan** (CANON, Heewon 2026-12-11: "expand the central commandery to include Five Maidens Mountain"). In the Gungnae years (53–426) its ground reaches west over the Hun river to take in Onyeosan (오녀산, Five Maidens Mountain) and Jumong's first fortress Holbon. **RECORD:** Jumong built Holbon beside the Hun river (Samguk Sagi); **APPROX:** Onyeosan as the site. **INVENTION:** where the line runs. The Sono bu's early seat moved west to the upper Hun river (marked a reading), so Holbon is not in two grounds. The goddesses stay gone ([the map](the-map.md)): this is ground, not a god. In `districts.ts` the shared corners A1 and A4 sit at 125.15°E so the neighbours' edges follow.
- **Their seats** (CANON, Heewon 2026-12-09, from late Goguryeo's capitals; a reading): the **Inner** bu is Pyongyang itself and the Daedong basin, since the capital is its own ground. It was placed on Gungnae until then, which was wrong for the story's years. The **North** is on the old Yalu heartland, Gungnae with Hwando, up toward the Buyeo fortress. The **West** is on Yodong and Ansi. The **South** is on Goguryeo's own Hanseong (Jaeryeong), reaching the Han until 553 and then held behind the Yesong and the Imjin. The **East** is on Chaekseong (Hunchun) and the Okjeo coast. The map's old "Central" town between Gungnae and Pyongyang is gone: the Central Commandery's chair is in Pyongyang (`central` in `places.ts`).

**Baekje: the great clans' home seats, after the Namu Wiki article 대성팔족**
- **RECORD:** Sa at Sabi; Baek at Ungjin; Jin at Yeongi, from the 673 stele.
- **APPROX:** Mok at Jiksan; Yeon at Daedu.
- **INVENTION:** Ahn at Hanbat.
- **RECORD (approx):** the king's provinces (方) in the south, Gosa and Gujiha. Gujiha's site is disputed.
- **No seat drawn:** Hae's old seat was lost with Hanseong in 475, and Guk's is unrecorded.

**Silla: the ju of the 640s–670s**
- **RECORD (Samguk Sagi):** the Royal City, Sang-ju, Aryang-ju (642), Hansan-ju, Usu-ju (637) and Haseo-ju (639).

Spots never become borders: keep them vague rather than inventing lines.
