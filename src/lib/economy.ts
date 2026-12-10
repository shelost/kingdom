/**
 * What the map's Economic layer adds to the sea roads: the resource hubs (where iron, gold, timber,
 * horses, hemp, clay, copper, furs and stone came from; the farmland is drawn as fields, not as a resource) and the ports, with the major harbours ranked.
 *
 * Each entry says how sure it is, as in `mapFeatures.ts`: `record` (a source or a dug site names it),
 * `approx` (the place is the leading reading) or `story` (a sign set where the ground and the sources
 * agree, not a surveyed point). The hubs are SIGNS: one pin for a district that made or grew the thing,
 * drawn far larger than any real works.
 */
import type { LonLat, Sure } from '$lib/mapFeatures';

export type ResourceKind = 'iron' | 'gold' | 'timber' | 'horse' | 'hemp' | 'clay' | 'bronze' | 'fur' | 'stone' | 'citrus';

/** Each resource's name, caption and colour (the stain on the ground under its outcrop, field or wood, and its label's mark). */
export const RESOURCE: Record<ResourceKind, { en: string; ko: string; color: string; goods: { en: string; ko: string } }> = {
	iron: { en: 'Iron', ko: '철', color: '#7d8791', goods: { en: 'iron ingots (cheoljeong), blades, mail', ko: '철정, 칼, 갑옷' } },
	gold: { en: 'Gold', ko: '금', color: '#e2b53a', goods: { en: 'gold crowns and fittings', ko: '금관과 장신구' } },
	timber: { en: 'Timber', ko: '목재', color: '#7a5a38', goods: { en: 'beams, ship hulls, charcoal', ko: '들보, 배, 숯' } },
	horse: { en: 'Horses', ko: '말', color: '#9a6b4a', goods: { en: 'horses, red jade, sable', ko: '말, 붉은 옥, 담비' } },
	hemp: { en: 'Hemp', ko: '삼', color: '#8aa85a', goods: { en: 'hemp cloth (sambe), silk', ko: '삼베, 비단' } },
	clay: { en: 'Clay', ko: '도자', color: '#b8683c', goods: { en: 'stoneware, roof tiles, bricks', ko: '토기, 기와, 벽돌' } },
	bronze: { en: 'Bronze', ko: '청동', color: '#c98a4a', goods: { en: 'copper and tin for gilt bronze', ko: '금동의 구리와 주석' } },
	fur: { en: 'Furs', ko: '모피', color: '#6b4a32', goods: { en: 'sable, fox, marten pelts', ko: '담비, 여우 가죽' } },
	stone: { en: 'Stone', ko: '석재', color: '#a9aeb4', goods: { en: 'granite for pagodas, tombs and walls', ko: '탑, 무덤, 성벽의 화강암' } },
	citrus: { en: 'Oranges', ko: '귤', color: '#f08a1c', goods: { en: 'mandarins for tribute', ko: '공물 귤' } }
};

/**
 * Each realm's signature resources (Heewon, 2026-12-09): what the realm is known by, drawn larger with a
 * star on its tag. The rest are common goods every realm had some of.
 */
export const SIGNATURE: Record<string, ResourceKind[]> = {
	silla: ['gold'],
	gaya: ['iron'],
	baekje: ['bronze'],
	goguryeo: ['horse', 'fur']
};
export const isSignature = (h: Hub) => (SIGNATURE[h.side] ?? []).includes(h.kind);

export type Hub = {
	id: string;
	kind: ResourceKind;
	en: string;
	ko: string;
	lon: number;
	lat: number;
	/** the realm that held it (its colour on the label's rim) */
	side: 'baekje' | 'silla' | 'gaya' | 'goguryeo' | 'buyeo' | 'dongye' | 'tamna';
	from: number;
	to: number;
	sure: Sure;
	note: string;
};

export const HUBS: Hub[] = [
	/* —— iron and gold —— */
	{
		id: 'gimhae_iron',
		kind: 'iron',
		en: 'Gimhae ironworks',
		ko: '김해 철',
		lon: 128.915,
		lat: 35.205,
		side: 'gaya',
		from: 42,
		to: 935,
		sure: 'record',
		note: 'Gaya’s iron, kept working after Silla took Geumgwan in 532 and the rest in 562: Silla’s smiths inherited it. East Asia’s great iron market: “the country makes iron; Han, Ye and Wa all come to take it, and iron is used as money” (Records of the Three Kingdoms, Wei book). Iron ingots (cheoljeong) lie in the Gaya graves by the hundred.'
	},
	{
		id: 'dalcheon_iron',
		kind: 'iron',
		en: 'Dalcheon mine',
		ko: '달천 철광',
		lon: 129.36,
		lat: 35.62,
		side: 'silla',
		from: 100,
		to: 900,
		sure: 'approx',
		note: 'The iron mine of Ulsan, worked from the early centuries (the dig finds Silla-age smelting). It fed Silla’s smiths and the east-coast ports. The dates of its first workings are a reading.'
	},
	{
		id: 'jincheon_iron',
		kind: 'iron',
		en: 'Seokjang-ri smelters',
		ko: '석장리 제철',
		lon: 127.4,
		lat: 36.8,
		side: 'baekje',
		from: 200,
		to: 660,
		sure: 'record',
		note: 'Mahan and early Baekje smelting furnaces at Jincheon (dug at Seokjang-ri), beside the clay beds of the next hub: iron and kilns in one valley.'
	},
	{
		id: 'tonghua_iron',
		kind: 'iron',
		en: 'Goguryeo’s iron hills',
		ko: '고구려 철산',
		lon: 125.9,
		lat: 41.7,
		side: 'goguryeo',
		from: 100,
		to: 668,
		sure: 'story',
		note: 'INVENTION as a place: Goguryeo’s mail and its horse armour needed iron on a great scale and no record names a mine. The sign stands in the hills about Ji’an and Tonghua, where the ore beds are.'
	},
	{
		id: 'silla_gold',
		kind: 'gold',
		en: 'Silla gold washings',
		ko: '신라 사금',
		lon: 129.0,
		lat: 36.2,
		side: 'silla',
		from: 300,
		to: 935,
		sure: 'story',
		note: 'Silla’s gold, the stuff of its crowns and belts, so plentiful that Japanese and Arab writers later called it the land of gold (RECORD for the fame: the Nihon shoki’s “land of gold and silver”, Ibn Khordadbeh). Where it was got is not recorded; the sign stands on the upper Hyeongsan and Nakdong streams where placer gold runs (INVENTION as a place).'
	},
	{
		id: 'yaro_iron',
		kind: 'iron',
		en: 'Yaro iron',
		ko: '야로 철',
		lon: 128.18,
		lat: 35.67,
		side: 'gaya',
		from: 300,
		to: 935,
		sure: 'approx',
		note: 'Daegaya’s iron at Yaro (Hapcheon), whose ore later books still name; Silla kept it working after 562. The furnaces of this age are a reading.'
	},
	/* —— Gaya's iron country (Heewon, 2026-12-10: more iron mountains and ore in the Gaya areas). The Gaya leagues were built on iron; the places below are the iron of each league's ground, set on the known mining districts. Where a mine's exact face is not recorded, the point is a reading. —— */
	{
		id: 'mulgeum_iron',
		kind: 'iron',
		en: 'Mulgeum mine',
		ko: '물금 철광',
		lon: 129.0,
		lat: 35.4,
		side: 'gaya',
		from: 100,
		to: 935,
		sure: 'approx',
		note: 'The iron ground of Mulgeum, on the lower Nakdong above Gimhae, where later ages dug iron in the hills along the river; the Geumgwan Gaya smiths’ ore road ran down it. The early workings are a reading.'
	},
	{
		id: 'haman_iron',
		kind: 'iron',
		en: 'Ara Gaya ironworks',
		ko: '아라가야 철',
		lon: 128.41,
		lat: 35.27,
		side: 'gaya',
		from: 100,
		to: 935,
		sure: 'approx',
		note: 'Ara Gaya at Haman, whose tombs hold iron armour, ingots and horse gear in great number (archaeology); its smelting ground is placed in the hills behind the town.'
	},
	{
		id: 'changnyeong_iron',
		kind: 'iron',
		en: 'Bihwa Gaya iron',
		ko: '비화가야 철',
		lon: 128.5,
		lat: 35.54,
		side: 'gaya',
		from: 200,
		to: 935,
		sure: 'story',
		note: 'The Bihwa Gaya of Changnyeong, with its great tomb mounds and iron grave goods; the ore ground itself is not named. The sign stands in the hills about the town: a reading.'
	},
	{
		id: 'goryeong_iron',
		kind: 'iron',
		en: 'Daegaya ironworks',
		ko: '대가야 철',
		lon: 128.3,
		lat: 35.76,
		side: 'gaya',
		from: 200,
		to: 935,
		sure: 'approx',
		note: 'Daegaya at Goryeong, whose Jisan-dong mounds hold iron armour and iron-bladed weapons by the hundred (archaeology); the smelters stood in the hills north and east of the town. The place is a reading.'
	},
	{
		id: 'goseong_iron',
		kind: 'iron',
		en: 'Sogaya iron',
		ko: '소가야 철',
		lon: 128.32,
		lat: 34.97,
		side: 'gaya',
		from: 200,
		to: 935,
		sure: 'story',
		note: 'Sogaya at Goseong, a coast league that traded iron and pottery with Wa. The ore ground is not recorded; the sign is the chronicle’s own placing.'
	},
	{
		id: 'miryang_iron',
		kind: 'iron',
		en: 'Miryang iron hills',
		ko: '밀양 철산',
		lon: 128.75,
		lat: 35.5,
		side: 'gaya',
		from: 200,
		to: 935,
		sure: 'story',
		note: 'The hills between Miryang and the Nakdong, on the road from Daegaya to Geumgwan. Iron is the chronicle’s inference from the ingots found along it.'
	},
	/* —— timber —— */
	{
		id: 'yalu_timber',
		kind: 'timber',
		en: 'Amnok timber',
		ko: '압록 목재',
		lon: 126.2,
		lat: 41.2,
		side: 'goguryeo',
		from: 1,
		to: 668,
		sure: 'story',
		note: 'INVENTION as a place: the forests of the Amnok’s upper valley, floated downriver in rafts (a trade of later ages), for Goguryeo’s mountain forts and river boats. The sign stands where the forest cover is deepest.'
	},
	{
		id: 'taebaek_timber',
		kind: 'timber',
		en: 'Taebaek timber',
		ko: '태백 목재',
		lon: 129.3,
		lat: 37.0,
		side: 'silla',
		from: 1,
		to: 900,
		sure: 'story',
		note: 'INVENTION as a place: the great pine and oak of the Great Spine’s east slope, hauled to the Silla coast for hulls and beams. The sign stands where the forest meets the sea roads.'
	},
	/* —— horses and hemp —— */
	{
		id: 'buyeo_horses',
		kind: 'horse',
		en: 'Buyeo horse plains',
		ko: '부여 말 목장',
		lon: 126.3,
		lat: 43.5,
		side: 'buyeo',
		from: -400,
		to: 494,
		sure: 'record',
		note: '“Buyeo produces fine horses, red jade and sable pelts” (Records of the Three Kingdoms, Wei book). The grassy Songhua plain bred the mounts the Goguryeo and Baekje houses claimed as their origin. Buyeo falls in 494.'
	},
	{
		id: 'tamna_horses',
		kind: 'horse',
		en: 'Tamna pastures',
		ko: '탐라 목장',
		lon: 126.72,
		lat: 33.43,
		side: 'tamna',
		from: 400,
		to: 900,
		sure: 'story',
		note: 'INVENTION as a trade: Jeju’s grass-and-ash uplands became the great horse run of later ages (from the Mongol era); in this age Tamna is a small sea-kingdom sending tribute to Baekje and Silla. The sign is the place’s later fame read back.'
	},
	{
		id: 'dongye_hemp',
		kind: 'hemp',
		en: 'Dongye hemp fields',
		ko: '동예 삼',
		lon: 128.95,
		lat: 37.7,
		side: 'dongye',
		from: -100,
		to: 500,
		sure: 'record',
		note: '“They know how to sow hemp, rear silkworms and make cloth” (Records of the Three Kingdoms, Dongye). Hemp cloth (sambe) was the coarse wear and the tax of the Samhan.'
	},
	/* —— clay —— */
	{
		id: 'jincheon_kilns',
		kind: 'clay',
		en: 'Jincheon kilns',
		ko: '진천 가마',
		lon: 127.43,
		lat: 36.88,
		side: 'baekje',
		from: 250,
		to: 600,
		sure: 'record',
		note: 'Clay beds and climbing kilns (deungyo) at Jincheon (Samyong-ri and Sansu-ri, dug), the first stoneware of early Baekje.'
	},
	{
		id: 'ssangbuk_kilns',
		kind: 'clay',
		en: 'Ssangbuk-ri tile works',
		ko: '쌍북리 와요',
		lon: 126.92,
		lat: 36.31,
		side: 'baekje',
		from: 538,
		to: 660,
		sure: 'record',
		note: 'The brick and roof-tile works behind Sabi: the capital rebuilt after 538 in fired tile and patterned brick (the Baekje bricks of Ssangbuk-ri, dug).'
	},
	{
		id: 'goryeong_kilns',
		kind: 'clay',
		en: 'Daegaya kilns',
		ko: '대가야 가마',
		lon: 128.26,
		lat: 35.73,
		side: 'gaya',
		from: 400,
		to: 562,
		sure: 'approx',
		note: 'The stoneware of Daegaya at Goryeong: tall-footed cups and jars in the great mounds (RECORD, dug). The kiln site itself is a reading.'
	},
	/* —— bronze, furs, horses: the signatures —— */
	{
		id: 'baekje_bronze',
		kind: 'bronze',
		en: 'Baekje copper',
		ko: '백제 구리',
		lon: 126.83,
		lat: 36.45,
		side: 'baekje',
		from: 300,
		to: 660,
		sure: 'story',
		note: 'The copper and tin behind Baekje’s gilt bronze, its great art (the incense burner, the seated Buddhas). No mine is named in the record; the sign stands in the Cheongyang hills west of Ungjin, copper country in later ages (INVENTION as a place).'
	},
	{
		id: 'danyang_copper',
		kind: 'bronze',
		en: 'Danyang–Mungyeong copper',
		ko: '단양·문경 구리',
		lon: 128.3,
		lat: 36.78,
		side: 'silla',
		from: 550,
		to: 935,
		sure: 'story',
		note: 'Copper and lead pockets in the Sobaek hills round Danyang and Mungyeong, the southern ground true tin-bronze casting drew on (a reading from the later mines; INVENTION as a place for this age). Silla held the upper Han from 551, and Danyang’s red-stone stele (Jeokseong, c. 550) marks its first hold on these hills.'
	},
	{
		id: 'goguryeo_horses',
		kind: 'horse',
		en: 'Goguryeo horse runs',
		ko: '고구려 말',
		lon: 124.6,
		lat: 42.2,
		side: 'goguryeo',
		from: 100,
		to: 668,
		sure: 'approx',
		note: 'The grass north of the Hun river, after 494 Buyeo’s old horse country too: mounts for the armoured cavalry of the tomb murals. Goguryeo also bred the small “under-the-fruit-tree” horses (果下馬) the Wei book names.'
	},
	{
		id: 'goguryeo_furs',
		kind: 'fur',
		en: 'Northern furs',
		ko: '북방 모피',
		lon: 127.2,
		lat: 43.2,
		side: 'goguryeo',
		from: 200,
		to: 668,
		sure: 'approx',
		note: 'Sable and fox from the northern forests, taken in trade and tribute from the Malgal; Goguryeo’s envoys carried furs to every court (RECORD for the trade; the place is a reading).'
	},
	/* —— stone —— */
	{
		id: 'hwangdeung_stone',
		kind: 'stone',
		en: 'Hwangdeung granite',
		ko: '황등석',
		lon: 126.98,
		lat: 36.0,
		side: 'baekje',
		from: 600,
		to: 660,
		sure: 'approx',
		note: 'The fine granite of the Iksan hills: Mireuksa’s stone pagoda (639, RECORD by its reliquary) is of this stone. Quarried to this day.'
	},
	{
		id: 'namsan_stone',
		kind: 'stone',
		en: 'Namsan granite',
		ko: '남산 화강암',
		lon: 129.23,
		lat: 35.76,
		side: 'silla',
		from: 500,
		to: 935,
		sure: 'approx',
		note: 'Gyeongju’s own mountain, a hill of granite carved into Buddhas; the stone of Silla’s pagodas and its fort walls came from these hills.'
	},
	{
		id: 'jian_stone',
		kind: 'stone',
		en: 'Gungnae stone',
		ko: '국내성 석재',
		lon: 126.3,
		lat: 41.2,
		side: 'goguryeo',
		from: 1,
		to: 668,
		sure: 'approx',
		note: 'The dressed granite of the stepped tombs (the General’s Tomb) and of Gungnae’s walls.'
	},
	/* —— Tamna —— */
	{
		id: 'tamna_citrus',
		kind: 'citrus',
		en: 'Tamna oranges',
		ko: '탐라 귤',
		lon: 126.5,
		lat: 33.245,
		side: 'tamna',
		from: 400,
		to: 1500,
		sure: 'story',
		note: 'Jeju’s mandarins, a royal tribute from the Goryeo age (Goryeosa, 1052). Read back into this age as Tamna’s own gift (INVENTION for the date).'
	}
];

export type Port = {
	id: string;
	en: string;
	ko: string;
	lon: number;
	lat: number;
	/** 1 a great harbour, 2 a busy one, 3 a landing */
	rank: 1 | 2 | 3;
	side: 'baekje' | 'silla' | 'gaya' | 'goguryeo' | 'tang' | 'yamato' | 'tamna' | 'south';
	from: number;
	to: number;
	sure: Sure;
	note: string;
	/** the chronicle's own place this harbour is (its page opens from the label) */
	placeId?: string;
};

export const PORTS: Port[] = [
	/* —— Baekje —— */
	{
		id: 'gudeurae',
		en: 'Gudeurae',
		ko: '구드래',
		lon: 126.9058,
		lat: 36.2842,
		rank: 1,
		side: 'baekje',
		from: 538,
		to: 660,
		sure: 'record',
		note: 'The quay below Busosan, where the Baekma carried Sabi’s ships to the sea: the capital’s own harbour, and the start of the road to Yamato.',
		placeId: 'gudeurae'
	},
	{
		id: 'gibeolpo',
		en: 'Gibeolpo',
		ko: '기벌포',
		lon: 126.705,
		lat: 36.035,
		rank: 2,
		side: 'baekje',
		from: 372,
		to: 663,
		sure: 'approx',
		note: 'The mouth of the Geum, the sea door of Sabi. The Tang fleet forced it in 660, and Silla fought the last battle of the war for it in 676.',
		placeId: 'gibeolpo'
	},
	{
		id: 'naju_port',
		en: 'Naju landing',
		ko: '나주 포구',
		lon: 126.62,
		lat: 34.83,
		rank: 3,
		side: 'baekje',
		from: 300,
		to: 660,
		sure: 'approx',
		note: 'The Yeongsan’s tidal quay below Naju, where the south-west’s rice went aboard. The lord of Sinchon-ri’s gilt-bronze shoes came by this road.'
	},
	{
		id: 'tamna_port',
		en: 'Tamna harbour',
		ko: '탐라 포구',
		lon: 126.53,
		lat: 33.52,
		rank: 3,
		side: 'tamna',
		from: 400,
		to: 900,
		sure: 'approx',
		note: 'The landing of the island kingdom, a stepping-stone for ships going from Baekje’s south coast to Kyushu and a harbour for Tamna’s tribute to Baekje (476).'
	},
	{
		id: 'daesa',
		en: 'Daesa',
		ko: '대사 (하동)',
		lon: 127.78,
		lat: 34.97,
		rank: 3,
		side: 'baekje',
		from: 512,
		to: 562,
		sure: 'approx',
		note: 'Daesa on the Seomjin mouth at Hadong, the sea gate of the west Gaya states. Baekje took it with Gimun in 513 (Nihon Shoki) and held it until Silla’s conquest of Gaya.'
	},
	/* —— Silla and Gaya —— */
	{
		id: 'danghang',
		en: 'Danghang',
		ko: '당항성',
		lon: 126.733,
		lat: 37.189,
		rank: 1,
		side: 'silla',
		from: 553,
		to: 900,
		sure: 'record',
		note: 'Silla’s harbour fortress on the west sea, its one door to Tang once it held the Han (553). Chunchu sailed from here in 648; Goguryeo and Baekje struck at it in 643.',
		placeId: 'danghang'
	},
	{
		id: 'deokmul',
		en: 'Deokjeok Island',
		ko: '덕물도',
		lon: 126.14,
		lat: 37.23,
		rank: 3,
		side: 'silla',
		from: 553,
		to: 900,
		sure: 'record',
		note: 'The island where the Tang fleet came in to the Silla prince in 660.',
		placeId: 'deokmul'
	},
	{
		id: 'geumgwan',
		en: 'Gimhae harbour',
		ko: '금관 포구',
		lon: 128.875,
		lat: 35.232,
		rank: 1,
		side: 'gaya',
		from: 42,
		to: 562,
		sure: 'record',
		note: 'The Golden Gaya harbour on the old Nakdong mouth, where the iron went to Wa and Lelang, and the ships of three seas came to buy it.',
		placeId: 'geumgwan'
	},
	{
		id: 'ulsan_harbor',
		en: 'Ulsan harbour',
		ko: '울산 포구',
		lon: 129.39,
		lat: 35.49,
		rank: 2,
		side: 'silla',
		from: 300,
		to: 900,
		sure: 'approx',
		note: 'Silla’s east-coast harbour, a day from Surabol, for Wa and the iron of Dalcheon.',
		placeId: 'eastern_harbor'
	},
	{
		id: 'ajinpo',
		en: 'Ajinpo',
		ko: '아진포',
		lon: 129.47,
		lat: 35.665,
		rank: 3,
		side: 'silla',
		from: 1,
		to: 900,
		sure: 'approx',
		note: 'The east-coast landing of the Talhae legend, south of Gampo.',
		placeId: 'ajinpo'
	},
	/* —— Goguryeo —— */
	{
		id: 'taedong_port',
		en: 'Taedong landing',
		ko: '대동강 포구',
		lon: 125.4,
		lat: 38.75,
		rank: 2,
		side: 'goguryeo',
		from: 427,
		to: 668,
		sure: 'approx',
		note: 'The river mouth below Pyongyang where Goguryeo’s sea road to Shandong begins.'
	},
	{
		id: 'bisa_port',
		en: 'Bisa',
		ko: '비사성',
		lon: 121.5,
		lat: 38.9,
		rank: 2,
		side: 'goguryeo',
		from: 400,
		to: 668,
		sure: 'record',
		note: 'Bisa Fortress, at the foot of the Liaodong peninsula, Goguryeo’s harbour on the Bohai. Tang’s fleet took it in 645.'
	},
	/* —— the Chinese coast —— */
	{
		id: 'dengzhou',
		en: 'Dengzhou',
		ko: '등주',
		lon: 120.75,
		lat: 37.81,
		rank: 1,
		side: 'tang',
		from: 400,
		to: 900,
		sure: 'record',
		note: 'Penglai, the harbour on the tip of Shandong where the sea road east began. Silla, Baekje and Goguryeo envoys all stepped ashore here for the long road to Chang’an.',
		placeId: 'dengzhou'
	},
	{
		id: 'laizhou',
		en: 'Laizhou',
		ko: '내주',
		lon: 119.94,
		lat: 37.18,
		rank: 3,
		side: 'tang',
		from: 400,
		to: 900,
		sure: 'record',
		note: 'Donglai, the second Shandong port. The fleets sailed from here in 612 and 645.',
		placeId: 'laizhou'
	},
	{
		id: 'chengshan',
		en: 'Chengshan',
		ko: '성산',
		lon: 122.69,
		lat: 37.39,
		rank: 2,
		side: 'tang',
		from: 400,
		to: 900,
		sure: 'record',
		note: 'The easternmost cape of Shandong, the shortest crossing to the peninsula. Su Dingfang’s fleet pushed off from it in 660.',
		placeId: 'chengshan'
	},
	{
		id: 'haizhou',
		en: 'Haizhou',
		ko: '해주 (연운)',
		lon: 119.3,
		lat: 34.75,
		rank: 3,
		side: 'south',
		from: 400,
		to: 900,
		sure: 'approx',
		note: 'The Lianyungang coast, the salt-and-fish landing where ships coasting from Shandong to the Yangtze put in. Baekje’s coast road ran past it; the port itself is a reading.'
	},
	{
		id: 'yangzhou',
		en: 'Yangzhou',
		ko: '양주',
		lon: 119.43,
		lat: 32.39,
		rank: 1,
		side: 'tang',
		from: 589,
		to: 900,
		sure: 'record',
		note: 'The Grand Canal’s great river-port, where the Yangtze meets the canal. Silla, Baekje and Wa merchants and monks traded and lodged here (the Sui and Tang records).'
	},
	{
		id: 'jiankang',
		en: 'Jiankang',
		ko: '건강 (건업)',
		lon: 118.78,
		lat: 32.06,
		rank: 1,
		side: 'south',
		from: 317,
		to: 589,
		sure: 'record',
		note: 'The capital of the Southern Courts (Eastern Jin, Song, Qi, Liang, Chen) on the Yangtze. Baekje’s envoys came here over the Yellow Sea for titles, books and craftsmen; King Seong asked Liang for scholars and sutras here in 541.'
	},
	{
		id: 'mingzhou',
		en: 'Mingzhou',
		ko: '명주',
		lon: 121.55,
		lat: 29.87,
		rank: 2,
		side: 'south',
		from: 500,
		to: 900,
		sure: 'approx',
		note: 'The Ningbo coast, the Southern coast’s sea gate to the east. Baekje celadon and the fine Yue ware of its tombs came this way (the Chinese ware is RECORD, dug at Hanseong and Gongju; the route is a reading).'
	},
	/* —— Japan —— */
	{
		id: 'tsukushi',
		en: 'Tsukushi (Hakata)',
		ko: '쓰쿠시',
		lon: 130.4,
		lat: 33.6,
		rank: 1,
		side: 'yamato',
		from: 200,
		to: 900,
		sure: 'record',
		note: 'Na no Tsu at Hakata, Yamato’s gate to the west. The relief fleets for Baekje loaded here in 661–663.',
		placeId: 'tsukushi'
	},
	{
		id: 'fukue',
		en: 'Goto Islands',
		ko: '고토 열도',
		lon: 128.85,
		lat: 32.7,
		rank: 3,
		side: 'yamato',
		from: 400,
		to: 900,
		sure: 'approx',
		note: 'The last islands before Kyushu on the southern road from Tamna. Later the Tang embassy ships (kentoshi) took this way.'
	},
	{
		id: 'naniwa',
		en: 'Naniwa',
		ko: '나니와',
		lon: 135.45,
		lat: 34.67,
		rank: 1,
		side: 'yamato',
		from: 300,
		to: 900,
		sure: 'record',
		note: 'Yamato’s own great port on Osaka Bay, the end of the Inland Sea road. Baekje’s envoys, monks and craftsmen landed here (Nihon Shoki): the Buddha image of 538 or 552, the temple builders of 588.'
	},
	{
		id: 'kanmon',
		en: 'Kanmon Strait',
		ko: '간몬 해협',
		lon: 130.93,
		lat: 33.95,
		rank: 3,
		side: 'yamato',
		from: 300,
		to: 900,
		sure: 'approx',
		note: 'The narrows between Kyushu and Honshu, where the road turns into the Inland Sea.'
	}
];

export const PORT_BY_PLACE = new Map(PORTS.filter((p) => p.placeId).map((p) => [p.placeId!, p]));

export const portAt = (p: Port): LonLat => [p.lon, p.lat];

/**
 * Crafting hubs (Heewon, 2026-12-09): where the raw goods flowed to be finished, the royal workshops.
 * Silla is the most centred of the three: one workshop quarter beside Surabol finishes almost everything.
 * Baekje has several; Goguryeo one, by Gungnae. The map draws each resource's flow to its holder's
 * nearest workshop.
 */
export type Craft = {
	id: string;
	en: string;
	ko: string;
	lon: number;
	lat: number;
	side: 'baekje' | 'silla' | 'goguryeo';
	from: number;
	to: number;
	sure: Sure;
	makes: { en: string; ko: string };
	note: string;
};

export const CRAFTS: Craft[] = [
	{
		id: 'wanggung_works',
		en: 'Wanggung-ri workshops',
		ko: '왕궁리 공방',
		lon: 127.056,
		lat: 35.973,
		side: 'baekje',
		from: 600,
		to: 660,
		sure: 'record',
		makes: { en: 'gold, glass and gilt bronze for the palace and Mireuksa', ko: '왕궁과 미륵사의 금, 유리, 금동' },
		note: 'King Mu’s palace at Iksan, where crucibles for gold and glass were dug inside the walls (RECORD, excavated).'
	}
];

/**
 * The great farmlands, tinted on the ground when Resources is on: each a few overlapping discs
 * (lon, lat, km), drawn as the fields stood in the 7th century, not as they stand today.
 *
 * What is real. Today's great plains (Honam, the Han and Gimpo, Pyeongtaek, Naepo, the Geum, the Yeongsan,
 * the Nakdong; in the north the Pyongyang and Jaeryeong plains, each some 500 km²) are RECORD as geography.
 * Much of the west coast's lowland then was still tidal flat and salt marsh: the outer Mangyeong–Dongjin
 * plain, the Gimpo and Pyeongtaek shores and the Yeonbaek coast were diked and reclaimed from the Goryeo age
 * to the 20th century. So the fields here keep to the inner, higher plain and the river basins.
 * The reservoirs that made those fields are RECORD: Byeokgolje at Gimje (330, Samguk Sagi; Baekje's
 * rice country), Cheongje at Yeongcheon (536, its stele), Uirimji at Jecheon and Susanje at Miryang
 * (Three Kingdoms age). Each disc's size is a reading.
 * Baekje holds the most and the best (Heewon, 2026-12-09).
 */
export type Farmland = { id: string; en: string; ko: string; side: string; from: number; to: number; discs: [number, number, number][]; note: string; great?: boolean };
export const FARMLANDS: Farmland[] = [
	/* —— Baekje: the south-west, the peninsula's granary —— */
	{ id: 'gimje', en: 'Gimje fields', ko: '김제 들', side: 'baekje', from: 330, to: 1500, great: true, discs: [[126.9, 35.8, 16], [127.0, 35.9, 14], [126.95, 35.72, 12], [127.08, 35.8, 12]], note: 'The inner Honam plain fed by Byeokgolje (330, RECORD), the peninsula’s oldest great reservoir. The outer plain toward the sea was still tidal flat.' },
	{ id: 'iksan_jeonju', en: 'Iksan and Jeonju', ko: '익산·전주 들', side: 'baekje', from: 300, to: 1500, great: true, discs: [[127.0, 36.0, 12], [127.12, 35.84, 10]], note: 'King Mu’s Iksan and the Jeonju basin.' },
	{ id: 'nonsan', en: 'Nonsan plain', ko: '논산평야', side: 'baekje', from: 300, to: 1500, great: true, discs: [[127.1, 36.2, 14], [127.0, 36.15, 12], [126.93, 36.27, 10]], note: 'The Geum’s lower valley round Sabi: the capital’s own fields.' },
	{ id: 'hanbat', en: 'Hanbat (Daejeon)', ko: '한밭(대전)', side: 'baekje', from: 300, to: 1500, great: true, discs: [[127.38, 36.35, 10], [127.43, 36.31, 7]], note: 'Daejeon, 大田: “the big field”, from the native name Hanbat (한밭), the broad basin field between the Gap and Yudeung streams. Baekje’s Usul county (雨述郡) on the road east to Silla. The name is RECORD (later books; Hanbat is the native word behind the hanja); that it was farmed in this age is a reading.' },
	{ id: 'naepo', en: 'Naepo fields', ko: '내포 들', side: 'baekje', from: 300, to: 1500, discs: [[126.82, 36.68, 12], [126.68, 36.6, 9]], note: 'Yesan and Hongseong, behind the bay.' },
	{ id: 'yeongsan', en: 'Naju plain', ko: '나주평야', side: 'baekje', from: 300, to: 1500, great: true, discs: [[126.72, 35.02, 13], [126.85, 35.12, 10]], note: 'Naju and the Yeongsan, the old Mahan heartland of the great jar burials.' },
	{ id: 'han_basin', en: 'Han river fields', ko: '한강 들', side: 'silla', from: 300, to: 1500, discs: [[127.1, 37.52, 9], [127.22, 37.45, 8]], note: 'Wiryeseong’s fields, Baekje’s first heart, Silla’s from 553. The Gimpo plain below it was still half marsh.' },
	{ id: 'cheongju', en: 'Miho fields', ko: '미호천 들', side: 'silla', from: 300, to: 1500, discs: [[127.45, 36.62, 10]], note: 'Cheongju on the Miho, Sangdang: fought over by all three.' },
	/* —— Silla and Gaya: basins, not plains —— */
	{ id: 'gyeongju_basin', en: 'Gyeongju basin', ko: '경주 분지', side: 'silla', from: 1, to: 1500, discs: [[129.22, 35.85, 7]], note: 'The capital’s own fields.' },
	{ id: 'yeongcheon', en: 'Yeongcheon fields', ko: '영천 들', side: 'silla', from: 536, to: 1500, discs: [[128.95, 35.97, 8]], note: 'Watered by Cheongje (536, RECORD by its stele).' },
	{ id: 'daegu_basin', en: 'Daegu basin', ko: '대구 분지', side: 'silla', from: 300, to: 1500, discs: [[128.6, 35.87, 10], [128.73, 35.83, 7]], note: 'Dalgubeol and Apryang.' },
	{ id: 'sangju', en: 'Sangju fields', ko: '상주 들', side: 'silla', from: 300, to: 1500, discs: [[128.16, 36.42, 9]], note: 'The upper Nakdong, with its old Gongeomji reservoir.' },
	{ id: 'miryang', en: 'Miryang fields', ko: '밀양 들', side: 'silla', from: 300, to: 1500, discs: [[128.75, 35.5, 7]], note: 'Watered by Susanje, a Three Kingdoms reservoir.' },
	{ id: 'gimhae_delta', en: 'Gimhae fields', ko: '김해 들', side: 'gaya', from: 1, to: 1500, discs: [[128.86, 35.25, 6]], note: 'The Nakdong mouth; the delta itself was still a bay.' },
	/* —— Goguryeo —— */
	{ id: 'taedong_plain', en: 'Pyongyang plain', ko: '평양평야', side: 'goguryeo', from: 300, to: 1500, great: true, discs: [[125.7, 39.02, 13], [125.55, 38.88, 11]], note: 'The capital’s plain on the Taedong, one of the north’s two great plains (some 500 km²).' },
	{ id: 'jaeryeong', en: 'Jaeryeong plain', ko: '재령평야', side: 'goguryeo', from: 300, to: 1500, great: true, discs: [[125.38, 38.42, 13], [125.25, 38.55, 9]], note: 'Hwanghae’s rice and millet, the other of the north’s great plains.' },
	{ id: 'anju', en: 'Anju plain', ko: '안주평야', side: 'goguryeo', from: 300, to: 1500, discs: [[125.75, 39.6, 9]], note: 'On the Salsu (Cheongcheon).' },
	{ id: 'liaodong_fields', en: 'Liaodong fields', ko: '요동 들', side: 'goguryeo', from: 404, to: 1500, great: true, discs: [[123.15, 41.3, 18], [122.85, 41.0, 14]], note: 'Round Yodong fortress, Goguryeo’s richest western ground.' }
];

