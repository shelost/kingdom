---
title: The Regional Maps
eyebrow: /map/greece and /map/america, the Samhan map's local view for two other lands
order: 40
---

**What they are (CANON, 2026-12-11).** Two smaller cousins of the Samhan map, local views only: no Cosmos, World or Ecumene range. Each has baked relief, a painted ground, holy places floating over their sites, powers with banners, and great empires named large at the edges. Data lives in `src/lib/regionMaps/`; the ground is baked by `scripts/bake-region-maps.mjs` (run it with `npx vite-node`, since it reads the elevation tiles through `scripts/lib/terrarium.mjs`).

**Greece stands in 480 BC, the year Xerxes came (CANON).**
- Each polis gets plain marks of difference, the way Goguryeo, Baekje and Silla do: Athens is owls and oars, Sparta is Λ and its men for walls, Corinth is trade on two seas, Thebes medized, Argos waited, Aegina had the turtle coins. These are the Greeks' own contrasts (Herodotus; Thucydides 1.70), simplified as handholds, and the card says so.
- Persia and Egypt sit at the edges, sparsely drawn, as Tang and Wa sit on the Samhan map. Persia is ΠΕΡΣΑΙ over Anatolia and Egypt is ΑΙΓΥΠΤΟΣ along the delta. Both use the Greeks' own names, since the map looks from Greece.
- The Twelve stand in a ring on Olympus's shoulders, each on a gold plinth, each known by an iconography: what they always wear, hold and ride. Hades, Pan and Boreas stand at their own places. Pan and Boreas are there for their parts in Marathon and in the storm at Artemisium (Herodotus 6.105, 7.189).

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
