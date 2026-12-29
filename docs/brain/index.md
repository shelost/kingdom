---
title: The brain
korean: 기억
---

What this project must not forget. Each note is one fact or rule that is easy to lose between sessions and that no single file in the code can hold: **why** things look, sound or mean what they do. Readers can open them at `/brain`; agents read the same files straight from `docs/brain/`.

## Before you work

Open the folder for what you are touching and read it first. If a note and the code disagree, the note is probably right and the code is probably a draft: say so, then fix whichever is wrong. If a note and an older doc disagree, ask Heewon.

## Three labels

Readers will learn history from this project (see `AGENTS.md`), so every claim in a note carries one of these:

- **CANON**: a decision by Heewon. It binds. The note says when it was made.
- **RECORD**: found in a source (Samguk Sagi, Samguk Yusa, Book of Sui, a dig). The source is named beside it.
- **INVENTION**: ours. Never to be taught as history, in the wiki or anywhere else.

## Adding a note

When Heewon states a lasting rule, or you decide something that the next agent would otherwise have to guess, add a file in the same commit as the work:

1. Put it in a folder under `docs/brain/`: `world/` (the cosmos, the faiths, what is invention), `story/` (voice, what is held back), `devices/` (every plant and its payoff: foreshadowing, objects, echoes), `dress/`, `art/` (stills, 3D figures, the halls) or `working/` (how to check, preview, land and measure). Add a new folder only when none fits. Folder names show on the page as headings.
2. Start it with a short header, then the note:

   ```
   ---
   title: Gods dress by realm
   korean: 신의 옷빛
   eyebrow: One line under the title
   order: 1
   ---
   ```

3. Keep it short, one subject per note. Say the rule, then **why**, then where it shows in the code.
4. Update a note rather than writing a second one on the same subject. Names, dates and the cast stay in `worlds/king-for-all/wiki/entries`; the brain holds the reasons and the rules that run between files.
