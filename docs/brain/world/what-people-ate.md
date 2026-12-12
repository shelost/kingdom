---
title: What people ate, and the work of a house
korean: 먹고 일하는 살림
eyebrow: The kitchen, the store, the table and the daily work of the Three Kingdoms, as the record and the ground give them
order: 32
---

Found while building the house props (`scripts/blender/manifest/props-house.json`, the relic hall's Daily life row) on 2026-12-12. Each claim is marked **RECORD** (a history says it), **FINDS** (dug up or painted in a tomb), **READING** (our interpretation of the evidence) or **INVENTION** (ours). The culture entries that carry these to readers are `siru`, `maekjeok`, `jang`, `ondol`, `bugyeong`, `innerroom`, `gabae`, `juryeonggu` and `tiles` in `src/lib/culture.ts`.

## The rule

**Grain is steamed, not boiled or fried.** The Samhan kitchen is a clay stove with a fire mouth at the front, a pot hole on top and a chimney at the back. An iron cauldron sits in the hole, and a siru (a steamer with holes in its floor) stands on the cauldron. Rice cake (떡) is made in the siru. Show this kitchen in every kingdom, with each kingdom's own pots.

## The kitchen

- **The stove.** FINDS: clay stove models from the Ji'an tombs and the iron stove from Unsan Yongho-dong tomb 1, both Goguryeo. Each has a fire mouth, a pot hole and a chimney. No measurements were found. The hall's stove (`goguryeo-stove`) is about 78 cm long and 30 cm high, which is a READING.
- **The steamer.** FINDS: siru are among the commonest pots in Three Kingdoms houses, forts and kilns, in every kingdom. Southern siru have two bull-horn handles. Baekje siru often have one central hole with a ring of holes around it.
- **The mural.** FINDS: the Anak tomb 3 mural (357) paints a kitchen with a woman at the stove and a steamer on it, and a meat larder with carcasses on hooks. Its east side chamber shows a mill-house with a treadmill pestle (confirmed). The mural also has a well with a sweep, but which chamber it is in was not confirmed.
- **The warm floor.** RECORD, Old Book of Tang: in winter the people of Goguryeo "make long pits and light a slow fire under them." The smoke from the stove runs under the floor before it leaves the house. See the `ondol` entry.
- **Grinding.** FINDS: saddle querns with rubbing stones come down from the Neolithic, and stone mortars are found widely. When the rotary quern reached the peninsula is **still open**, so treat a rotary quern in a scene as a READING.

## The store

- **Fermenting.** RECORD, Records of the Three Kingdoms 30, on Goguryeo: the people are "good at storing and fermenting" (善藏釀).
- **The wedding gifts of 683.** RECORD, Samguk Sagi (Sinmun): the king's gifts were rice, wine, oil, honey, jang (醬), fermented beans (豉), dried meat and salted fish.
- **Family storehouses.** RECORD: in Goguryeo each family keeps its own small storehouse, the bugyeong. Raising it on posts is a READING.
- **Jars.** FINDS: great stoneware jars, some with combed-wave bands. Silla and Gaya jars are grey, fired hard in tunnel kilns. Goguryeo jars are buff, often with four lugs. The hall's `storage-jars` shows one jar from each.
- **Not yet.** Kimchi with red pepper is about a thousand years later. In this period vegetables are salted and pickled.

## The table

- **Low tables.** Everyone sits on the warm floor, so tables are low. FINDS: Goguryeo murals (Muyongchong, Gakjeochong) show diners on platforms at small tables. Lacquer bowls and fragments of tables come from Silla, Baekje and Gaya tombs and from Wolji. The form of the hall's `lacquer-table` (black top, red rim) is a READING after the later soban.
- **Spoon and chopsticks.** FINDS: bronze spoons and chopsticks were found in King Muryeong's tomb (Baekje, 525). The spoon is the Korean mark; set both.
- **Maekjeok (貊炙).** RECORD, Shiming (about 200): "the whole beast is roasted, and each cuts it with his own knife; it comes from the Hu and the Maek." RECORD, Soushen ji: the Jin court took it up after 265. That the Maek are the Buyeo–Goguryeo line, and that the meat was seasoned before roasting (the root later writers give for bulgogi), is a READING.
- **Drink.** Rice wine in jars, horn cups and stemmed cups (FINDS). Tea: RECORD, Samguk Sagi (Heungdeok 3, 828) says tea had been known since Queen Seondeok's time, and that Daeryeom brought seed from Tang that year and planted it on Jirisan. Keep tea rare and courtly.
- **Light.** FINDS: clay oil lamps on footed stands, and the gilt-bronze wick scissors from Wolji (about 25.5 cm long). Their half-round rims catch the cut wick. A lamp burning late is a sign of rank or of trouble (INVENTION, the chronicle's use).

## Daily work

- **Fields.** FINDS: iron plough shares, U-shaped iron edges for wooden spades, sickles, hoes and rakes, from Gaya, Silla and Goguryeo. Byeonhan iron paid for trade (see [money and trade](money-and-trade.md)).
- **Water and pounding.** The well with a sweep and the treadmill pestle are in the Anak tomb 3 mural (FINDS). The forms in our models are READING.
- **Weaving.** FINDS: clay spindle whorls everywhere. RECORD (with a legendary date): Silla's women spin hemp in two teams for a month before the gabae at the full moon of the eighth month (Samguk Sagi, Yuri 9). The backstrap loom in the hall is a READING. No loom of the period survives.

## Play and feasts

- **The drinking die.** FINDS: the Wolji juryeonggu (found 1975) is an oak die with six square and eight hexagonal faces, each lettered with a forfeit. The original burned during conservation, and the museum copy was made from records. Its size, about 4.8 cm, is from secondary sources.
- **Go.** RECORD: the Book of Zhou says Baekje especially loves go. The Old Book of Tang says Goguryeo loves go and pitch-pot. The Shōsōin board, traditionally linked to Uija, is the hall's `go-board`.
- **Pitch-pot (투호).** RECORD for Baekje (Book of Zhou) and Goguryeo (Old Book of Tang). There is no model yet.

## Where the props go

The props are in the relic hall now. For the walkable Culture scenes the fit is:

| Scene | Props |
|---|---|
| Kitchen | `goguryeo-stove`, `iron-cauldron`, `siru`, `storage-jars` |
| Yard and mill-house | `treadmill-pestle`, `querns`, and the stage builder's well |
| Inner room | `lacquer-table`, `clay-lamp`, `wick-scissors`, `bronze-mirror` |
| Farmstead | `farm-tools`, `loom` |
| Feast | `juryeonggu`, `go-board` |
| Roofs | `lotus-end-tiles` |

All of these models are at true size, with Y up, front +Z and their origin on the floor. Their bounds are in the manifest.
