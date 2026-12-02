# Vision plates

A first set of paintings that show what the project is for (see `AGENTS.md`): the musok pantheon at the prestige of Olympus, gods and wars in two registers, Korea by its own things, and the longing the ending answers.

These follow the stills rule in `.cursor/rules/chronicle-image-style.mdc`.

- **Frame:** 2:1. Generate at 16:9, composed for a 2:1 letterbox crop.
- **Render split:** gods photoreal-leaning and numinous, mortals painterly.
- **Canon:** before each prompt, run the canon command shown with the plate. Attach every ref it prints, and paste its `CANON —` text ahead of the prompt.

To install a plate as a still, use the normal pipeline (`scripts/install-temp-art.mjs`).

House suffix for every plate:

> Painted with the gravity of a Renaissance altarpiece and the light of a film still: oil-paint richness, deep chiaroscuro, monumental composition. Korean, never Chinese or Japanese: period hanbok, giwa roofs, Korean faces with black eyes and low nasal bridges. Composed for a 2:1 letterbox crop; nothing important at the top or bottom edge. No text, no watermark, no body-outline glow.

---

## 1. The Council of the Living

*Inspiration: Raphael's Council of the Gods; Olympus.*
Canon: `node scripts/visual-canon.mjs haemosu samsin`

The cloud court of the Land of the Living, painted like a Renaissance ceiling. Sobyul, king of the living, sits enthroned at the centre on a dais of cloud and pale jade. Around him, each god is known by their attributes:

- Haemosu, the sun: white silk open on one shoulder, long silver-white hair, his small black crow cap, a sun-disc glare behind him.
- Ibiga, the sky: robes the colour of high weather.
- Samsin, life: white hair, a gold flower, deep blue jeogori, a knowing smile.

Lesser spirits recline along the cloud banks, half-dressed in silk, laughing, arguing, eating. Far below, through a gap in the clouds, the three kingdoms are a small map at war. Warm gold light from above, cool blue below. The figure of Hannim is not in the frame.

## 2. Haemosu Comes Down to the River

*Inspiration: Titian's Venus and Adonis; Ovid's loves of the gods.*
Canon: `node scripts/visual-canon.mjs haemosu yuhwa place:amnok`

Intimate layout. At dusk on the Amnok, Haemosu steps down from his chariot of five dragons, which coils in the river mist behind him. On the bank, Yuhwa has stayed when her sisters dove. She is wet-haired with her binyeo, her pale silk clinging, chin up, half daring and half afraid. He is close enough to touch her. His face wants: hungry, delighted, sure of himself. Her face hedges and then dares. Sunset spills gold over his skin; the river is violet. He is photoreal and numinous, she is painterly. The heat is in the gaze and the distance, not in nudity.

## 3. Hwangsan, Above and Below

*Inspiration: the Epic Cycle, with Troy on earth and the gods taking sides.*
Canon: `node scripts/visual-canon.mjs --year 660 --battle gyebek yushin place:hwangsan`

Iconic two-register layout, split by a horizon of cloud.

- **Below**, on the plain of Hwangsan: Gyebek's five thousand in a thin black line against Yushin's Silla-blue host, which fills the valley. Tiny figures, banners in words only, haze, one red accent where the lines meet.
- **Above**, filling the upper half: the gods watching like spectators at a game. Haemosu leans forward, greedy for the outcome. Samsin turns away.
- Beneath the battlefield, through a crack in the earth, Daebyul's Land of the Dead opens dark and cold. The fetchers Kangrim and Haewonmek are already waiting with their ropes.

Monumental emptiness between the registers.

## 4. Samsin at a Birth

*Inspiration: the Annunciation and Nativity painters; Samsin as the life the Greeks gave to Eileithyia.*
Canon: `node scripts/visual-canon.mjs samsin`

Intimate layout inside a Korean thatched room at night. A mother, exhausted and flushed, cradles a newborn on a straw mat by a single oil lamp. A shaman's offering is set out: a bowl of clean water, rice, white paper strips. Samsin kneels beside them, unseen by the mortals. She is white-haired, in deep blue, with a gold flower and the coral-teal taegeuk pin, and touches the child's back with two fingers (the Mongolian spot as her mark). She is photoreal and the room painterly. Warm amber lamplight against blue night.

## 5. Bari on the Road of the Dead

*Inspiration: Orpheus and Persephone; the Germanic journeys to the underworld.*
Canon: `node scripts/visual-canon.mjs place:underworld`

Iconic layout. Bari, the abandoned princess who became the shamans' first mother, walks alone on a narrow road into Daebyul's Land of the Dead. She wears a white shaman's robe with five-colour sleeves and carries a bell and a fan. Ahead of her is a black river and a pale bridge; behind her, mist where the living world was. Along the roadside, the shades of the dead turn to look at her. One symbolic accent: the five colours of her sleeves, the only colour in a grey-black world.

## 6. The Gaema Musa

*Inspiration: Wagner's Ride of the Valkyries; heroic myth as a nation's icon.*
Canon: `node scripts/visual-canon.mjs --year 645 --battle --mounted gesomun`

Iconic layout, worm's-eye. A wall of Goguryeo armored cavalry, the gaema musa, horses and riders sheathed in lamellar plate, charges out of a storm across a frozen plain. At their head is Yeon Gesomun on Damul, the red-bay armored horse, laughing. Two crow swords are drawn, and the rest fan across his back. Lightning behind them, sleet in the air, the ground shaking. Monochrome steel and storm with one accent: Goguryeo red in his cape and the banners. It should read as an icon a nation would put on a stamp.

## 7. The Hwarang at Dawn

*Inspiration: Siegfried; the heroic youth as a people's ideal.*
Canon: `node scripts/visual-canon.mjs --year 612 yushin`

Iconic layout. On a mountain ridge above the clouds, young hwarang stand in a line at sunrise. Each wears the jougwan (the small black cap with two long pheasant feathers) and the crescent-moon headband, carries a hwandu daedo (ring-pommel sword) point-down, and wears Silla-blue robes snapping in the wind. Young Kim Yushin stands at the centre, one step ahead, looking out at the kingdoms he will unite. Gold dawn light on the feathers and sword rings; the valleys below in blue shadow. Sacred, solemn, young.

## 8. The Western Flower Field

*Inspiration: Ovid's Metamorphoses; Hesiod's Theogony; Proserpina's meadow.*
Canon: none (no place board for the Flower Field yet).

Iconic layout. Hallakgungi, the boy who keeps the Western Flower Field, stands among endless rows of flowers that resurrect and flowers that ruin, all in bloom, some glowing faintly. At his feet, a figure is half-become flowers: arms turning to stems, hair to petals, in the moment of metamorphosis. Soft western light, endless horizon. One accent: the red of the ruin flowers among the pale life flowers.

## 9. The Longing

*Inspiration: Lewis's "myth became fact"; Tolkien's eucatastrophe.*
Canon: none.

Iconic layout, almost empty. At night, on a bare Korean mountaintop beside a small shaman's shrine with five-colour strips fluttering, a single mortal figure stands with their back to us, looking up past the gods. The sky is enormous and full of stars. In it, faintly, the courts of the musok gods glow in the clouds, beautiful and finite. Above and beyond all of them, at the very top of the frame's safe area, is one point of clean white light that belongs to none of them. The gods themselves, small in their clouds, have turned to look up at it too. Do not depict Hannim; the light only.
