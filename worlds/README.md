# Worlds

Each folder here is one world, the way each Notion workspace is one workspace: its own pages, map, look and rules. The app around it is the general machine and holds no facts of its own. King for All is one world made with it.

```sh
OVID_WORLD=seedling pnpm dev               # open another world
node ovid/cli.ts new my-world "My World"   # start one
node ovid/cli.ts check my-world            # is it sound?
node ovid/cli.ts export my-world           # the whole world in one file
node ovid/cli.ts import my-world.ovid.json # and back
```

## What is in a world

| Path | What |
| --- | --- |
| `world.json` | `ovid` (format number), `id`, `name`, `languages`, `site` (where its pictures live), `parts`. The only file a world must have. |
| `wiki/entries/<shelf>/<id>.md` | One page of the encyclopedia; the page on screen is this file, drawn. `id` is the file's name, unique in the world, and its address: `/wiki?id=<id>`. A `.json` page with the same fields is read too. |
| `wiki/order.json` | Ids in reading order. Anything left out follows, by id. |
| `wiki/config.json` | The world's own lists: nations and their colours, eras, faiths, how its shelves divide. |
| `wiki/redirects.json` | Old ids and the page each one opens now. |
| `wiki/chart.json`, `wiki/events.json` | The relationship chart; sides, wars and battles. |
| `map/places/<id>.md`, `map/order.json` | Every place; `pin: [x, y]` is where it stands on the map sheet. The text before the first heading is its card on the map. |
| `map/tombs/`, `map/districts/`, `map/economy/<list>/`, `wiki/events/<list>/` | Tombs, great houses, mines, harbours, fields, goods, wars and battles: one `.md` each, and a page on the wiki. `map/tombs.json` and the others list their ids in order and keep what the whole table shares. |
| `map/*.json`, `map/battles/<id>.json` | Routes, realms, borders, rivers, the cosmos; each battle's moves. `map/baked` is made by scripts: never edit it by hand. |
| `halls/*.json` | What stands in the 3D halls and what their cards say. |
| `look/canon.json`, `look/props.json` | What every picture of this world must keep: armour, flags, dress, ships. What one person or place must keep is in their own file, under `## Drawing`. |

## A page file

```md
---
name: Wren
korean: 굴뚝새
born: -57
aliases: [Wren, the harbor clerk]
card: { power: 40 }      # settings that show: a score, a colour, a rank
hidden: { weight: 2 }    # settings that never show
---

Keeps the harbor count.

## Nature

Quiet. Counts twice. Owes a boat to [[tobin|Tobin]].

### 한국어

말이 없다.

## Timeline

- 57 BC: Born in a boat.

# Behind the scenes

## Rules

- She never runs.
```

- **The facts** stand between the two `---` lines, one to a line.
- **The text before the first heading** is the line under the name.
- **Each `## ` heading** is one part of the page. The ones the app knows (Names, Members, Where the name comes from, Summary, Nature, Arc, Life, Personality, Voice, Lines, Weapon, Offices, Timeline, Family, Belongs to, Looks… the whole list is `SECTIONS` in `ovid/page.ts`) fill their own place on the page. Any other heading is shown as written, below them.
- **`### 한국어`** inside a part starts its Korean. In a heading or a labelled row the two languages stand side by side: `Late Son / 늦은 아들`.
- **`[[id|words]]`** links to a page. Only the id counts; `[[id]]` alone is enough.
- **Everything under `# Behind the scenes`** stays there: how to draw it (Drawing), what must always hold (Rules), how it meets others (With others), names kept for reference, notes on why a value is what it is. No reader is sent any of it.

`node ovid/cli.ts check <world>` names the file and the line when something cannot be read.

A page needs a `name`. `entity` says what it is (`nation`, `relationship`, `concept`, `god`, `relic`…); a page with none is a person. The fields a page can carry are typed in `src/lib/people.ts` (`Person`). `card` and `hidden` are the `meta` of a JSON page; `## Notes` is its `_notes`.

Everything is Markdown or plain JSON, so a person, a script or an AI can all write it, and git shows what changed. Leave out any part a world does not use.

`seedling` is the smallest useful example: six pages and two places.

## Rules

- **A fact goes in the world, never in the code.** If the app needs to know something about one character, that is a field on their page.
- **An import only ever writes `.json` and `.md` files inside `worlds/<id>`**, never over a world that is already there, and nothing in it is run.
- Pictures are not inside an export. Pages point at them, and `site` says where a path like `/ch_x.png` lives.
