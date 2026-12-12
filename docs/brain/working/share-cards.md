---
title: Share cards and search
korean: 공유 카드
eyebrow: What a link to the site shows when it is posted, and what it must never show
order: 10
---

**Built by Claude on 2026-12-11, ahead of the public launch; the choices here are Claude's until Heewon confirms or changes them.** The two limits under "must never show" that come from canon say so. Every page answers for itself when its link is posted on X, KakaoTalk, iMessage, Slack or Discord, and when a search engine reads it: a title, one line, a picture (the share card), and one address to keep.

## What a card shows

One layout, 1200×630, drawn on the server (`/og/…`):

- the seal and the name, top left; the kingdom's colour down the left edge;
- a kicker (`CHAPTER 1 · 632`, `GOD · SUN`), the title, the Korean name, the hanja, one line;
- a wide still fills the card (episodes, places); a tall portrait stands on the right on its kingdom's colour (people, gods); a page with no art shows the seal.

Hanja follow the Stele rule: the Samhan's are cut in Stele, Tang and Yamato keep the printed face (see [Stele](../art/stele-font.md)).

**A card never draws an empty box.** The printed face (Noto Serif KR) is a Korean one: it holds 覇, 鎭 and 靑 but not the Chinese and Japanese forms 霸, 鎮 and 青. A browser borrows those from the reader's machine; a card has no machine to borrow from. So a hanja word that the card's faces cannot set whole is left off the card, and the Korean and English names stand alone (twelve cards on 2026-12-12, among them the Spring & Autumn story and the Tang garrisons). Adding a Chinese and a Japanese printed face to the card would bring them back; that is not done yet.

**The words never climb into the seal.** The kicker stays on one line (set smaller, then cut), and the title steps down in size until the whole block fits under the seal. `share.test.ts` holds every card to this in all three forms.

## What a card must never show

- **No intimate still** (from CANON). A card is the default experience, the part you could show anyone (see `AGENTS.md`, "Heat has a place"). The card takes the episode's thumbnail, which already leaves intimate stills out, and `share.test.ts` checks every episode.
- **No spent reveal** (from CANON). An episode's line is its `logline` (the hook, which gives no outcome away), then its title-card `tagline`, then its opening words. A profile marked `spoiler` shows its title, not its tagline (see [Closed until their episode](../story/closed-until-their-episode.md)). Never take a line from `arc`, `nature` or `voice`: those are notes for writing, and some are explicit.
- **Our own art only.** A profile's card uses its painted portrait (`avatar`). No photographs, no placeholder silhouettes, nothing from Inspirations.
- **No words from the address.** A card's address names what it is of (`/og/wiki/haemosu.jpg`); the words come from the data. Nobody can put their own text on a card of ours.

## What search may hold

- One address per thing: `/read?ep=<short id>`, `/wiki?id=<id>`. The intimate and edit views (`?nsfw=true`, `?edit=true`) are the same page with more shown, so they are marked `noindex` and point at the plain address.
- Out of search: the author's tools (edit, grade, dashboard, widgets, directory, lab), the embeds, and the two encyclopedia look-alikes, whose titles wear another site's name.
- `/sitemap.xml` lists the reader-facing pages, every episode, every wiki profile that is not retired, the stories and the finished games. `robots.txt` points at it.

## Why

A link with no card is a bare address, and nobody opens a bare address. The stills and portraits are the strongest thing the project has; the card puts one in front of whoever sees the link, with the name in both scripts, so the heroes and gods can become the icons the vision asks for.

## Where it lives

- `src/lib/server/share.ts`: what each page says (title, line, card plan, address, schema.org records) and the sitemap. Server only.
- `src/hooks.server.ts`: writes the tags into the head of each rendered page. No page ships code or loads data for this; a page's own `<title>` and description are reused when it has them.
- `src/lib/server/og/`: the card's layout (`card.ts`) and painter (`render.ts`: satori, resvg, a JPEG encoder). `src/routes/og/[...card]/+server.ts` serves it; the CDN holds each card for a week, and the address carries a `v` that changes when the card does (its words, its picture, or `CARD_DRAWING` in `card.ts`, which is raised when the layout or fonts change).
- `static/manifest.webmanifest`: the name and icon when the site is added to a home screen.

## Checking a card

Open `/og/episode/<episode id>.jpg`, `/og/wiki/<id>.jpg`, `/og/story/<slug>.jpg`, `/og/game/<id>.jpg`, `/og/page/map.jpg` or `/og/site.jpg` on the dev server. After a deploy, paste a link into X's post box or KakaoTalk; both keep a card for about a week, so a changed card shows only at its new `v` address.

If the card painter cannot load on the host, the route answers with the plain picture instead, and the page itself is never affected.
