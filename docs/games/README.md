# The game briefs

One page per game. Read `docs/games.md` (the contract) first, then your own brief. The names, genre labels and shelves below are the author's and are already in each game's `meta.ts`.

| # | Shelf | Game | Genre label | id | Dev server | Port | Built in |
|---|---|---|---|---|---|---|---|
| 1 | Fighters | Samhan Arena · 삼한 겨루기 | 3D Fighter | `arena` | `games` | 5183 | done |
| 2 | Fighters | Samhan Brawl · 삼한 난투 | 2D Fighter | `brawl` | `game-brawl` | 5189 | batch 2 |
| 3 | Open World | Yushin's Sword · 유신의 검 | Open World · Land | `sword` | `games` | 5183 | done (`/stage/walk`) |
| 4 | Open World | Chunchu's Ship · 춘추의 배 | Open World · Sea | `ship` | `game-ship` | 5191 | batch 2 |
| 5 | Open World | Haemosu's Chariot · 해모수의 오룡거 | Open World · Air | `chariot` | `game-chariot` | 5186 | batch 1 |
| 6 | Other | Kangrim's Journey · 강림의 길 | 2D Platformer | `kangrim` | `game-kangrim` | 5188 | batch 1 |
| 7 | Other | Haewonmek's Mission · 해원맥의 소임 | Seek & Find | `mission` | `game-mission` | 5192 | batch 2 |
| 8 | Other | Hallakgungi's Flower Fields · 할락궁이의 꽃밭 | Farming Sim | `flowers` | `game-flowers` | 5193 | batch 3 |
| 9 | Other | Jumong's Escape · 주몽의 탈출 | Endless Runner | `jumong` | `game-jumong` | 5185 | batch 1 |
| 10 | Other | Yeon's Revolt · 연개소문의 정변 | Slasher | `revolt` | `game-revolt` | 5187 | batch 1 |
| 11 | Other | Ansi Fortress · 안시성 | Tower Defense | `ansi` | `game-ansi` | 5190 | batch 2 |
| 12 | Other | Pavilion of the Gods · 신들의 정자 | Simulated MMO | `pavilion` | `game-pavilion` | 5194 | batch 3 |
| 13 | Real Games | Yutnori · 윷놀이 (with Yeon Soryu) | Board Game | `yut` | `game-yut` | 5184 | batch 1 |
| 14 | Real Games | Baduk · 바둑 (with Li Shimin) | Board Game | `baduk` | `game-baduk` | 5195 | batch 3 |
| 15 | Real Games | Gyuku · 격구 (with the Hwarang) | Sport · Polo | `gyuku` | `game-gyuku` | 5196 | batch 3 |
| 16 | Hearts (proposed) | Gabae · 가배 | Romance Sim | `gabae` | `game-gabae` | 5197 | design only |
| 17 | Hearts (proposed) | The Last Spring of Sabi · 사비의 마지막 봄 | Court Drama | `sabi` | `game-sabi` | 5198 | design only |

The genre labels for 7 and 8 were left open by the author ("?"); "Seek & Find" and "Farming Sim" are proposals until the author says otherwise. The Korean names are proposals too.

Batch 1 wrote three things later games reuse, each in one file with no game rules in it: board picking (now `world/tabletop.ts`), a side-on kit (now `world/sideon.ts`) and a horse and rider (`jumong/horse.ts`, which moves to `mount/horse.ts` once Jumong's Escape has landed).

Every brief has the same parts: what the game is, the MVP to build now, controls, people and place, the basis note, what to reuse, what comes later, and what to watch for. Names are spelled as `worlds/king-for-all/wiki/entries` spells them; check there before you write a name on screen.
