---
title: Real places carry photographs and sources
korean: 실제 장소의 사진과 출처
eyebrow: Photos of the site today, official sites, a Sources list
order: 30
---

**CANON** (Heewon, 2026-12-11): every wiki page about a real, historical place or tomb is grounded in the real world. It shows photographs of the site as it stands now, and of any reconstruction, replica or ruin; it links the official website where one exists; and it ends with a **Sources** list. Readers learn history here, so the page must say where each fact and picture comes from.

**How it is built.** `scripts/research/` collects it: `wiki_fetch.py` resolves each place to its Wikipedia (English and Korean) articles and reads Wikidata for the official site, the main photo, the Commons category and the UNESCO id; `commons_candidates.py` lists the free-licensed photos of that category (and of subcategories for replicas, reconstructions and ruins), with author, licence and how many wiki pages use each; `build_ground.py` picks up to three, saves them at 800 px as webp in `static/places/`, and writes `worlds/king-for-all/map/baked/place-ground.json`. `src/lib/placeGround.ts` reads it and `PlaceGround.svelte` shows it on the page. `place-titles.json` is where a person says which article is the place; `place-extra-categories.json` adds Commons categories (a replica park, a museum); `place-texts.json` adds primary texts (Samguk Sagi, Samguk Yusa, an excavation report).

**Rules.**
- Only freely licensed photographs (CC0, CC BY, CC BY-SA, public domain). Each keeps its author, licence and a link to its Commons page, shown under the picture.
- A **reconstruction or replica** is labelled as one, never passed off as the original (a rebuilt gate is not the gate of 645). A **ruin** is labelled as a ruin.
- **A modern city is not the lost fortress.** Where the wiki's place is a Samhan site that now lies under a city or island (Yodong under Liaoyang, Sinseong near Fushun, Bisa at Dalian), the page gets the links but no city skyline.
- A place the sources cannot pin to a spot (Chek, Buyeo Fortress, Maeso's exact ground) gets no photograph rather than a guess.
- The sources are what the page leans on, named: the chronicle (Samguk Sagi, Samguk Yusa, Chinese histories), the dig report, the encyclopaedia entry, the heritage listing. RECORD, LEGEND, READING and INVENTION stay marked in the prose as before; the Sources list does not turn a legend into a record.

**Why.** The musok pantheon and the wars are told at full strength, so the stage must not blur which places are real. A photograph of the real wall, and its source, is what makes a reader trust the rest.

**State on 2026-12-11.** 106 pages carry links and Sources; 56 of them carry photographs (105 in all, 8 MB in `static/places/`, each 800 px webp, all from Wikimedia Commons). Every photograph was looked at by a person-eye pass (contact sheets) before it was kept: maps, war photographs, museum cases, city skylines and wrong subjects are listed in `scripts/research/place-photo-review.json`, which also sets the kind (today / reconstruction / replica / ruin / aerial) and our own caption where Commons' wording would mislead. Captions are ours, because Commons descriptions are filenames in many languages. To redo it: `wiki_fetch.py` → `commons_candidates.py` → `build_ground.py select` → look at the thumbnails → edit the review file → `build_ground.py build`. Commons throttles (HTTP 429), so the scripts go one request a second and resume.

**Not yet grounded (be honest about it).** Real sites with no resolved article or tomb page: Geumgangsa, Alyoung well, Cheonchugchong, Noseori, Janggobong, Kim Inmun's tomb, Gyebaek's tomb. Photos are absent, links only, for places that lie under a modern city (see above) and for places Commons has no free photograph of (Salsu, Ansi, Hwangsan, the Virtuous Flowers site). The ~50 places that exist only in the story (Pine Kingdom, Steam Cavern, Flower Cliff, the Three Colored Rivers…) are INVENTION and are left alone. Do not add a photograph of a modern town as if it were the old site.

`canonNames.test.ts` skips the `url` and `label` fields of `place-ground.json`, because other people's article titles name Mount Taebek their own way; our captions and credits are still checked.
