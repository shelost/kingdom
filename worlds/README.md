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
| `wiki/entries/<shelf>/<id>.json` | One page of the encyclopedia. `id` is the file's name, unique in the world, and its address: `/wiki?id=<id>`. |
| `wiki/order.json` | Ids in reading order. Anything left out follows, by id. |
| `wiki/config.json` | The world's own lists: nations and their colours, eras, faiths, how its shelves divide. |
| `wiki/redirects.json` | Old ids and the page each one opens now. |
| `wiki/chart.json`, `wiki/events.json` | The relationship chart; sides, wars and battles. |
| `map/places/<id>.json`, `map/order.json` | Every place, with `x` and `y` on the map sheet. |
| `look/props.json` | What a picture of this world must keep. |

A page needs `id` and `name`. `entity` says what it is (`nation`, `relationship`, `concept`, `god`, `relic`…); a page with none is a person. The fields a page can carry are typed in `src/lib/people.ts` (`Person`). `meta` holds settings about the page that are not its text, such as its colour (`hue`) or its place in a ranking. `_notes` says why a value is what it is; it is for whoever edits the file and never reaches a reader.

Everything is plain JSON, so a person, a script or an AI can all write it, and git shows what changed. Leave out any part a world does not use.

`seedling` is the smallest useful example: six pages and two places.

## Rules

- **A fact goes in the world, never in the code.** If the app needs to know something about one character, that is a field on their page.
- **An import only ever writes `.json` and `.md` files inside `worlds/<id>`**, never over a world that is already there, and nothing in it is run.
- Pictures are not inside an export. Pages point at them, and `site` says where a path like `/ch_x.png` lives.
