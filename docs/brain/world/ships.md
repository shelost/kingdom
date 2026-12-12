---
title: Ships: scale, storeys and finery
korean: 나라마다의 배
eyebrow: Who builds how big, how high and how fine
order: 16
---

**CANON** (Heewon, 2026-12-09). Three rules fix every ship in the stills, the stage and the games.

1. **Tang's ships are by far the largest.** Nothing the Samhan float comes near a Tang tower ship.
2. **The Samhan build one storey on a ship, or none.** Only Tang stacks storeys.
3. **Baekje's ship is the largest and the most ornate of the Samhan's.** It should look premium: gilt, lacquer, silk.

| Ship | Length × beam | On deck | Reads as |
|---|---|---|---|
| Tang tower ship (樓船) | 54 × 13 m | Three fighting storeys, a tiled hall and a stone-thrower on top | A walled fort afloat |
| Tang fighting ship (鬥艦) | 32 × 8 m | One fighting storey amidships, a parapet on the bulwark | The ordinary ship of the line |
| Baekje | 28 × 6.8 m | One pavilion aft: red posts, green lintels, gilt chimi, a veranda | The finest thing on the sea |
| Goguryeo | 25 × 6 m | One castle aft, shields along the rail | A warship, black and red |
| Silla | 20 × 5 m | One low tiled cabin | Plain, a trader as much as a warship |
| Ayuta (Heo Hwang-ok) | 18 × 4.4 m | A vaulted cabin aft, a white parasol, a stone pagoda forward | The one red sail, on the one Indian hull |
| Yamato | 15 × 3 m | A board hut | Low, white, rowed |
| Tamla | 10 × 2.8 m | Nothing | An island boat |

**CANON** (Heewon, 2026-12-12, after the museum models). The Samhan ships look like the reconstructions in Korean museums: the Hanseong Baekje Museum's Baekje trade ship, the models of Jang Bogo's Silla trade ships, the Goguryeo fleet of the war museums. Paint stays (Baekje's vermilion band and gilt, Goguryeo's black and red, Silla's blue rail), but over that:

- **Dark, oiled timber.** Warm brown for Baekje, darker for Goguryeo and Silla, weathered for Tamla. No pale or golden hulls.
- **The sides sweep up high to the stern and the bow, over a deck that climbs far less.** In code: `deckRise` in a `HullSpec` (about 0.4); the stern house stands on a raised after deck (`poop`).
- **Sails of woven mat, dyed ochre or tan (황포돛), ribbed with many battens** (Baekje's main has fifteen). No cream cloth. In code: `sail({ mat: true })` and the colours in `MAT`; in Blender `shipkit.mat_sail`.
- **The teu (테우) is Jeju's log raft as it is still built:** about nine logs, thick butts aft, the tops drawn together and lifting at the bow, cross-yokes (멍에), a raised bench aft (상자리), tholes for the sculling oar, gourd floats (테왁), a short mast and a small sail.

The Blender ships are cut to the code ships' lines (`shipkit.CodeHull` follows `sheer` and `deckAt` in `boats.ts`), so the code crew stand on the baked deck in the hall.

**RECORD.**
- Du You's *Tongdian* (801) describes the tower ship: three storeys on the deck, parapets and fighting screens, flags, crossbow windows and spear holes, stone-throwers, "in form like a walled fort". It describes the fighting ship as a parapet on the bulwark with the oar holes under it and a raised deck inboard with a second parapet.
- The *Book of Sui* gives Yang Su's great ships of the 580s five decks and 800 men.
- Korean hulls are flat-floored and square-ended, their planks lapped. The Yeongheungdo wreck (Unified Silla) is the oldest seagoing one found.
- The teu is a living craft: Jeju fishermen and divers used it into the 20th century, and it is still built for the island's festivals. Its form here is the surviving one; that the 7th-century Tamla used the same raft is a reading.
- Baekje and Silla set great chimi on the ridges of their halls (Mireuksa, Hwangnyongsa). The phoenix is the one on the Baekje Gilt-bronze Incense Burner.

**INVENTION.**
- Every length in the table. No 7th-century hull of any of these kingdoms survives whole and no text gives a length. The sizes are read back from the storeys and the crews the records give.
- The museum models themselves are reconstructions; the mat sails, the high sheer and the colours follow them and later Korean craft, not a 7th-century hull.
- The houses on the Samhan ships, and all of Baekje's ornament on a ship (each piece is taken from real Baekje art on land).
- Not yet checked against the text: the *Nihon Shoki* entry for 650 that has Yamato build two "Baekje ships".

## Heo Hwang-ok's ship is Indian

**CANON** (Heewon, 2026-12-12): "the heo ayuta ship should have indian designs from that time period and region". She sails from Ayuta in the year 48 by the Garakguk-gi's count, so her ship is an Indian ship of the first century, not a Samhan or Chinese hull painted red. It is the one foreign hull in the story's waters and should read as foreign at a glance.

**RECORD.**
- Samguk Yusa, Garakguk-gi: she comes under a red sail (緋帆) with a red flag (茜旗). Book 3 (金官城婆娑石塔): she carries a four-sided, five-storey pagoda of a faintly red stone on the ship to still the waves.
- Indian planks were sewn, not nailed: laid edge to edge and stitched with coir cord. The *Periplus of the Erythraean Sea* (1st century) knows the sewn boats of the Indian coast.
- The ship coins of the Satavahana kings (Vasishthiputra Pulumavi, Yajna Sri Satakarni, 2nd century) show a hull rising at both ends under two masts.
- The ship of Ajanta cave 2 (5th to 6th century, later than her, but the oldest full picture) has a high stem and stern, tall oblong sails, steering oars at the quarters and jars on deck.

**READING.**
- Ayuta as Ayodhya. The name is disputed (Ayodhya in India is the common reading; Ayutthaya and others have been argued). The story takes India.
- The double-ended, round-bilged hull. No Indian hull of her age has been dug up; the form is read from the coins and the mural.

**INVENTION**, each piece taken from the art of her age on land (Sanchi, Bharhut, Amaravati, the rock halls of Karle and Nasik), the way Baekje's ship takes its ornament from Baekje art:
- a gilt **makara** (the sea-beast of the gateways) at the stem, a gilt scroll at the stern;
- vermilion sheer strakes with gilt lotus medallions and a painted eye at each bow, over dark teak with the stitches showing, lime-washed below the water;
- a railing in the form of the stupa's vedika;
- the cabin as a barrel-vaulted hall with horseshoe (chaitya) gables on pot-and-bell pillars;
- the **white parasol** (chhatra), India's sign of a royal person, over her seat. It is her iconography on the sea: the parasol, the red sail, the stone pagoda;
- a pair of gilt fish at each quarter, for the twin fish of Gaya, which some trace to Ayodhya (disputed; an echo only).

The model is `scripts/blender/ayuta-ship.py`; the same ship from afar is `boats.ts`, kind `'ayuta'`. The model's deck is the code ship's own deck (same D, bulwark and sheers), because the code's crew, the princess and the hands who walk stay on the model; change the two together. The board `static/ship_ayuta.png` still shows the earlier red junk and waits to be repainted; until then the text in visual-canon.json wins over the board.

**In the stage.** `boatModel` in `src/lib/stage/build/boats.ts` builds each ship as a rig: the hull in its stuffs (timber, lacquer, tile, gilt, silk, matting, in `shipSurface.ts`), and every working part separate. `group.userData.rig` (`ShipRig`) holds the oars on their tholes, the sails (`furl` 0 to 1 lowers them), the rudder (`helm`), the crew and the hands who walk the deck, and `deckY(x, z)` for anyone else who walks it. In the Vehicles hall the Wind switch lowers the sails.

**On the map.** The 3D map's sea roads sail the same ships, simplified by `mapShipGeometry` in `boats.ts`: the hull, the houses and the battened sails at their true lengths, with no crew, oars, rigging lines or fittings under a thirtieth of the hull's length. The sail cloth is drawn white and takes the sending kingdom's colour, so the map still says whose ship it is.
