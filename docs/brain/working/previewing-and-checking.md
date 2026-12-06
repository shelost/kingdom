---
title: Previewing and checking the 3D work
korean: 미리보기와 확인
eyebrow: What the Browser pane can and cannot show
order: 3
---

Hard-won facts from checking `/stage`, the films and the `/games` titles in the Browser pane.

## Before you name a URL

Many sessions run dev servers at once, each from its own worktree, and a port can change hands when a server dies. On 2026-12-05 a change was announced on a port that another session had taken, and Heewon saw the old figure. **Check which checkout the port serves** before naming it: `lsof -ti tcp:<port> -sTCP:LISTEN`, then the process's working directory (`lsof -a -p <pid> -d cwd`). To pin a port, use a launch entry with `--strictPort`.

## `/stage` scenes

- **A hidden pane never draws.** When the pane is not open in any window, `requestAnimationFrame` and timers may not fire and screenshots time out. A simple shim that replaces `requestAnimationFrame` with a `setTimeout` loop is often enough; a heavier one paces frames from the end of the previous frame.
- **Any full reload drops the shim**, and Vite reloads on every source edit, also whenever another worktree rewrites its `tsconfig.json` (watch for "changed tsconfig file detected" in the dev log). The first load after a reload often fails; retry.
- **Framing a hall figure by moving the hall camera is unreliable**, because the focus tween and the turntable spin fight it. Draw the figure on a second renderer on an overlay canvas instead, and call `loadBodies()` first or the figure falls back to the old lathe body.
- **No WebGL in the pane on 2026-12-05 and 06**, so 3D build time and smoothness cannot be measured there.
- A film with a score starts a synthesised drone when it opens; mute it right after opening one in a check.

## Games

- The pane's `requestAnimationFrame` comes at about 15 a second, so the shell's frame counter cannot prove 60 fps. Measure what a frame costs instead (a `readPixels` after `__game.step(1)` makes the GPU finish).
- Hand play: load `/games/<id>?nopause=1&go=1`, replace `requestAnimationFrame` with a no-op, send real `KeyboardEvent`s, advance with `__game.step(n)`, and read state from `__game.handle.debug()`. Step in chunks of 1,500 frames or fewer.
- Touch thumbs show only under the `mobile` preset; a custom 812×375 size reads as a desktop on reload. Load at `mobile`, then resize without reloading.
- After a `resize_window` nothing updates until a rendered frame: take a small screenshot before reading sizes.

## Show the result

When working on a 3D figure, end the reply with a few screenshots of its **latest** state (front, three-quarter, profile, full figure). Heewon asked for this after several rounds in which text said the face was better and it still looked deformed to him. Judge the shots honestly against his reference sheets before saying anything improved.
