# Performance: what changed and what it saves

Written 2026-12-06, after the audit of 2026-12-05. Sizes are measured from the production build
(`npx vite build`, then `pnpm budget`) and from the pages that build serves. Load times are
arithmetic from those sizes, not stopwatch readings; what was not measured is listed at the end.

## The short version

A first visit used to need between 2.5 MB and 6.4 MB before a page looked right. It now needs
between 0.4 MB and 1.7 MB. On a weak line (1.5 Mbps) that is the difference between waiting
14 to 34 seconds and waiting 2 to 9.

| First visit, everything the page needs to look right | Before | After | Saved |
|---|---|---|---|
| Home | 2,547 KB | 404 KB | 84% |
| Reader, one episode | 6,411 KB | 1,705 KB | 73% |
| Images | 4,610 KB | 1,121 KB | 76% |
| 3D (Moon Palace) | 4,314 KB | about 1,330 KB | 69% |
| Wiki | 3,680 KB | 1,531 KB | 58% |

Counted: the page's HTML, CSS, the JavaScript it must run before it shows, and the icon font;
for 3D also the Moon Palace's builder and one ground worker's code, but not the canvas code,
which is the same before and after.
Not counted, and unchanged: the text fonts and the pictures themselves. JavaScript and HTML are
gzip sizes; Vercel sends Brotli, which is some 15% smaller on both sides of the table.

| Time to download that, by connection | 1.5 Mbps | 5 Mbps | 25 Mbps |
|---|---|---|---|
| Home, before → after | 13.6 s → 2.2 s | 4.1 s → 0.6 s | 0.8 s → 0.1 s |
| Reader, before → after | 34.2 s → 9.1 s | 10.3 s → 2.7 s | 2.1 s → 0.5 s |
| Images, before → after | 24.6 s → 6.0 s | 7.4 s → 1.8 s | 1.5 s → 0.4 s |
| 3D, before → after | 23.0 s → 7.1 s | 6.9 s → 2.1 s | 1.4 s → 0.4 s |
| Wiki, before → after | 19.6 s → 8.2 s | 5.9 s → 2.4 s | 1.2 s → 0.5 s |

The words of an episode arrive sooner than the whole page: the reader's HTML and CSS came to
617 KB (3.3 s at 1.5 Mbps) and now come to 186 KB (1.0 s).

A second visit to any page downloads no code at all: the service worker serves it from the device.

## Where the savings come from

### The icon font: 2,382 KB → 232 KB, on every page

Material Symbols was linked whole. Until it landed, every icon showed as its name in letters
("menu_book"); on a weak line that lasted the better part of a minute. The build now asks the
font service for the 361 icons the app draws (`vite-plugin-icon-subset.ts`). All 120 distinct
icons in the server-rendered HTML of 28 pages were checked against that list; none was missing.

### The reader: 3,412 KB → 1,277 KB of JavaScript, 510 KB → 82 KB of HTML

- The script used to arrive whole (1,339 KB) before any episode could show. It now arrives one
  episode at a time (11 KB for a median episode, 66 KB for the longest), and the next episode is
  fetched ahead unless the level is Low. The full scroll, search and edit mode fetch the rest
  when they are used.
- The page's HTML carried the territory map twice, 1.5 MB of path markup, in front of the words.
  The map is now drawn once the page is up.
- The film player and its 3D stage (most of the remaining 800 KB saved) load when a film is
  opened, not with the page.

### The 3D page: 1,279 KB → 747 KB, plus one site

- All 28 site builders were downloaded and parsed to show one. Each is now fetched when its site
  is opened: 65 KB for Sabi, 125 KB for the Moon Palace, more for the halls.
- Each of up to four ground workers downloaded and parsed a 612 KB bundle of every site. They are
  now modules that fetch 75 KB plus the one site (55 to 120 KB for a place).
- The builder is requested alongside the canvas, not after it.
- On Low the scene is drawn at most 30 times a second, on top of the simpler build already there
  (Moon Palace: 14.2 M triangles → 4.0 M; Sabi: 9.5 M → 1.6 M; build time on the main thread
  roughly halved).
- The last view of each site is kept on the device and shown under the loader on the next visit.

### Pages that no longer download the script

| JavaScript before the page shows (gzip) | Before | After |
|---|---|---|
| Images | 2,200 KB | 861 KB |
| About | 2,521 KB | 1,195 KB |
| Guide | 2,530 KB | 1,204 KB |
| Later | 2,536 KB | 1,201 KB |
| Scenes | 2,240 KB | about 900 KB |

### Weak or dropped connections

- **Service worker.** Code is served from the device. A page comes from the network; if that
  takes longer than 4 seconds, or the line is gone, the last copy of that page is shown. Pictures,
  models and fonts from this site are kept for a day. A page never opened shows a short offline
  note in both languages.
- **The CDN holds public pages** between deploys, as it already did for Home, so a visitor is
  sent the page from the edge instead of waiting for it to be rendered.
- **Low level.** Pictures in the flow come as their 256 px sibling (7 to 16 KB in the three
  sampled, against 110 to 316 KB whole); the lightbox still opens the whole picture. Backdrop
  blurs are off. Nothing is fetched ahead, and a link is fetched when pressed, not when hovered.
- **Medium and High.** Five seconds after a page settles, the code of the other nav pages is
  fetched in the background, so the first hop to each is as quick as the second.
- A piece of the app that fails to arrive reloads the page once. An episode that fails to arrive
  shows a "try again" button in its place.

### Feel

- The nav highlight moves on press and animates with transform only.
- A page hop dims and fades the page without freezing the nav.
- The corner controls slide with a transform when a side panel pushes them.
- A browser that cannot create a 3D context shows a message; it used to break the whole page.

## Not measured, or not seen

- **Real load times and frame rates.** The times above are size divided by line speed. No
  Lighthouse or field numbers were taken.
- **Anything drawn by WebGL.** The preview pane had no WebGL on either day, so the simple sites
  on Low, the 30 frames a second cap, the poster under the loader and the faster rise of the walls
  were written and type-checked but never seen running. Check http://localhost:5173/stage with
  the level on Low and on High in a real browser.
- **The service worker offline.** It was seen installing, taking control and filling its caches
  in the production preview; the line was never actually cut.
- **The CDN header and the icon subset in production.** Both were seen in the local production
  preview, not on Vercel.
- **The per-episode reader in dev.** Dev computes story facts from the live script, so it always
  has the whole script; the one-episode path runs only in a build. It was checked in the
  production preview.

## What is left, and what it would save

1. **Pictures (needs the Cloudflare side).** Remote plates still come in one size, median 202 KB,
   PNGs up to 2.5 MB. Sized AVIF/WebP variants and a cache header from a custom R2 domain would
   cut picture bytes by an estimated 60 to 80% on phones. This is now the largest weight on
   picture-heavy pages.
2. **Shared data on the content pages: about 610 KB.** Wiki, Books, Map and the rest each still
   load the stills index (277 KB), the cast (206 KB), the story walk (65 KB) and the borders
   (61 KB). They are downloaded once and shared, but the first content page pays for all of them.
   Having the server send each page only the slice it shows would bring those pages from about
   1,100 KB to an estimated 250 to 400 KB.
3. **The wiki's HTML is 2.1 MB** (132 KB gzipped), 18,800 elements and 1,584 pictures. Rendering
   the shelves as they come near would cut the work of starting the page; layout itself measured
   3 to 6 ms and is not the problem.
4. **3D builds are one long task** (1 to 4.7 s on the main thread; the hall of dress is the
   slowest). Building in slices, compiling shaders ahead and lowering resolution when frames run
   long are not done.
5. **Layout-animating transitions.** About 30 remain, mostly panels that push the page (the table of
   contents, the side panels). Turning each into an overlay or a transform is a design change per
   panel.
6. **Quotes, Parallel, Dashboard, Grade and Widgets** still load the whole script (2.2 to 2.6 MB).

## The 3D sweep of 2026-12-09

Measured in headless Chrome on the Metal GPU (`scripts/cdp-profile.mjs`, read with
`scripts/cpuprofile-top.mjs`), on the dev server. Nothing drawn changed: geometry was hashed
byte for byte before and after, and pixel outputs compared against the old code, except where
noted.

| Change | Before | After |
|---|---|---|
| River channel raster (`channelRaster`, worldRelief.ts), paid the first time any page paints the relief: `/map`, and `/stage`, which paints it behind the halls | ~55 s on the main thread (91 s under the profiler); `/map` froze for 11 s | 40 ms. **Not byte-identical:** 10 of ~50,000 water samples differ by one step in 256 (the canvas blur's rounding on a clipped layer) |
| Twelve Passes' rings projected once per field (`raiseMythPeaks`) | 2.2 s | 0.32 s |
| `/map` effects on opening, all of the above | 110 s | 6.2 s; frames a steady 16.7 ms |
| Shaders compiled side by side before a site's first frame (`Post.warm`) | crowns hall: 1.6 s waiting on programs, smooth 4.8 s after the build, worst frame 233 ms; Moon Palace: 7.2 s, worst frame 2.9 s | crowns 0.72 s (+0.15 s up front), smooth 2.1 s sooner, worst frame 100 ms; attire hall 1.07 s → 0.49 s; Moon Palace 0.32 s, worst frame 1.45 s |
| Figure fitting and body cuts without throwaway arrays; normal maps with neighbours worked out once (`attire.ts`, `attireBody.ts`, `relicSurface.ts`) | Node profile of the attire hall: `sections` 1.6 s, `normalFromHeight` 0.53 s | 1.2 s and 0.23 s. In Chrome the whole hall's build (≈10 s) moved within noise |

A cold first visit compiles shaders far slower: the first crowns-hall run of the day spent 19.8 s
on programs. The warm-up helps most there, but that case could not be timed twice.

### Found and left alone

- **The crowns hall draws ~9,300 meshes, up to three times a frame** (scene, transmission, AO):
  83 to 133 ms a frame at 1400×813, all of it the CPU submitting draws. Merging each exhibit's
  static parts per material, as the attire hall's `fuse()` does, is the fix, but it is not an
  identical change as it stands: windy pieces carry an object-space `sway` that would have to be
  turned with them, the basket's flowers move, and transparent parts would sort differently.
- **`seaAtMouths` (cosmosLayer.ts), 0.7 to 1.5 s:** the cost is the GPU finishing the land mask's
  drawing on its first read, not the number of reads; reading the mask once or per mouth was no
  faster.
- **The Baekje tiles' height paint (relicBaekjeTiles.ts), ~1.8 s in the crowns hall:** a canvas blur
  over many shapes. Blurring once instead would change the pixels. (Gone 2026-12-12: the two bricks are
  now baked glbs in the Baekje tiles row, `baekjeTiles.ts`, and the code version was removed.)
- **`reliefPaint`'s per-pixel loop:** hoisting the image arrays gave identical pixels and no
  measurable time; not landed.
- **The crow-cap normal map per figure** (brain: long runs and known leaks) still waits for the
  author's OK.
