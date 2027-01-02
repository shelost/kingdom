---
title: The concept gallery
korean: 콘셉트 아트
eyebrow: Midjourney studies Heewon starred, kept apart from the stills
order: 20
---

**CANON** (Heewon, 2026-12-14): the app has a section called **concept**, at `/concept`, for concept art made in Midjourney. It holds the images Heewon stars there. **Moved** (Heewon, 2026-12-17): the concept wall is now the Concept tab of `/images`; see "One page for every picture" below.

## What it is, and is not

- Studies toward characters and scenes. They are **not** the chronicle's stills: nothing in the gallery feeds an episode, the wiki or `visual-canon.json`, and the still house style does not bind it.
- The page credits Midjourney on every piece.

## Where things live

- The list: `src/lib/data/concept.json`, an array read through `src/lib/concept.ts` (the type is there).
- The files: one object per picture, `<id>.jpg`, long edge 2048 px at most, in the R2 bucket `kingforall-concept` (CANON, Heewon 2026-12-17: the pictures are kept in the cloud, not in the repo). See "Where the pictures are kept" below.
- An entry with a `url` and no `file` is shown from that public URL; once the file is saved, set `file` and keep `url` as the source.
- Heewon keeps the list of starred images (URL, title, character or scene) in `kingdom-concept-starred.md` in the kingdom Duet channel; it is turned into `concept.json` entries by hand or by an agent.

## What the likes have in common

Moved to [image-preferences.md](image-preferences.md) on 2026-12-14, at Heewon's word: it is a working note for whoever makes pictures, not something for the gallery page.

Titles in `concept.json` use the house names from `worlds/king-for-all/wiki/entries` (Sunduk, Euija, Gyebek, the White River, the Second Emperor), whatever the Midjourney prompt called them.

## Grades and removals

CANON (how we work), set 2026-12-14. Heewon grades the concept pictures on the page itself, in local dev: right-click a picture (or hold a finger on it) for a menu that grades it 1 to 5 or takes it off the page. Keys 1 to 5 grade, 0 clears.

- The grade is the `grade` field of the entry in `src/lib/data/concept.json`; a removed picture keeps its entry with `hidden: true` and keeps its file. The page saves through `POST /api/concept` (`{ id, grade | hidden }`), which works only in dev.
- **Agents: read the grades before prompting.** A 5 is the look to aim for; pair it with `docs/brain/art/image-preferences.md`. Treat `hidden` as a no. Never delete a hidden entry or its file; Heewon can undo a removal.
- The first 5s (2026-12-14): Yushin in the cave as starlight hits his sword, the Nakrang princess before the drum in a ring of fire, Sunduk in golden grass at sunset, the Silla cavalry at Maeso in 675. A fifth, Yushin releasing the burning kite (`yushin-burning-kite-01`), joined them the same day.

## The second batch, by URL

64 more likes were added on 2026-12-14 with a `url` and no `file`; all 64 were saved to `static/concept/` on 2026-12-16 (fetched in a signed-in Chrome tab on midjourney.com, since the CDN answers anything else with 403). Every entry now has a `file`; keep it that way, since a bare Midjourney URL never shows on the site. To save one, open its `url` in a browser, save it as `<id>.jpg` (long edge 2048 px at most), upload it to the bucket and set `file`.

- The four Gung Ye and two Wang Geon pictures (896 to 918) and the blade of white-gold light have no `episode`: the chronicle has no episode for them yet.
- Bari's Western Road and Jachungbi's Flower Field sit under "Bonpuri", the Dragon King under "Goddess Supreme", Sunduk on the plum-blossom bridge under "Kim Yongsu". These are an agent's placements, not Heewon's.

To save many at once: download them from midjourney.com into one folder, then `node scripts/concept-import.mjs <folder>`. It matches each entry's job id (and image index) to a file name, makes `<id>.jpg` at 2048 px, uploads it to the bucket and sets `file` and `ratio`; nothing is left in the repo. Until an entry is saved, its tile says so instead of showing a broken image.

## Story order: twelve ages, with sub-eras

CANON (Heewon, 2026-12-16). In story order the gallery walks through twelve ages (a thirteenth, After the Kingdoms, was added 2026-12-17; see below), each tied to an era of Samhan (see [the seven eras](../world/the-seven-eras.md)): Primordial Age, Folk Tales, First Kingdom, Descent of the Gods, Early Tribes, Great Kings, The First Hwarang, The Woman King, Kingfall, The Final War, North & South, The God King. The names are Heewon's; the sub-eras inside them and the year each age starts and ends are an agent's cut, open to change.

- The ages and sub-eras are `CONCEPT_ERAS` in `src/lib/concept.ts`.
- A picture is placed by its `era` and `sub` in `concept.json` when it has them, else by its `year`. Myths, folk gods and undated scenes have no year, so they need `era` (and `sub` where the age has sub-eras).
- Folk Tales is a shelf, not a period, as in the Cycle: Kangrim, Samsin, Ibiga and the Dano rites hang there whatever the year.

## Labels come from the prompt

CANON (Heewon, 2026-12-16): the title and the person of a picture come from the prompt that made it, since the prompt says who everyone is. Do not title a picture from what it looks like when the prompt is known. Use the house names from `worlds/king-for-all/wiki/entries` (the Blue Dragon for Li Shiji, Ulchi Munduk, the Eastern Empress, Queen Hu, Seorabeol for Gyeongju). The `subject` line still describes what is in the frame.

The 93 likes of 2026-12-16 were labelled this way from the Midjourney thread's list. Two of them have no age yet (`royal-funeral-seorabeol-01`, `autumn-bluff-seorabeol-01`): the prompt does not say when.

## Hidden tags: theme, nation, characters

CANON (Heewon, 2026-12-17): every concept picture carries tags that are never printed on its tile, and the page sorts and filters by them.

- `themes` (ids in `CONCEPT_THEMES`: gods, war, love, death, court, rite, founding, training, omen, sea, foreign, family, place), `nations` (ids in `CONCEPT_NATIONS`), and `people` (cast ids of everyone named in the picture; `person` is the main one). All three live on the entry in `concept.json`.
- The page offers By theme, By nation and By character as orders (a picture hangs under every tag it has), and three filters beside them.
- Tag a picture when you hang it. The theme list is an agent's (INVENTION); add a theme to `CONCEPT_THEMES` rather than leaving a picture untagged. The first tagging was done by rule from titles and prompts, so single tags may be off; correct them in the data.

## Where the pictures are kept

CANON (Heewon, 2026-12-17): "create a new cloudflare bucket for these concept images to offload them to the cloud instead of keeping them locally."

- Bucket `kingforall-concept` (R2, Eastern North America, same Cloudflare account as `kingforall` and `kingforall-models`). Public host `https://pub-7cb5f7ec7ba043729413fd996830c04a.r2.dev`, CORS GET/HEAD from any origin. Object name = the entry's `file`.
- `conceptSrc` in `src/lib/concept.ts` builds the address. In dev it is the bucket host; in a build it is `/r2c/<file>`, which `vercel.json` proxies to the bucket, because some networks sink `r2.dev` in DNS (the same reason `/r2/` exists for the stills).
- Uploads go through wrangler, signed in once per machine with `npx wrangler login`: `npx wrangler r2 object put kingforall-concept/<id>.jpg --file <path> --remote --content-type image/jpeg`. `scripts/concept-import.mjs` does this for a whole folder. There are no S3 keys for this bucket in `.env`.
- New liked batches go straight to the bucket. `static/concept/*.jpg` is in `.gitignore`, so a picture left there is not committed.
- Renaming an entry's `file` means renaming the object too (put the new name, then delete the old).

## The page: black, one quiet bar, labels, nation columns

CANON (Heewon, 2026-12-17): "the concept page itself should have a black background. simplify the top filters UI to be more elegant. add the option to add labels (like in story order, what specific era its from, like Three Kingdoms, Goryeo, Joseon, etc)", and "in the nation view, add an option to have … separate columns … for the three kingdoms, with other Korean lands being another column and foreign nations being another column so the same 5 columns. adjust accordingly for Silla period, Goryeo, Joseon".

- The page is black whatever the site's theme (`html` and `body` too, while `/concept` is open). Text on it uses its own light colours.
- The top is one bar: All / Characters / Scenes as plain words on the left; Order (a single menu), Filter and Labels (small dropdowns) on the right. Filter holds period, theme, nation and character and shows how many are on.
- **Labels** are printed on every tile when switched on, and remembered per browser: the **period** (Three Kingdoms, Goryeo…), the **age** in the story (The Woman King…), the **nations**. Off by default.
- **Periods** are `CONCEPT_PERIODS` in `src/lib/concept.ts`: Myth, Old Joseon (to 108 BC), Proto–Three Kingdoms (107 BC–AD 99, the story's `era-proto`), Three Kingdoms (100–676), North–South States (677–891), Later Three Kingdoms (892–917), Goryeo (918–1391), Joseon (1392–1909). **INVENTION** as a cut, open to change. A picture's period comes from its year; the primordial and folk ages are always Myth; with only an age it falls back on the age's period.
- **Nation view, Columns** (a switch beside Order, "Groups" is still the default): one block per period, each with the columns that period has (`CONCEPT_COLUMNS`), every column a single stack in story order. Three Kingdoms: Goguryeo, Baekje, Silla, Other Korean lands, Foreign nations. Proto: Goguryeo, The South, Other (Buyeo sits here), Foreign. North–South: Silla, Balhae, Other, Foreign. Later Three Kingdoms: Silla, Later Baekje, Taebong, Other, Foreign. Goryeo and Joseon: the dynasty, Other, Foreign. A picture stands in the column of the first of its nations that has one of its own (a Silla scene with Tang soldiers is in Silla), else Other Korean lands, else Foreign. Myth has no columns; pictures with no nation tag hang as a plain wall under the period.
- Two nation tags were added for this: `laterbaekje` and `joseon-dynasty`. The old `joseon` tag is Old Joseon (Dangun's), and is labelled so.

## The prompt behind each picture

CANON (Heewon, 2026-12-17): the right-click (long-press) menu works on the live site too, and shows the full Midjourney prompt of a picture, copies it, or opens its job on midjourney.com. Grading and removing stay dev-only.

- The prompts are `src/lib/data/concept-prompts.json`, by entry id, loaded only when asked for. Midjourney writes the prompt into every PNG it hands out (a `Description` text chunk), so `node scripts/concept-prompts.mjs <folders>` reads them back out of the downloads; `concept-import.mjs` keeps the prompt of every PNG it imports.
- Labels must carry the specific context the prompt implies, not just its words: a prompt that says "the Goguryeo prince from the attached images" with the Princess of Nakrang is Hodong, so the title names Hodong (CANON, Heewon 2026-12-17). Use the story, `worlds/king-for-all/wiki/entries` and the image references to name who it is.
## The third batch: every like, read from the archive

On 2026-12-17 an agent read the whole Midjourney archive through the signed-in site's own list (`/api/imagine`, which marks each liked image in `image_likes`) instead of a list kept by hand. 426 likes in all: the 206 already in `concept.json`, 217 new ones from December 2026, and three older ones that have nothing to do with the story (doodle borders, a webtoon thumbnail), left out. The 217 were labelled from their prompts and uploaded to the bucket; their prompts went into `concept-prompts.json` from the same list.

- **To find new likes next time**, do the same: in a signed-in tab on midjourney.com, page through `/api/imagine?user_id=…&page_size=1000` with its `cursor`, keep the jobs with `image_likes`, and compare job id plus index with the `url`s in `concept.json`.
- The CDN serves `<job>/0_<index>.webp` at full size as well as `.png`, and starts answering 403 after a burst of quick downloads; fetch one at a time with a pause.
- **After the Kingdoms** (INVENTION, an agent's, 2026-12-17): many of the new likes are from after 918 (Goryeo, Joseon, March First, Harbin, and the Ham Seok-heon scenes of *Seed*), so a thirteenth age, `after` in `CONCEPT_ERAS`, holds them, with sub-eras Goryeo, Joseon, the empire and the colony, and the republic. The God King now ends at 918. New nation `korea` (modern; Joseon of 1392 uses `joseon-dynasty`), a period `modern` (1910 on), and a new theme `freedom`.
- Guesses to check: the Baekje boy of 632 (*No name*, *The diving boy*, *Night on the bank*) is tagged as Gyebek with Euija; the two hwarang under the east star as Yushin; the old king at Gwansan as King Sung.

## One page for every picture: /images

**CANON** (Heewon, 2026-12-17): the concept wall and the stills are one page, `/images`, styled like the concept wall. It has two tabs, **Stills** (the default) and **Concept** (`/images?tab=concept`). Both tabs share one bar and one set of filters, the concept wall's: order, search, Filter (source or model, kind, period, theme, nation, character) and Labels. `/concept` redirects to the Concept tab (`src/routes/concept/+page.ts`).

- **Every picture is tagged with its source.** On the Concept tab that is the model, read off the prompt by `modelOf` in `scripts/concept-prompts.mjs` (`--v 7` → Midjourney V7, `--niji 6` → Niji 6, no prompt → plain Midjourney) and kept as `model` on each entry. Stills have no recorded model yet, so they are tagged by where they hang: King for All still, The God King still, or Unused file. A cue slot can take `model` (in `ImageSlot`, `src/lib/story.ts`) and then shows it instead. Set it when you paint new stills.
- The page treats both kinds as one `Picture` type (`src/lib/pictures.ts`): stills are mapped onto the concept fields (year, people, nations, episode), so the same order and filters work on both.
- Stills of the myths and the BC episodes have no usable year. `EPISODE_AGE` in `pictures.ts` places them in an age and sub-era by episode title. **INVENTION** as a placing, open to change.
- Stills keep their own tools: the lightbox with episode links, the star, and (in edit mode) select, delete and the image menu. Grading and removal on the Concept tab stay dev-only. The right-click menu (prompt, Midjourney link) works on the live site for both tabs.

## Editing the wall: stars, moves, notes (2026-12-17)

**CANON** (Heewon, 2026-12-17): on `/images` the editor can grade any picture with five stars, drag it to a new place, and write a note about it in words; the changes persist for good, on the live site too.

- **One overlay for every edit:** `src/lib/data/picture-edits.json`, keyed by the picture's `ek` (`concept:<id>`, `cue:<slot id>`, or the file of a God King still or an unused file). It lays `grade`, `hidden`, `year`, `era`, `sub`, `rank`, `title`, `subject`, `episode`, `people`, `nations`, `themes` and the last `note` over concept.json and the chronicle. `null` clears a base value. **An agent reading a picture's grade, place or labels reads concept.json (or the slot), then this file.** The model is `$lib/pictureEdits.ts`.
- **Saving:** `/api/pictures` writes the file on disk in dev. On a build it commits the file to `main` through the GitHub API (`$lib/server/repoFiles.ts`), so every save is a real commit and Vercel deploys it. Edits are batched a couple of seconds after the last one, so a run of stars is one commit. The editor's page reads the newest file from the repo, so it does not wait for the deploy.
- **Who may edit on the live site:** only a browser that gave the editor key. Open `/images?edit=true`, press Edit, give the key; it is kept as an http-only cookie for a year. Vercel needs `EDIT_KEY` (the key) and `GITHUB_TOKEN` (fine-grained, Contents read and write on this repo); without the token the page says "Not saving". In dev there is no key.
- **Dragging** (mouse or pen): in story order a drop takes the year, age and sub-era of the picture it lands after (or before, at the start), and a `rank` between its neighbours. In the nation columns it also takes the column's nation. In theme, nation and character groups it swaps the tag. A gold line shows where it lands, and a label by the pointer names the year and the place.
- **Undo and redo:** ⌘Z and ⇧⌘Z, or the arrows in the bar, for stars, removals, moves and notes alike, for the length of the visit.
- **The note:** right-click, "Tell it more…" (or N in the menu). `/api/pictures/note` gives a model the picture as it stands, the ids it may use and the characters the note names. What comes back is cleaned to known ids, laid over the picture as one undoable step, and the wall moves it. It uses the server's OpenAI or OpenRouter key. There is none on Heewon's machine, so in dev the card says so.
- Edits made in dev change the file without reloading the page: `$lib/pictureEditsUi.svelte.ts` takes the file's own updates.

## The Kingdom of YHWH tab (2026-12-17)

**CANON** (Heewon, 2026-12-17): a new series, **Kingdom of the Lord** (first called Kings, and Kingdom of YHWH since 2027-01-01), covers 1 and 2 Kings with flashbacks back through Creation, Genesis, Exodus and the Judges. Its key-moment stills hang on `/images?tab=kings`.

- They live in `src/lib/data/kings.json`, one entry per picture in the concept shape (`id`, `title`, `kind`, `subject`, `year` negative for BC, `file` in the concept bucket or `url`, `ratio`, `model`). Put the files in their own folder in the bucket (`kings/<id>.jpg`).
- Without an age of the chronicle they hang by year, so the Genesis flashbacks sort before Solomon. Their edits go into `picture-edits.json` as `kings:<id>`.
- The tab is called **YHWH** since 2027-01-02 (an agent's choice): it now holds pictures of all five YHWH stories, from Creation to Patmos. A year under 100 shows as AD 30.

**RECORD** (concept wall, 2026-12-17): every concept picture's `episode` was checked against story.json. 262 of 422 now name the episode whose events they show. Guesses, later ages and scenes the story does not tell have no episode.

## Liked clips play on their stills (2026-12-20)

**CANON** (Heewon, 2026-12-20): a liked animation clip (Midjourney Animate or Kling) is matched to the concept still it was made from, and the wall plays it while the mouse rests on that still.

- The clip is `video` on the concept entry: `<id>.mp4` (H.264, long edge 960, no sound, fast start) in the clips' **own bucket**, R2 `kingforall-video`, never the picture bucket (CANON, Heewon 2026-12-20: "put the videos in their own cloudflare bucket"). A build serves it through `/r2v/…` (proxied in `vercel.json`; browsers cache a clip a day, since a clip may be replaced under the same name, but Vercel's edge never does, because it once kept a 1 KB partial answer to one range request and served it to every later one, so no clip played), dev straight from the bucket. The tile shows a small play mark; on hover a muted looping `<video>` covers the still, and the full-size viewer plays it in our own player (see below). Touch has no hover, so phones see the clip only in the viewer.
- `node scripts/concept-video.mjs <clip or folder>` finds the still by eye: the clip's first frame against every concept picture, each shrunk to 24×24 grey. Both tools start a clip on its still, so a true match scores under 0.03 and the next picture over 0.14. Add `--save` to make the web copy, upload it with wrangler and set `video`; `--as <id>` skips the match. A clip that is not from a concept still (a cut that opens elsewhere, or a still that is not on the wall) reports NO MATCH with its three nearest pictures.
- **RECORD** (2026-12-20): four clips hung first: Haemosu reaches for Yuhwa (Kling, 30 s draft), Yushin's sword of stars, Golhwa holds the mountain's fire, and Samsin in the Western Flower Field (Midjourney).
- **RECORD** (2026-12-20, later): Heewon's 11 liked Midjourney clips (Download Original, 480p). Nine hang: Ibiga weaves the weather, the boy who falls in the river (house-by-the-stream-01), the Bidam forest duel (-02), Yushin's sword, Queen Heo at the lantern window, Seondeok in the gold crown (sunduk-golden-hour-02), Bidam before the Harmony Council, Samsin, and Golhwa (now take 0 of d68ae81c, replacing take 2). The last two hang since 2026-12-21: Munhee mends Chunchu's coat string (54a89c56) on `noble-house-at-dusk-03`, and the Turtle Bridge crossing (bec22a18) on `jumong-turtle-bridge-03`. Both start on image **0** of their job (c912ae89, 4edc48c6), not image 1 as first written: the first frames match image 0 (0.006, 0.004) and not the image-1 still already on the wall (0.153). Image 0 of each was fetched and hung for its clip, though Heewon never hearted it. On 2026-12-21 the nine older clips were checked frame for frame against the liked downloads: each is the liked take.

## Korean titles, and no blurb under a title (2026-12-20)

**CANON** (Heewon, 2026-12-20: "add separate page for adding korean titles. remove blurb underneath title"):

- `/images/korean-titles` lists every concept picture still on the wall, in story order, one to a row: the picture, its English title, and a box for its Korean title. It opens on the pictures that have no Korean title yet. A title typed there is the same edit as Rename… in Korean on the wall (`ko` in `picture-edits.json`), saved the same way; an empty box puts back the title it came with. Editing follows the wall: always in dev, `?edit=true` on the live site. The concept tab links to it for editors.
- The wall's hover caption and the full-size viewer show the title alone: the `subject` line (the short description under it) is gone. `subject` stays in the data and in search, and the Korean titles page still shows it, faint, to help write the title.

## Picks P683–P703 (2026-12-21)

Heewon's 21 latest likes on 2026-12-21, read from the signed-in Midjourney list (`/api/imagine`, `image_likes`; the request needs the header `x-csrf-protection: 1`), not from the files in Downloads, since several were never downloaded and several downloads were not liked. P683 is Lady Chisul, P703 Gurum on the highest summit; `~/Downloads/midjourney-liked/session-2026-12-21/` holds the PNGs and `mj-picks-P683-P703.json` (pick, job, index, prompt).

- **The 18 Elementals** hang in the Primordial Age, sub-era The Great War, right after *Three elemental warriors* and so before Hwanung on Mount Taebaek (Heewon: "first in the story order, before Hwanung's descent"). The two making pictures (warriors make Haemosu, sages make Ibiga) lead.
- **The brother gods' flower contest** hangs after Daebyul and Sobyul's sun-shooting; the brother in black who sleeps is Daebyul, by his canon dress. **Lady Chisul** stands at 418, **Yushin drinking at his own gate** at 645 (Samguk Sagi has him pass his house without going in that year; RECORD).
- PNGs fetched straight from the CDN carry no prompt chunk, so the prompts and model were written from the saved list, not by `concept-import.mjs`.

## Picks P667–P682 (2026-12-21)

The 16 picks just before P683, added at Heewon's word ("Do both"): King Michu's crowning (alt), Gwanggaeto's riders, four Geunchogo scenes (prow, throne, the Seven-Branched Sword's forge twice, the yellow banners), Xue Rengui reading Munmu's letter (671), young Yushin at Chungwan's gate, Wongwang's precepts (601), Yushin at Nangbi (629), Haemosu's five-dragon chariot, Prince Pung coming home from Wa (661; the picks list called it "Wang In Sails to Wa", but the prompt is Pung's landing), Chunchu in the doorway (642), Gyeon Hwon's night boat (935), Mishil on the high dais (579, an agent's date: her height, the year she deposed Jinji). Files and list in `~/Downloads/midjourney-liked/session-2026-12-20-picks/`. Geunchogo's years (369 sword and banners, 371 prow, 372 envoys) are an agent's placing from the record.

**Held back, then hung** (2026-12-21, later, at Heewon's word): 16 elemental stills (two more takes of the warriors making the sun, Gurum's cloud castle and leap, Bí's endless rain and wall of rain, Byurak's crown and forked bolt, four of Uré, four of Bul), Michu's first crowning take, Mishil's second take, Seonmyo becoming the dragon under Uisang's ship (670) and Wang Geon offered the dragon robe (918). None had been removed from the page. **Earlier list, kept for the record** (RECORD, 2026-12-21, from the full list of likes in `~/Downloads/midjourney-liked/session-2026-12-21/mj-all-likes-2026-12-21.json`): the elemental hearts made after P703 (about 12 so far), the stormy night sea (`9ab61707` 3), King Michu's crowning (`039a57d6` 0), the pre-dawn courtyard (`800ee996` 1), the prison cell, the two sea battles and the moonlit lane of 2026-12-20, Mishil's second take (`f7b18919` 3), a few Midjourney video likes, and about 25 ink-and-wash likes of 2026-12-17. Ask Heewon before hanging them; some may have been left off on purpose.

## The Prompt dialog: references, parameters, version (2026-12-22)

- **RECORD.** Heewon asked that every concept picture's Prompt dialog show the reference and style images that were attached (as pictures), every Midjourney parameter, and the Midjourney version.
- **Where it comes from.** Midjourney's own `full_command` for each job, read from the logged-in archive (`/api/imagine`, read only), is now the prompt in `concept-prompts.json`. It is the authority: the prompts read from PNGs had lost the `::1` weights after style references (416 differed), and 64 pictures had no prompt at all.
- **`concept-mj.json`**, by picture id: the job and index, the day it ran, `kind` when the job was not a plain generation (116 are `edit`s), and for a hung clip the prompt of the Midjourney video job it came from (`clip`, `clipJob`). `haemosu-reaches-yuhwa-01`'s clip has no Midjourney video job: it was made elsewhere.
- **`concept-refs.json`**: every `s.mj.run` reference (259), copied at 640 px into the concept bucket as `refs/<code>.jpg`, since `cdn.midjourney.com` refuses requests from outside a browser. `job` is set when the reference is itself a Midjourney picture, and the dialog names the wall picture it is.
- **The version** in `model` is read off `--v` (trailing `.0` dropped), else the job type: Midjourney V7, V8.2 or V9.
- **The dialog** (`parseMjCommand` in `src/lib/concept.ts`) shows: image prompts with `--iw`; style, omni and character references with `--sw`, `--ow`, `--cw`; the images an edit started from (`--edit`); the words; every parameter; the clip prompt.
- **Not found:** `bidam-horse-vigil-01` and `three-divine-warriors-01` carry no Midjourney URL, so their job, prompt and version are unknown.
- **To refresh after new pictures**: fetch the archive again and rerun the same matching (job id and index from `url`); copy any new `s.mj.run` codes into `refs/`.

## The last of the 2026-12-21 likes (hung 2026-12-22)

- **RECORD.** The list `new-liked-2026-12-21.tsv` never reached Downloads (it went to a cloud folder); another session passed its contents on, and they match Heewon's likes in the Midjourney archive.
- **Five stills**, all primordial:
  - `the-round-world-in-the-void-01`, before the twins shoot the extra sun. The prompt asked for two suns and two moons; one red sun shows.
  - `the-heaven-earth-king-rides-to-war-01`, after his descent. He is in red wreathed in fire, with Byurak and Uré; Bul is not drawn apart from him.
  - `the-settled-cosmos-01`, after the flower contest.
  - `hwanung-makes-the-three-sages-01` and `hwanung-descends-with-the-sages-01`, just before the descent to Taebaek. Gurum is named in both prompts but not visible in either picture, so he is not tagged.
- **Eight clips**, each matched by first frame (0.004–0.006 against 0.13 or more for the next best) to the start still in the list:
  - Bul's river of fire on `bul-at-the-source-of-the-fire-01`
  - Uré plunging his trident on `ure-draws-back-the-thunderbolt-01`
  - thunder pulses on `ure-in-the-eye-of-the-storm-01`
  - fire comets on `bul-rains-the-comets-01`
  - the wall of rain on `bi-calls-the-wall-of-rain-01`
  - Bul hurling the river of flame on `bul-flings-the-river-of-flame-01`
  - Uré in the thunderhead on `ure-hurls-the-thunderbolt-01`
  - Byurak in the crown of lightning on `byurak-crown-of-lightning-01`
- **CANON (Heewon, 2026-12-22): Bí is a man.** `worlds/king-for-all/wiki/entries` (`usa`), the wiki note and the attire-hall figure now say so. The Midjourney stills, the clips and the character sheet `ch_rain_sage.png` still draw a woman; they stay on the wall as studies until he is drawn again. New prompts for Bí must ask for a man.

## Likes read straight from Midjourney (2026-12-22, evening)

- **RECORD.** No list this time: the likes were read from Heewon's signed-in Midjourney archive (`/api/imagine`, the newest 3,000 jobs, saved to `~/Downloads/midjourney-liked/session-2026-12-22b/`). In that export `image_likes` is the list of liked image numbers (`[2]` means image 2), not one flag per image.
- **24 liked clips, 22 hung**, each matched by first frame (0.002–0.012 against 0.13 or more for the next picture). One picture holds one clip, so:
  - Yuhwa by the moonlit river plays the **extended** take (`fa315a69`, 9 s), which continues the first liked take (`397429ef`, 5 s) and contains it.
  - Wihwa Island has two liked takes; the wall plays the later one ("people scurrying past", `90b11fba`), and "smoky battlefield" (`c2acd7ca`) is left off.
- **One new still**, hung with its clip: `three-beacon-fires-01` (`895c3990`/1), not itself liked; its clip ("creation of the world") was. Three fires on the peninsula at night, read as the three kingdoms standing at once, so it opens the Kings era. INVENTION as an image of the story.
- **Not hung, still waiting for Heewon's word** (the same group the record above says to ask about): 62 liked stills from 2026-12-17 to 2026-12-20 that are not on the wall — the prison cell, the dawn sea battle and the burning river mouth (2026-12-20), one daylight still (`d6b17cd1`/0), and about 57 ink-and-wash and faded-memory studies of 2026-12-17. Two of those jobs (`fb257407`, `db48fe3b`) already serve the kings page.

## Hearts of 2026-12-22, late night (hung the same night)

- **RECORD.** Read the same way, from the full archive (8,529 jobs, after a hard refresh of the liked page; the newest 3,000 saved to `~/Downloads/midjourney-liked/session-2026-12-22c/`). New hearts are found by comparing each `job_image` against every earlier export, not by date, so a heart on an old job counts too.
- **34 new hearts, all clips, all hung.** Each one's first frame matched its still (under 0.01 against 0.10 or more for the next picture), and in every case the still is the clip's own Midjourney parent. None of these pictures had a clip before. Two pictures got two clips each from different stills of theirs: Geunchogo at the forge (01, 02) and the state shaman calls the gods (02, 03).
- **One heart taken away:** `ef1a964e`/2, the still of `seohyun-manmyung-run-01`. The picture stays on the wall; Heewon decides whether it goes.
- The scratch script that fills `concept-mj.json` keeps Yuhwa's hand-set clip (the extended take) on every rerun.

## Downloads and the clip player (2026-12-23)

**CANON** (Heewon, 2026-12-23):

- **Download** is offered in the right-click menu, under Open in Midjourney (Download image, and Download video when the picture has a clip), and in the opened view (a Download link in the caption for a picture; the player's download button, with both, for a clip). The file is the full-size one, named by the picture's **title** as shown (Korean when the page is in Korean): `A Boy and His Flowers.mp4`.
- A download must **save**, never open a tab. A link's `download` name is ignored across origins, so `saveFile` (`src/lib/saveFile.ts`) fetches the file and saves a blob. It fetches through our own origin, `/r2c/…` and `/r2v/…` (`conceptFileHref`, `conceptVideoHref` in `src/lib/concept.ts`), because the clip bucket sends no CORS headers; dev proxies both paths in `vite.config.ts` as `vercel.json` does in a build. If the fetch fails it says so rather than opening the file.
- **The clip player** (`src/lib/components/ClipPlayer.svelte`) replaces the browser's controls, whose grey gradient sat over the painting. A glass bar inside the frame: play and pause, a scrub bar (gold), time, sound only when the clip has an audio track, loop (on by default), speed (0.25× to 2×), download, fullscreen. It fades after 2.2 s of a still mouse while playing and stays while paused, scrubbing, or focused. Keys: Space or K, J and L (a second), comma and period (a frame, paused), M, F, `<` and `>`, 0. Arrows stay with the viewer for the next picture, except on the focused scrub bar. On a phone a tap shows or hides the bar; the buttons are 40 px. A player only: no trimming or cutting yet.


## No headers; the controls float (2026-12-23)

**CANON** (Heewon, 2026-12-23: "remove the headers make the ui and filters floating and more elegant"):

- The page has no visible title, intro or group headings. They stay for screen readers and the browser tab (`.sr-only`), and the wall starts at the top edge, behind the site nav, as one wall with no gaps between groups.
- The controls are one glass pill at the bottom centre (the **dock**): the tabs, search, and **View**, a panel holding Order, Filter, Show (Edits, Animation), Labels, and the editor's tools. A gold count on View says how many filters and labels are on. It steps down out of sight while scrolling down and returns on scroll up, on a mouse near the bottom edge, or on focus.
- With no headings, the group on screen (By theme, By episode, By nation, By character, and a label section when labels are on) shows as a small **caption** above the dock, read off the hidden headings (`data-where`, `data-where-sub`). For an episode it links to the episode. Story order has the ages rail instead.
- On a phone the dock runs full width above the guide's button; while you type, the search takes the row from the tabs. The Stills and Kingdom tabs share the same layout.

## The year beside the wall (2026-12-29)

- **CANON** (Heewon, 2026-12-29: "can we have a number flow for the year on the side in chronological view?"): in story order the Concept tab shows the year at the right edge, above the rail of ages, and its digits roll as the reader scrolls. No other order shows it.
- **How it reads** (an agent's choices, open to change): the year is that of the last picture to start above a line a third of the way down the screen, the same line that picks the age on the rail. An undated picture keeps the last year of its own age. The myths, the folk tales and undated pictures not yet placed in an age show no year. Digits roll upward as time goes on, BC years too. The first century is written AD 32, since a bare 32 does not read as a year.
- The code is `src/lib/wallYear.ts` and `src/lib/components/YearFlow.svelte`, on `@number-flow/svelte`, which the map's timeline already used.

## A tag for the style, and the painted set (2026-12-29)

- **CANON** (Heewon, 2026-12-29: "add all of these to the images page under the tag of the style “Alex Ross”"): a picture made in one look on purpose carries a style tag, `styles` on its entry (ids in `CONCEPT_STYLES`). View has a **Style** filter on the Concept tab, the search finds a style by name, and `/images?tab=concept&style=alex-ross` opens the wall on it. Like the other tags it is never printed on a tile. It names the inspiration: no title or caption may read as if that artist painted the picture.
- **The set:** realistic painted-comic portraits of the leads made in Midjourney V9 from each character's own sheet, some of them tenebrist (one hard light, black everywhere else); 28 hung first, ten more the same day (Heewon: "also add more images"), then 25 more ("more images, 25 more"), then 29 of the gods ("more especially from the gods"), and on 2027-01-02 39 wide film scenes (next point): 131 in all. On 2027-01-02 Heewon asked for the YHWH stories too ("gnerating more alex ross stills for thos as well"): 31 stills, Moshe on Nebo to Yohanan on Patmos, hang on the YHWH tab (`kings.json`, `/images?tab=kings&style=alex-ross`), and twelve of them also give Prophets, Son and Apostles the pictures on their story pages. A second take of a scene is marked "(variant)", as elsewhere. The scenes, and the years where a scene has no episode, are an agent's choices (INVENTION).
- **Film scenes and silhouettes (2027-01-02).** **CANON** (Heewon: "We need more Alex Ross style stills of iconic scenes like concept art for the king for all movie", "Do more iconic stills from the Korean history chronicle", "And some more featuring iconic silhouettes"): this look also has wide frames, 2:1, where the place is huge and the people are small: 20 from King for All, 9 from Shores, Kingmaker, Breaking and Seed (they hang by year, like every scene of those books), and 10 silhouettes. **How a silhouette works:** one figure from the knees up, seen wholly from the shadow side against a single huge light (moon, sun, fire, mist), and the outline alone must say who it is at thumbnail size: Gesomun's fan of sword rings, Kangrim's hat, Haemosu's two crow feathers, Sunduk's crown, Uré's trident. Crowns and helmets need the character's sheet at `--iw 0.5` to `0.6`; without it the crown turns Western. Which scenes, and the years where a scene has no episode, are an agent's choices (INVENTION). Midjourney signs about one wide frame in three: look in the lower corners at full size and paint the mark out before hanging it.
- **Where the files are, for now:** in the repo, `static/concept/alex-ross/<id>.jpg`, named by `local` on the entry. This is an exception to "Where the pictures are kept": the session that hung them had no Cloudflare sign-in. **To finish the job** on a machine where wrangler is signed in: put each file in `kingforall-concept` as `<id>.jpg`, set `file` on the entry, then drop `local` and the copy in `static/`.
- **Period check:** every lamp is an open clay dish or a candle, never a glass lantern; rice is stacked in round woven sacks tied with straw rope, never loose bales; a Silla crown has flat tree-shaped uprights, never a dome. Bari's lamp and Gumil's sacks were repainted for this (Heewon: "Fix those two"); the replaced files end in `-fixed`, so no browser shows the old ones.
- Their prompts are not in `concept-prompts.json` yet; read them from the Midjourney archive by job id (`concept-mj.json`).
