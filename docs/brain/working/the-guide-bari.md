---
title: Bari, the guide
korean: 길잡이 바리
eyebrow: What she reads, what she keeps back, and where her name lives
order: 19
---

**Heewon, 2026-12-29:** rename the AI to Bari, "since she is the messenger across realms", give her "a new simplified elegant ai page", and "make sure she has all the relevant information from all the wiki pages and md files and the story etc". Before that the guide was called Momal. The rest of this note is Claude's way of doing it, until Heewon changes it.

## Where things are

- **This world's own part is three files.** `src/lib/guide.ts` (her name, picture, first words and sample questions), `src/lib/server/askVoice.ts` (how she speaks and what must hold in this world) and `src/lib/server/askSources.ts` (the only place that reads the wiki, notes and script). The search, the page and the corner panel know nothing about King for All.
- **Her page is `/bari`.** `/momal` sends on to it. Saved chats keep their old storage names, so nobody loses one.
- **A new note is hers without any step.** `askSources.ts` reads `docs/wiki`, `docs/brain`, `docs/characters` and the documents it lists; the next build has them.

## What she keeps back

The deployed site leaves these out of her reading. In local dev she reads all but the Intimate scenes.

- Script marked Intimate, wherever the reader's own switch stands.
- Working notes and picture-making notes: how the site is built is not the world.
- Proposals and drafts, the story review, and the plans for games, so that a plan is never told as canon.
- The note on what the story believes, and the notes on Heewon's own voice.

Entries marked `spoiler` she may read, and she is told to warn before giving one away.

## How she answers

- Every question is searched in the wiki, the notes, the script and the quoted record together, names in both languages. She gets the best few passages of each, the family tree between the people named, and the list of all episodes.
- If that is not enough she may search twice more herself (`look_up`). Most notes are in English, so a Korean question often needs it.
- What she read is listed under each answer, linked to the page.

## Rules

- Keep the painting the only picture and the lantern the only light on her page. Asking dims it.
- A new kind of source goes in `askSources.ts` with a title and, where the site has a page for it, its address. Mark what is not settled there, not in the prompt.
- A plan or a private opinion written into `docs/` is hers to repeat unless its file is on the kept-back list. Add it when you write one.
