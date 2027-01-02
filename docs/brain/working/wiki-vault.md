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

## Why one file

The facts about an entry used to stand in five places (the cast list, the names list, the visual canon, a built note, a built rules file), and a change had to reach them all. Heewon also sees this as the template for Ovid: each entity an agent with its own rules, memory and relationships. So the format is general, and nothing in the app names this world.
