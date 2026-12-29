# Biyam: the style references

Sixteen pictures in `static/biyam/`, chosen by Heewon on 2026-12-04 as the look the stills should have. Fifteen are by the artist **sjhsh352** (x.com/sjhsh352). The sixteenth is a diagram from the same account.

**They stay local.** `static/biyam/` is in `.gitignore` and `.vercelignore`: the repo is public and `static/` is served, so these files are never committed or deployed. They are for people and agents to look at, not to publish.

**Words carry the style, not the pictures.** The look is written into `HEEWON_STYLE` in `src/lib/promptHouse.ts`. Do not attach these files to an image generator, do not run image-to-image on them, and never put the artist's name in a prompt. Read them, then write what you learned into the prompt.

## What the set teaches

- **Line:** clean, confident anime line with a slightly heavier outer contour. The costume is drawn plate by plate and cord by cord: every lamella, lacing, pleat, bead and strap.
- **Shading:** two or three crisp cel tones. A soft light gradient is laid over them. Textile patterns (roundels, dots, cloud scrolls, lattices) are printed flat on the cloth and follow its folds.
- **One grade per picture:** teal, violet-magenta, blood red, amber dusk, cold blue-white. The skin goes into the grade too. One small complementary accent at most.
- **Light:** one strong source, usually behind or beside the figure. Rim light, bloom bleeding over the edges, lens flare, sun starburst.
- **Finish:** heavy monochrome film grain over everything, red–cyan fringing on the contours, soft diffusion, vignette.
- **Depth:** a dark, very blurred foreground shape right at the lens (leaves, thorns, grass, branches). A soft painted background with fog, smoke or bokeh. Particles in the air: petals, embers, rain, dust.
- **Camera:** low angles, a slight dutch tilt, figures cropped by the frame. One figure or two.
- **Moments:** quiet ones, mostly after the action: a soldier full of arrows, a girl holding a dead man in the rain, a king waiting in his chair.
- **History:** the arms and dress are researched. Lamellar coats with visible lacing, crested and conical helmets, round shields lettered in hanja, ring-pommel swords hung on straps, feather caps, gold crowns, wide trousers and boots.

## The pictures

| File | What it shows | What to take from it |
|---|---|---|
| `01-crouched-swordsman-veranda-pastel.jpeg` | A man in a black cap and pale teal-and-pink robes crouches on a veranda step, a long sword point-down in one hand and prayer beads in the other. | High-key pastel grade; a pose that is all waiting. |
| `02-diagram-hwando-slung-vs-katana-tucked.png` | Diagram, not a painting. The Korean hwando hangs from the belt on two straps, edge down; the Japanese katana is pushed through the sash, edge up. | How a ring-pommel sword is worn. Every Korean figure slings it; none tucks it. |
| `03-four-friends-magpie-tiger-popcorn.jpeg` | Comedy: three young women and a girl sit on the floor eating popcorn with the folk-painting tiger, a magpie on its head. | The light register: the same line and pattern work in a joke. |
| `04-fallen-woman-red-robe-mask-gold-staff.jpeg` | A woman in a red robe lies on the floor beside a mask and a gold staff, under a hard bloom of light. | Bloom and light leak as the whole mood. |
| `05-silla-gold-crown-queen-golden-hour.jpeg` | A smiling woman in a Silla gold crown, backlit by a low gold sun among grasses. | Amber grade; the crown's uprights drawn correctly. |
| `06-feather-cap-warrior-and-lady-amber.jpeg` | A man in a feather cap and a patterned coat sits beside a woman with twin hair buns and a bead necklace, in amber light. | Two-shot blocking; flat printed patterns on cloth. |
| `07-gold-crowned-archer-king-seated.jpeg` | A man in a tall gold feathered crown sits with both hands on a sword's pommel, a bow and arrows behind him. | A signature seated pose; wide trousers and boots. |
| `08-girl-holds-arrow-struck-warrior-rain.jpeg` | Night rain. A girl in red holds a dead warrior whose helmet and lamellar are full of arrows. | Grief; rain streaks; lamellar in detail. |
| `09-gold-helmet-lamellar-general-shore-dawn.jpeg` | A general in a gilt plated helmet and long lamellar coat stands on a shore at dawn, looking back. | Back-turned three-quarter; sun flare; armour construction. |
| `10-forest-duel-helmeted-swordsmen-blue.jpeg` | Two helmeted swordsmen clash in a misty forest, one with long hair flying. | Cold blue grade; blurred foreground leaves. |
| `11-shield-and-sword-soldier-worms-eye-red.jpeg` | A soldier in a black cap and patterned coat seen from below, a lettered round shield on his arm, against a red sky. | Worm's-eye; one-colour sky; sun starburst. |
| `12-bearded-officer-draws-on-officials-violet.jpeg` | A bearded officer in a tall black cap roars and draws his sword while officials fall back before a palace gate tower. | An ambush in daylight; violet grade; drama in the face. |
| `13-bearded-lord-and-lady-night-teal.jpeg` | A bearded lord in a tall white cap sits with a lady in green, teal night light. | Low-key interior grade; jewellery as small sparks. |
| `14-sketch-armoured-back-and-kneeling-elder.jpeg` | Line sketch with construction notes: an armoured warrior seen from behind, sword and scabbard straps marked, an old man kneeling. | How the straps, back plates and helmet crest are built. |
| `15-sketch-elder-in-fur-with-staff.jpeg` | Line sketch: an old bearded chief in a fur cloak with a staff, armour on a stand behind him. | Line weight before the finish. |
| `16-sona-arrow-hedgehog-glaive-teal.jpeg` | Sona at Adal fortress (675): a soldier full of arrows leaning on his glaive in teal fog, thorns blurred in front. | The benchmark mood. He is a character in `worlds/king-for-all/wiki/entries`. |
