---
title: A note for every wiki entry
korean: 항목마다 노트
eyebrow: The wiki as an Obsidian vault, linked and drawn as a graph
order: 21
---

**CANON** (Heewon, 2026-12-17)

Every wiki profile has its own markdown note at `docs/wiki/<shelf>/<id>.md`: characters, gods, places, items, animals, bonds, groups, clans, orders, nations, peoples, events and ideas, 1,267 in all. Each note holds the entry's rules and how it meets the others, with Obsidian-style `[[id]]` cross-references, so an agent loads only the notes a scene needs. The site draws the links as a graph at `/wiki/graph`, after Obsidian's graph view.

Heewon's words: interactions between characters and items and places should have their own rules and cross references, "similar to how obsidian works".

## Why

The facts about one entry were spread across `people.ts`, the visual canon, the sword list and the story. An agent writing a scene at Hwangsan had to find Gyebek, his blade, his horse, the field and his bond with Yushin in five places. Now each is one note, and the notes point at each other.

Heewon also sees this as the template for Ovid: each entity an agent with its own rules, memory and relationships. So the format is general and written down in `docs/wiki/README.md`; nothing in it is specific to the Samhan.

## How it is kept

- The upper part of a note is built by `scripts/wiki-notes.mjs` from the profiles, the visual canon and the story's cast lists, and so is `src/lib/data/wiki-graph.json`. Change the source and run the script; `--check` fails when a note is stale.
- `## Rules` and `## With others` are hand-written and survive rebuilds. A `[[link]]` written there joins the graph.
- A character's drawing and fighting rules stay in `docs/characters/<id>.md` (see [A rules file for every character](character-rules.md)); the wiki note links to it.
- Run the script whenever `people.ts` or the story's cast changes, and commit the notes with the change.

## Reading the file on the site

**CANON** (Heewon, 2027-01-02: "add an option to view the raw md file"). **Raw**, beside Expand on every entry, turns the panel over to the entry's own file, with Copy; **Page** turns it back. `?md=1` in the address keeps it turned, `[[links]]` lead to the next file, and `/wiki/raw/<id>` is the plain text by itself.

What a file keeps behind the scenes stays there: the drawing and fighting rules, how it always looks, and the hand-written rules; in a page file, `hidden:` and everything under `# Behind the scenes`. The panel says how many parts were left out. The whole file shows in dev, or in `?edit=true` to a browser that holds the editor key. `src/lib/server/wikiSource.ts` is the one place that knows where the files are and what to leave out.
