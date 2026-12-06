---
title: Painting stills from a session
korean: 그림 그리기
eyebrow: Which tool paints, and when a key is missing
order: 6
---

Claude Code has no image tool in this project. Stills are normally painted by Cursor's `GenerateImage`, which writes `{slot-id}.jpg` into Cursor's assets folder; `scripts/install-temp-art.mjs <manifest.json>` installs them (the workflow list is near the end of `.cursor/rules/chronicle-image-style.mdc`).

From Claude Code the route is `node scripts/generate-stills.mjs <manifest.json>` (fal.ai FLUX.2 pro edit; `--dry` builds the sheets and prints every prompt with no network call), then the same installer. It reads `FAL_KEY` from the environment or from `.env.local` or `.env`.

## When there is no key

On 2026-12-02 the machine had no `FAL_KEY` and the script stopped with "FAL_KEY missing". So:

- **Check for the key by name only** (`grep -c '^FAL_KEY=' <file>`). Never print a value and never look in other stores.
- **Say so in the first reply**, before other work, and give both ways forward: one line `FAL_KEY=…` in the main checkout's `.env.local`, or a Cursor agent paints the slots and the installer runs afterwards.
- **Paid generation needs Heewon's say each time.** Without the R2 keys (`node scripts/r2.mjs status` says which are missing) the installer keeps stills in `static/temp` and uploads nothing.

For the look of the stills, see [The house style for stills](../art/still-house-style.md).
