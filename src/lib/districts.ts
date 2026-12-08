/**
 * Faint inner divisions of the three kingdoms in the story's years: Goguryeo's five bu, the home
 * seats of Baekje's great clans and the king's own provinces in the south, and Silla's ju.
 *
 * Each division is a seed; a kingdom's map cells go to the nearest seed of that kingdom, and the
 * cell takes a slightly lighter or darker shade of the kingdom's colour. No drawn borders: the
 * divisions are meant to read as a texture inside the nation, not as frontiers.
 *
 * Sources: Baekje clan seats after the Namu Wiki article 대성팔족 (the 673 계유명 stele at Yeongi for
 * the Jin, Mokji-guk at Jiksan for the Mok, Sabi for the Sa, Daedu/Tangjeong for the Yeon, Ungjin
 * for the Baek). Silla's ju after the Samguk Sagi (Sangju, Aryang-ju 642, Hansan-ju, Usu-ju 637,
 * Haseo-ju 639). Goguryeo's five bu are record as lineages and as parts of the capital; spreading
 * them over the country as regions is the chronicle's shorthand, and each seed is approximate.
 */
import { project, shadeColor, STORY_SPAN, type BorderSite, type PolityId } from '$lib/borders';

export type DistrictSure = 'record' | 'approx' | 'invention';

export interface District {
	id: string;
	polity: Extract<PolityId, 'goguryeo' | 'baekje' | 'silla'>;
	ko: string;
	en: string;
	hanja: string;
	lon: number;
	lat: number;
	/** last year the division stands (the kingdom's fall, or the end of the story) */
	until: number;
	sure: DistrictSure;
	note: string;
	/** a clan whose seat this is, for the wiki link */
	clan?: string;
}

export const DISTRICTS: District[] = [
	// Goguryeo: the five bu (五部), each named for the old lineage that held it
	{ id: 'gg-nae', polity: 'goguryeo', ko: '내부 · 계루부', en: 'Inner Bu · Gyeru', hanja: '內部 桂婁部', lon: 125.75, lat: 39.02, until: 668, sure: 'approx', note: 'The royal lineage’s own bu, round the capital at Pyongyang.' },
	{ id: 'gg-seo', polity: 'goguryeo', ko: '서부 · 소노부', en: 'Western Bu · Sono', hanja: '西部 消奴部', lon: 123.4, lat: 41.2, until: 668, sure: 'approx', note: 'The old royal line before the Gyeru; placed on the Liao frontier, where the great fortresses stand.' },
	{ id: 'gg-buk', polity: 'goguryeo', ko: '북부 · 절노부', en: 'Northern Bu · Jeolno', hanja: '北部 絶奴部', lon: 125.6, lat: 43.6, until: 668, sure: 'approx', note: 'The queens’ lineage; placed toward the Buyeo fortress and the Songhua.' },
	{ id: 'gg-dong', polity: 'goguryeo', ko: '동부 · 순노부', en: 'Eastern Bu · Sunno', hanja: '東部 順奴部', lon: 127.6, lat: 40.2, until: 668, sure: 'approx', note: 'The Old Book of Tang makes Yeon Gesomun’s house a great man of the Eastern Bu; placed toward the east coast and Hamhung.' },
	{ id: 'gg-nam', polity: 'goguryeo', ko: '남부 · 관노부', en: 'Southern Bu · Gwanno', hanja: '南部 灌奴部', lon: 125.9, lat: 38.2, until: 668, sure: 'approx', note: 'Placed on the southern march toward Silla: Haeju, Jaeryeong and the Imjin.' },

	// Baekje: the great clans’ home seats, and the king’s governors over the south
	{ id: 'bj-sa', polity: 'baekje', ko: '사씨 · 사비', en: 'House Satek · Sabi', hanja: '沙氏', lon: 126.9, lat: 36.27, until: 660, sure: 'record', note: 'The Sa held the ground round the capital itself after the move to Sabi in 538.', clan: 'clan-satek' },
	{ id: 'bj-baek', polity: 'baekje', ko: '백씨 · 웅진', en: 'House Baek · Ungjin', hanja: '苩氏', lon: 127.12, lat: 36.46, until: 660, sure: 'record', note: 'The Baek seat was Ungjin (Gongju), the old capital; the Suchon-ri tombs are theirs or their peers’.', clan: 'clan-baek' },
	{ id: 'bj-jin', polity: 'baekje', ko: '진씨 · 연기', en: 'House Jinmo · Yeongi', hanja: '眞氏', lon: 127.29, lat: 36.6, until: 660, sure: 'record', note: 'The 673 stele of Yeongi (계유명 불비상) carries the Jin name; their seat is placed here (Sejong today).', clan: 'clan-jinmo' },
	{ id: 'bj-mok', polity: 'baekje', ko: '목씨 · 직산', en: 'House Mokli · Jiksan', hanja: '木氏', lon: 127.16, lat: 36.88, until: 660, sure: 'approx', note: 'Of old Mokji-guk, the Mahan headship; placed at Jiksan (Cheonan).', clan: 'clan-mokli' },
	{ id: 'bj-yeon', polity: 'baekje', ko: '연씨 · 대두', en: 'House Yunbi · Daedu', hanja: '燕氏', lon: 127.0, lat: 36.78, until: 660, sure: 'approx', note: 'Placed at Daedu fortress (Tangjeong, Asan), where the Yeon once commanded.', clan: 'clan-yunbi' },
	{ id: 'bj-ahn', polity: 'baekje', ko: '안씨 · 한밭', en: 'House Ahn · Hanbat', hanja: '安氏', lon: 127.43, lat: 36.35, until: 660, sure: 'invention', note: 'The chronicle’s Ahn seat at Usul, the big field of Hanbat (Daejeon). Invention.', clan: 'clan-ahn' },
	{ id: 'bj-jung', polity: 'baekje', ko: '중방 · 고사성', en: 'Middle Province · Gosa', hanja: '中方 古沙城', lon: 126.85, lat: 35.62, until: 660, sure: 'record', note: 'One of the five provinces (方) under a royal governor (방령), at Gosa fortress (Gobu, Jeongeup). The south was the king’s, not the clans’.' },
	{ id: 'bj-nam', polity: 'baekje', ko: '남방 · 구지하성', en: 'Southern Province · Gujiha', hanja: '南方 久知下城', lon: 126.95, lat: 35.05, until: 660, sure: 'approx', note: 'The southern province (方); the seat of Gujiha fortress is disputed, placed toward Naju and the Yeongsan.' },

	// Silla: the provinces (州) under their military governors (군주)
	{ id: 'sl-wang', polity: 'silla', ko: '왕경', en: 'The Royal City', hanja: '王京', lon: 129.21, lat: 35.84, until: 676, sure: 'record', note: 'Surabol and its six districts, the true-bone houses’ home.' },
	{ id: 'sl-sang', polity: 'silla', ko: '상주', en: 'Sang-ju', hanja: '上州', lon: 128.16, lat: 36.41, until: 676, sure: 'record', note: 'The upper province, on the road to the Sobaek passes.' },
	{ id: 'sl-ha', polity: 'silla', ko: '압량주', en: 'Aryang-ju', hanja: '押梁州', lon: 128.74, lat: 35.83, until: 676, sure: 'record', note: 'The lower province moved to Aryang (Gyeongsan) in 642, with Kim Yushin as its governor.' },
	{ id: 'sl-han', polity: 'silla', ko: '한산주', en: 'Hansan-ju', hanja: '漢山州', lon: 127.21, lat: 37.54, until: 676, sure: 'record', note: 'The Han basin, taken in 553: Silla’s window on the Yellow Sea and the road to Tang.' },
	{ id: 'sl-usu', polity: 'silla', ko: '우수주', en: 'Usu-ju', hanja: '牛首州', lon: 127.73, lat: 37.88, until: 676, sure: 'record', note: 'Set up at Chuncheon in 637.' },
	{ id: 'sl-haseo', polity: 'silla', ko: '하서주', en: 'Haseo-ju', hanja: '河西州', lon: 128.9, lat: 37.75, until: 676, sure: 'record', note: 'The east coast at Gangneung, set up in 639.' }
];

const SHADES = [0, 0.07, -0.07, 0.12, -0.12, 0.04, -0.04, 0.09];

const seeds = DISTRICTS.map((d) => {
	const [x, y] = project(d.lon, d.lat);
	return { d, x, y };
});

/** The divisions standing in `year`, only in the story's years. */
export function districtsAt(year: number): (District & { x: number; y: number })[] {
	if (year < STORY_SPAN.from - 10 || year > STORY_SPAN.to) return [];
	return seeds.filter(({ d }) => year <= d.until).map(({ d, x, y }) => ({ ...d, x, y }));
}

const memo = new Map<string, number>();

/** Index into DISTRICTS of the division a map cell falls in for its holder, or -1. */
export function districtOf(site: BorderSite, polity: PolityId | null | undefined, year: number): number {
	if (!polity || (polity !== 'goguryeo' && polity !== 'baekje' && polity !== 'silla')) return -1;
	if (year < STORY_SPAN.from - 10 || year > STORY_SPAN.to) return -1;
	const key = `${site.id}|${polity}`;
	const hit = memo.get(key);
	if (hit !== undefined) return year <= DISTRICTS[hit]?.until ? hit : -1;
	let best = -1;
	let bd = Infinity;
	seeds.forEach(({ d, x, y }, i) => {
		if (d.polity !== polity) return;
		const dd = (x - site.x) ** 2 + (y - site.y) ** 2;
		if (dd < bd) {
			bd = dd;
			best = i;
		}
	});
	memo.set(key, best);
	return best >= 0 && year <= DISTRICTS[best].until ? best : -1;
}

/** A kingdom's colour, nudged lighter or darker for the division the cell falls in. */
export function districtShade(site: BorderSite, polity: PolityId | null | undefined, year: number, color: string): string {
	const i = districtOf(site, polity, year);
	if (i < 0 || !color.startsWith('#') || color.length !== 7) return color;
	const within = DISTRICTS.slice(0, i).filter((d) => d.polity === DISTRICTS[i].polity).length;
	return shadeColor(color, SHADES[within % SHADES.length] * 0.6);
}
