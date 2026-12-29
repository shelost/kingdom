---
title: The long document
korean: 논문
eyebrow: The thesis-style essay at /document, and how to keep it true
order: 9
---

`/document` is a long essay on the whole project, written in the form of a PhD thesis: the goals, the models, the sources and labels, the cosmos and pantheon, the ages and cast, the visual canon, heat, the form, the Christian frame, how it was made, and a list of sources with how often each is used. It was written on 2026-12-09 at Heewon's request, from AGENTS.md, this brain, the inspirations page, the cast and the chronicle.

- **The text lives in `docs/document.md`.** The page renders it once on the server, like the brain. A paragraph that is only `{{chart:realms}}`, `{{chart:commits}}` or `{{chart:sources}}` becomes a figure drawn by `src/routes/document/DocumentChart.svelte`, whose numbers are typed there with the date they were measured.
- **It is a reading of the work, not canon.** When the brain or `worlds/king-for-all/wiki/entries` changes a rule the essay states, the essay is the one that is wrong; fix it in the same commit if you notice.
- **The making-of figures are a snapshot of 2026-12-09.** Commits are classed by their `Co-Authored-By` trailer (Claude Opus, Fable, Sonnet; Cursor agents by their author address; the rest are the author's own). A commit with no trailer may still have been written with the Cursor editor's help, so "own" means no agent signed it, not typed by hand. Lines changed leave out JSON, images, 3D files and the lockfile.
- **Source counts** come from the `source` line of every quote block in `story.json` (104 on that date; the Samguk Sagi 50, the Samguk Yusa 13), and from searching each source's names across `src/lib` and `docs/brain` for mentions. Re-count both if you update the chapter.
- **No private details.** The essay names the author as Heewon only. Never add an email, the GitHub account name, or the name of the artist the still style follows.
- The app hides `/document` in the iOS shell, as it hides `/brain` and `/inspo`.
