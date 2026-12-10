# Real surroundings on the stage

**CANON** (Heewon, 2026-12-09): a 3D site of a real place stands in its real surroundings. An empty plain or a ring of far-off mountains makes the whole scene look fake. Before rebuilding a site, look at photographs of the remains from every side and from the top, then model what is really round it: the near ridges, the river and its gorge, the farmed flats, the colour of the rock.

## Jolbon (Onyeosan)

**RECORD** (survey and photographs, checked 2026-12-09): a flat-topped mountain about 820 m high, its summit plateau about 1,500 m north to south by 300 m east to west. Cliffs of tan and ochre sandstone more than 200 m high ring it on the east, west and north, with a steep slope on the south. They stand on a densely wooded foot. Wooded ridges come in close on every side, and the peaks to the north and east are joined to the mountain. The Hun comes down through gorges past its foot into the farmed Huanren basin to the south-west. The lake seen from the top today is a 20th-century reservoir; in Goguryeo's day it was a river valley.

On the stage (`buildJolbon` in `src/lib/stage/build/kingdoms.ts`) the summit stands 330 m over the plain: a wooded foot of 120 m (the `foot` option on a recipe hill), then a near-sheer cliff band in level beds of sandstone. The ka quarters (**INVENTION**) sit on the flat beyond the foot.

## The Han Fortress (Pungnap and Mongchon)

**RECORD** (survey, OpenStreetMap positions, checked 2026-12-09): both forts stand on the **south** bank of the Han in today's Songpa. Pungnap is a long rammed-earth oval about 3.5 km round, its walls some 43 m thick at the foot, lying north–south along the river; its west wall faced the water and was lost in the flood of 1925. Mongchon is a ring of about 2.3 km along the slopes of a low hill (about 30 m), 700 m to the south, with the Seongnae stream between them; its north gate is excavated, with roads up to 10 m wide inside it and cart ruts running toward the gate (2014, 2018). Before the works of 1971 the Han split round Jamsil island: the wider Songpa arm ran south past the forts (Seokchon lake is its remnant), the Sincheon arm north. Across the river Achasan (287 m), Yongmasan and Mangusan make one ridge, with Goguryeo's redoubts on it. Namhansan (about 500 m) walls the south-east, Geomdansan (657 m) stands over Hanam to the east, Daemosan and Guryongsan lie to the south-west, Gwanaksan and Cheonggyesan far to the south, and Bukhansan (836 m) 18 km to the north-west. The Seokchon stepped stone tombs lie south of the Songpa arm.

Until this date the stage had Mongchon on a 74 m bluff **across** the river and Bukhansan 3 km away. `buildWirye` in `src/lib/stage/build/wirye.ts` now follows the survey; the red two-tier gate and the halls inside are still the chronicle board's (**INVENTION**).

## Which sites are furthest from the real ground

Judged from the code against the geography on 2026-12-09, worst first. Fix them in this order.

1. ~~The Han Fortress~~ (done the same day).
2. **Mugun (Tamla)**: the compass is turned. The sea lies east and Hallasan north-west, but Jeju's old town faces the sea to the north with Hallasan 17 km south and oreum on the slope between.
3. **Ansi**: the open plain and the approach should be checked against Yingchengzi. Haicheng and the Liao plain lie to the west-north-west, with the Qianshan foothills to the east, and the stage may have them the other way round.
4. **Daming Palace**: the Qinling stand 15 km off. They are about 45 km away across the Wei plain, with Lishan 25 km to the east.
5. The rest (Wolseong, the Hwarang yard, Sabi, Daeya, Pyongyang, Yodong, Asuka, Geumgwan, Buyeo, the Taehak, the Guilds) have the right mountains in roughly the right places. They need a check against photographs, not a rebuild.

Chek is left out: its granite pinnacle above a sea of cloud is the chronicle board's picture, and where Chek really stood is in dispute.

## The Myth switch

**CANON** (Heewon, 2026-12-09): a real place can carry a myth layer behind a Myth switch, on by default as on the map. The switch shows only on a site that has a layer (`myth` on a recipe, built with `giants` in `myths.ts`: hall-of-dress figures drawn huge and see-through, moving in the wind). No site has one yet. The Five Maidens were tried on Onyeosan and removed for good the same day; see [the map note](the-map.md).

## Switching sites

A site already built and parked (`siteCache.ts`) appears at once when you come back to it. Only a fresh build plays the rise out of the plain, because the rise covers the time the build takes.
