---
title: The Tang generals wear their banner
korean: 사룡사신의 빛
eyebrow: The Four Dragons and Four Beasts in mingguang, one colour each, with grey, black and a little gold
order: 4
---

**CANON** (Heewon, 2026-12-10, with six photographs of present-day mingguang reconstructions): the Tang armour is to be "proper mingguang", the helmet "the version with the ox plumes on top and the chinese style masks", and "each dragon and beast needs to have their signature color more accurately represented via all of their clothes etc so the only colors are mostly gray black and their color with a little bit of gold here and there."

## The rule

Each of Taizong's Four Dragons (645) and Gaozong's Four Beasts (661) is dressed in **one colour** (his banner's) plus **grey and black**. Gold goes only on the rims of the breast mirrors, the helm's finial, rivets and the beasts' eyes. A general's colour runs through everything at once: the cloud collar, the robe and sleeves, the belly band, the cords, the plume. Two who share a colour are told apart by their plates and their mask:

| General | Colour | Plates | Mask |
|---|---|---|---|
| Qibi Heli, White Dragon | white | silver | mail |
| Pang Xiaotai, White Tiger | white | grey steel | silver demon |
| Ashina She'er, Red Dragon | red | black lacquer | blackened demon |
| Su Dingfang, Red Fowl | red | grey steel | mail |
| Li Shiji, Blue Dragon (645) | blue | blue steel | mail |
| Li Shiji, Blue Dragon (661) | blue | grey steel | mail |
| Zhangsun Wuji, Black Dragon | black | black lacquer | black mail |
| Liu Rengui, Black Tortoise | black | grey steel | steel demon |

Zhangsun Wuji, a minister, would wear the purple of the third rank at court; in the hall he stands armed, in black, as he rode at Stallion Mountain.

## The armour and what is record

- **RECORD**: the Tang Liu Dian names the mingguang first of thirteen armours. The seventh- and eighth-century tomb guardians show its parts: two round mirrors on the breast, a beast's head at each shoulder with the arm coming out of its jaws (吞肩), a lion's face over the belly, a collar or capelet over the shoulders.
- **INVENTION**: the cloud-lobed leather collar's exact cut, the colours, and the masks. The mail veil and the scowling plate mask follow present-day reconstructions; no Tang face mask of this kind has been found. The plume is yak tail (牦牛尾), dyed the general's colour; the colour per general is ours.

## In the code

`src/lib/stage/build/attireBeast.ts` sculpts the faces (beast heads, the demon mask) and the mail. `attire.ts` builds the mingguang (`armor.leather`, `armor.edge`) and the masks (`mask.kind` `mail` | `demon`). `tangGeneralHelm(color)` in `relicHelms.ts` makes the four helms (`tang-helm-white|red|blue|black` in `crownHall.ts`). In development, `__stage.look(id, { dist, turn, up })` in the browser console stands the camera before any exhibit.
