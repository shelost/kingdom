# The Last Spring of Sabi · 사비의 마지막 봄 (`sabi`)

Proposal, not started. The name, shelf and genre label are working ones for the author to change. Shelf: **Hearts**, or Other · genre label "Court Drama" · folder `src/lib/games/sabi/` · dev server `game-sabi` (port 5198, to add) · realm `living` · open at `/games/sabi?preview=1`

## What it is

You are King Euija in his last five springs, 655 to 660. Every evening the court maids suggest something: wine, a dance, a game, a night. Every morning Sabi pays for it.

The pleasures are real, and so is the bill:
- Sunchung's warning
- Queen Ungo working for her son Hyo
- the omens of 659 and 660
- Silla and Tang coming up the river

The game asks how good the last spring can be, and what it costs. It ends where the record and the legend end: the fall of Sabi and the Rock of Falling Flowers.

**Mechanics borrowed from big games:**
- *Reigns*: one decision at a time against the kingdom's meters.
- *Crusader Kings*: a court of people who each want something.
- Palace-intrigue dramas: the rivalry of a court's women.

It runs on the same engine as Gabae (`docs/games/gabae.md`): calendar, meters, live chat, memory and scripted mode.

## The court

Voices come from `worlds/king-for-all/wiki/entries`. The player speaks as Euija, by typing or by picking one of three suggestions written in his voice: loud, royal and earthy, praise and threat in one breath, a farmyard proverb, a short order at the end. The player always sounds like him.

- **The Court Maids (궁녀).** The chronicle's chorus: "Two at first. Hundreds by the end. They never stop suggesting." For the game, eight of them get names (the author names them), adult ages on their cards (20 to 34), and a want each:
  - one wants to be a consort
  - one loves a guard
  - one passes palace talk to Silla, as Imja does in the chronicle
  - one is the shaman's apprentice
  - one keeps the wine accounts and knows what Sabi owes
  - one writes songs
  - one carries word to the Satek house
  - one only wants to go home

  Each can say no. Refusing the king has stakes for her, and the game never offers forcing it: that choice does not exist.
- **Queen Ungo.** She runs the palace by the shaman's days, Hyo's mother, "political where a court maid is only warmth". In 655 Hyo is named crown prince (the chronicle). She bargains with the maids and against them.
- **Sunchung.** The honest minister, with unfinished sentences. In the third month of 656 he speaks against the wine and is jailed. He dies in the cell, and his last paper names the pass and the ford: Tanhyun and the Final Ford.
- **The Tamla shaman.** She is hired as theatre and believes every word. She reads the omens when asked. The chronicle has her killed in 659; the *Samguk Sagi* puts the turtle omen in 660.
- **Gyebek.** The one man the game does not stain. Euija's soft spot, and the five thousand at Hwangsan.
- **Also in the court:** the princes (Yung, Tae, Hyo, Yun, Pung) and Heungsu in exile.

## A day

1. **Morning: one matter of state.** It is a card, as in *Reigns*: a minister's petition, voiced live and authored underneath. You choose, and the meters move.
2. **Evening: the court.**
   - The maids suggest; you answer as Euija.
   - Claude voices whoever speaks: a maid, the queen, Sunchung, the shaman.
   - Their bond and trust move as in Gabae.
3. **Night: the chamber.** Choose who you spend it with, or no one: drink with Gyebek, or read alone.
   - A night with a maid needs her yes, which is her bond and trust, read by the game code and not decided by the model.
   - The scene closes on the door, and in the morning her want moves forward.

**Meters:**
- 즐거움 *Pleasure*: the court's mood and the maids' favour.
- 나라 *Realm*: granaries, border forts, the great clans.
- 소문 *Word*: what the clans and Silla hear.
- For each maid: bond and trust, and how far her secret has gone.

**The omens** arrive in the record's order and get worse when Realm is low:
- foxes in the palace
- a great fish dead in the river
- well water red as blood
- toads by the thousand in the trees
- a ghost that cries "Baekje will fall" and sinks into the ground

## Endings

- **History.** Sabi falls in the seventh month of 660, and Euija gives himself up. Then comes the Rock of Falling Flowers: the maids you knew by name, their choice, petals on the river. It is told with dignity, without detail of the deaths, and it is never played as an act.
- **What-if.** Better ends exist only by doing what the record says Euija did not: hear Sunchung, hold the pass and the ford, feed Gyebek's five thousand. Even then the ending is marked as invention.
- **The quiet good end.** Maids whose trust you earned leave Sabi before the fall. Their names go on the last screen.

## The line: Claude's terms

Everything in Gabae's "The line" holds here. In short: no sex acts depicted, no erotic chat, no fetish content, no minors, whatever the toggle. Disclose that the court's words are written live by an AI. Put the game behind 18+ and keep it out of the iOS app. In addition:

- **Every maid is an adult**, with her age on her card.
- **Every maid has her own will.** A refusal is a real outcome. Coercion never appears: not on screen, not implied, never as a reward.
- **The king's appetite** is shown the way the record shows it (wine, feasts, the palace women) and judged by the story, not by the narrator. Sunchung's death is the price.
- **Intimate off:** feasts, flirting, dances, the door closing. **Intimate on:** desire said plainly, and longer chamber scenes up to the door. Nothing past the line, from Claude or from anyone else in the live chat.

## The MVP

- **One spring, 656:** twelve days, from the new year to Sunchung's warning in the third month.
- **The cast, voiced live:** four maids, Queen Ungo, Sunchung and the shaman. Euija is the player.
- **Days:** six authored morning matters, then the evening court, then the night's choice.
- **The turning point** is Sunchung's warning. Jail him (history) or hear him (what-if).
- **Two endings for the spring:** "The wine" (he starves in the cell) and "The warning" (Realm rises; invention).
- **Reuse:** the Gabae engine, endpoint, memory and scripted mode.

## Basis: mixed

- **Record** (*Samguk Sagi*, Baekje annals, King Uija):
  - In the third month of 656, the king and the palace women give themselves to pleasure and drink without stopping. Sunchung (성충) speaks against it, is jailed, and dies there, after writing that an enemy must be stopped at the pass and the ford.
  - The omens of 659 and 660.
  - The fall of Sabi and Gyebek's last stand at Hwangsan in 660.
- **Legend.** The *Samguk Yusa*, quoting an old Baekje record, keeps the tradition that the palace women threw themselves from a great rock above the river rather than die at others' hands. The rock was called Tasaam, and later Nakhwaam, the Rock of Falling Flowers. The number "three thousand" comes from much later poetry.
- **Invention:** the named maids and their wants, every conversation, the meters, and the what-if endings.

## What to watch for

- Spell names the way `worlds/king-for-all/wiki/entries` does: Euija, Ungo, Sunchung, Gyebek, Sabi.
- Musok lives here as theatre and as faith at once. Euija mocks it; the shaman means it; the queen pays her in full.
- The fall is a tragedy, not a punchline and not a spectacle. The maids at the rock are people the player knew.
- Hannim does not appear.
