# Real surroundings on the stage

**CANON** (Heewon, 2026-12-09): a 3D site of a real place stands in its real surroundings. An empty plain or a ring of far-off mountains makes the whole scene look fake. Before rebuilding a site, look at photographs of the remains from every side and from the top, then model what is really round it: the near ridges, the river and its gorge, the farmed flats, the colour of the rock.

## Jolbon (Onyeosan)

**RECORD** (survey and photographs, checked 2026-12-09): a flat-topped mountain about 820 m high, its summit plateau about 1,500 m north to south by 300 m east to west. Cliffs of tan and ochre sandstone more than 200 m high ring it on the east, west and north, with a steep slope on the south. They stand on a densely wooded foot. Wooded ridges come in close on every side, and the peaks to the north and east are joined to the mountain. The Hun comes down through gorges past its foot into the farmed Huanren basin to the south-west. The lake seen from the top today is a 20th-century reservoir; in Goguryeo's day it was a river valley.

On the stage (`buildJolbon` in `src/lib/stage/build/kingdoms.ts`) the summit stands 330 m over the plain: a wooded foot of 120 m (the `foot` option on a recipe hill), then a near-sheer cliff band in level beds of sandstone. The ka quarters (**INVENTION**) sit on the flat beyond the foot.

## The Myth switch

**CANON** (Heewon, 2026-12-09): a real place can carry a myth layer behind a Myth switch, on by default as on the map. The switch shows only on a site that has a layer (`myth` on a recipe, built with `giants` in `myths.ts`: hall-of-dress figures drawn huge and see-through, moving in the wind). No site has one yet. The Five Maidens were tried on Onyeosan and removed for good the same day; see [the map note](the-map.md).

## Switching sites

A site already built and parked (`siteCache.ts`) appears at once when you come back to it. Only a fresh build plays the rise out of the plain, because the rise covers the time the build takes.
