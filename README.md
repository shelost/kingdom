# King for All (삼한왕검)

A bilingual (English / Korean) illustrated chronicle of the Three Kingdoms of
Korea, 632–698, with a mythic prologue. Around the reader: a wiki, maps, a 3D
stage, comics, a film player, a book shelf, music, and Momal (an AI guide).

SvelteKit 2 · Svelte 5 (runes) · Vite · three.js / Threlte · deployed on Vercel.

## Where things live

| Path | What |
| --- | --- |
| `src/lib/data/story.json` | The chronicle: parts → episodes → blocks, plus image slots. Types in `src/lib/story.ts`. |
| `src/lib/people.ts`, `places.ts`, `relations.ts` | The wiki's people, places and relationships (each character's `voice` is the dialogue bible). |
| `src/lib/data/visual-canon.json` | Visual facts every generated still must follow. |
| `.cursor/rules/` | Writing voice, worldbuilding and still-image rules for agents. |
| `src/routes/api/` | Dev-only edit endpoints (they write files under `src/` and refuse on a deployed build), plus `ask` and `tts`. |
| `scripts/` | Art install, R2 upload, canon, terrain and scoring tools. `scripts/.cache` holds one-off passes and working refs. |

## Developing

Use pnpm (Vercel installs with the frozen `pnpm-lock.yaml`).

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm check      # svelte-check, should report 0 errors
pnpm test       # vitest
pnpm build
```

Edit mode (`?edit=true`) and the `/edit`, `/grade` and `/images` tools save to
disk only under `pnpm dev`.

## Environment

Copy `.env.example` to `.env.local` (git-ignored) and fill in what you need:

| Variable           | Needed for                              |
| ------------------ | --------------------------------------- |
| `OPENAI_API_KEY`   | Reading dialogue aloud (`/api/tts`)     |
| `OPENAI_TTS_MODEL` | Optional — defaults to `gpt-4o-mini-tts` |

Without a key the chronicle reads normally; the **Voice** control in the HUD
simply reports that the server has none. On Vercel, set the same variables in
the project's environment settings.

### How the voice works

The HUD's **Voice** toggle reads each dialogue line aloud as you reach it, and
every line carries its own speak button — in the gutter beneath the speaker's
face in Script mode, on the lip of the plate in Immersion. It speaks whatever
is on screen: Korean while Korean is shown, English otherwise.

Every clip is addressed by URL (`/api/tts?…`), returned `immutable`, and cached
by the browser, so re-reading a scene never bills a second time. The route also
keeps a small in-memory cache and collapses concurrent requests for the same
line into one call.

