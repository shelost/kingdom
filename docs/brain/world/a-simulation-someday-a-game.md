---
title: A simulation, someday a game
korean: 모의 세계
eyebrow: The long goal behind the map, the stage and the six layers
order: 8
---

**CANON** (Heewon, 2026-12-10): the eventual goal is for this to be a real simulation of the three kingdoms across every front of life (economic, military, religious, political, and the rest), and maybe someday a playable game in the line of *Romance of the Three Kingdoms* or *Nobunaga's Ambition*.

This is a direction, not a plan. Nothing is being built toward a game now, and no decision here changes the story, the art or the wiki. It tells the next agent which way to lean when a choice is open.

**Why it matters now.** The six layers ([the six layers](six-layers.md)) already say a living world has myth, faith, politics, technology, arms and money all moving every year. A simulation is the same idea made to run: each layer has its own state, its own actors and its own causes, and a year of the world is what they do to one another. So:

- **Keep data separate from drawing.** Who holds a place in a year, what it grows, who marches, which faith gathers: these are facts in data (`worlds/king-for-all/wiki/entries`, `story.json`, the map's layers), and a scene or a view reads them. A fact that lives only inside a drawing cannot be simulated.
- **Prefer causes to captions.** When a layer is added (the population, the forts, the sea roads), ask what it would let one layer do to another: grain feeds a march, a march takes a fort, a fort turns a border. Write the link down even if nothing runs it yet.
- **Mark what is record and what is invention**, as everywhere (the three labels in `docs/brain/index.md`). A simulation needs numbers, and the numbers must not pass for history: the map's 20,000-per-figure and each fort's rank are drawing choices unless a note says otherwise.
- **Real places and real ground.** The real-surroundings work ([real surroundings](real-surroundings-on-the-stage.md)) is groundwork a game would stand on: real distances, rivers and passes decide marches.
- **Reference points** for the game's shape: the grand-strategy map of *Romance of the Three Kingdoms* (officers, cities, a season's turn) and *Nobunaga's Ambition* (domains, a lord's choices). They are inspirations, as the Samhanji is for the chronicle ([the seven eras](the-seven-eras.md)), not models to copy.

The myth stays in it. The gods are one of the layers and move with the rest, so a playable year includes the realms above and below, not only the wars on earth.

**How each realm would play** (Heewon, 2026-12-10): Goguryeo lets an officer murder a king, or a king replace any commander, and has the most social mobility; Baekje is strongest at alliances and money (royal guilds, missionary trips); Silla is the most centralised and stable, but needs the council's unanimous approval and has the least mobility (bone rank). They are written up with the other measures in `src/lib/realmProfiles.ts` and shown in the map's stats dialog. The games that would carry them are in [minigame ideas](minigame-ideas.md).
