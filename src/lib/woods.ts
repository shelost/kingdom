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
		lon: 129.2192,
		lat: 35.834,
		r: 0.02,
		count: 22,
		kind: 'broad',
		m: 40,
		sure: 'record',
		note: 'The Rooster Forest beside Banwolseong, where the golden box of Kim Alji was found under a white rooster (Samguk Sagi, Samguk Yusa). Silla’s sacred wood; for a while the kingdom’s own name.'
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
		ko: '수해 (백두)',
		lon: 128.0,
		lat: 41.85,
		r: 0.35,
		count: 70,
		kind: 'pine',
		m: 1500,
		sure: 'record',
		note: 'The great larch, spruce and birch forest round Mt. Taebek (Paektu), the largest old forest of the north; its name is the modern one.'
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
	}
];
