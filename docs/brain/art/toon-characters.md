# Toon characters (decided 2026-12-11)

**CANON.** Heroes on the stage are drawn in the house's manhwa look, after Heewon's own drawings (ahnheewon.com/kingdom, /pandemonium): bold ink line, flat bright colour in hard bands, heroic faces (square jaw, heavy brow, narrow eyes). Realistic skin and hair cards are out; Heewon called the realistic MakeHuman people ugly.

**The pipeline, all Blender (Maya was weighed and declined: same face rig, worse glTF export, no gain in the browser).**
- `scripts/blender/toon-hero.py`: a MakeHuman body (MPFB) shaped toward the drawn face with MakeHuman modifiers; the 52 ARKit face shapes from the faceunits01 pack (CC0, Mika Suominen) kept as glTF morph targets on body, brows and eyes; clothes cut from the body (`mhkit.garment`, edges smoothed); solid toon hair (a scalp shell, topknot, tail, locks laid on the face by ray cast); flat colours and small generated patterns (lamellar plates, wraps).
- `src/lib/stage/toon.ts`: `toonify()` swaps materials for three-band toon ones and adds an inverted-hull ink line that follows bones and morphs; `Face` eases between looks (calm, scowl, anger, grief), blinks and talks.
- VRoid was weighed and declined: a consumer tool, generic moe faces, iPad-only on this Mac.

**Next steps known:** a sculpted head per hero (from Heewon's drawings) will beat MakeHuman modifiers; Faceit (paid) would make finer face shapes.
