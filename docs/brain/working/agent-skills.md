---
title: Agent skills from outside
korean: 외부 스킬
eyebrow: Which skills by other people live in the repo, and where they give way to ours
order: 8
---

Fifteen skills written by other people live in `.claude/skills/`, so every Claude Code session and worktree loads them (added 2026-12-07 at Heewon's request). Each is a folder with a `SKILL.md`. Claude reads only its first lines until a task matches, then the whole of it. Each folder keeps its MIT `LICENSE`.

| Skills | From | Use for |
|---|---|---|
| `svelte-code-writer`, `svelte-core-bestpractices` | the Svelte team, [sveltejs/ai-tools](https://github.com/sveltejs/ai-tools) `plugins/claude/svelte` at `5c3ad9b` | Svelte 5 docs lookup and the official autofixer (`npx @sveltejs/mcp svelte-autofixer <file> --svelte-version 5.56.1`); runes, snippets, `{@attach}` |
| `threejs-*` (12) | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills) at `0e18186` | three.js r186, our version: materials, shaders, loaders, skeletal animation, the glTF pipeline, performance |
| `stop-slop` | [hardikpandya/stop-slop](https://github.com/hardikpandya/stop-slop) at `8da1f03` | sweeping AI tells out of narration, wiki and brain prose |

## Where they give way

The project's own rules win over every outside skill (`AGENTS.md` says so for any skill).

- **`stop-slop` never touches dialogue, and never the em dash in it.** Its rules (no em dashes, no adverbs, active voice, "you" over "people") are written for essays. The chronicle uses the em dash for broken speech ("I— look, your men already—"); `story.json` has over five thousand. `.cursor/rules/story-script-style.mdc` sets the voice and the em-dash budget for narration. Use `stop-slop` to find narrator AI-isms ("Twelve hundred years on…") and pull-quote endings, then judge each against the style rule.
- **The Svelte autofixer's advice is not all to be taken.** It flags every `class:` directive and every state set inside an `$effect`. Change those only in code you are already editing, and check that the page still behaves the same. Its "href without `resolve()`" warning is sound advice, but it only sees the attribute: a link built by a helper that already calls `resolve()` (`episodeHref()` in `WikiDetail.svelte`) is flagged anyway. Read the helper before changing anything.
- **`svelte-code-writer` asks for a `svelte-file-editor` subagent.** That agent is not installed; run the skill in the session itself.
- **The three.js skills describe stock three.js.** Our figures are built in code (`attire.ts`, `attireHair.ts`, `bodyHall.ts`) with our own shader hooks (`relicSurface.ts` wind, the hair light). Where a skill's pattern differs, follow the code that is there.

## Left out, and why

- `threejs-react-three-fiber`: the app has no React.
- `svelte-mcp-feedback`: it files public GitHub issues.
- **Superpowers** (obra/superpowers): its flows force side branches, worktrees and test-first work, against one branch on `main`. Its useful habits are already ours: brainstorm before building, verify before claiming done (`checks-and-build.md`), and test a skill by watching an agent fail without it first.
- **threejs-game-skills**: its scripts read the shell profile for API keys and make paid calls.
- **creative-writing-skills**: its setup writes its own `AGENTS.md` and `kb/`, which would collide with this brain.

## Updating

Clone the source repo to a scratch folder, read the diff of each `SKILL.md`, and copy the folder over. Never edit a vendored skill in place: put a local exception in this note instead, so the next update does not wipe it.

See also [Checks and the build](checks-and-build.md).

## ProseShape and Humanizer (claude.ai plugins)

Heewon enabled ProseShape (Humanizer surface patterns plus StoryScope narrative defaults) and the Humanizer plugin on 2026-12-09. Both rank **the writer's own sample above their pattern rules**, so for narration they mean: match [Heewon's voice](../story/heewon-voice.md). Use them to catch stated morals, one-line closers and staged contrasts; never to add events, feelings or lines the episode did not have. They do not touch dialogue.
