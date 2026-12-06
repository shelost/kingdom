import { HEAVY_POLE, HEAVY_SWORD, LIGHT_POLE, LIGHT_SWORD, type FighterSpec } from '../combat/fighter';
import type { Text } from '../core/types';

/**
 * Who can be played in the Duel, and what sets each apart. Strength follows the chronicle's own
 * ranking (`GENERAL_POWER` in `src/lib/wiki.ts`) only as a nudge of a few per cent: the ranking says
 * who the story holds greater, and the game still has to be winnable by anyone.
 */

export type Duelist = FighterSpec & {
	/** The hall of dress id the figure is taken from. */
	cast: string;
	nation: Text;
	/** One line on what is theirs alone. */
	trait: Text;
	/** The motif played when they are chosen (`src/lib/leitmotifs.ts`). */
	motif: string;
	/** The chronicle's rank, 0..99. */
	rank: number;
};

/** 98 gives about +3%, 78 about -5%. */
const nudge = (rank: number) => 1 + (rank - 90) * 0.004;

const sword = (o: { third?: number; quick?: number } = {}) =>
	LIGHT_SWORD.map((m, i) => ({
		...m,
		dmg: i === 2 && o.third ? o.third : m.dmg,
		...(o.quick ? { speed: o.quick, start: m.start / o.quick, end: m.end / o.quick, recover: m.recover / o.quick, cancel: m.cancel !== undefined ? m.cancel / o.quick : undefined } : {})
	}));

export const DUELISTS: Duelist[] = [
	{
		id: 'yushin',
		cast: 'yushin',
		name: { en: 'Kim Yushin', ko: '김유신' },
		nation: { en: 'Silla', ko: '신라' },
		trait: { en: 'The Treasure Sword: the thrust that ends his string bites deepest.', ko: '보검: 연타를 맺는 찌르기가 가장 깊습니다.' },
		motif: 'yushin',
		rank: 98,
		health: 104,
		power: nudge(98),
		speed: 1,
		guard: 100,
		light: sword({ third: 16 }),
		heavy: HEAVY_SWORD,
		tint: '#8fbcff'
	},
	{
		id: 'gyebek',
		cast: 'gyebek',
		name: { en: 'Gyebek', ko: '계백' },
		nation: { en: 'Baekje', ko: '백제' },
		trait: { en: 'No way back: under a third of his strength, every blow grows by a third.', ko: '배수진: 체력이 삼분의 일 아래로 떨어지면 일격마다 삼분의 일씩 강해집니다.' },
		motif: 'gyebek',
		rank: 98,
		health: 108,
		power: nudge(98),
		speed: 0.96,
		guard: 104,
		light: sword(),
		heavy: HEAVY_SWORD,
		lastStand: 0.34,
		tint: '#ff8a7a'
	},
	{
		id: 'gesomun',
		cast: 'gesomun',
		name: { en: 'Yeon Gesomun', ko: '연개소문' },
		nation: { en: 'Goguryeo', ko: '고구려' },
		trait: { en: 'Five blades: his strings of cuts come faster than anyone’s.', ko: '오도: 연타가 누구보다 빠릅니다.' },
		motif: 'gesomun',
		rank: 97,
		health: 100,
		power: nudge(97),
		speed: 1,
		guard: 96,
		light: sword({ quick: 1.2 }),
		heavy: HEAVY_SWORD,
		tint: '#ff5a4d'
	},
	{
		id: 'taizong',
		cast: 'taizong',
		name: { en: 'Li Shimin', ko: '이세민' },
		nation: { en: 'Tang', ko: '당' },
		trait: { en: 'An emperor’s composure: his guard comes back faster.', ko: '황제의 침착: 방어가 더 빨리 돌아옵니다.' },
		motif: 'taizong',
		rank: 99,
		health: 102,
		power: nudge(99),
		speed: 0.98,
		guard: 110,
		light: sword(),
		heavy: HEAVY_SWORD,
		steady: 0.7,
		tint: '#f0c95a'
	},
	{
		id: 'xuerengui',
		cast: 'xue-rengui',
		name: { en: 'Xue Rengui', ko: '설인귀' },
		nation: { en: 'Tang', ko: '당' },
		trait: { en: 'The crescent halberd: the longest reach in the yard, and the slowest hands.', ko: '방천극: 가장 긴 간격, 가장 느린 손.' },
		motif: 'xuerengui',
		rank: 95,
		health: 100,
		power: nudge(95),
		speed: 0.94,
		guard: 100,
		light: LIGHT_POLE,
		heavy: HEAVY_POLE,
		stance: 'level',
		tint: '#e8eef5'
	},
	{
		id: 'gwanchang',
		cast: 'gwanchang',
		name: { en: 'Gwanchang', ko: '관창' },
		nation: { en: 'Silla', ko: '신라' },
		trait: { en: 'Sent back alive: once, a killing blow does not keep him down.', ko: '살아 돌아온 화랑: 한 번은 쓰러져도 다시 일어납니다.' },
		motif: 'hwarang',
		rank: 78,
		health: 88,
		power: nudge(78),
		speed: 1.12,
		guard: 84,
		light: sword({ quick: 1.08 }),
		heavy: HEAVY_SWORD,
		second: 0.3,
		tint: '#ff9ab0'
	}
];

export const duelist = (id: string) => DUELISTS.find((d) => d.id === id);
