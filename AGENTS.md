# King for All 삼한왕검: read this first

This file is for every agent and every tool (Claude Code, Cursor, Codex, Copilot, Gemini, anything else). It says **what this project is for**. Code, prose, art and design choices should serve it. The style rules that carry it out live in `.cursor/rules/*.mdc`. Read those too, whatever tool you are; they are always-on canon, not Cursor-only notes.

## What this is

A **mythology for Korea**, the way Tolkien wanted a mythology for England. It is built as one living universe: a chronicle, a wiki, stills and animation, a 3D world, and game-style play, all in one app.

## The goals, all at once

1. **Raise Korean myth to the prestige of the Greco-Roman canon.** The musok pantheon should feel as grand, beautiful and human as Olympus, and be painted with the weight of the Renaissance.
2. **Teach what is distinctly Korean.** Not Chinese, not Japanese: musok, the hwarang, the jougwan, the hwandu daedo, the gaema musa, and the real history of the Samhan. Native names, institutions and designs come first; see `docs/brain/world/native-korea-first.md`.
3. **Tell a great character drama**, on the scale of *Romance of the Three Kingdoms*: Chunchu, Yeon Gesomun, Yushin, Gyebek and the rest, striking and unforgettable.
4. **Carry raw emotion and real sex appeal.** Lust, love, rage, grief, at a heat most historical Asian settings never allow.
5. **Show a new way to tell a story.** Wiki, chronicle, animation, interactive 3D and game mechanics as one experience, not a book with extras.
6. **Advance an ultimately Christian message.** It arrives late, through Hannim (한님, Hananim), and it lands as fulfillment, not as correction.

## How the pieces fit

**The Renaissance model.** Botticelli painted Venus and Raphael painted Olympus inside a Christian world. The pagan gods could be glorious and erotic because they were not the last word. This story works the same way. The musok world is told at full strength: its desire, its wars, its beauty. Hannim at the end is what it was reaching for. Never shrink the gods to make the ending land; their greatness is what gives the ending weight.

**The pantheon is the Olympus.** Haemosu, Ibiga, Samsin, Daebyul, Sobyul, Yuhwa, Bari, Yumla, Hallakgungi and the rest are humanlike: passionate, vain, tender, jealous, funny. Give each god a fixed domain, temperament and **iconography** (what they always wear, hold and ride), so a reader knows them at a glance, the way they know Zeus by his thunderbolt.

**Two registers, like the Epic Cycle.** The unification wars on earth run in parallel with musok events in the realms above and below: the Land of the Living, the Land of the Dead, the Western Flower Field. What happens among the gods echoes, causes or answers what happens in the war, the way Olympus takes sides at Troy.

**Myth that becomes a nation's symbol.** Like Siegfried and the Valkyries in the Germanic epics and Wagner, the heroes, gods and objects here should become **icons**: images and names that come to stand for a people's spirit.

**Myth told through the ages.** Like the *Theogony* and the *Metamorphoses*, the whole runs from the first gods and the founding kings down through the ages to the end of the Three Kingdoms.

**Hannim is rare.** He appears very little, and only toward the end. Before that, his presence is an absence: a longing, a prophecy (the King for All) that no god can fulfill. Seed that longing across the parts, so the ending is an answer and not an insert. Do not preach early.

**Korea, by its own things.** Musok, the hwarang, the jougwan (feather cap), the hwandu daedo (ring-pommel sword), the gaema musa (armored cavalry), the crowns, the hanbok of each kingdom. Make them recurring, named and iconic from the first episodes; explain them in the wiki; model them in 3D.

## Inspirations, by aspect

| Aspect | Inspirations |
|---|---|
| A national mythology | Tolkien's "mythology for England" and Middle-earth |
| Prestige, beauty, the gods as art | The Greco-Roman canon; Renaissance painting and aesthetics |
| Gods and mortals in parallel | The Epic Cycle (the Trojan War on earth and among the gods) |
| Myth as a people's spirit | The Germanic heroic epics; Wagner's operas (Siegfried, the Valkyries) |
| Myth told through the ages | Hesiod's *Theogony*; Ovid's *Metamorphoses* |
| Character drama of rival kingdoms | *Romance of the Three Kingdoms* |
| The Christian frame | Tolkien's eucatastrophe; Lewis's "myth became fact"; the Renaissance's Christian painting of pagan gods |

## Rules every agent keeps

- **The style canon is binding.** `.cursor/rules/worldbuilding.mdc` (cosmos, faiths, what not to spend early), `story-script-style.mdc` (prose and voices), `chronicle-image-style.mdc` (stills), and the others. Visual facts per person and place come from each entry's own file (`## Drawing`) and the shared kits in `worlds/king-for-all/look/canon.json`, through `scripts/visual-canon.mjs`.
- **Each wiki entry is one Markdown file, and its page is that file, drawn.** `worlds/king-for-all/wiki/entries/<shelf>/<id>.md` (places: `worlds/king-for-all/map/places/<id>.md`) holds its facts, its text, and under `# Behind the scenes` what no reader sees: how to draw it, its hand-kept rules, how it meets the others, with `[[id]]` links. Edit that file and nothing else; `worlds/README.md` says how one is written.
- **Before writing or drawing someone, read `node scripts/wiki-notes.mjs <id>`.** It prints their file's facts with their weapon and grip, fighting style, steed, armour, colours, marks, what never appears, every link and every episode they are in.
- **Names, dates and the cast** live in `worlds/king-for-all/wiki/entries`. The story lives in `src/lib/data/story.json`.
- **Musok is never a leftover.** Musok and Buddhism are both living faiths through the wars (see the worldbuilding rule).
- **Mark what is real.** Readers will learn history from this. Keep clear, in the wiki and in your own work, what is record (Samguk Sagi, Samguk Yusa), what is legend, and what is invention.
- **Heat has a place.** Explicit material sits behind the Intimate toggle. The default experience stays something you could show anyone.
- **Heewon's taste in pictures** is written down in `docs/brain/art/image-preferences.md` (a person in a quiet, loaded moment; one strong light; a small figure in a wide frame). Read it before prompting any image generator.
- **Starred images** (`src/lib/data/image-stars.json`) are never deleted or overwritten.

## The brain: read it, and feed it

`docs/brain/` holds what no single file can: the lasting rules and the reasons behind them (how gods dress by realm, why the Samhan common people wear white and rulers wear dye), so they survive between sessions and between tools. Readers see the same files at `/brain`.

- **Before you work**, open `docs/brain/index.md` and the folder for what you are touching.
- **When Heewon states a lasting rule or fact, or you decide something the next agent would have to guess**, add or update a note in `docs/brain/` in the same commit. `docs/brain/index.md` says how, and marks each claim CANON, RECORD or INVENTION.
- Names, dates and the cast stay in `worlds/king-for-all/wiki/entries`; the brain keeps the rules and the why.

## Working in the repo

See `README.md` for where things live and how to run, check, test and build (pnpm only). Image prompts for the vision plates are in `docs/vision-plates.md`.

**Skills.** `.claude/skills/` holds skills by other people (Svelte, three.js, stop-slop); `docs/brain/working/agent-skills.md` says where each came from and where it gives way. This file, the brain and `.cursor/rules/` always win over any skill. `stop-slop` never touches dialogue.

**One branch: `main`.** Unless the author says otherwise for a task, all work from every session lands on `main`; no long-lived side branches.

- Working in the main checkout: commit straight to `main`.
- Working in a worktree on its own branch (the desktop app makes one per session): before each commit, merge `main` into your branch. After each commit, bring `main` up to your branch with `git -C <main checkout> merge --ff-only <your branch>`. If `main`'s checkout has uncommitted changes in the files you touched, git refuses; wait for that session to commit, then try again. Never force it, and never stash or commit another session's work without the author's OK.
- Keep each commit buildable (`pnpm run check`), since everyone builds on `main`.
- Ship every change (Heewon, 2026-12-17): once a change is on local `main` and `pnpm run check` passes, push `main` to GitHub so the site deploys. Never force-push, and push nothing else unasked.
