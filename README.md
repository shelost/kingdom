# King for All (삼한왕검)

A bilingual (English / Korean) illustrated chronicle of the Three Kingdoms of
Korea, 632–698, with a mythic prologue. Around the reader: a wiki, maps, a 3D
stage, comics, a film player, a book shelf, music, and Bari (an AI guide).

SvelteKit 2 · Svelte 5 (runes) · Vite · three.js / Threlte · deployed on Vercel.

## Where things live

| Path | What |
| --- | --- |
| `src/lib/data/story.json` | The chronicle: parts → episodes → blocks, plus image slots. Types in `src/lib/story.ts`. |
| `worlds/<id>/` | One folder per world: its wiki pages, places and settings. King for All is `worlds/king-for-all` (each character's `voice` is the dialogue bible). See `worlds/README.md`. |
| `ovid/` | Reads, checks, exports and imports a world. |
| `worlds/king-for-all/look/canon.json` | Visual facts every generated still must follow; each entry's own are in its file, under `## Drawing`. |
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

## Keeping it fast

The app has to stay usable on a weak connection and a small device. What holds that up:

- **A page pays only for what it shows.** `pnpm budget` (after `npx vite build`) prints the JavaScript each page needs before it appears, against the saved baseline; `--check` fails when a page grows. The chronicle comes in parts: the index (`$lib/story`), the stills (`$lib/storyWithImages`), the whole script (`$lib/storyFull`, 1.3 MB over the wire), and one episode's script at a time (`$lib/storyScript`, what the reader uses). Import the lightest one that will do, and reach for `storyFull` only behind an `import()`.
- **One level for the whole app** (`$lib/level.svelte.ts`): low, medium or high, read from the connection and the device or pinned from the corner indicator. On Low the 3D sites are built simpler, pictures in the flow come small, backdrop blurs are off and nothing is fetched ahead. Clothes and objects keep their detail at every level.
- **3D sites load one at a time** (`$lib/stage/build/index.ts`): a new site goes in its own file and in `LOADERS`, never as a static import of the index.
- **The icon font holds only the icons the app draws** (`vite-plugin-icon-subset.ts`). An icon named in plain quotes is found by the build; one whose name is put together at run time shows as letters in production until it is listed in `ALWAYS` there.
- **The service worker** (`src/service-worker.ts`) keeps what a reader has already opened, so a page read once still opens on a dropped line. It is off in dev.
- **Timing marks** (`$lib/perf.ts`): `__perf.table()` in the console lists page hops and 3D builds.

## Sharing and search

Every page carries a title, a line, a share card and one address to keep, written into its head on the server (`src/hooks.server.ts`, from `src/lib/server/share.ts`). Cards are drawn at `/og/…` (for example `/og/episode/three-kingdoms-queen-sunduk.jpg`, `/og/wiki/haemosu.jpg`, `/og/site.jpg`), and `/sitemap.xml` lists every episode and wiki profile. The rules for what a card may show are in `docs/brain/working/share-cards.md`. A new kind of page that should speak for itself gets a case in `shareFor` and `cardPlan`; any other page uses its own `<title>` and description.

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


## The iOS app

The app in `ios/` is a native shell (Capacitor) that opens `https://www.kingforall.com`, so every Vercel deploy reaches it with no App Store update. Its settings are in `capacitor.config.ts`. The page it shows when offline is in `app-shell/`.

The shell adds `KingForAllApp` to the user agent, and the site keeps to the App Store build there (`src/lib/nativeApp.ts`):

- **Intimate** is off, and its toggle is hidden.
- **Edit mode** can't turn on.
- **Hidden pages:** the studio pages, Inspirations (other people's art) and the Wikipedia and Namuwiki look-alikes. Links to them are hidden, and visits go home (`src/hooks.server.ts`).
- **Bari** asks for consent before the first question goes to OpenAI (App Store guideline 5.1.2(i)).

**Deploy the site before shipping a build.** The launch screen waits for the site to call it down, and the shell's own fallback lifts it after 6 seconds.

To build:

1. Install Xcode, then run `sudo xcode-select -s /Applications/Xcode.app`.
2. Run `pnpm run ios`. This syncs the project and opens it in Xcode.
3. In the App target's **Signing & Capabilities**, choose your team. Then run it on a simulator or your phone.

To submit:

1. In **Product → Archive**, choose **Distribute App** and upload to **App Store Connect**.
2. Raise the build number (`CURRENT_PROJECT_VERSION`) for each upload, and the version (`MARKETING_VERSION`) for each release.
3. Fill in App Store Connect:
   - **Privacy Policy URL:** `https://www.kingforall.com/privacy`
   - **Support URL:** `https://www.kingforall.com/support`. Both pages show the contact address from `SUPPORT_EMAIL` in `src/lib/appInfo.ts`.
   - **App Privacy:** "Data collected: User Content → Other User Content" (Bari questions), used for App Functionality, not linked to identity, and not used for tracking.
   - **Age rating:** answer the questionnaire for the default build: war violence, mature themes and no sexual content. Expect 13+ or higher.
   - **Category:** Books, or Education.
   - **Screenshots:** 6.9" iPhone and 13" iPad.
   - **Review notes:** say that the app needs no login, that Bari is an AI guide, and that the 3D halls are under 3D in the nav.
