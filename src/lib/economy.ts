/**
 * What the map's Economic layer adds to the sea roads: the resource hubs (where iron, gold, timber, grain,
 * horses, hemp and clay came from) and the ports, with the major harbours ranked.
 *
 * Each entry says how sure it is, as in `mapFeatures.ts`: `record` (a source or a dug site names it),
 * `approx` (the place is the leading reading) or `story` (a sign set where the ground and the sources
 * agree, not a surveyed point). The hubs are SIGNS: one pin for a district that made or grew the thing,
 * drawn far larger than any real works.
 */
import type { LonLat, Sure } from '$lib/mapFeatures';

export type ResourceKind = 'iron' | 'gold' | 'timber' | 'grain' | 'horse' | 'hemp' | 'clay';

/** Each resource's name, caption and colour (a hex tile under its 3D icon, and its label's mark). */
export const RESOURCE: Record<ResourceKind, { en: string; ko: string; color: string; goods: { en: string; ko: string } }> = {
	iron: { en: 'Iron', ko: '철', color: '#7d8791', goods: { en: 'iron ingots (cheoljeong), blades, mail', ko: '철정, 칼, 갑옷' } },
	gold: { en: 'Gold', ko: '금', color: '#e2b53a', goods: { en: 'gold crowns and fittings', ko: '금관과 장신구' } },
	timber: { en: 'Timber', ko: '목재', color: '#7a5a38', goods: { en: 'beams, ship hulls, charcoal', ko: '들보, 배, 숯' } },
	grain: { en: 'Grain', ko: '곡식', color: '#d9b648', goods: { en: 'rice, millet, barley', ko: '쌀, 조, 보리' } },
	horse: { en: 'Horses', ko: '말', color: '#9a6b4a', goods: { en: 'horses, red jade, sable', ko: '말, 붉은 옥, 담비' } },
	hemp: { en: 'Hemp', ko: '삼', color: '#8aa85a', goods: { en: 'hemp cloth (sambe), silk', ko: '삼베, 비단' } },
	clay: { en: 'Clay', ko: '도자', color: '#b8683c', goods: { en: 'stoneware, roof tiles, bricks', ko: '토기, 기와, 벽돌' } }
};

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
		lon: 128.875,
		lat: 35.19,
		side: 'gaya',
		from: 42,
		to: 562,
		sure: 'record',
		note: 'East Asia’s great iron market: “the country makes iron; Han, Ye and Wa all come to take it, and iron is used as money” (Records of the Three Kingdoms, Wei book). Iron ingots (cheoljeong) lie in the Gaya graves by the hundred.'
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
		id: 'gyeongju_gold',
		kind: 'gold',
		en: 'Gyeongju goldsmiths',
		ko: '경주 금공방',
		lon: 129.13,
		lat: 35.9,
		side: 'silla',
		from: 400,
		to: 900,
		sure: 'record',
		note: 'The gold crowns, belts and ear-rings of the Hwangnam and Cheonma tombs (RECORD, dug). Where the gold came from is not known: panned in the rivers, bought, or sent as tribute. The sign stands a little north-west of the city so Gyerim’s wood shows beside it.'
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
	/* —— grain —— */
	{
		id: 'honam_grain',
		kind: 'grain',
		en: 'Gimje fields',
		ko: '김제 평야',
		lon: 126.88,
		lat: 35.8,
		side: 'baekje',
		from: 300,
		to: 900,
		sure: 'record',
		note: 'The great south-western plain, the peninsula’s breadbasket. The Samguk Sagi has Byeokgolje, a reservoir at Gimje, built in 330 (told in Silla’s annals though Gimje was Baekje’s; the dating and the owner are old arguments).'
	},
	{
		id: 'naju_grain',
		kind: 'grain',
		en: 'Naju plain',
		ko: '나주 평야',
		lon: 126.72,
		lat: 34.95,
		side: 'baekje',
		from: 300,
		to: 900,
		sure: 'approx',
		note: 'The Yeongsan’s rice lands, south of Gimje. Rich graves of the 5th and 6th centuries (Sinchon-ri) mark a lord whose wealth sat on its harvests.'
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
		lon: 126.55,
		lat: 33.4,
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
