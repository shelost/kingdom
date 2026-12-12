---
title: Money and trade
korean: 돈과 장사
eyebrow: Iron, cloth, grain and a few foreign coins: what changed hands before Korea struck its own
order: 31
---

**The rule.** No kingdom of the Samhan struck coins of its own. Korea's first coins of its own came under Goryeo, after 996. In the chronicle's world, wealth is paid in four kinds of money, and a scene should show the right one for its place and decade. Never show a minted Goguryeo, Baekje or Silla coin. That would be the one mistake every reader who knows the period would catch.

## The four kinds of money

1. **Iron.** RECORD, *Records of the Three Kingdoms* 30 (Byeonjin): the land makes iron, and Han, Ye and Wa all come to take it. "In every market they buy with iron, as the Chinese use coin," and they supply the two Chinese commanderies with it.
   - The ingots are flat, waisted plates, axe-blade shaped, in graded sizes (덩이쇠, 판상철부). RECORD: they are dug in bundles from Gaya and Silla tombs, around Gimhae (Daeseong-dong) and Gyeongju.
   - READING, to verify per tomb: some burials lay them in rows as a floor under the coffin.
   - Iron money is the south's, and above all Gaya's. Kim Muryuk's people are rich in it.
2. **Cloth.** Hemp (베), ramie (모시) and silk (비단, 견) are measured in bolts (필 匹).
   - RECORD, *Book of Sui* 81 (Goguryeo): a household pays five bolts of cloth and five *seok* of grain a year. Wanderers pay once in three years, ten of them together sharing one bolt of fine cloth.
   - RECORD, *Book of Zhou* (Baekje): taxes are paid in cloth, silk, silk thread, hemp and rice.
   - RECORD, *Records of the Three Kingdoms* 30 (Goguryeo): a groom leaves "money and silk" at the bride's house.
3. **Grain.** Rice in the south, millet and beans in the north, measured in *seok* (석 石) and *du* (말 斗). Salaries, tax and loans run in grain.
   - The granaries are the banks: the bugyeong on its stilts in Goguryeo (see [the culture shelf](culture-shelf.md)), the state stores in Silla's capital.
   - RECORD: Goguryeo's spring-loan law of 194, the *jindae* (진대법) under King Gogukcheon. The state lends grain in spring and is repaid at harvest.
4. **Foreign coin and weighed metal.**
   - Chinese bronze coins, the round coin with a square hole, came in with the Han commanderies: the *wuzhu* (오수전 五銖錢) and Wang Mang's coins. RECORD: they are dug at Nangnang, at Daho-ri (Changwon) and in Jeju.
   - Liang dynasty *wuzhu* lay on the tablet of King Muryeong's tomb (525). RECORD: they paid the earth gods for the grave's ground, as its land-purchase tablet (매지권) says. RECORD: about ninety iron coins (Liang's iron wuzhu, about 2.4 cm), rusted into one string on the stones; the stones are 41.5 × 35.2 × 5 cm.
   - The Tang *kaiyuan tongbao* (개원통보 開元通寶, from 621) reaches the peninsula in the chronicle's last decades. READING: rare, and held by envoys and merchants more than spent.
   - Gold and silver change hands by weight, as ingots, leaf and cut pieces, between the great and abroad. READING.

## Markets

- **Silla's capital.** RECORD, *Samguk Sagi*:
  - In 490 (Soji 12) markets are first opened in the capital, to trade goods from all quarters.
  - In 509 (Jijeung 10) the East Market (동시 東市) is set up. Its office, the Dongsijeon (동시전), is entered a year earlier, under 508 (Jikgwanji).
  - In 631 the rebel Chilsuk is beheaded in the East Market. RECORD.
  - A bolt (필) is ten fathoms (심) until 665. RECORD.
  - Where the market stood is not known. READING: the model sets it in the ward east of Wolseong at the end of the east-gate road (`src/lib/stage/build/moonMarket.ts`). INVENTION: its gates, sheds, awnings and drum.
  - The West and South Markets follow in 695, after the chronicle ends.
  - So in the chronicle's years Gyeongju has **one** great market, the East Market. Our Diagon Alley stands there.
- **Post and roads.** RECORD, *Samguk Sagi*: in 487 Silla sets up post stations on the roads in four directions (사방우역 四方郵驛) and repairs the official roads. The same year it builds an ice house (505: the officials are ordered to store ice).
- **Between kingdoms and abroad:**
  - Baekje is the trader of the three. It sends books, scholars, doctors, calendar makers, craftsmen and Buddhism to Yamato, and takes in Liang goods.
  - Silla gets Roman-world glass over the steppe (RECORD: Hwangnam Daechong, 5th century).
  - Gaya sells iron to Wa.
  - Goguryeo trades horses and furs and takes in silk.

## Why it matters

The six layers ([the six layers](six-layers.md)) put money among the forces moving every year. Showing *what* the money is (a bundle of iron ingots, a bolt of ramie, a sack of millet) does more to make the world feel lived-in than any prop, because a reader instantly sees that it is not China or Japan.

## Where it shows

- The 3D pieces are listed in the living-world catalogue (`docs/living-world-catalogue.md`), under "Money and measures" and "Writing, office and learning". The Blender ones are in `static/models/props/`, logged in `scripts/blender/manifest/props-money.json`; each script's docstring marks what is RECORD, READING and INVENTION.
- The relic hall (`/stage?site=crowns`, sort by category) has two rows for them: **Money and Measures** (iron ingots, wuzhu, the Muryeong tablet with its coins, hemp and ramie bolts, grain with *seok* and *du*, the pan balance, the kaiyuan string) and **Writing and the Office** (tags and tallies, a mokgan bundle, the many-footed inkstone with brush, ink stick and knife). `src/lib/stage/build/relicProps.ts` loads them.
- No steelyard is dug from the period in Korea, so the weighing piece is a pan balance with Daho-ri's bronze ring weights; do not draw a steelyard in a Samhan market.
- No kaiyuan tongbao is confirmed from a Korean site of the chronicle's years: show it with envoys and Tang hands, not in a Silla market.
- Wiki culture entries: `ironmoney`, `clothmoney`, `wuzhu` and `mokgan`. `ironmoney` is the object; the older `byeonhaniron` ("Iron as money") is the record of Byeonhan's iron trade, and the two link. `eastmarket` is built (`src/lib/culture.ts`), with the place `east_market` and the market ward in the Wolseong scene (`src/lib/stage/build/moonMarket.ts`, wares in `marketGoods.ts`). Its stalls hang no steelyard and show no coin; the weighing is the office's pan balance.

INVENTION, where we use it: the prices a scene names, the market's stalls and the people in it.
