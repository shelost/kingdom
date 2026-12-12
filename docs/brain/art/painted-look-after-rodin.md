---
title: The painted look, after the Rodin (a trial)
korean: 채색풍
eyebrow: A second look for the hall figures, soft and inkless, to be judged beside the drawn one
order: 9
---

**CANON** (Heewon, 2026-12-07, with two shots of the Rodin Hallakgungi on `/stage?site=hallakgungi` and the stills it was made from): "the rodin models lacks proper rigging but notice how it still looks like an alive distinctive 3d character similar to the reference images we gave it. can we try imitating this overall style so we can give our chronicle a distinct look?"

This is a **trial**, not a decision. The drawn look ([concept art, ink on flat peach](character-model-bar.md), [the cut profile](drawn-profile-eyes-faces.md)) is still what every figure wears unless it says otherwise. Everything here is **INVENTION**.

## What the Rodin has

- **No ink.** Edges are where one painted colour meets another.
- **Skin shaded softly into a saturated warm colour**: pale peach in the light, orange to terracotta under the jaw, in the ear and down the neck, with the wavering edge of a brush.
- **Features painted, not lined**: thin brows, a narrow brown eye under a heavy upper lash, a shadow under the nose and no line down it, a closed smile.
- **A sculpt of its own**: hair in strands, a face with an expression, folds in the cloth. This is most of its life, and it came from the stills it was generated from.

## What the trial does

`STYLE` and `FaceLook.painted` in `src/lib/stage/build/bodyFace.ts`; `painted` on an outfit or a bare body.

- **The skin's shade** (`SOFT_GLSL`): still paint that keeps its colour whatever the hall's light, as the cel is, but turned from the light through a warm band into terracotta, wavering a little, with whatever faces down shaded and the form's edge warmed.
- **No outline** is made for a painted body.
- **The face keeps more of its modelling** (`FACE_SOFT` 0.6 against the drawn look's 0.8) and the same cut profile.
- **The paint** (`paintFace`, `paintEyes` with `painted`): warm brown-black in place of black; thin brows that never sit on the eye; a brown iris under the lid's shadow; the nose as two nostrils, a shadow under the tip, a shade down the side away from the light and a light on the ridge; an upper and a lower lip and a lifted line; a brushed blush.
- **The eye** is the `smile` cut unless the figure has its own.

**To see it:** the hall of bodies has a row, Painted Look (trial). Any hall opened with `?look=painted` in its address shows every figure this way (read once when the page loads, so reload after adding or removing it).

## What it is not

- **Not the Rodin.** It has the Rodin's palette and softness on our own rigged head. It does not have a sculpted face, an expression per character, or hair: the hair is still a plain lit cap and the clothes are lit like the hall, and beside painted skin they are what most breaks the look.
- A soft figurine, below [the bar for characters](character-model-bar.md), and never to be presented as meeting it.
- **Close to a try that failed before.** Long narrow eyes on softly lit skin were tried on 2026-12-06 and Heewon asked for "a fun dragon ball or naruto style" in their place. What differs now: the skin is paint and not the hall's light, the profile is cut, and the eye is larger. Whether that is enough is Heewon's to say.

## Ways on from here (none chosen)

1. **Take this further on our body**: paint the hair and the cloth in the same shade, then a face and an expression per lead. Everything stays rigged and layered.
2. **Rodin heads on our bodies**: a lead's head and hair from a Rodin sculpt, on the rigged body and the layered clothes. Nearest the look; one generation and one fitting a lead.
3. **Rig the Rodin whole**: bind a Rodin figure to the MakeHuman skeleton. Exactly the look, but its clothes are one skin with the body, against the rule that [hair, band and every layer of dress are separate items](character-model-bar.md).
