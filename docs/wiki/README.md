# The wiki vault

One markdown note for every wiki entry: people, gods, places, items, animals, bonds, groups, clans, orders, nations, peoples, events, ideas, culture and tongues. Each note is the entry's memory and its rulebook, short enough to load alone. **Before you write or draw an entry, read its note, and follow its links to the entries the scene touches.**

Open this folder (`docs/wiki`) as an [Obsidian](https://obsidian.md) vault and the `[[links]]`, backlinks and graph work as they do there. The site draws the same graph at `/wiki/graph` (`/wiki/graph?id=gyebek` for one entry's neighbourhood).

## Where a note lives

`docs/wiki/<shelf>/<id>.md`. The id is the entry's id in `src/lib/people.ts` and its `/wiki?id=` address; ids are unique across shelves, so `[[gyebek]]` always finds one file.

| Shelf | Holds |
|---|---|
| `characters/` | people |
| `gods/` | gods and demigods |
| `places/` | cities, places, rooms |
| `items/` | swords, instruments, clothing, relics |
| `animals/`, `flowers/` | named beasts and steeds; flowers |
| `bonds/` | one pair and what runs between them (`rel-<a>-<b>`) |
| `groups/`, `clans/`, `organizations/` | companies, houses, offices and orders |
| `nations/`, `peoples/`, `languages/` | polities, peoples and tribes, tongues |
| `events/`, `concepts/`, `culture/`, `other/` | battles and alliances; ideas, idioms and beliefs; customs and things of daily life |

## What a note holds

```
---                          frontmatter: id, kind, name, korean, hanja, kingdom, aliases, spoiler, wiki
---
# Name 이름
Title. Tagline.
## What it is                facts: lifespan, arc, nature, temperament, realm, kind of bond
## Offices                   titles held, with years
## Timeline                  dated events
## How it always looks       places, rooms, animals, objects: the visual canon
## Drawing and fighting rules   characters: a pointer to docs/characters/<id>.md
## Links                     typed [[links]], one heading per kind (below)
## In the story              every episode that names the entry, by chapter
## Rules                     HAND-WRITTEN
## With others               HAND-WRITTEN
```

Everything above `## Rules` is **built** by `scripts/wiki-notes.mjs` from `src/lib/people.ts`, `src/lib/data/visual-canon.json` and the story's cast lists. Do not edit it by hand: change the source, then run

```
node scripts/wiki-notes.mjs            # write every note and src/lib/data/wiki-graph.json
node scripts/wiki-notes.mjs --check    # exit 1 if anything is out of date
```

`## Rules` and `## With others` are **hand-written** and survive every rebuild.

- **Rules**: what must always hold when the entry is written or drawn, one rule per line. Give each line its source (an episode, a brain note, or "Heewon" and the date) and mark it CANON, RECORD or INVENTION as `docs/brain/index.md` asks. Nothing guessed: if a rule is not settled, ask Heewon.
- **With others**: how this entry meets the others, as `[[id]]` or `[[id|Name]]` links with a line on each: what passes between them, what each does to the other, what never happens between them. A link written here joins the graph as a *written link*. A pair that needs more than a line gets a bond note (`bonds/rel-<a>-<b>`, made by adding a relationship profile to `people.ts`).

## The kinds of link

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
| (Rules, With others) | `[[links]]` written by hand | `note` |

Every entry has at least one link (Heewon, 2026-12-17): an entry that still has none after the rules above is joined to the entries its text names in any case, then to its nation, and the script warns about any left over. On the graph at `/wiki/graph` a bond is drawn as the line between its two people, not as a dot, since the bond is the edge; its own other links stay in its note. Every dot is a circle, sized by its number of links as in Obsidian, coloured by shelf, with the shelf's icon before its name. Silla, Goguryeo and Baekje are pinned at three corners in the whole graph, so their entries gather in three clusters. Clicking a dot or a bond line opens the entry's wiki panel beside the graph.

**The piece of graph on every entry** (CANON, Heewon, 2027-01-02: "include a snippet of the node in the larger graph for each entry", "to show the nearest related entries as well"): each wiki panel draws its entry with the eight nearest round it (six on a phone), `WikiNear.svelte`. `nearest()` in `src/lib/wikiGraph.ts` picks them by kind of link: family, then bonds, what it holds or who holds it, who made it, where it is, what it belongs to, its nation, and last the entries its text names or shares episodes with. Entries with many neighbours in common come closer, and no kind takes more than three places (family four) while another waits.

## Carrying it to another world

Nothing here is specific to this story. Any world whose entries have an id, a kind and some structured fields can keep the same vault: one note per entity, built facts above a fixed heading, hand-kept rules and relationships below it, typed links between notes, and a graph drawn from those links. An agent standing in for one entity loads its note as its rules, its timeline and episodes as its memory, and its links as the others it knows.
