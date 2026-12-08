---
title: How the map is drawn
korean: 지도 그리는 법
eyebrow: Layers after the six, true ground, true places, and today's map on top
order: 8
---

The 3D map is where a reader learns where things were. These are the rules that run between its files (`MapApp.svelte`, `MapScene.svelte`, `mapFeatures.ts`, `borders.ts`, `worldRelief.ts`).

## The layers follow the six

**CANON** (Heewon, 2026-12-08). The map's Type row mirrors [the six layers](six-layers.md), where a layer has ground to show:

- **Topographical**: the land itself. The Great Spine no longer gets a drawn line: higher ground is painted lighter (`reliefPaint`'s `lift`), so the spine shows by itself.
- **Political**: nations, cities, tribes.
- **Military**: fortresses (a castle mark), the Western Wall (천리장성), and the strategic places. These are the narrow ground a war turns on, the way the goat path did at Thermopylae: passes, fords, ambush valleys, landing shores. A place someone warned must be held is drawn in alarm red. The Charcoal Pass and the White River shore are both, because Seongchung (656) and Heungsu (660) named them. **RECORD**: Samguk Sagi, Baekje Annals; the record glosses Chimhyeon as the Charcoal Pass and Gibeolpo as the White River.
- **Economic**: ports (an anchor) and the sea roads, drawn as dots in the kingdom's colour that move the way the ships went.
- **Mythical**: the gods on their mountains, a gold light over every mountain where a god lives, Momal's flame.

Every kind of place has its own mark: a triangle for a mountain, a castle for a fort, an anchor for a port, a saddle for a pass, wave strokes for a ford, crossed swords for a field or ambush valley, a small diamond for a site inside a city.

## Places stand where they were

Each place with a known site has a lon/lat in `PLACE_GEO`. A place is tagged **record** (surveyed, standing or dug), **approx** (scholars disagree; this is the leading reading) or **story** (the chronicle's own). The note shows on hover. A city's own sites stand apart from it, but appear only when the view comes close (`SUB_K`): the Falling Flowers Cliff and Gudeurae under Busosan in Sabi, and the Moon Palace and Radiance Fortress in Surabol. From afar, the city's one mark speaks for them. The wiki lists them on the city's page.

## True ground

Close views load terrain tiles of about 280 m (`static/terrain/`, `scripts/bake-map-terrain-tiles.mjs`). They are averaged, not pulled toward the peaks, so a range keeps its real width and a valley stays a valley. The peninsula is drawn at about 9× true height from afar, easing to under 2× at the closest view. A ridge round Gyeongju is a hill, not an Alp.

## Goguryeo's north

**RECORD / approx.** Goguryeo's north stops on the Songhua plain. The widest scholarly reading (Im Gi-hwan) takes in Nong'an and Changchun after Buyeo surrendered in 494. The Northeast Asian History Foundation's map (Song Ki-ho) stops nearer Jilin. Neither reaches Harbin or the Amur, as some later maps do. So Jilin is drawn as held and Nong'an as disputed. North of them, the upper Songhua (Songyuan) and the Lalin river (Yushu) stay Buyeo's and then the Mulgil's: the line tops out near 45°N.

## Today's map on top

The Modern toggle on the map panel's head lays today's borders (Natural Earth, `src/lib/data/modern-map.json`, `scripts/build-modern-layer.mjs`) and city names over the old map. They are drawn in a plain sans in cool grey, so they are never mistaken for the chronicle's names.

## The Five Maidens

**INVENTION** on a place name. Onyeosan (오녀산) is real, and its name is said to come from five maidens. Five goddesses, one for each of Goguryeo's five tribes (the five tribes are **RECORD**, Records of the Three Kingdoms, Wei book), each in her tribe's direction colour, stand on its mesa in the Gods view and in the hall of dress.
