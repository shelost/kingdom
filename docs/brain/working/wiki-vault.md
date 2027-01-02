---
title: One file for every wiki entry
korean: 항목마다 파일 하나
eyebrow: The page is the file, drawn
order: 21
---

**CANON** (Heewon, 2027-01-02): "the wiki profile should just be a rendered version of the md file with some data remaining hidden or behind the scenes."

Every wiki entry is one Markdown file: `worlds/king-for-all/wiki/entries/<shelf>/<id>.md`, a place at `worlds/king-for-all/map/places/<id>.md`, and a tomb, a harbour, a mine, a great house or a battle in the folder of its own table. The page on `/wiki` is that file, drawn. `worlds/README.md` says how one is written.

- **What a reader sees** is above `# Behind the scenes`: the facts at the top, then one `## ` part for each part of the page.
- **What no reader sees** is below it: `## Drawing` (look, dress, grip, steed, what never appears), `## Rules`, `## With others`, names kept for reference, notes on why a value is what it is. Settings that never show stand under `hidden:` at the top.
- **Rules**: what must always hold when the entry is written or drawn, one to a line, each with its source (an episode, a brain note, or "Heewon" and the date) and marked CANON, RECORD or INVENTION. Nothing guessed.
- **With others**: how it meets the others, as `[[id]]` or `[[id|Name]]` links with a line on each. A link written here joins the graph.

Heewon's words on the links (2026-12-17): interactions between characters and items and places should have their own rules and cross references, "similar to how obsidian works". Open `worlds/king-for-all` as an Obsidian vault and the links work there; the site draws the same graph at `/wiki/graph`.

## Reading everything about one entry

`node scripts/wiki-notes.mjs gyebek hwangsan` prints each one whole: its file's facts, its drawing and fighting rules, and what only the other files know (who links to it, which episodes name it). Nothing of that is kept on disk, so it cannot go stale. Run the script with no id after changing entries or the story's cast: it rebuilds `src/lib/data/wiki-graph.json`, and `--check` fails when the graph is out of date.

## The links, and the graph they draw

| Heading | Built from | Graph type |
|---|---|---|
| Family | `family` | `family` |
| Bonds / Between | relationship profiles (`between`, `bond`, `tie`) | `between` |
| Belongs to / Members | `groups`, `orgs`, `clan`, `clans`, `tribe`, `career[].org` | `member` |
| Where / Here | `cityId`, `placeId` | `place` |
| Held by / Holds | `owners` | `owner` |
| Made by / Made | `madeBy` | `maker` |
| Nation | `kingdom` (a Later Three Kingdoms lord with no kingdom of his own is tied to Goryeo; a hojok lord is family to Wang Geon) | `nation` |
| Named in its entry | every other entry its own text names (title, tagline, summary, arc, events), found the way the wiki page links them inline | `mention` |
| Often in the same episodes | the six entries sharing the most episodes (two or more) | `scene` |
| (`## Rules`, `## With others`) | `[[links]]` written by hand | `note` |

Every entry has at least one link (Heewon, 2026-12-17): an entry that still has none after the rules above is joined to the entries its text names in any case, then to its nation, and the script warns about any left over. On the graph at `/wiki/graph` a bond is drawn as the line between its two people, not as a dot, since the bond is the edge; its own other links stay in its file. Every dot is a circle, sized by its number of links as in Obsidian, coloured by shelf, with the shelf's icon before its name. Silla, Goguryeo and Baekje are pinned at three corners in the whole graph, so their entries gather in three clusters. Clicking a dot or a bond line opens the entry's wiki panel beside the graph.

**The piece of graph on every entry** (CANON, Heewon, 2027-01-02: "include a snippet of the node in the larger graph for each entry", "to show the nearest related entries as well"): each wiki panel draws its entry with the eight nearest round it (six on a phone), `WikiNear.svelte`. `nearest()` in `src/lib/wikiGraph.ts` picks them by kind of link: family, then bonds, what it holds or who holds it, who made it, where it is, what it belongs to, its nation, and last the entries its text names or shares episodes with. Entries with many neighbours in common come closer, and no kind takes more than three places (family four) while another waits.

## Why one file

The facts about an entry used to stand in five places (the cast list, the names list, the visual canon, a built note, a built rules file), and a change had to reach them all. Heewon also sees this as the template for Ovid: each entity an agent with its own rules, memory and relationships. So the format is general, and nothing in the app names this world.

## Reading the file on the site

**CANON** (Heewon, 2027-01-02: "add an option to view the raw md file"). **Raw**, beside Expand on every entry, turns the panel over to the entry's own file, with Copy; **Page** turns it back. `?md=1` in the address keeps it turned, `[[links]]` lead to the next file, and `/wiki/raw/<id>` is the plain text by itself.

What a file keeps behind the scenes stays there: `hidden:` among its facts, and everything under `# Behind the scenes`. The panel says how many parts were left out. The whole file shows in dev, or in `?edit=true` to a browser that holds the editor key. `src/lib/server/wikiSource.ts` is the one place that knows where the files are and what to leave out.
