/**
 * The woods the map draws as trees: only the ones that matter to the story or the land, each named.
 * The rest of the peninsula's forest stays paint (Natural's cover). Heewon's call, 2026-12-09: trees
 * where a wood is significant, not over every hill.
 *
 * `r` is the wood's reach in degrees (about 0.01° ≈ 1 km), `count` how many trees stand for it,
 * `m` its ground height in metres (for the season's snow).
 */
import type { Sure } from '$lib/mapFeatures';

export type Wood = {
	id: string;
	en: string;
	ko: string;
	lon: number;
	lat: number;
	r: number;
	count: number;
	/** broadleaf, conifer, or both */
	kind: 'broad' | 'pine' | 'mixed';
	m: number;
	sure: Sure;
	note: string;
};

export const WOODS: Wood[] = [
	{
		id: 'gyerim',
		en: 'Gyerim',
		ko: '계림',
		lon: 129.206,
		lat: 35.858,
		r: 0.026,
		count: 30,
		kind: 'broad',
		m: 40,
		sure: 'record',
		note: 'The Rooster Forest beside Banwolseong, where the golden box of Kim Alji was found under a white rooster (Samguk Sagi, Samguk Yusa). Silla’s sacred wood; for a while the kingdom’s own name. Drawn a little north of the city’s model, so the trees do not stand in its walls (the exact grove is not known).'
	},
	{
		id: 'sinyurim',
		en: 'Sinyurim',
		ko: '신유림',
		lon: 129.24,
		lat: 35.82,
		r: 0.018,
		count: 16,
		kind: 'mixed',
		m: 80,
		sure: 'record',
		note: 'The Grove of the Gods on Nangsan, one of the seven holy precincts of the old Silla faith (Samguk Yusa), later the ground of Sacheonwangsa.'
	},
	{
		id: 'sea_of_trees',
		en: 'Sea of Trees',
		ko: '수해 (태백)',
		lon: 128.0,
		lat: 41.85,
		r: 0.35,
		count: 70,
		kind: 'pine',
		m: 1500,
		sure: 'record',
		note: 'The great larch, spruce and birch forest round Mt. Taebek, the largest old forest of the north.'
	},
	{
		id: 'gaema_larch',
		en: 'Gaema larch woods',
		ko: '개마 잎갈나무숲',
		lon: 127.4,
		lat: 40.75,
		r: 0.4,
		count: 60,
		kind: 'pine',
		m: 1300,
		sure: 'approx',
		note: 'The high plateau’s larch and spruce, cold country where Goguryeo hunted and the Malgal ranged. Its extent in the 7th century is a reading.'
	},
	{
		id: 'amnok_forest',
		en: 'Amnok forests',
		ko: '압록 숲',
		lon: 126.2,
		lat: 41.25,
		r: 0.3,
		count: 45,
		kind: 'mixed',
		m: 700,
		sure: 'approx',
		note: 'The oak and pine of the Amnok’s upper valley, round Goguryeo’s old heartland at Ji’an: timber for mountain forts and river boats.'
	},
	{
		id: 'jiri_forest',
		en: 'Jirisan woods',
		ko: '지리산 숲',
		lon: 127.68,
		lat: 35.32,
		r: 0.18,
		count: 40,
		kind: 'mixed',
		m: 900,
		sure: 'approx',
		note: 'The deep broadleaf and fir forest of Mt. Jiri, between Baekje, Silla and the Gaya states: a refuge and a border no army held for long.'
	},
	{
		id: 'taebaek_pines',
		en: 'Taebaek pines',
		ko: '태백 소나무숲',
		lon: 128.95,
		lat: 37.05,
		r: 0.22,
		count: 40,
		kind: 'pine',
		m: 700,
		sure: 'approx',
		note: 'The red pine of the Great Spine’s east slope (the later royal pines of Uljin and Bonghwa).'
	},
	{
		id: 'halla_forest',
		en: 'Halla woods',
		ko: '한라산 숲',
		lon: 126.53,
		lat: 33.37,
		r: 0.12,
		count: 26,
		kind: 'mixed',
		m: 900,
		sure: 'approx',
		note: 'The broadleaf and fir belt on Mt. Halla’s slopes, above Tamna’s grass and ash fields.'
	},
	{
		id: 'busosan',
		en: 'Busosan woods',
		ko: '부소산 숲',
		lon: 126.913,
		lat: 36.288,
		r: 0.012,
		count: 12,
		kind: 'pine',
		m: 60,
		sure: 'approx',
		note: 'The pine on Sabi’s own hill, over the palace and the Virtuous Flowers cliff.'
	},
	{
		id: 'odaesan_forest',
		en: 'Odaesan woods',
		ko: '오대산 숲',
		lon: 128.58,
		lat: 37.79,
		r: 0.14,
		count: 34,
		kind: 'mixed',
		m: 900,
		sure: 'approx',
		note: 'The fir, pine and broadleaf of Odaesan, where the monk Jajang built his temple and its five terraces after his return from Tang in 643 (Samguk Yusa). The forest’s extent then is a reading.'
	},
	{
		id: 'seorak_forest',
		en: 'Seorak woods',
		ko: '설악 숲',
		lon: 128.47,
		lat: 38.12,
		r: 0.13,
		count: 32,
		kind: 'mixed',
		m: 900,
		sure: 'approx',
		note: 'The oak and pine of the Seorak range, the steep granite country of the east coast. Its 7th-century cover is a reading.'
	},
	{
		id: 'geumgang_forest',
		en: 'Geumgangsan woods',
		ko: '금강산 숲',
		lon: 128.1,
		lat: 38.65,
		r: 0.15,
		count: 32,
		kind: 'mixed',
		m: 800,
		sure: 'approx',
		note: 'The Diamond Mountains’ pine, maple and oak, among the most famed woods of the peninsula. In the age of the three kingdoms it lay in Goguryeo’s and Silla’s march.'
	},
	{
		id: 'sobaek_forest',
		en: 'Sobaek woods',
		ko: '소백 숲',
		lon: 128.48,
		lat: 36.95,
		r: 0.16,
		count: 36,
		kind: 'pine',
		m: 800,
		sure: 'approx',
		note: 'The pine and oak of the Sobaek range, the barrier between Silla’s valleys and the Han, with its passes at Jungnyeong and Joryeong.'
	},
	{
		id: 'chiak_forest',
		en: 'Chiaksan woods',
		ko: '치악 숲',
		lon: 128.05,
		lat: 37.37,
		r: 0.1,
		count: 24,
		kind: 'mixed',
		m: 800,
		sure: 'approx',
		note: 'The Chiaksan woods, high over Wonju on the road between the Han basin and the east coast.'
	},
	{
		id: 'gyeryong_forest',
		en: 'Gyeryongsan woods',
		ko: '계룡산 숲',
		lon: 127.2,
		lat: 36.34,
		r: 0.07,
		count: 24,
		kind: 'mixed',
		m: 500,
		sure: 'approx',
		note: 'The oak and pine of Gyeryongsan, Baekje’s Western Peak in its rites, beside the road from Ungjin to Sabi.'
	},
	{
		id: 'naejang_forest',
		en: 'Naejangsan woods',
		ko: '내장산 숲',
		lon: 126.92,
		lat: 35.48,
		r: 0.06,
		count: 20,
		kind: 'broad',
		m: 500,
		sure: 'approx',
		note: 'The broadleaf forest of Naejangsan in the Honam’s south-west, on the hills behind Baekje’s fields.'
	},
	{
		id: 'deogyu_forest',
		en: 'Deogyusan woods',
		ko: '덕유산 숲',
		lon: 127.75,
		lat: 35.87,
		r: 0.1,
		count: 28,
		kind: 'pine',
		m: 900,
		sure: 'approx',
		note: 'The pine and fir of Deogyusan, the high ground between Baekje’s Jeonju plain and the Gaya valleys.'
	},
	{
		id: 'songni_forest',
		en: 'Songnisan woods',
		ko: '속리산 숲',
		lon: 127.87,
		lat: 36.54,
		r: 0.07,
		count: 22,
		kind: 'mixed',
		m: 700,
		sure: 'approx',
		note: 'The Songnisan woods, on the Sobaek’s western flank, where the road from Silla runs into Baekje.'
	},
	{
		id: 'myohyang_forest',
		en: 'Myohyangsan woods',
		ko: '묘향산 숲',
		lon: 126.35,
		lat: 39.97,
		r: 0.14,
		count: 32,
		kind: 'mixed',
		m: 900,
		sure: 'approx',
		note: 'The fir and broadleaf of Myohyangsan in Goguryeo’s north-west, behind the Cheongcheon river forts.'
	},
	{
		id: 'damyang_bamboo',
		en: 'Honam bamboo',
		ko: '호남 대숲',
		lon: 126.98,
		lat: 35.33,
		r: 0.05,
		count: 16,
		kind: 'broad',
		m: 90,
		sure: 'approx',
		note: 'Bamboo (juk) on the warm south-western slopes, for arrows, baskets and the roofs of Baekje’s southern villages. The grove at Damyang is of much later fame; the plant is older.'
	}
];
