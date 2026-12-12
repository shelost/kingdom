/**
 * Who lies in each notable tomb, and each tomb's wiki article (Heewon, 2026-12-11: "add labels to each
 * of the tombs and the people buried there. add wiki articles as well").
 *
 * `lies` is the short line under the tomb's name on the map. `buried` lists the dead with how sure the
 * naming is: `record` (written on or in the tomb, or in the histories with nothing against it),
 * `reading` (the scholars' leading guess), `legend` (the old stories), `unknown`. `id` links a
 * chronicle page. The article: `summary` (one line), `look` (the shape and the measures), `story`
 * (who, when, why it matters), `known` (record, reading and invention, kept apart), and a timeline.
 */
import type { LifeEvent } from '$lib/people';

/**
 * How sure we are whose tomb it is (Heewon, 2026-12-11: "differentiate between confirmed historical figure
 * tombs, speculation as to whose tomb it is, and generic unknown tombs"):
 * `confirmed` — a known figure, named by an inscription or by the histories with nothing against it;
 * `speculation` — a known figure, but the naming is the scholars' (or tradition's) reading;
 * `legend` — only the old stories say who lies there;
 * `unknown` — a real tomb of a person nobody can name.
 */
export type TombIdent = 'confirmed' | 'speculation' | 'legend' | 'unknown';

/** `n`: the regnal number, for a king or queen the chronicle has no page for (the others take theirs from their page). */
export type Buried = { en: string; ko: string; id?: string; n?: number; sure: 'record' | 'reading' | 'legend' | 'unknown'; note?: string };

export type TombText = {
	ident: TombIdent;
	lies: { en: string; ko: string };
	buried: Buried[];
	summary: { en: string; ko: string };
	look: string;
	story: string;
	known: string;
	events: LifeEvent[];
};

export const TOMB_TEXT: Record<string, TombText> = {
	janggunchong: {
		ident: 'speculation',
		lies: { en: 'King Jangsu?', ko: '장수왕?' },
		buried: [
			{ en: 'King Jangsu', ko: '장수왕', id: 'jangsu', sure: 'reading', note: 'Reigned 413–491, the longest reign of the age; moved the court to Pyongyang in 427. Most scholars give him this tomb.' },
			{ en: 'King Gwanggeto', ko: '광개토왕', id: 'gwanggaeto', sure: 'reading', note: 'The other name offered, by those who give the Great King’s Tomb to an earlier king.' }
		],
		summary: { en: 'Goguryeo’s best-kept stepped stone pyramid, on the hill above Gungnae.', ko: '국내성 위 언덕의 계단식 돌무지무덤, 고구려 왕릉 가운데 가장 온전하다.' },
		look: 'A square pyramid of seven steps built of some 1,100 dressed granite blocks, 31.6 m on each side at the foot and about 12.4 m high. The lowest step is the tallest, and each step is set back from the one below. The burial chamber, a room of great stone slabs under one capstone, sits high in the pyramid and opens on the fifth step. Huge uncut stones lean against the foot of every face, three a side, to stop the steps sliding outward; eleven of the twelve still stand. A small companion tomb, like a dolmen on steps, stands to the north-east, and rows of holes on the top step once held a wooden shrine or railing.',
		story: 'The pyramid was raised in the 5th century at the height of Goguryeo’s power, when Gungnae (Ji’an, on the Amnok) was still the old capital and its valley filled with the cairns of kings and nobles. It is the finest of the stone tombs that Goguryeo’s founders brought out of the north, and Baekje, whose kings came from Goguryeo, built the same shape at Seokchon-dong in Seoul. The chronicle’s Goguryeo remembers it as the tomb of the king who lived longest and moved the court south: the old capital keeping watch over the new.',
		known: 'RECORD: the tomb, its measures and its build, surveyed since 1905 and listed as World Heritage (2004, with the capitals and tombs of Goguryeo). READING: whose it is. No inscription names the dead; most give it to King Jangsu (d. 491), some to Gwanggaeto.',
		events: [
			{ year: 491, label: 'Raised, by the leading reading, for King Jangsu, who died this year at about ninety-seven.' },
			{ year: 1905, label: 'Surveyed by the first modern visitors, who called it the General’s Tomb.' },
			{ year: 2004, label: 'Listed as World Heritage with the capital cities and tombs of the ancient Goguryeo kingdom.' }
		]
	},
	taewangneung: {
		ident: 'speculation',
		lies: { en: 'King Gwanggeto?', ko: '광개토왕?' },
		buried: [{ en: 'King Gwanggeto (Gwanggaeto the Great)', ko: '광개토왕', id: 'gwanggaeto', sure: 'reading', note: 'Reigned 391–412, the conqueror; his son Jangsu set up the great stele nearby in 414.' }],
		summary: { en: 'The greatest of the Gungnae pyramids, now a slumped hill of stone beside the Gwanggaeto Stele.', ko: '국내성의 가장 큰 돌무지무덤. 무너진 돌 언덕이 되어 광개토왕릉비 곁에 있다.' },
		look: 'A stepped stone pyramid some 63–66 m on each side and about 14 m high, twice the General’s Tomb across, but built of rougher stone that has slid into a low ruined hill. Great buttress stones still lean on its faces. The stone chamber, robbed long ago, lay near the top. A few hundred metres off stands the Gwanggaeto Stele, a 6.39 m pillar of rough stone cut on all four sides with 1,775 characters.',
		story: 'Tiles from the tomb carry the prayer “May the Great King’s tomb be as safe as a mountain, as firm as a peak” (願太王陵安如山固如岳), which gave it its name. The stele beside it was set up by Jangsu in 414 for his father, and tells Goguryeo’s founding myth (Jumong born of the egg, the son of Heaven and the river’s daughter) before it lists Gwanggaeto’s wars against Baekje, the Wa and the northern peoples. In the chronicle the stele is the first great written voice of Goguryeo: a king speaking to the ages in stone.',
		known: 'RECORD: the tomb, the inscribed tiles and the stele (World Heritage 2004). READING: that the Great King is Gwanggaeto; the stele’s nearness and the tiles make him the leading name. A bronze bell found here (2003) bears a year that many read as 391.',
		events: [
			{ year: 412, label: 'Gwanggaeto dies.' },
			{ year: 414, label: 'Jangsu sets up the stele for his father, beside the tomb.' },
			{ year: 1880, label: 'The stele is found again by farmers clearing the moss.' },
			{ year: 2003, label: 'Excavation finds gilt-bronze fittings and an inscribed bronze bell.' }
		]
	},
	dongmyeongneung: {
		ident: 'legend',
		lies: { en: 'Jumong (legend)', ko: '주몽 (전설)' },
		buried: [{ en: 'Jumong (King Dongmyeong)', ko: '주몽 (동명성왕)', id: 'jumong', sure: 'legend', note: 'The founder, born from an egg; the legend says his tomb was moved here from the north.' }],
		summary: { en: 'A square earth mound south-east of Pyongyang, honoured as the founder’s tomb.', ko: '평양 동남쪽의 네모난 흙무덤. 시조 주몽의 무덤으로 받들어진다.' },
		look: 'A truncated square pyramid of earth on a foot of dressed stone, about 22 m on a side and 8 m high, over a stone chamber whose walls and ceiling are painted with some 640 lotus flowers. Rows of lesser tombs, the Jinpa-ri group, lie in the pines around it, and below it stood the temple of Jeongneung, the tomb temple.',
		story: 'When Jangsu moved the court from Gungnae to Pyongyang in 427, the founder had to come too: the legend says Jumong’s tomb was moved here so that the new capital would have its ancestor. Whether a body was carried south or the tomb was only raised in his name, it made Pyongyang a holy city as well as a royal one. The chronicle keeps it as a shrine: where Goguryeo goes, its founder goes.',
		known: 'RECORD: a 5th-century royal tomb with lotus paintings and the remains of its temple (World Heritage 2004, with the Goguryeo tombs in North Korea). LEGEND: that it holds Jumong. North Korea rebuilt the precinct grandly in 1993; the measures given here are approximate.',
		events: [
			{ year: 427, label: 'The court moves to Pyongyang; by legend the founder’s tomb follows.' },
			{ year: 1993, label: 'North Korea rebuilds the tomb’s precinct.' },
			{ year: 2004, label: 'Listed as World Heritage with the complex of Goguryeo tombs.' }
		]
	},
	gangseodaemyo: {
		ident: 'unknown',
		lies: { en: 'A king, unknown', ko: '왕, 미상' },
		buried: [{ en: 'A Goguryeo king', ko: '고구려 왕', sure: 'unknown', note: 'King Pyeongwon (d. 590) and King Yeongyang (d. 618) have both been proposed.' }],
		summary: { en: 'The round mound over Goguryeo’s greatest painting of the Four Guardians.', ko: '고구려 사신도의 걸작을 품은 둥근 무덤.' },
		look: 'One of three round earth mounds in a field at Sammyo-ri: the Great Tomb is 51.6 m across and 8.9 m high, the Middle Tomb and the Small Tomb (40.9 m) beside it. Inside is a single chamber of finely dressed granite, its walls painted with the Four Guardians alone, and its ceiling with flying immortals, lotuses and a yellow dragon at the centre.',
		story: 'The Four Guardians stand one to a wall: the Blue Dragon of the east, the White Tiger of the west, the Red Bird of the south with its wings spread over the door, and the Black Warrior of the north, a tortoise wound by a snake. They are painted straight on the smooth stone in a sure, flying line, and they are the high point of Goguryeo painting in the last years before its fall. In the chronicle they are what the generals of the age would have seen in their own kings’ graves.',
		known: 'RECORD: the tombs and the paintings, late 6th or early 7th century (World Heritage 2004). UNKNOWN: who lies here; no inscription survives.',
		events: [
			{ year: 600, label: 'Raised about now, in the last age of Goguryeo.' },
			{ year: 1912, label: 'The paintings are recorded by Japanese surveyors.' },
			{ year: 2004, label: 'Listed as World Heritage with the complex of Goguryeo tombs.' }
		]
	},
	anak3: {
		ident: 'speculation',
		lies: { en: 'Dong Shou or King Gogugwon', ko: '동수 또는 고국원왕' },
		buried: [
			{ en: 'Dong Shou', ko: '동수 (冬壽)', sure: 'reading', note: 'A general who fled the Former Yan to Goguryeo in 336; an ink line in the tomb names him and dates it to 357.' },
			{ en: 'King Gogugwon', ko: '고국원왕', id: 'gogugwon', sure: 'reading', note: 'Killed by Baekje at Pyongyang in 371; North Korean scholars give him the tomb.' }
		],
		summary: { en: 'A painted tomb of 357 in Hwanghae, with a lord’s procession of some 250 figures.', ko: '357년의 벽화무덤. 250여 명의 행렬도가 그려져 있다.' },
		look: 'A low square earth mound over a stone chamber of several rooms built like a house: a front hall with side rooms, an inner coffin room and a corridor wrapped round it. The walls are painted with the lord and his lady facing out, their attendants, a great procession of horse and foot, a kitchen, a well, a meat store, a stable and a garage for carts.',
		story: 'It is the oldest dated painted tomb of Goguryeo, and the clearest picture of how a great house of the 4th century lived: who served at table, who rode before the lord, what the soldiers wore. The ink line in the hall gives the year and the name of Dong Shou, a refugee from the Former Yan, so whether this is a foreign general’s tomb or a king’s is one of the old arguments of Korean history.',
		known: 'RECORD: the date (357) and the paintings (World Heritage 2004). READING: whether the lord is Dong Shou or King Gogugwon. The measures of the mound are approximate.',
		events: [
			{ year: 357, label: 'The ink inscription dates the tomb.' },
			{ year: 1949, label: 'Excavated.' },
			{ year: 2004, label: 'Listed as World Heritage with the complex of Goguryeo tombs.' }
		]
	},
	seokchon3: {
		ident: 'speculation',
		lies: { en: 'King Gunchogo?', ko: '근초고왕?' },
		buried: [{ en: 'King Gunchogo', ko: '근초고왕', id: 'gyeonggeunchogo', sure: 'reading', note: 'Reigned 346–375, Baekje’s great conqueror, who killed Goguryeo’s King Gogugwon at Pyongyang.' }],
		summary: { en: 'Baekje’s stepped stone pyramid in Seoul, built the Goguryeo way.', ko: '서울의 계단식 돌무지무덤. 고구려식으로 쌓은 백제 왕릉.' },
		look: 'A stepped pyramid of stone, 50.8 × 48.4 m at the foot, of which three steps survive; it was taller once. It stands among other stone and earth tombs in a park in Seokchon-dong, close to the walls of Wiryeseong (the Mongchon and Pungnap earthen forts).',
		story: 'Baekje’s royal house claimed descent from Jumong through his son Onjo, and in their first capital on the Han its kings were buried the way Goguryeo buried its own: under stepped cairns of stone. Tomb No. 3 is the largest, nearly as broad as the General’s Tomb. It is a monument of the age when Baekje was strongest, and the leading reading gives it to the king who carried the war to Pyongyang.',
		known: 'RECORD: the tomb (4th–5th century), dug and partly restored. READING: that it is King Geunchogo’s (in the chronicle, Gunchogo); there is no inscription.',
		events: [
			{ year: 375, label: 'Geunchogo dies; by the leading reading, his tomb is raised.' },
			{ year: 475, label: 'Goguryeo takes Wiryeseong; the court flees south to Ungjin.' },
			{ year: 1987, label: 'Excavated and restored as a park.' }
		]
	},
	muryeongneung: {
		ident: 'confirmed',
		lies: { en: 'King Muryeong and his queen', ko: '무령왕과 왕비' },
		buried: [
			{ en: 'King Muryeong', ko: '무령왕', sure: 'record', note: 'Reigned 501–523; died in the 5th month of 523, buried 525. Named on his epitaph stone.' },
			{ en: 'His queen', ko: '왕비', sure: 'record', note: 'Died 526, laid beside him in 529; her stone does not give her name.' }
		],
		summary: { en: 'The brick-vaulted tomb at Gongju found unopened in 1971, its owner named in stone.', ko: '1971년 도굴되지 않은 채 발견된 공주의 벽돌무덤. 주인이 돌에 적혀 있다.' },
		look: 'A low round mound about 20 m across on the Songsan-ri hill, among the other royal tombs of the Ungjin age. The mound hides far more than its door: a brick chamber 4.2 m long, 2.72 m wide and 3.14 m high under a barrel vault, entered from the south by a vaulted passage 2.9 m long and barely 1.04 m wide, with five lamp niches in its walls and a drain running out under the floor. The bricks are moulded with lotus patterns. The bricks were laid in the manner of the Liang court in southern China, and the coffins were of Japanese umbrella pine (koyamaki).',
		story: 'Workmen draining the next tomb broke into it in 1971. In the passage stood a stone guardian beast, and before it lay two stone tablets: the king’s epitaph and a land contract buying the grave from the earth gods. Within were the gold crown ornaments of the king and queen, gold earrings, a bronze mirror, a ring-pommel sword and more than 4,600 objects. It is one of the very few royal tombs of the Three Kingdoms whose owner is written, and it shows Baekje as the chronicle sees it: a kingdom open to the sea, trading with Liang in the south and with Yamato in the east.',
		known: 'RECORD: the epitaph names King Muryeong, his death (523) and burial (525), and the queen’s death (526) and burial (529); World Heritage 2015 with the Baekje Historic Areas. The digging was done hastily in a single night, which archaeologists still regret.',
		events: [
			{ year: 523, label: 'King Muryeong dies.' },
			{ year: 525, label: 'He is laid in the brick tomb.' },
			{ year: 529, label: 'The queen is laid beside him.' },
			{ year: 1971, label: 'Found unopened during drainage work, and emptied in one night.' },
			{ year: 2015, label: 'Listed as World Heritage with the Baekje Historic Areas.' }
		]
	},
	neungsanri: {
		ident: 'speculation',
		lies: { en: 'The kings of Sabi', ko: '사비의 왕들' },
		buried: [
			{ en: 'King Sung', ko: '성왕', id: 'kingsung', sure: 'reading', note: 'Moved the court to Sabi in 538; killed by Silla at Gwansan fortress in 554. The Middle Lower Tomb is often given to him.' },
			{ en: 'King Wideok and the later kings of Sabi', ko: '위덕왕과 사비의 왕들', sure: 'reading' },
			{ en: 'King Euija (a memorial tomb)', ko: '의자왕 (가묘)', id: 'euija', sure: 'record', note: 'Died a captive in Luoyang in 660; in 2000 earth from his grave site there was brought home and a memorial tomb raised here.' }
		],
		summary: { en: 'Seven royal mounds of the Sabi age on a slope east of Buyeo.', ko: '부여 동쪽 비탈의 사비 시대 왕릉 일곱 기.' },
		look: 'Seven low round mounds in two rows on a south-facing slope, each 20–25 m across, over stone chambers with stone doors. The East Lower Tomb is painted with the Four Guardians, lotuses and clouds on its walls and ceiling. West of the tombs lie the remains of the temple where the Gilt-bronze Incense Burner was found in 1993, and beyond them the outer wall of Sabi.',
		story: 'When King Seong moved the court to Sabi in 538, the kings were buried here, outside the city wall and facing it. The temple beside the tombs was built to pray for him after he fell in 554, by the stone reliquary that names his daughter, a princess, and the year 567. The chronicle’s Baekje buries its kings within sight of its capital, and the incense burner, its masterpiece, was found beside them in the mud.',
		known: 'RECORD: the royal tombs of the Sabi age (World Heritage 2015) and the temple’s reliquary (567). READING: which king lies in which tomb. Euija’s tomb here is a memorial of 2000, not an ancient burial.',
		events: [
			{ year: 538, label: 'The court moves to Sabi.' },
			{ year: 554, label: 'King Seong falls at Gwansan; by reading, he is buried here.' },
			{ year: 567, label: 'The temple’s stone reliquary is set up.' },
			{ year: 1993, label: 'The Gilt-bronze Incense Burner is found in the temple’s ruins.' },
			{ year: 2000, label: 'A memorial tomb for King Euija is raised with earth from Luoyang.' }
		]
	},
	ssangneung: {
		ident: 'speculation',
		lies: { en: 'King Mu and Princess Sunhwa?', ko: '무왕과 선화공주?' },
		buried: [
			{ en: 'King Mu', ko: '무왕', id: 'kingmu', sure: 'reading', note: 'Reigned 600–641; the bones in the Great Tomb are of an older man who died between 620 and 659.' },
			{ en: 'Princess Sunhwa', ko: '선화공주', id: 'sunhwa', sure: 'legend', note: 'Silla’s princess of the Seodong song; in the legend, Mu’s queen. The 2009 Mireuksa relic stone names a queen of the Sataek house instead.' }
		],
		summary: { en: 'The twin tombs at Iksan, read as King Mu’s and his queen’s.', ko: '익산의 쌍릉. 무왕과 왕비의 무덤으로 읽힌다.' },
		look: 'Two round mounds about 200 m apart on a low hill, the Great King’s Tomb (Daewangmyo, about 30 m across) and the Small King’s Tomb (Sowangmyo, about 24 m), each over a stone chamber of the Sabi type with a stone door.',
		story: 'Iksan was King Mu’s second capital, where he built Mireuksa, the greatest temple of the Three Kingdoms, and the Wanggung-ri palace. In the Samguk Yusa he is Seodong, the yam seller who won Princess Seonhwa of Silla with a song, and the two tombs have long been called theirs. The bones found in the Great Tomb in 2018 fit a man of Mu’s age and time.',
		known: 'READING: King Mu, from the bones (2018: an older man, died 620–659) and the place. LEGEND: Seonhwa as his queen; the Mireuksa relic stone (2009) names Queen Sataek as the temple’s patron, which reopened the question.',
		events: [
			{ year: 641, label: 'King Mu dies.' },
			{ year: 1917, label: 'First dug, by Japanese archaeologists.' },
			{ year: 2018, label: 'Bones in the Great Tomb’s coffin are dated to a man who died between 620 and 659.' }
		]
	},
	bannam: {
		ident: 'unknown',
		lies: { en: 'The Yeongsan lords', ko: '영산강 수장들' },
		buried: [{ en: 'The lords of the Yeongsan basin', ko: '영산강 유역의 수장들', sure: 'unknown', note: 'The last Mahan rulers before Baekje took the river; their names are lost.' }],
		summary: { en: 'Great platform mounds of jar coffins on the Yeongsan, one with a gilt-bronze crown.', ko: '옹관을 묻은 영산강의 큰 무덤들. 한 기에서 금동관이 나왔다.' },
		look: 'Broad, flat-topped mounds, square or trapezoid, some 30 m across and 5 m high, in three groups at Sinchon-ri, Deoksan-ri and Daean-ri (thirty-four in all). Each holds many huge pottery jar coffins (onggwan), some over 2 m long, laid in it one after another as the mound was built up over generations.',
		story: 'The south-west held out longest as Mahan, the last of the old Samhan. Its lords buried their dead in jar coffins, a custom found nowhere else on this scale. Sinchon-ri No. 9 held a gilt-bronze crown and gilt-bronze shoes, gifts or tribute from Baekje. In the chronicle this is the edge of Baekje, where the old south still keeps its own ways.',
		known: 'RECORD: the jar-coffin mounds (5th century) and the crown. UNKNOWN: who the lords were, and how far they were Baekje’s. The map’s placing of the group is approximate.',
		events: [
			{ year: 450, label: 'The great jar-coffin mounds are raised about now.' },
			{ year: 1917, label: 'Sinchon-ri No. 9 is dug; the gilt-bronze crown is found.' }
		]
	},
	janggobong: {
		ident: 'unknown',
		lies: { en: 'Unknown (argued)', ko: '미상 (논쟁 중)' },
		buried: [{ en: 'Unknown', ko: '미상', sure: 'unknown', note: 'Wa men in Baekje’s service, local lords allied with Yamato, or Yamato envoys: all have been argued.' }],
		summary: { en: 'The largest keyhole-shaped tomb on the peninsula, 76 m long.', ko: '한반도에서 가장 큰 장고형 무덤, 길이 76m.' },
		look: 'A keyhole-shaped mound (jangobun, “hourglass-drum tomb”) at Bangsan-ri in Haenam: a round mound behind and a square mound in front, joined at a waist, 76 m long. It is the largest of the thirteen or so keyhole tombs on the south-west coast and in the Yeongsan basin; the smallest, at Myeonghwa-dong in Gwangju, is 33 m.',
		story: 'The keyhole is the shape of the great kofun of Yamato, and these tombs were all raised within a few decades around 500, just before Baekje took the south-west for good. They are one of the most argued questions in the history of the peninsula and of Japan: whether they mark Wa men who served Baekje, local lords who took a foreign shape to show their alliance, or something else. The chronicle uses them as the place where Baekje’s sea road to Yamato touches land.',
		known: 'RECORD: keyhole tombs of the early 6th century. READING, much argued: who lies in them. The site’s place on this map is approximate.',
		events: [{ year: 510, label: 'Raised about now, with the other keyhole tombs of the south-west.' }]
	},
	daereungwon: {
		ident: 'unknown',
		lies: { en: 'A king and his queen', ko: '왕과 왕비' },
		buried: [
			{ en: 'A king (south mound)', ko: '왕 (남분)', sure: 'reading', note: 'King Naemul (d. 402) and Nulji (d. 458) are the names most often given.' },
			{ en: 'Nulji Isagum', ko: '눌지 이사금', id: 'nulji', sure: 'reading', note: 'One of the leading readings for the south mound.' },
			{ en: 'His queen (north mound)', ko: '왕비 (북분)', sure: 'record', note: 'A belt in the north mound is inscribed 夫人帶, “the lady’s belt”; she wore the gold crown.' },
			{ en: 'A king (Cheonmachong)', ko: '왕 (천마총)', id: 'jijeung', sure: 'reading', note: 'King Soji (d. 500) or King Jijeung (d. 514) are proposed.' }
		],
		summary: { en: 'Silla’s royal cemetery in Gyeongju: the double Hwangnam Great Tomb and Cheonmachong.', ko: '경주의 신라 왕릉 공원. 쌍분인 황남대총과 천마총.' },
		look: 'Twenty-three grass hills inside the city, the tombs of Silla’s kings and great houses of the 4th to 6th centuries. Each is a stone-mound wooden-chamber tomb (jeoksik mokgwakbun): a wooden room with the coffin and grave goods, heaped over with river stones, then sealed under clay and earth. When the wood rotted the stones fell in and buried everything, so no robber could reach it. The Hwangnam Great Tomb is two mounds back to back, 120 m long, 80 m wide and about 23 m high, the king’s to the south (raised first) and the queen’s to the north. Cheonmachong to the north-west is a single mound 47 m across and 12.7 m high.',
		story: 'These tombs are where Silla’s gold came from: the gold crowns with their tree and antler uprights, the gold belts hung with pendants, the glass from the far West, the iron and the horse gear. In Cheonmachong lay a saddle flap of birch bark painted with a white flying horse, the Heavenly Horse that is now Silla’s emblem, and the Heavenly Horse of the chronicle’s Silla too. The queen of the north mound wore the crown while her king wore only a gilt-bronze one, which tells something of how high a Silla queen could stand.',
		known: 'RECORD: dug 1973–75 (Cheonmachong 1973, Hwangnam Great Tomb 1973–75); World Heritage 2000 with the Gyeongju Historic Areas. READING: which kings lie here; no name was found, only the queen’s belt. The lesser mounds placed round them on the map stand for the rest of the cemetery.',
		events: [
			{ year: 450, label: 'The Hwangnam Great Tomb’s south mound is raised about now; the north mound soon after.' },
			{ year: 500, label: 'Cheonmachong is raised about now.' },
			{ year: 1973, label: 'Cheonmachong is dug; the Heavenly Horse painting is found.' },
			{ year: 1975, label: 'The Hwangnam Great Tomb’s two mounds are emptied.' },
			{ year: 2000, label: 'Listed as World Heritage with the Gyeongju Historic Areas.' }
		]
	},
	muyeolneung: {
		ident: 'confirmed',
		lies: { en: 'King Muyeol (Kim Chunchu)', ko: '무열왕 (김춘추)' },
		buried: [
			{ en: 'King Muyeol (Kim Chunchu)', ko: '무열왕 (김춘추)', id: 'chunchu', sure: 'record', note: 'Reigned 654–661; made the alliance with Tang and lived to see Baekje fall.' },
			{ en: 'His forebears, in the four mounds above', ko: '뒤편 네 무덤의 선조들', sure: 'reading', note: 'King Beopheung, King Jinheung, King Jinji and his father Kim Yongchun have been named.' },
			{ en: 'King Jinji', ko: '진지왕', id: 'jinji', sure: 'reading', note: 'His grandfather, deposed in 579; one of the names given to the Seoak-dong mounds.' }
		],
		summary: { en: 'Kim Chunchu’s tomb, with the turtle and dragon capstone of his stele.', ko: '김춘추의 무덤. 비석의 귀부와 이수가 남아 있다.' },
		look: 'A round earth mound about 36.6 m across (112 m round) at the foot of Mount Seondo, its edge held by a ring of natural boulders. In front of it, in a pavilion, the stele’s base remains: a great stone turtle with its head raised and its feet planted, carrying on its back the capstone of six dragons twined round a pearl. The stone between them, the stele itself, is lost. Up the ridge behind, four large mounds rise in a line, the Seoak-dong tombs.',
		story: 'Chunchu was the first true-bone king, the man who went to Goguryeo, Yamato and Tang looking for allies, and who brought the Tang fleet to Baekje in 660. He died the next year, before Goguryeo fell. His son Munmu raised his stele; the turtle is the finest of its kind in Korea, and the six dragons on the capstone hold the title “the stele of the great King Taejong Muyeol” (太宗武烈大王之碑) in their coils. In the chronicle this is the tomb of one of the three leads, who won the game and did not see the end of it.',
		known: 'RECORD: the only Silla king’s tomb whose owner is beyond doubt, by the stele’s title. The tomb’s height is given as 8.7 m or 13 m. READING: who lies in the four mounds above. On the map the four are drawn closer together than they stand.',
		events: [
			{ year: 654, label: 'Kim Chunchu becomes king.' },
			{ year: 660, label: 'Sabi falls to Silla and Tang.' },
			{ year: 661, label: 'King Muyeol dies and is buried here; his son Munmu raises the stele.' },
			{ year: 1962, label: 'The turtle and capstone are named National Treasure No. 25.' }
		]
	},
	kimyushinmyo: {
		ident: 'speculation',
		lies: { en: 'Kim Yushin', ko: '김유신' },
		buried: [{ en: 'Kim Yushin', ko: '김유신', id: 'yushin', sure: 'reading', note: 'The general of the unification, died 673. The tomb has been honoured as his since Goryeo; some argue it is an 8th-century king’s.' }],
		summary: { en: 'The general’s tomb, ringed by the twelve zodiac guardians in armour.', ko: '갑옷 입은 십이지신이 둘러싼 장군의 무덤.' },
		look: 'A round earth mound 30 m across on the eastern slope of Songhwa Hill, above the Seocheon stream. Its foot is a wall of dressed stone panels, and on the panels stand the twelve animals of the zodiac in relief, each with a human body in armour holding a weapon, facing outward on their own bearing: the rat to the north, the horse to the south. A paving of stone runs round the wall, and outside it a stone railing on twenty-four posts. A later stele stands in front.',
		story: 'Kim Yushin, a prince of Gaya’s royal line who became Silla’s greatest general, died in 673, five years after Goguryeo fell. The Samguk Sagi says King Munmu buried him with royal honours and set up a stele; in 835 he was named King Heungmu, the only subject so honoured. The zodiac guardians, a Silla invention with no Chinese model, make it one of the most beautiful tombs in Korea. In the chronicle Yushin is one of the three leads, the sword of the alliance.',
		known: 'RECORD: Yushin’s death and royal burial (Samguk Sagi), and his posthumous title. READING: the tomb has been his by tradition since Goryeo, but some scholars argue that a kerb this rich belongs to an 8th-century king (King Gyeongdeok has been named), and that Yushin’s true tomb is the plainer one nearby.',
		events: [
			{ year: 595, label: 'Kim Yushin is born.' },
			{ year: 673, label: 'He dies and is buried with royal honours.' },
			{ year: 835, label: 'He is named King Heungmu.' },
			{ year: 1710, label: 'The stele in front of the tomb is set up.' }
		]
	},
	seondeokneung: {
		ident: 'confirmed',
		lies: { en: 'Queen Sunduk', ko: '선덕여왕' },
		buried: [{ en: 'Queen Sunduk (Seondeok)', ko: '선덕여왕', id: 'sunduk', sure: 'record', note: 'Reigned 632–647, the first queen regnant of Silla; she foretold the day of her death and the place of her tomb.' }],
		summary: { en: 'The queen’s tomb on Nangsan, where she said Tushita Heaven would be.', ko: '도리천이 있으리라 한 낭산의 여왕릉.' },
		look: 'A round earth mound 23.6 m across and 6.8 m high on the southern ridge of Nangsan, in a wood of crooked red pines. Its foot is built up in two courses of natural stone, the lower one leaning outward. The path climbs to it from the ruins of the Temple of the Four Heavenly Kings below.',
		story: 'The Samguk Yusa tells three things she knew before they happened. The last is her death: she told her ministers the day she would die and asked to be buried in Tushita Heaven (忉利天), and when they asked where that was, she said south of Nangsan. She died on the day she named. Thirty years later her nephew’s son Munmu built the Temple of the Four Heavenly Kings below her tomb, and the monks saw what she meant: in the Buddhist heavens Tushita stands above the heaven of the Four Kings. The chronicle keeps her as a queen who saw further than her court.',
		known: 'RECORD: the tomb and its place (Samguk Sagi, Samguk Yusa); the temple below was built in 679 (its ruins are dug). The prophecy is the Samguk Yusa’s story.',
		events: [
			{ year: 632, label: 'Sunduk becomes queen.' },
			{ year: 647, label: 'She dies on the day she foretold and is buried south of Nangsan.' },
			{ year: 679, label: 'Munmu builds the Temple of the Four Heavenly Kings below her tomb.' }
		]
	},
	daewangam: {
		ident: 'confirmed',
		lies: { en: 'King Munmu', ko: '문무왕' },
		buried: [{ en: 'King Munmu', ko: '문무왕', id: 'munmu', sure: 'record', note: 'Reigned 661–681; finished the wars and drove Tang out. He asked to be cremated and laid in the sea to become a dragon.' }],
		summary: { en: 'The rock in the East Sea where King Munmu asked to lie, to guard Silla as a dragon.', ko: '용이 되어 신라를 지키겠다던 문무왕의 바닷속 무덤.' },
		look: 'A rock islet some 200 m off the shore at Bonggil, ringed by jagged stone. In the middle is a pool cut through by four channels in the shape of a cross, so the sea flows in from the east and out to the west, and on the pool’s floor lies a great flat stone, about 3.5 m long, under the water.',
		story: 'Munmu, Chunchu’s son, saw both Baekje and Goguryeo fall, and then fought his allies for eight years until Tang left the peninsula (676). The Samguk Sagi gives his last words: burn me in the Indian way, and lay me on the great rock at the East Sea’s mouth, where I will become a dragon and guard the country. On the shore he had begun the temple of Gameunsa, finished by his son, with a channel under its hall so the dragon could come in from the sea. The chronicle ends its war with a king who chose to be a guardian rather than a god.',
		known: 'RECORD: his wish and his burial at the great rock (Samguk Sagi); Gameunsa and the Igyeondae pavilion facing the rock. READING: whether his ashes lie under the slab or were scattered on the water.',
		events: [
			{ year: 668, label: 'Goguryeo falls.' },
			{ year: 676, label: 'Tang is driven from the peninsula.' },
			{ year: 681, label: 'King Munmu dies and is laid at the great rock.' },
			{ year: 682, label: 'His son Sinmun finishes Gameunsa facing the sea.' }
		]
	},
	jisandong: {
		ident: 'unknown',
		lies: { en: 'The kings of Daegaya', ko: '대가야의 왕들' },
		buried: [
			{ en: 'The kings of Daegaya', ko: '대가야의 왕들', sure: 'unknown', note: 'No king is named; Daegaya fell to Silla in 562.' },
			{ en: 'The retainers of Tomb 44', ko: '44호분의 순장자들', sure: 'record', note: 'Some forty men, women and children buried with their lord.' }
		],
		summary: { en: 'Over seven hundred mounds along the ridge above Goryeong, the kings of Daegaya.', ko: '고령 능선 위의 칠백여 기 무덤, 대가야의 왕들.' },
		look: 'Round mounds strung along the ridge of Jusan above Goryeong, the great ones on the crest and the smaller down the slopes: over seven hundred in all. The largest, No. 47 (the “Golden Forest King’s Tomb”), is about 49 m across. Under the mounds are stone-lined pits for the lord, with smaller pits round them for the people buried with him.',
		story: 'Daegaya led the later Gaya league from Goryeong until Silla took it in 562; its musician Ureuk carried the gayageum to Silla. Tomb 44 held the lord’s chamber and thirty-two stone cists round it, with some forty dead: guards, servants, women and children. It is the clearest case of retainer burial (sunjang) on the peninsula. The chronicle keeps Gaya as Yushin’s blood and Silla’s conscience, and here is its royal ground.',
		known: 'RECORD: dug since 1977 (Tombs 44 and 45 in 1977); World Heritage 2023 with the Gaya Tumuli. UNKNOWN: the kings’ names. The number and spacing of the mounds on the map are drawn, not surveyed.',
		events: [
			{ year: 420, label: 'The great mounds begin to rise on the ridge.' },
			{ year: 562, label: 'Silla takes Daegaya.' },
			{ year: 1977, label: 'Tombs 44 and 45 are dug; the retainer burials are found.' },
			{ year: 2023, label: 'Listed as World Heritage with the Gaya Tumuli.' }
		]
	},
	malisan: {
		ident: 'unknown',
		lies: { en: 'The kings of Ara Gaya', ko: '아라가야의 왕들' },
		buried: [{ en: 'The kings of Ara Gaya', ko: '아라가야의 왕들', sure: 'unknown' }],
		summary: { en: 'Ara Gaya’s kings in a line of mounds on the ridge through Haman.', ko: '함안을 가로지르는 능선의 아라가야 왕릉.' },
		look: 'Some forty large mounds and many smaller ones along a ridge that runs through the middle of Haman town, from north to south. Tomb 13’s capstone is cut with some 125 cup marks laid out as the stars of the southern sky (the Sagittarius and Scorpius groups).',
		story: 'Ara Gaya was the second power of the Gaya league, between Daegaya and the coast, and it sent envoys to the talks Baekje called at Sabi in 541 and 544 to save the league (Nihon Shoki). Its tombs held horse armour of iron plates, the earliest complete set found in Korea, and duck-shaped pottery. Silla took it about 560.',
		known: 'RECORD: dug since 1917; World Heritage 2023 with the Gaya Tumuli. UNKNOWN: the kings’ names. The mound layout on the map is drawn.',
		events: [
			{ year: 420, label: 'The great mounds rise on the ridge.' },
			{ year: 541, label: 'Ara Gaya’s envoys sit at the talks in Sabi (Nihon Shoki).' },
			{ year: 1992, label: 'A complete set of horse armour is found in a Malisan tomb.' },
			{ year: 2023, label: 'Listed as World Heritage with the Gaya Tumuli.' }
		]
	},
	daeseongdong: {
		ident: 'unknown',
		lies: { en: 'The kings of Geumgwan Gaya', ko: '금관가야의 왕들' },
		buried: [{ en: 'The kings of Geumgwan Gaya', ko: '금관가야의 왕들', sure: 'unknown', note: 'Suro’s line, by the legend; Geumgwan Gaya surrendered to Silla in 532.' }],
		summary: { en: 'The low hill in Gimhae where Geumgwan Gaya buried its kings in wood and iron.', ko: '금관가야 왕들을 묻은 김해의 낮은 언덕.' },
		look: 'A low hill, about 22 m high, in the middle of Gimhae, with the tombs along its crest and flanks. The mounds are low; the wealth was in wooden chambers dug into the hill, the floors laid with iron ingots, beside horse gear, armour, Chinese bronze mirrors and bronze cauldrons of the northern steppe.',
		story: 'Geumgwan Gaya, on the Nakdong mouth, was the iron port of the south: the Wei book says the Han, the Ye and the Wa all came to buy its iron, and used iron as money. Its royal house surrendered to Silla in 532 and was taken into Silla’s true bone, and Kim Yushin was its great-grandson. The chronicle makes this the root of Yushin’s pride and his apartness.',
		known: 'RECORD: dug since 1990; World Heritage 2023 with the Gaya Tumuli. UNKNOWN: the names of the kings. The mound layout on the map is drawn.',
		events: [
			{ year: 150, label: 'Royal burials begin on the hill.' },
			{ year: 532, label: 'King Guhae surrenders to Silla.' },
			{ year: 1990, label: 'Excavation begins.' },
			{ year: 2023, label: 'Listed as World Heritage with the Gaya Tumuli.' }
		]
	},
	suroneung: {
		ident: 'legend',
		lies: { en: 'King Suro (legend)', ko: '수로왕 (전설)' },
		buried: [
			{ en: 'King Suro', ko: '수로왕', id: 'suro', sure: 'legend', note: 'Born from a golden egg on Gujibong; reigned 158 years and died in 199, says the legend.' },
			{ en: 'Queen Hu (Heo Hwang-ok)', ko: '허황옥', id: 'heohwangok', sure: 'legend', note: 'His queen from Ayuta over the sea; her own tomb lies north of Gujibong, not here.' }
		],
		summary: { en: 'The founder’s tomb in Gimhae, in a walled precinct rebuilt under Joseon.', ko: '김해의 수로왕릉. 조선 때 다시 꾸민 담장 안에 있다.' },
		look: 'A round mound about 22 m across and 6 m high in a walled precinct with a red spirit gate (hongsalmun), a shrine hall, stone figures and lawns. The precinct as it stands is of the Joseon age and later; the mound has never been dug.',
		story: 'The Samguk Yusa’s Garakguk-gi tells how nine chiefs sang on Turtle Peak (Gujibong), a purple rope came down from the sky with a golden box, and in the box were six golden eggs; the first to hatch was Suro, who founded Geumgwan Gaya in 42 CE. He married Heo Hwang-ok, who came by ship from Ayuta, and reigned until 199. The Gimhae Kim and Gimhae Heo clans, Korea’s largest, trace their descent to the pair, and to them through Kim Yushin.',
		known: 'LEGEND: Suro, his dates and his burial here (Samguk Yusa). RECORD: the precinct was rebuilt from 1580 under Joseon; the mound itself is unexcavated.',
		events: [
			{ year: 42, label: 'Suro hatches from the golden egg on Turtle Peak, by the legend.' },
			{ year: 199, label: 'He dies and is buried here, by the legend.' },
			{ year: 1580, label: 'The tomb’s precinct is restored under Joseon.' }
		]
	},
	ganghwadolmen: {
		ident: 'unknown',
		lies: { en: 'Bronze Age chiefs', ko: '청동기 시대 족장들' },
		buried: [{ en: 'Bronze Age chiefs and their kin', ko: '청동기 시대의 족장과 그 일족', sure: 'unknown' }],
		summary: { en: 'Table dolmens of the northern kind on Ganghwa Island.', ko: '강화도의 북방식(탁자식) 고인돌.' },
		look: 'Some 150 dolmens on the island’s hills, most of the northern or table type: two or four slabs set on edge to make a stone box above the ground, under one great capstone. Bugeun-ri’s, the largest, has a capstone 6.5 m by 5.2 m, standing 2.45 m high on two side slabs; its end slabs have fallen away.',
		story: 'Dolmens are graves of the Bronze Age, raised in the first millennium BCE. The peninsula holds some 30,000 of them, more than any other land on earth. They were already old when the Samhan began, and in the chronicle they belong to the age before the gods walked as kings, the age of Old Joseon.',
		known: 'RECORD: Bronze Age graves (first millennium BCE); World Heritage 2000 with Gochang and Hwasun. UNKNOWN: who raised them. The arrangement on the map is drawn.',
		events: [{ year: -1000, label: 'Dolmens are raised across the peninsula, through the first millennium BCE.' }, { year: 2000, label: 'Listed as World Heritage with Gochang and Hwasun.' }]
	},
	gochangdolmen: {
		ident: 'unknown',
		lies: { en: 'Bronze Age chiefs', ko: '청동기 시대 족장들' },
		buried: [{ en: 'Bronze Age chiefs and their kin', ko: '청동기 시대의 족장과 그 일족', sure: 'unknown' }],
		summary: { en: 'Hundreds of go-board dolmens along the hills at Gochang.', ko: '고창 산기슭에 늘어선 수백 기의 바둑판식 고인돌.' },
		look: 'About 440 dolmens strung for some 1.8 km along the foot of the hills at Jungnim-ri, the densest group in the world. Most are of the southern kind: a heavy capstone resting low on small stones over a pit grave, like a go board on its feet; some are table dolmens, and some capstones lie straight on the ground. The quarry they were cut from is in the hills above.',
		story: 'Moving a capstone of tens of tonnes took the work of hundreds of people, so each dolmen tells of a chief who could call them. The southern dolmens of Gochang and Hwasun, and the northern ones of Ganghwa, show both kinds of the peninsula’s Bronze Age side by side.',
		known: 'RECORD: Bronze Age (first millennium BCE); World Heritage 2000. UNKNOWN: who lies under them. The arrangement on the map is drawn.',
		events: [{ year: -1000, label: 'Dolmens are raised along the hill foot, through the first millennium BCE.' }, { year: 2000, label: 'Listed as World Heritage with Hwasun and Ganghwa.' }]
	},
	jinpyeongneung: {
		ident: 'speculation',
		lies: { en: 'King Jinpyung', ko: '진평왕' },
		buried: [{ en: 'King Jinpyung (Jinpyeong)', ko: '진평왕', id: 'jinpyung', sure: 'reading', note: 'Reigned 579–632, fifty-three years; Sunduk’s father. Buried at Hanji, which tradition puts here.' }],
		summary: { en: 'A plain round mound in the fields east of Nangsan, Sunduk’s father’s tomb.', ko: '낭산 동쪽 들판의 소박한 둥근 무덤, 선덕여왕의 아버지의 능.' },
		look: 'A round earth mound about 38 m across and 8 m high, alone in the rice fields of Bomun-dong with a ring of old trees round it. It has no stone kerb, no stele and no guardian figures: the plainest of the great royal mounds.',
		story: 'Jinpyeong reigned longer than any king of Silla but one, through the years when Goguryeo and Baekje pressed from both sides, and he had no son. His daughter Deokman became Queen Seondeok, the first woman to rule in her own right on the peninsula. The chronicle keeps him as the old king of its opening, whose lack of a son opens the door for the sacred-bone queens and the rise of Chunchu and Yushin.',
		known: 'RECORD: his death (632) and burial at Hanji (Samguk Sagi). READING: that this mound is Hanji. The point on the map is approximate.',
		events: [
			{ year: 579, label: 'Jinpyeong becomes king.' },
			{ year: 632, label: 'He dies and is buried at Hanji.' },
			{ year: 632, label: 'His daughter Deokman takes the throne as Queen Seondeok.' }
		]
	},
	jindeokneung: {
		ident: 'speculation',
		lies: { en: 'Queen Jinduk', ko: '진덕여왕' },
		buried: [{ en: 'Queen Jinduk (Jindeok)', ko: '진덕여왕', id: 'jinduk', sure: 'reading', note: 'Reigned 647–654, the last of the sacred-bone line; Chunchu took the throne after her.' }],
		summary: { en: 'The last sacred-bone queen’s tomb, ringed by carved zodiac guardians.', ko: '마지막 성골 여왕의 무덤. 십이지신상을 새긴 둘레돌이 둘러 있다.' },
		look: 'A small round mound about 14 m across on a wooded slope in Hyeongok-myeon, north-west of Gyeongju. Its foot is a wall of stone panels with posts between them, and on the posts the twelve animals of the zodiac are carved in low relief, much worn. A stone paving runs round it.',
		story: 'Jindeok came to the throne in 647 as the Bidam rebellion was put down, and in her seven years Chunchu went to Tang and came back with the alliance, Silla took up Tang dress and the Tang calendar, and she wove a poem in praise of the Tang emperor into silk. With her death the sacred-bone line ended, and the council of nobles made Chunchu king. The chronicle keeps her as the queen in whose name the alliance was made.',
		known: 'RECORD: her death (654) and burial at Saryang-bu (Samguk Sagi). READING: the tomb so named stands far from Saryang-bu, and its zodiac kerb looks a century later, so many scholars doubt it. The point on the map is approximate.',
		events: [
			{ year: 647, label: 'Jindeok becomes queen; Bidam’s rising is crushed.' },
			{ year: 648, label: 'Chunchu goes to Tang and wins the alliance.' },
			{ year: 650, label: 'Silla takes the Tang reign-name; the queen sends her silk poem to the emperor.' },
			{ year: 654, label: 'She dies, the last of the sacred bone, and is buried at Saryang-bu.' }
		]
	},
	jinheungneung: {
		ident: 'speculation',
		lies: { en: 'King Jinheung', ko: '진흥왕' },
		buried: [{ en: 'King Jinheung', ko: '진흥왕', id: 'jinheung', sure: 'reading', note: 'Reigned 540–576; took the Han River and set up the border steles. The naming of this mound is Joseon’s.' }],
		summary: { en: 'The conqueror king’s tomb on the slope above Seoak-dong.', ko: '서악동 언덕 위 정복 군주의 무덤.' },
		look: 'A round earth mound about 20 m across and 5.6 m high in the pines on the eastern slope of Mount Seondo, a few rough stones showing at its foot.',
		story: 'Jinheung took the Han River valley from Baekje in 553, broke the alliance with Baekje and killed King Seong at Gwansan in 554, swallowed Daegaya in 562, and set up steles on the mountains of his new borders. He founded the hwarang. Everything the chronicle’s Silla fights for begins with him.',
		known: 'RECORD: his death (576) and burial on the north peak of Aegong-sa (Samguk Sagi). READING: the mound was named his in Joseon; others give him one of the four great mounds above Muyeol’s tomb.',
		events: [
			{ year: 540, label: 'Jinheung becomes king as a boy.' },
			{ year: 553, label: 'He takes the lower Han from Baekje.' },
			{ year: 562, label: 'He takes Daegaya.' },
			{ year: 576, label: 'He dies and is buried on the Aegong-sa peak.' }
		]
	},
	jinjineung: {
		ident: 'speculation',
		lies: { en: 'King Jinji', ko: '진지왕' },
		buried: [{ en: 'King Jinji', ko: '진지왕', id: 'jinji', sure: 'reading', note: 'Reigned 576–579, deposed; Chunchu’s grandfather. The naming is Joseon’s.' }],
		summary: { en: 'The deposed king’s tomb, Chunchu’s grandfather, below Jinheung’s.', ko: '폐위된 왕, 김춘추의 할아버지의 무덤.' },
		look: 'A round earth mound about 21 m across and 5 m high just below Jinheung’s on the slope of Mount Seondo.',
		story: 'Jinji ruled three years before the nobles put him off the throne, by the Samguk Yusa for his wantonness. His line fell from the sacred bone to the true bone, and that fall is the wound Chunchu carries: the grandson of a deposed king who had to win the throne back. The Samguk Yusa tells that after his death his ghost came to the lady Dohwa and fathered Bihyeong, who commanded the goblins.',
		known: 'RECORD: his deposition (579) and burial north of Yeonggyeong-sa (Samguk Sagi). READING: the naming of this mound. LEGEND: Dohwa and Bihyeong (Samguk Yusa).',
		events: [
			{ year: 576, label: 'Jinji becomes king.' },
			{ year: 579, label: 'He is deposed and dies; buried north of Yeonggyeong-sa.' }
		]
	},
	beopheungneung: {
		ident: 'speculation',
		lies: { en: 'King Buphung', ko: '법흥왕' },
		buried: [{ en: 'King Buphung (Beopheung)', ko: '법흥왕', id: 'beopheung', sure: 'reading', note: 'Reigned 514–540; made the law code and Buddhism Silla’s faith after Ichadon’s martyrdom.' }],
		summary: { en: 'The small tomb of the king who made Buddhism Silla’s faith.', ko: '불교를 신라의 신앙으로 세운 왕의 작은 무덤.' },
		look: 'A small round mound about 13 m across in the pines of Hyohyeon-dong, west of the city, a few stones of its kerb showing. It is far smaller than the great mounds of the kings before him, as Silla turned from heaping wealth into graves to building temples.',
		story: 'Beopheung gave Silla its first law code (520) and its own reign-names, took Geumgwan Gaya (532), and, after the courtier Ichadon died for the faith in 527, made Buddhism the faith of the court. He became a monk at the end of his life. In the chronicle he is the king who opened Silla to the Buddha, while the shamans kept their own power beside it.',
		known: 'RECORD: his death (540) and burial on the north peak of Aegong-sa (Samguk Sagi). READING: the naming of this mound; some give him one of the Seoak-dong mounds.',
		events: [
			{ year: 520, label: 'He proclaims the law code.' },
			{ year: 527, label: 'Ichadon dies for the faith; Buddhism is accepted.' },
			{ year: 532, label: 'Geumgwan Gaya surrenders.' },
			{ year: 540, label: 'He dies and is buried on the Aegong-sa peak.' }
		]
	},
	kiminmunmyo: {
		ident: 'speculation',
		lies: { en: 'Kim Inmun', ko: '김인문' },
		buried: [{ en: 'Kim Inmun', ko: '김인문', id: 'inmun', sure: 'reading', note: 'Chunchu’s second son, envoy and hostage at the Tang court; died in Chang’an in 694, buried at home in 695.' }],
		summary: { en: 'The envoy prince’s tomb, across the road from his father’s.', ko: '아버지의 무덤 건너편, 사신 왕자의 무덤.' },
		look: 'A round earth mound about 30 m across in the Seoak-dong group, across the road from Muyeol’s tomb, with a stone turtle that once carried a stele before it (the Seoak-dong turtle base).',
		story: 'Inmun spent most of his life in Chang’an as Silla’s voice at the Tang court, came with Su Dingfang’s fleet against Baekje in 660 and with the Tang armies against Goguryeo in 668. When Silla and Tang fell out, Tang named him king of Silla in place of his brother Munmu; he refused to take the throne and lived on in Chang’an until 694. The Tang emperor sent his body home. In the chronicle he is the son who lived between two masters.',
		known: 'RECORD: his death in Chang’an (694) and burial west of the capital (695) (Samguk Sagi). READING: this mound and the turtle are his by tradition. The stele’s place on the map is drawn.',
		events: [
			{ year: 651, label: 'Inmun goes to Tang to serve at court.' },
			{ year: 660, label: 'He sails with the Tang fleet against Baekje.' },
			{ year: 674, label: 'Tang names him king of Silla against Munmu; he declines.' },
			{ year: 694, label: 'He dies in Chang’an.' },
			{ year: 695, label: 'His body is brought home and buried west of Gyeongju.' }
		]
	},
	gyebaekmyo: {
		ident: 'legend',
		lies: { en: 'Gyebek (legend)', ko: '계백 (전설)' },
		buried: [{ en: 'Gyebek (Gyebaek)', ko: '계백', id: 'gyebek', sure: 'legend', note: 'Baekje’s general, who killed his own family before the battle and fell at Hwangsanbeol with his five thousand.' }],
		summary: { en: 'The grave the villagers kept for Gyebaek, near the field where he fell.', ko: '계백이 쓰러진 들판 가까이, 마을 사람들이 지켜 온 무덤.' },
		look: 'A small round mound on a hill at Sinpung-ri in Bujeok-myeon, Nonsan, rebuilt in 1976 with a kerb of dressed stone and a stele, with the shrine of Chunggok-seowon and the Baekje military museum nearby.',
		story: 'When Silla’s fifty thousand came over the hills in 660, Gyebaek went out with five thousand to the plain of Hwangsanbeol. The Samguk Sagi says he first killed his wife and children so they would not be taken as slaves, then won four battles before the young hwarang Gwanchang rode at his lines to die and shamed Silla’s army into the charge that broke him. The chronicle makes him Baekje’s last true sword.',
		known: 'RECORD: the battle and his death (Samguk Sagi). LEGEND: that this is his grave; the villagers called it the general’s grave, and it was named his in 1966. No burial has been proved, and the point is approximate.',
		events: [
			{ year: 660, label: 'Gyebaek falls at Hwangsanbeol.' },
			{ year: 1966, label: 'The grave the villagers kept is named his.' },
			{ year: 1976, label: 'The tomb is rebuilt with a stone kerb and stele.' }
		]
	},
	cheonchugchong: {
		ident: 'unknown',
		lies: { en: 'A Goguryeo king (unknown)', ko: '고구려의 한 왕 (미상)' },
		buried: [
			{ en: 'A king of Gungnae', ko: '국내성의 한 왕', sure: 'unknown', note: 'No name survives. The tiles speak only of a thousand autumns.' }
		],
		summary: { en: 'A ruined stone pyramid by the Great King’s Tomb, named for the wish on its roof tiles.', ko: '태왕릉 가까이의 무너진 돌무지무덤. 기와에 새긴 소원으로 이름이 붙었다.' },
		look: 'A stepped pyramid of rough stone some 60 m on each side, now a slumped hill about 11 m high, with great buttress stones still leaning on its faces. Its roof was tiled, and the tiles bear the words “A thousand autumns, ten thousand years, firm for ever” (千秋萬歲永固) and “Safe as heaven and earth” (保固乾坤相畢). The chamber is empty, long robbed.',
		story: 'Gungnae’s valley holds thousands of tombs, and the kings’ are the stone pyramids, one after another up the slope. This is one of the greatest, a walk from the Great King’s own. Its tiles pray as the Great King’s do: that a king’s house of stone last as long as the mountains. The kingdom did not last as he hoped, but the stone has.',
		known: 'RECORD: the tomb, its measures and its inscribed tiles (World Heritage 2004). UNKNOWN: whose it is. Guesses run from the 4th century to the early 5th, and no one name is held; it is shown here as a tomb of an unnamed king.',
		events: [
			{ year: 390, label: 'Raised, by one reading, in the late 4th century for a king of Gungnae.' },
			{ year: 1905, label: 'First surveyed by modern visitors.' },
			{ year: 2004, label: 'Listed as World Heritage with the Goguryeo capitals and tombs.' }
		]
	},
	muyongchong: {
		ident: 'unknown',
		lies: { en: 'A Goguryeo noble (unknown)', ko: '고구려의 귀족 (미상)' },
		buried: [
			{ en: 'A noble of Gungnae', ko: '국내성의 한 귀족', sure: 'unknown', note: 'The dancers on his wall are the only portrait he left.' }
		],
		summary: { en: 'A painted earth tomb at Yushan, where dancers and a tiger hunt cover the walls.', ko: '유산 기슭의 벽화무덤. 춤추는 사람들과 호랑이 사냥이 벽을 덮는다.' },
		look: 'A square earth mound about 20 m on a side over a two-room stone chamber, entered by a passage on the south. The main wall shows a row of dancers and singers in short jackets and wide trousers, a feast, and a hunt: riders at full gallop shooting back over the horse’s tail at tigers and deer. Ceiling stones are painted with clouds and beasts.',
		story: 'The dancers are among the oldest pictures of dance in Korea, and the hunt is the Goguryeo horse-archer, the backward shot, caught in paint. The man who lay here lived at Gungnae, feasted, and hunted, and wanted all of it to go with him.',
		known: 'RECORD: the tomb and its paintings, 5th century (World Heritage 2004). UNKNOWN: the dead man’s name, and which king he served. The measures are approximate.',
		events: [
			{ year: 430, label: 'Raised, by the usual date, for a noble at Gungnae.' },
			{ year: 1935, label: 'Found and studied by Japanese archaeologists.' },
			{ year: 2004, label: 'Listed as World Heritage with the Goguryeo tombs.' }
		]
	},
	gakjeochong: {
		ident: 'unknown',
		lies: { en: 'A Goguryeo noble (unknown)', ko: '고구려의 귀족 (미상)' },
		buried: [
			{ en: 'A noble of Gungnae', ko: '국내성의 한 귀족', sure: 'unknown', note: 'The wrestlers are the only face we have.' }
		],
		summary: { en: 'The painted tomb with the oldest picture of Korean wrestling.', ko: '한국 씨름의 가장 오래된 그림이 있는 벽화무덤.' },
		look: 'A square earth mound about 24 m a side beside the Dancing Tomb, over a stone chamber with a passage to the south. In the main chamber two bare-armed men wrestle under a crooked tree, with an old man and his staff watching, and a bear and a crane in the branches. The pair take the hold of ssireum.',
		story: 'Ssireum is still the people’s sport, and the first picture of it is carved in the quiet of a tomb: a match in front of a tree, with a bear and a crane for witnesses, as if the dead man wanted the match to go on. Scholars read the bear as an echo of the old bear-mother legend of the Korean peoples (Ungnyeo of the Dangun story), and the crane as a bird that carries the dead. Nobody is sure, but nothing in the picture looks chance.',
		known: 'RECORD: the tomb and the painting, 5th century (World Heritage 2004). READING: the bear and the crane as the old signs. UNKNOWN: who lies here. The measures are approximate.',
		events: [
			{ year: 430, label: 'Raised, by the usual date, for a noble at Gungnae.' },
			{ year: 1935, label: 'Found and studied by Japanese archaeologists.' },
			{ year: 2004, label: 'Listed as World Heritage with the Goguryeo tombs.' }
		]
	},
	oneung: {
		ident: 'legend',
		lies: { en: 'Hyukgose and four more', ko: '혁거세와 넷' },
		buried: [
			{ en: 'King Hyukgose', ko: '혁거세', id: 'hyukgose', sure: 'legend', note: 'The first king, born from an egg; the Sagi says his body came down in five pieces.' },
			{ en: 'Queen Alyoung', ko: '알영', id: 'alyoung', sure: 'legend', note: 'Born from a dragon’s side; she died soon after the king.' },
			{ en: 'King Namhae', ko: '남해', id: 'namhae', sure: 'legend', note: 'The second king, Hyukgose’s son; his sister is said to have served the shrine.' },
			{ en: 'King Yuri', ko: '유리', n: 3, sure: 'legend', note: 'The third king (not Goguryeo’s Yuri), who named the six villages’ clans and ranked the court.' },
			{ en: 'King Pasa', ko: '파사', n: 5, sure: 'legend', note: 'The fifth king, who took Eumjip and Silgok into Silla.' }
		],
		summary: { en: 'Five round mounds in a pine wood, where the first king of Silla was buried in five pieces.', ko: '소나무 숲의 둥근 무덤 다섯. 신라 첫 임금이 다섯 토막으로 묻혔다.' },
		look: 'Five round earth mounds in a grove of old pines at Gyeongju, the tallest about 10 m high and the smallest under 2 m. They stand in no line, the largest nearest the road. A shrine to the founder, Sungdeokjeon, stands just outside, and a stele names the place. The tombs have never been dug. Drawn here with the serpent that tradition gives them.',
		story: 'Hyukgose ruled sixty-one years, then rose into the sky. Seven days later his body fell to earth in five pieces, and his queen Alyoung died with him. The people meant to bury them in one grave, but a great serpent drove them away, and the pieces had to be buried apart, so the grave is five graves, the Five Tombs, also called the Serpent Tomb (蛇陵). It is the founding story of Silla’s blood. In the Sagi the kings after him kept rites for him, and the first lines of the Silla line are in this ground.',
		known: 'LEGEND: the egg, the sky, the five parts and the serpent (Samguk Sagi, Samguk Yusa). RECORD: the five tombs stand where the histories place them and are called the Serpent Tomb (Sareung) from the first; the Sungdeokjeon shrine was built in 1429. READING: which mound is whose; the Sagi does not say. The serpent on the model is our drawing, larger than life.',
		events: [
			{ year: 4, label: 'Hyukgose, after sixty-one years, rises; his body falls in five pieces and is buried in five tombs.' },
			{ year: 1429, label: 'The shrine Sungdeokjeon is built beside the tombs.' },
			{ year: 1969, label: 'Named Historic Site No. 172.' },
			{ year: 2000, label: 'The Gyeongju Historic Areas, with Daereungwon, are listed as World Heritage.' }
		]
	},
	michuneung: {
		ident: 'speculation',
		lies: { en: 'King Michu (13th)', ko: '미추왕 (13대)' },
		buried: [
			{ en: 'King Michu', ko: '미추 이사금', id: 'michu', sure: 'reading', note: 'The first Kim king, 262–284. The Sagi buries him at the Great Tomb (大陵).' }
		],
		summary: { en: 'The mound that Daereungwon is named for: the tomb of the first Kim king, and of a bamboo-leaf army.', ko: '대릉원의 이름이 된 무덤. 첫 김씨 임금과 죽엽군의 무덤.' },
		look: 'A round mound some 40 m across and about 10 m high among the great tombs of Daereungwon in Gyeongju, planted with pines. It has been tended as a king’s tomb for centuries, and the Joseon records name it Michu’s.',
		story: 'Michu was the first of the Kim line to sit the throne, and the Kims have held it ever since. In the Samguk Yusa, when his enemies came, an army of men with bamboo leaves in their ears came out of his tomb and drove them off. So it is also the Bamboo-Leaf Tomb: the dead king still fights for his own. And long after, in 779, Kim Yushin’s spirit rode into the same tomb, in armour, to say that his children had been wronged; Michu answered him with comfort. That is what a tomb means in this land: the fathers hear.',
		known: 'RECORD: Michu’s death in 284 and his burial at the Great Tomb (Samguk Sagi). READING: that this mound is it; the name Daereungwon (“Great Tomb Park”) points to it but nothing inside is inscribed. LEGEND: the bamboo-leaf army and the spirit of Yushin (Samguk Yusa).',
		events: [
			{ year: 284, label: 'Michu dies; buried at the Great Tomb.' },
			{ year: 779, label: 'Legend: Kim Yushin’s spirit rides into the tomb to complain, and Michu consoles him.' },
			{ year: 2000, label: 'Listed with the Gyeongju Historic Areas.' }
		]
	},
	noseori: {
		ident: 'unknown',
		lies: { en: 'Silla kings or queens (unknown)', ko: '신라의 왕족 (미상)' },
		buried: [
			{ en: 'A king or queen of Silla', ko: '신라의 한 왕족', sure: 'unknown', note: 'The sword in the Gold Crown Tomb names an “Isaji, king” that no chronicle knows.' }
		],
		summary: { en: 'Gold-crown tombs north of Daereungwon; the Phoenix Tomb is named for Sweden.', ko: '대릉원 북쪽의 금관 고분. 서봉총은 스웨덴에서 이름을 얻었다.' },
		look: 'Great round mounds of river stones under earth, built over a wooden chamber and coffin with no door, so that no robber could get in. The Gold Crown Tomb held a gold crown of three tree-shaped uprights and two antler-like ones, a gold belt hung with ornaments, gold rings, and a sword. The Phoenix Tomb’s crown bore a phoenix. The mounds are shown with the smaller one at the corner of the group.',
		story: 'This is the world that made Silla’s kings: gold and antlers and trees, the dead dressed as a shaman-king for the road. Nearby lay the Ho-u Tomb, whose bronze bowl is inscribed with the name of Goguryeo’s Great King (乙卯年, 415). Silla was a small kingdom in the great king’s shadow, and it kept his bowl in the grave of its own noble.',
		known: 'RECORD: the tombs and the finds, dug in 1921 and 1926; the sword inscription “尒斯智王”, read in 2013; the Ho-u bowl of 415. UNKNOWN: who lies here. Isaji is not in the Samguk Sagi. The mound layout is drawn.',
		events: [
			{ year: 450, label: 'Raised, by the usual date, in the 5th century.' },
			{ year: 1921, label: 'The Gold Crown Tomb is found by accident and dug.' },
			{ year: 1926, label: 'The Phoenix Tomb is dug with the Swedish crown prince watching.' },
			{ year: 2013, label: 'The sword in the Gold Crown Tomb is found to be marked “Isaji, king”.' }
		]
	},
	heohwangokneung: {
		ident: 'legend',
		lies: { en: 'Queen Hu, the princess from Ayuta', ko: '허황후, 아유타의 공주' },
		buried: [
			{ en: 'Queen Hu (Heo Hwang-ok)', ko: '허황후', id: 'heohwangok', sure: 'legend', note: 'The princess who crossed the sea in 48; the Gimhae Heo and Kim clans both claim her.' }
		],
		summary: { en: 'A round mound in a walled precinct in Gimhae, for the princess who crossed the sea.', ko: '김해의 담 두른 둥근 무덤. 바다를 건너온 공주의 무덤.' },
		look: 'A round earth mound about 24 m across in a walled precinct on Gusa Hill, with a stone table in front, a Joseon stele, and old pines. Beside it stands the small, rough stone pagoda that tradition says she brought on her ship (the Pasa Stone Pagoda), its stone of a kind not found round Gimhae.',
		story: 'She sailed from a far country in a ship with red sails and red flags, with her brother, her retinue and a stone to still the waves, and the king went down to the shore to meet her. She died in 189, ten years before Suro. To this day millions of Koreans, the Kim and Heo clans of Gimhae, trace themselves to the two of them. That is why Silla’s kings, who count Suro among their ancestors, kept his rites. Her tomb is the other half of the founder’s.',
		known: 'LEGEND: the voyage, the pagoda and her dates (Samguk Yusa, Garakguk-gi). RECORD: the precinct, rebuilt under Joseon; the mound has not been dug. LEGEND: that the pagoda’s stone came across the sea with her; the stone is said to be foreign, and where it came from is not settled.',
		events: [
			{ year: 48, label: 'Legend: the princess lands on the Gaya coast.' },
			{ year: 189, label: 'Legend: Queen Hu dies at 157 and is buried.' },
			{ year: 1580, label: 'The royal tombs of Gimhae are cleared and rebuilt under Joseon.' }
		]
	},
	songhakdong: {
		ident: 'unknown',
		lies: { en: 'The kings of Sogaya (unknown)', ko: '소가야의 왕들 (미상)' },
		buried: [
			{ en: 'The kings of Sogaya', ko: '소가야의 왕들', sure: 'unknown' }
		],
		summary: { en: 'The keyhole-shaped king’s mound of Sogaya on the south coast.', ko: '남해안 소가야의 장고형 왕릉.' },
		look: 'A ridge of round mounds above the Goseong plain, with Tomb No. 1 a long keyhole mound about 66 m, made by joining several graves into one. The earliest graves are in stone-lined pits, the later ones in stone chambers, with pottery, iron arms and gold-plated fittings.',
		story: 'Sogaya, Little Gaya, was a sea-trading kingdom with ties to Baekje, Silla, Daegaya and the islands. Its king chose the keyhole, a shape found on the Yeongsan in the south-west and across the water, and a rare one among the Gaya.',
		known: 'RECORD: the tombs and the keyhole shape, dug since the 1990s; World Heritage 2023 with the Gaya Tumuli. UNKNOWN: who lies in them. The shape and length are drawn from the survey; the measure is approximate.',
		events: [
			{ year: 450, label: 'Raised, by the usual date, for the lords of Sogaya.' },
			{ year: 2023, label: 'Listed as World Heritage with the Gaya Tumuli.' }
		]
	},
	gyodong: {
		ident: 'unknown',
		lies: { en: 'The lords of Bihwa Gaya (unknown)', ko: '비화가야의 군장들 (미상)' },
		buried: [
			{ en: 'The lords of Bihwa Gaya', ko: '비화가야의 군장들', sure: 'unknown' }
		],
		summary: { en: 'A long hill of round mounds at Changnyeong, over the lords of Bihwa Gaya.', ko: '창녕의 둥근 무덤 언덕, 비화가야의 군장들.' },
		look: 'A hill of round mounds in two clusters, Gyo-dong and Songhyeon-dong, the larger ones near the crest. The richest graves held gilt-bronze crowns and horse gear, and some had other dead laid beside the lord.',
		story: 'Bihwa was a quiet kingdom between Daegaya and Silla, so close to Silla that its crowns are Silla’s in all but name. When Silla swallowed it, the old burial ground became Silla’s too, and its richest tombs stop.',
		known: 'RECORD: the tombs, dug since 1917; World Heritage 2023 with the Gaya Tumuli. UNKNOWN: whose they are. The mound layout is drawn.',
		events: [
			{ year: 400, label: 'The ridge begins to be used for the lords of Bihwa.' },
			{ year: 2023, label: 'Listed as World Heritage with the Gaya Tumuli.' }
		]
	},
	okjeon: {
		ident: 'unknown',
		lies: { en: 'The lords of Dara (unknown)', ko: '다라국의 군장들 (미상)' },
		buried: [
			{ en: 'The lords of Dara', ko: '다라국의 군장들', sure: 'unknown' }
		],
		summary: { en: 'Great round mounds at Hapcheon, over the lords of Dara, a Gaya state on the upper Hwang River.', ko: '합천의 큰 둥근 무덤, 다라국의 군장들.' },
		look: 'Round mounds on a hill above the river at Hapcheon, over stone chambers entered from above. Mound M3, the largest, held goods of Daegaya, Baekje and Silla together.',
		story: 'Dara lay where the three powers met, and the dead show it: the lord who lies here was buried with the goods of all the kingdoms round him. It was a small king’s way of being at peace with everyone, until it was not.',
		known: 'RECORD: the tombs and the finds, dug since 1985; World Heritage 2023 with the Gaya Tumuli. UNKNOWN: who lies here. The site’s place on the map is approximate and the mounds are drawn.',
		events: [
			{ year: 450, label: 'Raised, by the usual date, for the lords of Dara.' },
			{ year: 2023, label: 'Listed as World Heritage with the Gaya Tumuli.' }
		]
	}
};

