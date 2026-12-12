---
title: The reader's bar
korean: 읽기 막대
eyebrow: Whose controls hold the top of the screen while the script is being read
order: 13
---

**Decided by Claude on 2026-12-12 to end a collision; Heewon may choose otherwise.** The reader has its own bar: the contents button, the episode pill, and theme and Settings. The site's floating nav pill used to stay up with it, and both sat in the same place: on every width the nav pill covered the episode pill, and on a phone Settings joined the pile. A link shared to an episode opens on exactly that.

The rule now:

- **While the script is under the reading line, the reader's bar has the top.** The floating nav pill fades out (`html.is-in-script` in `SiteNav.svelte`). The same links are in Settings under Site (the pill's `inline` form was made for that panel), and at 820 px and under also in the contents panel under Explore. `SiteNav.svelte`'s own header already said the floating pill is for "every page but the chronicle"; the layout had stopped keeping to it.
- **Before the script is reached** the nav pill is up as on any other page.
- **On a phone (700 px and under)** Settings is its icon, not the word, and the episode pill is centred in the room between the contents button and Settings, not in the screen (`EpisodeSwitch.svelte`, and `.title-pill` in the reader for the full scroll).

If the nav pill should stay up in the reader after all, the episode pill needs a place of its own first; two pills cannot share the centre.
