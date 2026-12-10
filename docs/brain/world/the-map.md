---
title: How the map is drawn
korean: 지도 그리는 법
eyebrow: Layers after the six, true ground, true places, and today's map on top
order: 8
---

The 3D map is where a reader learns where things were. These are the rules that run between its files (`MapApp.svelte`, `MapScene.svelte`, `mapFeatures.ts`, `borders.ts`, `worldRelief.ts`).

## The layers follow the six

**CANON** (Heewon, 2026-12-08). The map's Type row mirrors [the six layers](six-layers.md), where a layer has ground to show:

- **Natural** (자연) and **Elevation** (고도) are two types (CANON, Heewon 2026-12-09; Natural was briefly Topographical's new name the same day). **Elevation** is the relief alone: the heights, the height tint, the hillshade, the lift and the sea surface. **Natural** is what grows and runs on it: land cover, trees, rivers and the land's names (ranges, plateaus, islands), under its **Forests & names** and **Rivers** switches. Either works without the other: Natural on a flat map keeps its cover (`paintCosmos`'s `elevation` flag drops only the tint, shade and lift). The Great Spine has no drawn line: higher ground is painted lighter (`reliefPaint`'s `lift`).
  - **Land cover** (`coverClass` in `worldRelief.ts`), ten kinds of ground, so the peninsula is not one forest (Heewon asked, 2026-12-09): broadleaf woods with Korean red pine on the hills; pine, fir and larch above ~1,100 m and past the Yalu; rice paddies on the valley floors south of the rice line (lat ~39.3); dry fields of millet, barley and beans north of it and on the gentle ground below the hills; grass and scrub on cut-over low hills and the plateau's burnt-over fields (hwajeon); alpine meadow above ~1,850 m and bare rock above ~2,300 m; reed marsh at the river mouths; sand on open shores; tidal flats (getbol) on the west coast. Which hills are cleared comes from value noise, so woods and fields lie in patches. **INVENTION (derived):** read from height, slope and latitude, not from any survey of the 7th century. RECORD behind it: rice in the south and millet and barley in the north fit the Samguk Sagi's harvest notices and archaeology; slash-and-burn on the northern plateaus is attested much later and assumed here.
  - **Seasons** (Natural's Spring · Summer · Autumn · Winter, summer by default): the cover's colours turn (flooded paddies in spring, maples and golden rice in autumn, stubble and bare woods in winter), and the snow line falls with latitude (`snowCover`). In winter Goguryeo's mountains and the Gaema Plateau lie white and the northern plains are dusted; the south is white only on its high ridges. In spring and autumn only the high north keeps snow. Snow is laid over the nations' colours, since it lies on the land whoever holds it. The 3D trees follow: azaleas in spring, red and gold in autumn, bare grey boughs and snow-dusted conifers in winter.
  - **Trees only at the named woods** (CANON, Heewon 2026-12-09): in 3D, small trees stand only where a wood matters (`src/lib/woods.ts`): Gyerim and Sinyurim in Gyeongju (RECORD, Samguk Sagi and Samguk Yusa), the Sea of Trees round Mt. Taebek, the Gaema larch, the Amnok forests, Jirisan, the Taebaek pines, the Halla woods and Busosan. Each carries its name in green italic with Natural on. The rest of the peninsula's forest is the cover's paint, never a carpet of tree models. To add a wood, add it to `WOODS` with its sure-ness and a note.
- **Rivers are water** (2026-12-09): the courses are traced down the real valley floors of the close elevation bake (`scripts/trace-rivers.mjs` → `src/lib/data/rivers-traced.json`; Natural Earth lines guide the big rivers). They are painted in the sea's blue, a thread at the source widening to an estuary, with no dark casing.
  - **Rivers are carved into the land and continuous with the sea** (Heewon asked, 2026-12-09: rivers "carved out from the land itself", not blue lines drawn on it). Each river's water surface only falls from source to mouth and reaches sea level at the coast; a tributary (Bukhan, Nam, Geumho) comes down to its parent's surface where they join. The ground under the water is that surface, and the banks climb steeply from the water's edge back to the land (`carveRiver` in `worldRelief.ts`). The paint fills that carved floor wall to wall (`riverHalf` in `mapTerrain.ts` sets both), in the sea's own colour read off the sheet just offshore of the river mouths, with a darker deep channel down the middle, so a river reads as the sea reaching inland. **INVENTION (derived):** the levels are drawn from the elevation bake along the traced courses and cut deeper than the real channels so they read at the map's scale. Liao lies outside the close bake and keeps its line. Added rivers: Yeongsan, Seomjin, Yeseong, Hyeongsan, Nam and Geumho.
  - **The Black Dragon River (the Amur) is on the map** (CANON, Heewon 2026-12-09), carved into the land like the others. It lies far north of the close bake, where the world's own grid is ~18 km a sample, so no valley can be traced: it keeps its drawn course, smoothed (`scripts/trace-rivers.mjs --far`), projected the way the ground is (`cosmosBase`, not the border fit, which has drifted ~14 units by the mouth), and `worldRelief.ts` gives it a coarser lookup raster of its own. **RECORD**: the Tang books call the river and its people 黑水 (Black River), the Malgal of the Heishui. **INVENTION** for the age: the name 黑龍江, Black Dragon River, is Qing and later; it is kept because it is the name readers know, and the place's text says so.
- **Close relief keeps the wide view's light** (2026-12-09): a close patch reads slope at the Samhan sheet's spacing, and its paint glows a little on its own, so zooming in no longer turns the hills dark.
- **Political**: nations, cities, tribes.
  - **China and Japan are named large in characters** (CANON, Heewon 2026-12-09), on the Samhan map only: the dynasty of the year over China (燕 秦 漢 魏 晉 … 隋 唐 宋, `CHINA_ERAS` in `borders.ts`) and 倭 (Wa) over Japan until 670, 日本 after (the year the Tang record the change, as the label already does). Each sits above its realm's own name.
- **Military**: fortresses (a castle mark), the Western Wall (천리장성), and the strategic places. These are the narrow ground a war turns on, the way the goat path did at Thermopylae: passes, fords, ambush valleys, landing shores. A place someone warned must be held is drawn in alarm red. The Charcoal Pass and the White River shore are both, because Seongchung (656) and Heungsu (660) named them. **RECORD**: Samguk Sagi, Baekje Annals; the record glosses Chimhyeon as the Charcoal Pass and Gibeolpo as the White River.
- **Economic**: ports (an anchor) and the sea roads, drawn as dots in the kingdom's colour that move the way the ships went.
- **Mythical**: the gods on their mountains, a gold light over every mountain where a god lives, Momal's flame.
  - **The holy mountain is marked on the land** (CANON, Heewon 2026-12-09: show which mountain in the relief is the gods'). A gold ring lies on the ground round each god's mountain (Mt. Taebek widest; Narim and Toham, near neighbours, narrowest), under the gold light, so the peak itself reads as the holy one (`holyRings` in `MapScene.svelte`).
  - **Every god has a black outline** (CANON, Heewon 2026-12-09), so a figure stands clear of the painted ground: a black shell behind each solid part, one width on screen at any zoom. Open two-sided cloth, glass and glow stay unlined (`outline` in `CosmosGods.svelte`).
  - **No "Three Goddess Mountains" label** (Heewon, 2026-12-09): Mt. Narim, Mt. Golhwa and Mt. Hyullé are each named where they stand.
- **Population**: one toy figure for every 20,000 people, dropped onto where they lived. They draw in the see-through pass (the close relief paints without a depth test and covered them) and stand the size of a fort's sign (2026-12-09: before, both made the layer look empty).

**CANON** (Heewon, 2026-12-08): the layers are not 3D-only. In 2D, on Samhan, the Ecumene and the World, the Military, Economic and Mythical types draw the same marks as in 3D, seen from above on the flat ground (`groundHere` and `godsHere` in `MapApp.svelte`, `layersOn` in `MapScene.svelte`). Only the Cosmos keeps its gods and sheets for 3D, because Hanul and the beams need the tilt.

Every kind of place has its own mark: a triangle for a mountain, a castle for a fort, an anchor for a port, a saddle for a pass, wave strokes for a ford, crossed swords for a field or ambush valley, a small diamond for a site inside a city.

## One look per layer

**CANON** (Heewon, 2026-12-08: "different layers / categories should look different"; too many names competed). Each layer has its own type, so a reader tells the kinds apart before reading them:

- **Political**: a town upright in warm white; a capital bold, its dot ringed in gold.
- **Natural**: a peak in earth-brown italic, a river in blue italic, a range in spaced capitals.
- **Economic**: a port in a sea-teal sans.
- **Military**: a fortress in small caps. With the layer on, its name sits on a lacquer-red plaque sized by its weight in the wars (`FORT_RANK` in `mapFeatures.ts`: 1, a fort a war turned on; 2, one the record names in a campaign; 3, the rest), and hovering it says why. A strategic place is in ember italic; one someone warned of, on a red plaque.
- **Mythical**: a gold pill with black text, the name in the reader's language alone (Heewon, 2026-12-09). Holy places and gods' names alike; no other layer uses a gold pill. A pill stays beside its own point or waits for a closer view, never pushed off beside another mountain.
- **Fewer words** (Heewon, 2026-12-09: "not so messy and wordy"). No label carries a second-language line: holy sites drop their romanized names and lesser places, ranges drop their romanization, gods are named short (the Dragon King, not "The Dragon King of the East Sea"). Defence lines carry only their rank.

With the Military, Economic or Mythical layer on, the plain towns and peaks step back (smaller, fainter). Capitals never step back.

## The ground speaks too

**CANON** (Heewon, 2026-12-08: "bias toward 3D dioramas in addition to labels").

- **Fortresses are little castles** with the Military layer on: a stone ring with battlements, a gate tower, a command hall, and a flag in the colour of whoever holds the fort that year. A rank-1 fort stands largest. Like the gods they are signs, far larger than the real walls from afar, and they keep one size on screen at every zoom (`MapForts.svelte`; see *One size on screen* below).
- **A pass's road is cut dark through its range**, the road dashed light down the middle, red where someone warned of it. The corridors run along the modern roads through each pass (**approx**). A battlefield is tinted old blood with a hatch (the Hwangsan Plain, Jupil Mountain), the Liao marsh reed olive, a ford's shallows and a landing shore teal (`MapAreas.svelte`; `corridor` and `area` on each strategic place).
- **Glass walls stand on the frontiers** between kingdoms, and they are the first line of defence: a frontier is never also drawn as a defence line (Heewon, 2026-12-09), each face in the colour of the kingdom it faces: the Silla–Baekje line is Baekje yellow from the Baekje side and Silla blue from the Silla side. They stand with the nations' colours off, so the bare relief still shows where a realm ends. Only on land: a frontier across the sea is no wall (`BorderWalls.svelte`, `borderWallsAt` in `borders.ts`).
- **The walls are one sheet, not a dotted line** (Heewon, 2026-12-08, again 2026-12-09). A river, lake or low marsh under the frontier does not break a wall; only a stretch of real sea or an open pass does. The glass has no pane lines. Each frontier is traced as one line on a 2-unit grid of the painted cells, then smoothed, so a wall runs unbroken along the painted border instead of in one piece per cell edge (`borderWallsAt`, `cellGrid` in `borders.ts`).
- **A breach is a gap, not a sign** (CANON, Heewon 2026-12-09: no "Broken" labels). Where an enemy forced the frontier, the wall is simply down for those years (`WALL_GAPS` in `borders.ts`). Daeya, 642–660: the southern corridor of the Silla–Baekje wall, from Daeya to the coast, stands open (the fall is RECORD; the gap's extent is a reading).
- **Goguryeo's wall runs the length of the Liao**, not only where Tang stands across it: wherever a kingdom's land meets a northern people's ground, the wall stands too, its outer face in that people's colour. In the story's years that is the Western Wall facing the Khitan up the Liao, and the northern frontier facing the Malgal.

## Places stand where they were

Each place with a known site has a lon/lat in `PLACE_GEO`. A place is tagged **record** (surveyed, standing or dug), **approx** (scholars disagree; this is the leading reading) or **story** (the chronicle's own). The note shows on hover. A city's own sites stand apart from it, but appear only when the view comes close (`SUB_K`): the Falling Flowers Cliff and Gudeurae under Busosan in Sabi, and the Moon Palace and Radiance Fortress in Surabol. From afar, the city's one mark speaks for them. The wiki lists them on the city's page.

## True ground

Close views load terrain tiles of about 280 m (`static/terrain/`, `scripts/bake-map-terrain-tiles.mjs`). They are averaged, not pulled toward the peaks, so a range keeps its real width and a valley stays a valley. The peninsula is drawn at about 9× true height from afar, easing to under 2× at the closest view. A ridge round Gyeongju is a hill, not an Alp.

## Goguryeo's north

**RECORD / approx.** Goguryeo's north stops on the Songhua plain. The widest scholarly reading (Im Gi-hwan) takes in Nong'an and Changchun after Buyeo surrendered in 494. The Northeast Asian History Foundation's map (Song Ki-ho) stops nearer Jilin. Neither reaches Harbin or the Amur, as some later maps do. So Jilin is drawn as held and Nong'an as disputed. North of them, the upper Songhua (Songyuan) and the Lalin river (Yushu) stay Buyeo's and then the Mulgil's: the line tops out near 45°N.

## Today's map on top

The Modern toggle on the map panel's head lays today's borders (Natural Earth, `src/lib/data/modern-map.json`, `scripts/build-modern-layer.mjs`) and city names over the old map. They are drawn in a plain sans in cool grey, so they are never mistaken for the chronicle's names.

## The gods stand on their own ground

- **The three goddesses each stand on her own mountain**, not together at their cave: Narim on Nangsan in Gyeongju, Golhwa on Yeongcheon's Geumgangsan, Hyeollye toward Cheongdo (the least sure). **RECORD**: Samguk Sagi, the three great rites (奈歷, 骨火, 穴禮).
- **Talhae stands on Mt. Toham.** **RECORD**: Samguk Yusa, he was buried there and became the god of the Eastern Peak (東岳神).
- **A purple rope hangs over Turtle Peak**, fading in out of the sky, with the red-wrapped golden box at its foot. **RECORD**: Samguk Yusa, Garakguk-gi (紫繩自天垂而著地).
- The gods stand a little smaller than before (2026-12-08), so the sites under them show.

## The Five Maidens

**INVENTION** on a place name. Onyeosan (오녀산) is real, and its name is said to come from five maidens. Five goddesses, one for each of Goguryeo's five tribes (the five tribes are **RECORD**, Records of the Three Kingdoms, Wei book), each in her tribe's direction colour, stand on its mesa in the Gods view and in the hall of dress.

## The northern peoples

**CANON** (Heewon, 2026-12-08). The Khitan and the Malgal have ground of their own on the map: a soft wash with no border, thinning out at its edge, only on land no kingdom paints (`TRIBE_LANDS` in `borders.ts`, painted by `tribeWash.ts`).

- **Khitan**: steppe ochre, on the Shira Muren and the Laoha out to the west bank of the Liao, 388–916. After 916 they are the Liao, a realm with borders.
- **Malgal**: river slate, in the forests of the seven rivers north and east of Goguryeo, 480–698. After 698 Balhae holds that ground, and only the Black River Malgal on the Amur keep a wash.
- The rings are broad on purpose (**approx**): the tribes held no line, and the wash says so.
- **Many camps, no realm** (CANON, Heewon 2026-12-09: "not united, similar to Gaya"). Each people is a scatter of tribe spots in its own shades, with the broad ring only a faint underlay (`STEPPE` in `src/lib/steppe.ts`). The **Khitan's eight** carry three sets of names by age: the Wei Shu's ancient eight (Silmandan 悉萬丹 … Toryugu 吐六于) to 599, the Dahe league's eight (New Book of Tang; Tang's 648 prefectures reuse the old names, so each Dahe tribe sits on an old tribe's ground) to 729, the Yaonian eight (Liao Shi) to 916. The **Malgal's seven** are the Sui Shu's, placed by its own directions: Songmal on the Songhua, Baekdol north of it, Angeogol to the northeast, Buryeol east, Hosil on the Ussuri, Heuksu on the Amur, Baeksan under Mt. Taebek. Names and order are RECORD; where each camped is **approx**.
- **Nomads move; kingdoms stand still** (CANON, Heewon 2026-12-09). Every steppe group drifts around its home ground year by year (`drift`): slow swings over a generation and a jitter from one year to the next. Herders (the Khitan, the Turkic khaganates) also walk north to summer grass and back to the valleys in winter, following Natural's season. The forest Malgal wander less; Taiwan's villages stay put. The people's own name moves with its camps. **INVENTION**: the drift's reach and rhythm.
- **The Turks in turquoise** (CANON, Heewon 2026-12-09: "the turquoise Turks, more united, in Mongolia"). The Göktürk khaganates the cosmos data draws (552–630, 682–744) are painted turquoise (`TURK_TURQUOISE`), the Kök Türk's sky colour. In the story's years they are gone from Mongolia: **Xueyantuo**, Tiele Turks, held the steppe 629–646, and Tang set the Eastern Turks under **Ashina Simo** north of the Yellow River 639–644 as a shield (RECORD, Old Book of Tang). Both are drawn as one firm land each, not spots: one khagan, one camp. Their rings are approx.
- **Taiwan** (2026-12-09): the coast keeps the peninsula's detail (`FINE_BOXES` in `scripts/build-cosmos-layer.mjs`). The island is Wu's Yizhou (夷州, 230) until 606, then the Sui Shu's Liuqiu (流求, raided 607 and 610), which most read as Taiwan and some as the Ryukyus. Its peoples are named for their archaeological cultures (Shihsanhang's iron smelters at the Tamsui mouth, Fanzaiyuan, Niaosung, Jingpu), in jade green.

## Where the people lived

**CANON** (Heewon, 2026-12-09). On the Political layer each nation's colour deepens round its population centres and thins on empty ground: Silla dark round Surabol, Goguryeo round Pyongyang, Tang on the Wei and the Yellow River plain, Yamato in the Nara basin and on the Kawachi plain (`POPULATION_CENTRES` in `src/lib/population.ts`, painted by `paintPopulation`). The deepening multiplies the nation's paint with itself, so it stays saturated and never greys.

- **RECORD**: the places, and the household counts that survive: Surabol 178,936 at its height and Sabi 152,300 (Samguk Yusa); Baekje 760,000 and Goguryeo 697,000 households at their falls (Old Book of Tang, Samguk Sagi); Lelang 62,812 in 2 CE (Han Shu); Tang about three million in 639. Japan's are modern estimates.
- **INVENTION**: each centre's weight and reach, scaled from those figures and from the size of tombs, walls and temples. Capitals move with the age (Wiryeseong → Ungjin → Sabi; Gungnae → Pyongyang; Asuka → Nara → Heian; Chang'an and Luoyang rising and falling).

## Baekje's frontier in the wars

**RECORD** (checked 2026-12-09 at Heewon's question). In 632 Baekje stood at the edge of Danghang and of Daeya:

- **West coast**: Silla's Yellow Sea coast ran only from the Han's mouth to Danghang (Hwaseong), its one port for Tang, which Baekje and Goguryeo tried to take in 643. The Naepo country (Asan, Dangjin, Seosan, Hongseong) was Baekje's to the end; it now has its own border sites, where before the Danghang cell ran south over it.
- **East**: Baekje's 624 campaign took Sokham (Hamyang) and five castles round it, most placed in the Hamyang–Geochang hills, so Baekje touched Daeya (Hapcheon) eighteen years before Yunchung took it in 642. Hamyang is Baekje's from 624; Geochang is Baekje's from 624 with a question mark (the castles' sites are disputed).

**Each speaks in the script of its heirs' tongue.** The Khitan's label carries its name in Mongolian script (ᠬᠢᠲᠠᠨ, *Kitan*), because they were a Mongolic people. The Malgal's carries Manchu script (ᠮᠣᡥᡝ, *Mohe*), because the Jurchen and the Manchu came after them. The Black River Malgal's says *Sahaliyan Ula*, the Manchu name for the Amur, which means "Black River". The name is written top to bottom, as both scripts are, in Noto Sans Mongolian.

- **INVENTION, anachronism on purpose.** Neither script existed in the story's years: Mongolian script dates from about 1204 and Manchu from 1599. The Khitan made their own large and small scripts in 920 and 925, and the Malgal wrote nothing we have. The scripts are a sign of who these peoples are and what they became, not a record of how they wrote.
- **Names make room** (2026-12-09): the land's names (ranges, plateaus, islands) step off the towns', peaks' and inner divisions' names, and hide until the view comes closer when no side is clear.
- **Frontier glass up close**: the walls shrink almost as fast as the camera closes in (`wallH`, exponent 0.95), so a close view never meets a cliff of glass.
- **The Economic layer** (2026-12-09; Heewon asked for more detail, more Baekje roads, resource hubs and stronger ports):
  - **Trade routes** (`TRADE_ROUTES` in `mapFeatures.ts`) each carry the goods they moved, shown under the name up close. Baekje's roads now reach up the Chinese coast round the Bohai to Liaoxi and the Tianjin shore, down it past Jiangsu to the Yangtze and Ningbo, straight across to Jiankang, out by Tamna and the Goto Islands to Hakata, on through the Inland Sea to Naniwa, up the Seomjin to Gaya, and along the Geum and the Han. Embassies, the 541 request to Liang, the Nihon Shoki's gifts and the dug Chinese ware are RECORD; every line's exact track is a reading.
  - **Resource hubs** (`HUBS` in `src/lib/economy.ts`, the Resources switch): a hex tile in the resource's colour with a 3D model (iron ingots, a Silla gold crown, a log pile, haystacks, a horse, hemp bolts, a climbing kiln with jars) and a labelled tag. Seven kinds: iron, gold, timber, grain, horses, hemp, clay. The idea of five Catan-like resources came from another AI's list; we kept what the sources hold (Gimhae iron and Buyeo horses from the Wei book, Dongye hemp, the Gimje reservoir, the dug kilns at Jincheon, Ssangbuk-ri and Goryeong) and marked as INVENTION what they do not (Goguryeo's iron hills, the timber grounds, Tamna's horses read back from later ages). Gyerim is a holy wood, not a lumber hub.
  - **Ports** (`PORTS`): a quay with a moored ship whose sail is the keeping realm's colour; rank 1 (Gudeurae, Danghang, Gimhae, Dengzhou, Yangzhou, Jiankang, Tsukushi, Naniwa) stands larger on a gold ring with a gold label. Ports that are also chronicle places open their wiki page.
- **Defence lines, kingdom by kingdom** (CANON, Heewon 2026-12-09; data and sources in `src/lib/defenceLines.ts`):
  - **The frontier lines are not drawn** (Heewon, 2026-12-09: "the inter-country borders themselves are not defence lines"). The Liao forts, the Imjin line, and Silla's and Baekje's border lines stand only as their forts; the border walls are the first line. What is drawn is behind the frontier: Goguryeo's Amnok and Salsu lines, Silla's Sobaek line, Baekje's White River mouth and Hwangsanbeol, and the capitals' rings. They carry no names, only their rank on a badge (the name on hover).
  - Goguryeo: three lines one behind another against China and the steppe (the Liao, the Amnok, the Salsu), Pyongyang's walls last, and a southern line against Silla on the Imjin. From 631 the Western Wall is itself the first line.
  - Silla: a line against Baekje (Daeya its western gate, until 642), a line against Goguryeo (the Imjin and the Han), an inner line through the three Sobaek passes (Bamboo, Gyerip, Autumn Wind) and down the Nakdong past Apryang, and Gyeongju's ring of mountain forts with the Jade Gate Valley as its western door.
  - Baekje: Tanhyeon on the eastern border, the White River mouth, Hwangsanbeol, Sabi's outer wall.
  - Every line is unbroken end to end; over a range the glass stands lowest, because the mountains are the wall.
  - The Imjin forts are archaeology (Hororogoru, Dangpo, Eundae-ri for Goguryeo; Chiljung for Silla, attacked 638). Each course between forts is ours.
- **Jade Gate Valley is 여근곡** (RECORD, Samguk Yusa): 玉門 is Seondeok's own word for the valley of the woman's root (女根谷) west of Gyeongju, where she caught Baekje's five hundred in 636.
- **Baekje's great clans were court houses, not lords of castles** (RECORD: the Tongdian names the eight; Iksan as Mu's escape from them is a reading). The clan seals on the Political layer mark each house's old ground, not a fief; a clansman held a fort as the king's appointee (Baek Ga at Garim, 501).
- **Signature resources, crafting hubs and farmland** (Heewon, 2026-12-09):
  - **CANON** each realm is known by its own goods: Silla gold, Gaya iron, Baekje bronze and grain, Goguryeo horses and furs (`SIGNATURE` in `economy.ts`). A signature hub floats larger on a gold rim, with a star on its tag. Common goods (timber, clay, stone, hemp) sit beside them. Tamna has its oranges (INVENTION for the date: the tribute is recorded from 1052).
  - **CANON** Gaya's iron at Gimhae and Yaro keeps working after the Silla conquest; Silla inherits it, and its flow turns to Surabol.
  - **Stone quarries**: Hwangdeung granite at Iksan (Mireuksa's pagoda), Namsan at Gyeongju, the tomb stone of Gungnae. Where Silla's gold was got is not recorded; the washings sign is INVENTION as a place.
  - **CANON** **Crafting hubs** (`CRAFTS`) are where raw goods were finished, a category apart from resources: the Gyeongju goldsmiths moved here. Silla has one, the Surabol royal workshops, because Silla is the most centralized realm and nearly everything important is near Surabol. Baekje has three: Wanggung-ri at Iksan (gold and glass crucibles dug, RECORD), Neungsan-ri by Sabi (the Gilt-bronze Incense Burner, RECORD) and Ungjin. Goguryeo has one, by Gungnae. Each resource sends a moving line to its holder's nearest workshop that year.
  - **CANON** the great farmlands are tinted gold on the ground; Baekje's south-western plains (Honam, the Geum, Naepo, the Yeongsan) hold the most.
  - Hexes float above the land on a stalk with a glow under them; ports are white with a white glow on the water, so both read from far off.
- **Each layer has its own label look** (Heewon, 2026-12-09, all layers on at once):
  - Mythical: gold pills.
  - Military: forts are small red pills with the fort icon, and the word "Fortress" is dropped; a line fort's icon keeps its realm's colour, and a fort a war turned on has a gilt rim.
  - Economic: ports are teal pills, great harbours white and glowing (gold is the Mythical layer's). Resources are pills in their resource's colour, the source's name only, hung under the floating sign so they never cover it. Crafting hubs are walnut pills with an orange hammer. Farmland is paddy green (gold was lost on Baekje's yellow), the great plains in a pill.
  - Natural: green italic. Political: the serif place names.
  - A god standing on a named mountain (the three goddesses, Talhae, Jeonggyeon, the bear woman, the Five Maidens) draws no name of its own (`quiet` on its spot).
- **Farmland as it stood then** (Heewon asked for research, 2026-12-09): the fields keep to the inner plains and basins, because the outer west-coast lowland (outer Mangyeong–Dongjin, the Gimpo and Pyeongtaek shores, Yeonbaek) was still tidal flat, reclaimed from Goryeo to the 20th century. The great plains are Gimje (by Byeokgolje, 330, RECORD), Iksan–Jeonju, Nonsan, Hanbat, Naju, Pyongyang, Jaeryeong (the north's two great plains, some 500 km² each) and Liaodong. The reservoirs Cheongje (536, stele), Uirimji, Susanje and Gongeomji mark the Silla basins. Each disc's size is a reading.
  - **CANON** **Hanbat (Daejeon)** is marked: 大田 means "the big field", from the native Hanbat. It was Baekje's Usul county.
- **Resource flows arc through the air** from the floating sign to the workshop, drawn like the sea roads (halo, thread, running pulses) in the resource's colour.
- **Relief** (asked again 2026-12-09): the painted hillshade is softer (lower cap on both shadow and light), and the close ground keeps at least nine-tenths of the wide view's height.
- **CANON** **Baekje is Yamato's go-between** (Heewon, 2026-12-09): no direct Yamato–China sea road is drawn until Baekje falls; the Wa road to Tang opens in 661. This is a story choice against the record (Yamato's embassies to Sui from 600 and Tang from 630 are RECORD), so the route's note says so.
- **Kingdom stats** (the chart button beside the search): a game-style card per realm for the year: troops, people, households, land, castles, defence lines, ports, crafting hubs and resources (`kingdomStats.ts`). Every figure is marked record or estimate. RECORD: the castle and household counts at the falls (Old Book of Tang), Yushin's 50,000 and Su Dingfang's 130,000 in 660, Yamato's 27,000 in 663. A realm's whole army is never in the record; the rest are the chronicle's estimates.
- **The map's search** finds places, passes, defence lines and their forts, ports, resources and woods, in English, Korean or hanja. Picking one turns on its layer and flies there.

## Motion, roads and broken lines (2026-12-09)

Heewon asked that the nomads move, that the roads read as light with ships on them, that the mountains stand clear of the plains, and that every new element follow the timeline (a defence line never lying inside another kingdom's ground, and a conquest visibly breaking it).

- **Motion is one switch** (CANON). It sits with Modern and Names, is kept between visits, and stops every beat on the map at once: the sea, the clouds, the nomads' camps, the roads' pulses and the ships (`setMotion` in `scenes/map/ambient.ts`). Off, they hold where they are and the map stops redrawing.
- **Camps walk inside their grounds** (CANON, Heewon: "the khitan and malgal blobs should be moving within their areas"). Each Khitan and Malgal tribe is a soft oval in its shade that wanders in 3D inside its ground, which is painted faint and half again as wide underneath (`nomadCampsAt`, `campWalk` in `steppe.ts`; `NomadCamps.svelte`). The Khitan stray furthest and fastest, the Malgal less. The Turks move least: a khaganate is one land, with three hordes (the khagan's and two more) that stray only a little inside it. Taiwan's villages do not walk. A camp under a kingdom's colour (the Malgal Goguryeo ruled) does not walk, and its name is not shown. **INVENTION**: the walk.
- **Roads are light, not cords**: a soft halo, a thin bright thread, and small pulses in the road's own colour running the way the goods went. The busier the road, the closer the pulses come.
- **Ships on the roads** are each kingdom's own ship from the Vehicles hall, simplified (2026-12-09, Heewon: "make ships smaller and more accurate"): Baekje's long hull with its pavilion aft, Goguryeo's castle ship, Silla's plain trader, Yamato's low boat, Tang's fighting ship (Gaya sails in Silla's hull). Each keeps its true length beside the others (`ships.md`); the battened sails take the sender's colour so a reader still tells whose ship it is. They sail out and home (`RouteShips.svelte`, built by `mapShipGeometry` in `boats.ts`). How many sail each road is `ROUTE_TRAFFIC` in `mapFeatures.ts`: a reading, not a count, since no source numbers the ships. Baekje's roads carry by far the most (in 642, 21 of the 27 ships at sea), as Heewon had it and as the record bears out: Baekje sent embassies to every Southern court from 372, kept a standing road of monks, scholars, craftsmen and troops to Yamato, and plied the coast roads in between. Silla came to the sea only through Danghang after 553; Goguryeo looked to the Northern courts by land. Yamato's and the Chinese courts' ships sail Baekje's and Silla's roads too, under their own sails (Yamato's pink, China's ochre).
- **Two roads added**: Goguryeo's East Sea road to Koshi (570–668; the first envoys were cast ashore at Koshi in 570, Nihon Shoki, RECORD; the crossing is a reading) and Yamato's road to Sui and Tang (600–669; embassies of 600, 607, 608 and 614, then Tang's from 630, RECORD; up the Baekje coast and across to Shandong, a reading).
- **Mountains stand off the plains**: ground below about 150 m keeps its height, and from there up to about 1,400 m the land is raised by up to half again, on the peninsula and the Ecumene only (`landRise` in `worldRelief.ts`). Both frames are also a little taller overall, and the hillshade is stronger (11, was 8).
- **A defence line follows the timeline** (CANON). Each line is sampled every 5 km against the border sites (`defenceStateAt` in `defenceLines.ts`):
  - Where its kingdom holds the ground, the line is glass, as before.
  - Where an enemy has taken ground the line once held, the line simply stops there: a gap, with no mark and no road drawn on (Heewon, 2026-12-09, replacing the ⚔ "Broken" signs and the roads to the capital).
  - Ground the kingdom never held while the line stood is not drawn, so a line grows when its kingdom gains (Silla's line runs past Cheongju only from 629, when it took Nangbi).
  - A line's forts fly their holder's colour: a fort the enemy took is his.
  - The record shows through: Silla's Baekje line breaks in 624 (Sokham and the Geochang castles) and again in 642 (Daeya and the forty castles); Goguryeo's Imjin line loses its east end to Silla in 556 and recovers it in 603; Baekje's lines fall in 660.
- **Corrections the lines exposed** (2026-12-09). Kaesong and Maeso (Yeoncheon), north of the Imjin and the Hantan, are Goguryeo's until 668, where they had been Silla's from 553 with a question mark: Goguryeo's excavated river forts stand on that bank. Baekje's eastern line now runs west of Cheongju and of the Hamyang hills, and the south end of Silla's line runs down by Jinju rather than through Baekje's Hadong. The Western Wall does not yet show Tang's breaches of 645 and 667, because the border sites do not yet carry those captures.

## The land as a slab, ranges, woods (2026-12-09)

- **The land is a thin slab over the sea at every zoom** (CANON, Heewon: the close view's "thin slice of terrain above sea level… at every level of resolution, this exact width"). The sea floor and the water sink under the coast by one share of the view (`SHELF` in `MapScene.svelte`, the `shelf` vertex attribute in `reliefMesh.ts`), so the coast stands as a cliff of the same width on screen from the whole peninsula down to one bay. The land itself is not raised, so everything placed on it stays where it was. Samhan and the Ecumene only.
- **Mountains keep their height at every zoom** (CANON, Heewon: "the mountains should also not change this much based on zoom level"). The close patch had been squashed to a fifth of the wide height; it now keeps at least three-quarters.
- **Ranges, not lone peaks** (Heewon: the mountains were "too individual and pointy… a peak then back down to sea level then back up to peak"). At the map's height the real valleys cut every summit off as its own cone. Real ranges stand on a raised body with the valleys cut into it, so a valley inside a range is lifted part of the way (0.55) toward the land's mean height in the ~12 km round it. Peaks keep their height, and plains keep theirs, since the lift starts only where that mean passes ~250 m (`massif` in `worldRelief.ts`). It is computed once on the peninsula bake's grid, so every zoom shows the same ranges. **INVENTION** in degree: the lift is a drawing choice, not the DEM.
- **Woods grow out of the land** (Heewon: "the forests are just overlaid on top"). A named wood is a dark forest floor draped on the relief in its season's shade, with a ragged edge, and its trees stand on it in groves, more trees the wider the wood. Pine takes over up the slopes. There are no trees in the sea, in a river or above ~1,750 m, and each tree's foot is sunk into its slope (`MapForest.svelte`).

## The Stage's map is this map

**CANON** (Heewon, 2026-12-09: the stage's map should be "the exact same map but just simplified", political and elevation, no settings). The Stage's site picker and its Places map are not a look of their own: they are this map's scene with only **Political** and **Elevation** on, the rivers kept as lines to find a site by, the myth sheet kept on the Cosmos frame (where the myth realms' sites stand), and none of the map page's controls. Natural, Military, Economic, Population and the gods stay off. The one list of what is on is `STAGE_MAP_LAYERS` in `src/lib/stage/stageMap.ts`; when the map page's defaults change (its season, its detail), change that list too. Under `select` the scene still lights the built sites and keeps the other towns as small quiet dots, so the sites read as the things to click; a miniature town that is a built site opens it.

## Sized to the land, not the screen

**CANON** (Heewon, 2026-12-09, replacing the same day's "one size on screen"): the things that stand on the 3D map are sized to the land. That covers the forts, the ports and resource hubs, the miniature towns, the woods' trees, the ships, the clans' plaques and the population's figures. Held to one size on screen, they smothered the whole-peninsula view ("I can hardly see anything… too large relative to the land"). Heewon liked them at the size a view of the south of the peninsula shows (about zoom 2.5), so that is their size on the ground from the widest view in: small over the whole peninsula, larger as you come in. Past that zoom they shrink a little on the ground, so a close view is not one fort. The rule is `sceneSize` / `sceneSizeStep` in `src/lib/mapLod.ts`, used by `holdK` / `holdStep` in `MapScene.svelte` and `hold` in `MapMinis.svelte`. Labels, lines and the capitals' beams keep their own rules. A ship's pace is set in world units, not by its size.

## The 3D peninsula's cameras

**CANON** (Heewon, 2026-12-09). 3D Samhan opens from the south, well tilted (`SCOPE_VIEW.samhan`, 0.64 rad up), so the peninsula runs up the screen to Manchuria. The Camera row in the map's settings offers the peninsula from each capital's side, looking across the whole of Korea: Surabol (south-east), Sabi (south-west), Pyongyang (north-west) and Tamla (low from the southern sea) (`SAMHAN_GAZES` in `cosmos.ts`). The cosmos keeps its own cameras, and changing scope returns to that scope's default.

## Yamato and the wandering peoples

- **Yamato and the peoples beyond it** (CANON, Heewon 2026-12-09): the Yamato kingship (later Japan) is painted province by province as the record takes each (sites in `borders.ts`). In the story's years it ends at the Echigo–Iwaki line in the north and short of Kyushu's south. The Emishi, Kumaso and Hayato are not realms: they are wandering peoples like the Khitan and the Malgal, a soft wash (`TRIBE_LANDS`) with named camps that walk (`steppe.ts`), and the court's colour cuts their ground back as it grows. Camp names are the Nihon shoki's (RECORD: the Nigi, Agita, Nushiro, Tsugaru and Watarishima Emishi; the Satsuma, Ata and Osumi Hayato; Kuma and Sō for the Kumaso, from legend); where each camped is ours. Kuma and Sō stay outside the court until Satsuma province (702), following the period map Heewon gave.
- **Every tribe's camps walk, and further** (Heewon 2026-12-09): stray and pace raised for all peoples, Taiwan's included; the year-to-year drift is a third wider.

## The layers make room for one another (2026-12-09)

CANON (Heewon): every 3D element has its own ground, and the others yield to it, depending on which layers are on.

- **Capitals stand 1.8× larger** while they are the seat (Surabol −57–935, Sabi 538–660, Ungjin 475–538, Wirye to 475, Pyongyang 427–668, Gungnae 3–427, Jolbon −37–3; Geumgwan and Daegaya while Gaya stood). Years are RECORD (Samguk Sagi).
- **A city's footprint is a keep-out ring.** Resource signs, workshops, farmland names and gods whose point falls inside it stand on its rim instead, so the city stays in view. Fliers keep their place in the sky.
- **Names off means every label.** Hovering an element names it; a click opens its wiki profile. Resources, workshops, farmland and ports have their own profiles (`economyProfiles.ts`).
- **Default year is 632**, Seondeok's accession.

## The people walk (2026-12-09)

CANON: the Population figures no longer drop from the sky. They stand where they live and amble like the townsfolk of an online game: a short stroll round home, now and then toward their town and back.
- A walker stays on its own realm's land, under 350 m (to 700 m now and then, a pass), never across a defence line, and never inside a city, a resource sign, a workshop, a fort or a god's feet. The crowd gathers round them.
- INVENTION in the detail: a centre pulls people with the square of its weight, so a capital far outweighs a county town; 30% of each realm lives out on the great farmlands.
- RECORD for context only: no 7th-century city count survives. The Samguk Yusa's 178,936 for Silla's capital is read by some as households and by a 2008 study as the late-9th-century city's people.

## Golden peaks (2026-12-09)

CANON: a mountain a god stands on has its summit painted gold, the way high ranges are painted with snow (Taebaek/Baekdu, Gayasan, Jirisan, Hallasan, Tohamsan, the three goddesses' hills, the Five Maidens). The gold is ours; the summits and heights are survey fact.

## Stats compare (2026-12-09)

CANON: the stats dialog opens on a board of bars, one row of realms per measure. The Korean kingdoms come first and Yamato and Tang last. Bars are scaled to the largest Korean kingdom; Tang runs off the scale with a torn end and how many times over. Every realm shows the same measures, people (estimated) and households: RECORD where the histories give one (Goguryeo 697,000 and Baekje 760,000 at their falls; Tang's registers of 639 and 755; Sui's of 609), otherwise people at five to a household, marked estimate.

## Goguryeo's neighbours on the Samhan map

- **Where each name stands** (CANON, Heewon 2026-12-10): the Turks to the north-west, the Khitan to the north, the Malgal to the north-east of Goguryeo, and a Chinese dynasty's name on the Shandong peninsula, level with Wa's. The Khitan label is at 123.8°E 44.25°N (the Xar Moron and the upper Liao); the Malgal's stays at 130.1°E 44.45°N; the dynasty's glyph and pill sit on the Shandong peninsula (121.2°E 36.7°N), level with Wa across the Yellow Sea, not over Manchuria (`CHINA_SEAT` in `borders.ts`; first tried at Jinzhou, 2026-12-10, and moved at Heewon's word).
- **The Turks** (`turk` 552–630, `turk2` 682–744 in `NORTHERN_TRIBES`): a label at the 3D sheet's north-west corner (121.5°E 44.3°N). Their own ground (Mongolia, 100–111°E) is off the sheet; the cosmos scopes already draw it. RECORD: Goguryeo kept an envoy at the Turk khagan's tent in 607 (Sui Shu), and the Orkhon inscriptions name the Khitan among the khagans' enemies. The Khitan and the Shiwei lay between Goguryeo and the khagan's own pastures; a land border with Goguryeo, as Heewon has it, is the part the sources leave thin, so the label stands at the edge and draws no border. No native script: the label's script slot is vertical Mongolian/Manchu only.
