# Pavilion of the Gods · 신들의 정자 (`pavilion`)

Shelf: Other · genre label "Simulated MMO" · folder `src/lib/games/pavilion/` · dev server `game-pavilion` (port 5194) · realm `living` · open at `/games/pavilion?preview=1`

## What it is

A simulated MMO: a lobby that feels full of other people, though everyone in it but you is played by the computer. Once a year the gods of the three courts meet at a small pavilion that belongs to none of them, on an islet where three rivers run into one pool. The servants arrive first. You are one of the servants, and so are the others milling about you.

## The MVP

The islet and its three banks, on the stage's own model (`await loadSite(ctx, 'threerealms', { year: 600 })`), with the gods standing in their courts and a crowd of servants going about.

- **Who you are.** Before the start, choose which court you serve: the Living, the Dead or the Flower Field. It sets your dress (colour for the Living, a black ground for the Dead, the Flower Field's own) and the colour of the name over your head.
- **The other servants**, a dozen or so, are what make it feel like a shared world. Each has a name over their head in their court's colour; they walk between the banks, stop to bow to a god, sit a while by the water, gather in twos and threes, wave when you wave. Now and then one says a few words in a speech bubble (`labels.add(…, { kind: 'say' })`): where a god has just arrived, which bridge is crowded. Keep their talk to what a servant would see; write few lines, and list them all in your report as drafts for the author.
- **The gods** stand in groups on their own bank, kin beside kin, each known by their dress, each with their name over their head when you are near:
  - the Living: Sobyul, Ibiga, Haemosu, Samsin, Yuhwa; the gods of waters, mountains and storms (`habek`, `dragonking`, `jeonggyeon`, `sulmun`, `pungudosa`, `beongae`, `byeorak`, `hwadeok`); `rabbitking`;
  - the Dead: Daebyul, Yumla, Bari, Gusamsin (`gusamsin`), Kangrim, Haewonmek, `taripa`, `hyuniong`;
  - the Flower Field: Hallakgungi, `saradoryeong`.
  Use every one the hall of dress has (`castAll()`); who stands by whom follows the hall's rows (the Dragon King by the Rabbit King, Habek by his daughters, Samsin by the mountain goddesses).
- **Meeting a god.** Walk up and greet them: they turn, and say one line. The line is the `quote` or `firstLine` already written for them in `worlds/king-for-all/wiki/entries`; do not write new speech for a god where one exists. A greeting, once given, is kept: the HUD counts them.
- **Manners.** Bow, sit, and raise a hand in greeting, on three buttons; servants near you answer in kind. Bowing to a god before speaking gets a warmer nod. Nothing else is scored.
- **Leaving.** A **Leave** action ends the visit with the tally of greetings. Greeting everyone ends it too. There is no loss.

## Controls

- Walk: W A S D or left thumb; Shift runs. Greet: E or Space near a god; **Greet**. Bow, sit, hail: J, K, L; three buttons.
- Look: drag; wheel or pinch from your shoulder up to the whole islet and the three banks. A **Places** action (M) jumps to the pavilion and to each bank; a round minimap in a corner (`ctx.overlay`) shows the gods you have yet to greet and where the servants are.

## People and place

Everyone comes from the hall (`makeActor(id, { crowd: true })`: they never flash or fade). Servants are plain figures in their court's dress. The three rivers each have their own colour and the banks follow the rule of the realms: **Heaven sits on white, the Dead on black, the Living and the Founder gods in colour.** Read the worldbuilding rule's cosmos section and the `threerealms` entry in `src/lib/stage/sites.ts`.

**Hannim does not appear, is not named and is not spoken of**, by gods or by servants. If you want his absence felt, the most you may do is leave one place at the pavilion that nobody takes, without a label or a line. Say in your report if you did; the author decides.

## Basis: invention

The yearly meeting at the pavilion is the chronicle's own. The gods themselves come from the shaman epics of Jeju and the mainland (the *Cheonjiwang bonpuri* for the twins Daebyul and Sobyul, the *Chasa bonpuri*, the *Igong bonpuri*, the Princess Bari epic, the Samsin epics) and from the founding myth of Goguryeo (Haemosu, Habek, Yuhwa).

## Reuse

`loadSite` with its `height`, `water`, `labels` and `views`; `makeOrbit` (far `max`, `blocked` and `floor` from the site) and `orbit.jump`; `makeActor` with `bow`, `cheer`, `sit`, `hail`, `talk`; `hud.talk` for a god's speech and `labels` for the servants' bubbles; `sound.music(id)` plays a god's motif as you greet them, where `src/lib/leitmotifs.ts` has one.

Keep the servants' minds in `crowd.ts` with no three.js in it (where each one is going, what they do when they get there, how they answer a wave), so that when the games go online the same file can be fed by real people.

## Later

Doors to the other games (the reason it is a lobby); the gods moving and talking to each other as the meeting goes on; dancing; things to give and be given; real visitors when the games go online.

## Watch for

- About forty-five figures and a large site: mind the frame rate on a phone (fewer shadows on Low, labels only when near, servants thinned on Low).
- Do not let anyone walk on water or through the pavilion's posts: take heights from the site and keep them on land.
- The gods are told at full strength. No jokes at their expense, no emotes that mock.
