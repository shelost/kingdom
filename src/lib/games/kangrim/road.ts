/**
 * Kangrim's road as the game plays it: three parts, and in each a run of stops. A stop is one of four
 * kinds: a `level` (platforms), a `ride` (a gallop on horseback), a `fight` (a duel), or a `dive`
 * (the Infinite Pond, a brief crossing with nothing to do, that stands between the parts).
 *
 * The names are the road's own (`KANGRIM_ROAD` in `src/lib/kangrimRoad.ts`); the nations are who held
 * each land between 250 and 200 BC, and after the living lands the realms of the shamans' songs.
 */

export type Kind = 'level' | 'ride' | 'fight' | 'dive';

export type Part = { n: 1 | 2 | 3; en: string; ko: string };

export type Chapter = { id: string; part: 1 | 2 | 3; kind: Kind; en: string; ko: string; nation: { en: string; ko: string }; icon: string };

export const PARTS: Part[] = [
	{ n: 1, en: 'Part I · The Human Lands', ko: '제1부 · 사람의 땅' },
	{ n: 2, en: 'Part II · The Edge', ko: '제2부 · 경계' },
	{ n: 3, en: 'Part III · The Death Realm', ko: '제3부 · 저승' }
];

const c = (id: string, part: 1 | 2 | 3, kind: Kind, en: string, ko: string, nen: string, nko: string, icon: string): Chapter => ({ id, part, kind, en, ko, nation: { en: nen, ko: nko }, icon });

export const CHAPTERS: Chapter[] = [
	c('samhan', 1, 'level', 'The Three Hans', '삼한', 'Jin state', '진국', 'cottage'),
	c('huaxia', 1, 'level', 'Huaxia', '화하', 'Yan, falling to Qin', '진에 무너지는 연나라', 'fort'),
	c('bukjeok', 1, 'ride', 'Bukjeok', '북적', 'The Xiongnu of Modu Chanyu', '묵돌 선우의 흉노', 'grass'),
	c('tobun', 1, 'level', 'Land of Air', '토번', 'Qiang highlanders', '강족', 'terrain'),
	c('chunchuk', 1, 'level', 'Land of Earth', '천축', 'Maurya Empire under Ashoka', '아소카의 마우리아 제국', 'temple_buddhist'),
	c('pasa', 1, 'level', 'Land of Fire', '파사', 'Persis under the Seleucids', '셀레우코스 왕조의 페르시스', 'local_fire_department'),
	c('bulim', 1, 'level', 'Land of Water', '불림', 'Antigonid Macedon', '안티고노스 왕조 마케도니아', 'sailing'),
	c('pond1', 2, 'dive', 'Infinite Pond', '헹기못', 'Into the Edge', '경계로', 'pool'),
	c('passes', 2, 'level', 'Twelve Passes', '열두고개', 'The Edge', '경계', 'ac_unit'),
	c('rivers', 2, 'level', 'Three Rivers', '삼색천', 'The Edge', '경계', 'water'),
	c('threefold', 2, 'level', 'The Threefold Path', '세갈래길', 'The Edge', '경계', 'alt_route'),
	c('mujang', 2, 'fight', 'Mujangsung', '무장승', 'Western Heaven', '서천', 'swords'),
	c('flowers', 2, 'level', 'The Flower Field', '서천꽃밭', 'Western Heaven', '서천', 'local_florist'),
	c('pond', 3, 'dive', 'Infinite Pond', '헹기못', 'Into the Death Realm', '저승으로', 'pool'),
	c('seventy', 3, 'level', 'Seventy-Eight Paths', '일흔여덟 갈래', 'Land of the Dead', '저승', 'route'),
	c('tree', 3, 'level', 'Weighing Tree', '의령수', 'Land of the Dead', '저승', 'park'),
	c('gate', 3, 'level', 'Yunchu Gate', '연추문', "Yumla's court", '염라국', 'door_front')
];
