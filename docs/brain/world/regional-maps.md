---
title: The Regional Maps
eyebrow: /map/greece and /map/america, the Samhan map's local view for two other lands
order: 40
---

**What they are (CANON, 2026-12-11).** Two smaller cousins of the Samhan map, local views only: no Cosmos, World or Ecumene range. Each has baked relief, a painted ground, holy places floating over their sites, powers with banners, and great empires named large at the edges. Data lives in `src/lib/regionMaps/`; the ground is baked by `scripts/bake-region-maps.mjs` (`terrarium.mjs` imports `borders.ts`, whose own imports have no extensions, so plain `node` fails; run it with a resolve hook that tries `.ts`, or with `npx vite-node`).

**Greece stands in 480 BC, the year Xerxes came (CANON).**
- Each polis gets plain marks of difference, the way Goguryeo, Baekje and Silla do: Athens is owls and oars, Sparta is Λ and its men for walls, Corinth is trade on two seas, Thebes medized, Argos waited, Aegina had the turtle coins. These are the Greeks' own contrasts (Herodotus; Thucydides 1.70), simplified as handholds, and the card says so.
- Persia and Egypt sit at the edges, sparsely drawn, as Tang and Wa sit on the Samhan map. Persia is ΠΕΡΣΑΙ over Anatolia and Egypt is ΑΙΓΥΠΤΟΣ along the delta. Both use the Greeks' own names, since the map looks from Greece.
- The Twelve stand in a ring on Olympus's shoulders, each on a gold plinth, each known by an iconography: what they always wear, hold and ride. Hades, Pan and Boreas stand at their own places. Pan and Boreas are there for their parts in Marathon and in the storm at Artemisium (Herodotus 6.105, 7.189).

**Greece lies on the whole world round it (Heewon, 2026-12-11: "just use existing info about the world map and elevation… bring up to the level of detail of the samhan map").**
- *Two bakes, one projection.* `greece` is the fine Aegean (16.8–35.2°E, 29.4–43.6°N, about 1.8 km cells). `greece-world` is the wide world under it (0–60°E, 20–51°N, about 4 km cells): Massalia and Carthage to Persepolis, the Alps and the steppe to past Aswan. It borrows `greece`'s projection, scale and translate, so a frame fraction outside 0…1 still names a point. `loadRegion` loads both; `groundMetres` reads the fine grid inside its frame and the wide one beyond. The wide mesh sits a hair lower, with a polygon offset, so the fine ground always wins at the seam. The sea's depth map spans the wide world. No land is left blank, and no rectangle shows.
- *Relief* is raised nine times (`lift: 9`), up from five, which read flat.
- *Land cover* comes from `greekWorldDryness`: forest north of the Balkans, the Pontic steppe, the Anatolian and Iranian plateaus, the Levant's green coast and the Syrian desert, the two rivers' watered plain, and the Sahara and Arabia, broken by the Nile and its Delta. A slow noise breaks the edges, so no band runs ruler-straight. True in outline, INVENTION in detail.
- *The wider powers of 480 BC*, washed from seeds: Persia to Susa and Persepolis (the satrapy outline after Herodotus 3.89–97, with Thrace's coast and Cyrene's tribute land), Egypt up the Nile, Carthage (western Sicily, Sardinia's coasts, the Libyan shore; ΚΑΡΧΗΔΩΝ at the edge), and the western Greeks with Gelon's Syracuse as a power with a banner. Himera stands as a battle of 480 (Herodotus 7.166 on the same day as Salamis, RECORD as a report). The Royal Road runs Sardis to Susa; its stations are listed and the line between them is a reading.
- *City-states read first.* A city of a side wears its colour: a dot ringed in it, and a ruling city a solid pill with a gold rim. Lesser poleis show sooner as the reader comes in. A seat whose realm label already says its name (Athens over Athens) hides its own pill until close in.

**America is the contiguous United States today (CANON).**
- America's gods are its entrepreneurs and inventors. Each stands on the ground beside a headquarters, on a gold plinth, with the epithet people know them by: Buffett the Oracle of Omaha, Edison the Wizard of Menlo Park, Jobs and the reality distortion field, the Colonel, the Chocolate King, J. P. Morgan's "Jupiter". They are real people; the halo is the map's conceit, and the card says so. Living people are marked living.
- The reality distortion field is drawn as a real shimmering dome over Cupertino. The phrase is RECORD (Bud Tribble, 1981, through Andy Hertzfeld); the dome is INVENTION.
- Mount Rushmore is a mountain of four giant guardians, in the same way as the Five Maidens' mountain. The card keeps that the Lakota call it the Six Grandfathers, and that for many of them the carving is a wound.
- The economic layer covers what makes the money. It shows washes over the corn belt, the wheat belt, the Permian and the Gulf Coast. It also places Wall Street, Silicon Valley, Hollywood, the headquarters, the mines and the ports.

**Marking.** Every site carries record, dug, legend or placed, as on the Samhan map.

**They look exactly like the Samhan map (Heewon, 2026-12-11).**
- *Chrome.* The panel, switches, layer strips with their art, the layers' parts, the search and the headcount bars are the Samhan page's own. The CSS is copied from MapApp's `<style>` into `src/lib/regionMaps/mapChrome.scss`, scoped under `.region-map`. When MapApp's chrome changes, copy it again.
- *Labels.* They use the Samhan classes: gold myth pills for holy places and gods, realm pills with a round flag, `realm-han`-style big names for the edge empires, place dots, battle chips, hub chips, landform and river names.
- *The ground.* Land cover (fields, grass, broadleaf, pine, rock, sand) in the Samhan summer colours (`coverRgb`) under a hillshade, with the Samhan water shader over the sea. The bake frame runs wide and its edge melts into open water, so no rectangle shows. Rainfall is a rough `dryness()` by place (INVENTION in detail, true in outline: the hundredth meridian, the Great Basin, Libya).
- *People never float.* Gods and founders stand on the land on plinths. Only holy places float, as on the Samhan map.
- *Borders.* Greece draws each side's land from seed points with a reach (`seeds` in greece.ts), with a wash and a darker border. The borders are a placement of the 480 BC leagues, not a survey. America draws its state wash, dashed state lines, a strong national border, and Canada and Mexico greyed.
- *Seven layers*, as on Samhan: Mythical, Political, Military, Economic, Natural, Elevation (hypsometric colour, contours, peak heights) and Population. `?on=population&off=myth` opens layers from a link.

**America's economy and learning (RECORD).** `americaHq.ts` lists about 50 company headquarters at their 2025 addresses. Each has a simplified mark of its logo (`logos.ts`), drawn as a map sign, not the trademark artwork, and links to its founder-god where there is one. It also lists the top universities of the U.S. News 2025–26 national ranking, with school colours, on a collegiate-hall model.

**America's people (RECORD, rounded).**
- One figure for every 120,000 people, coloured by Census group. Hispanic is of any race; the other groups are non-Hispanic.
- Each metro's mix comes from the 2020 Census and its size from the Vintage 2024 estimates. The countryside fills each region out.
- Middle Eastern and North African is not yet a Census race, so its counts follow ACS ancestry (Dearborn above all). Minneapolis's Somali community is counted as Black, as the Census counts it.
- The numbers live in `usPeople.ts`. They are a picture of the country, not a table to cite.
