/**
 * The pantheon org chart as data, for both the 3D scene and its flat SVG.
 * Hannim at the top; under him his own office, Hanul, and the three realms,
 * each led by its 1급 head. Below them the staff by reporting line, each
 * tagged with their grade (`$lib/godRanks`). The departments match the cosmos
 * map; the long tail of place gods and founders is folded into one node each.
 */
import { GOD_DEPARTMENTS, GRADE_TITLES, godCardOf, type GodDepartment } from '$lib/godRanks';
import { PROFILES } from '$lib/people';

export type PantheonFocus = 'heaven' | 'underworld' | 'living' | 'flower' | 'tamla';

export type PantheonNode = {
	id: string;
	parent?: string | null;
	ko: string;
	en: string;
	/** Grade tag, e.g. 2급; empty for Hannim and department nodes. */
	grade: string;
	tone: GodDepartment | 'creator';
	retired?: boolean;
};

export function normalizePantheonRealm(raw: string | undefined): PantheonFocus | null {
	if (!raw) return null;
	const key = raw.toLowerCase();
	if (key === 'heaven' || key === 'hwanin' || key === 'hanul') return 'heaven';
	if (key === 'underworld' || key === 'dead' || key === 'daebyeol' || key === 'jeosung') return 'underworld';
	if (key === 'living' || key === 'sobyeol' || key === 'isung') return 'living';
	if (key === 'flower' || key === 'west' || key === 'field' || key === 'sara' || key === 'seochun') return 'flower';
	if (key === 'tamla' || key === 'halla' || key === 'sulmun') return 'tamla';
	return null;
}

const NAMES: Record<string, { ko: string; en: string }> = {
	hwanin: { ko: '한님', en: 'Creator' },
	heavenearthking: { ko: '천지왕', en: 'Heaven–Earth King' },
	hwanung: { ko: '환웅', en: 'Hwanung' },
	mundoryeong: { ko: '문도령', en: 'Mun Doryung' },
	sara: { ko: '할락궁이', en: 'Hallakgungi' },
	saradoryeong: { ko: '사라', en: 'Sara' },
	rabbitking: { ko: '서천토왕', en: 'Rabbit King' },
	mujangsung: { ko: '무장승', en: 'Mujangsung' },
	sobyeol: { ko: '소별왕', en: 'Little Star' },
	haemosu: { ko: '해모수', en: 'Haemosu' },
	samsin: { ko: '삼신', en: 'Samsin' },
	ibiga: { ko: '이비가', en: 'Ibiga' },
	yuhwa: { ko: '유화', en: 'Yuhwa' },
	dragonking: { ko: '동해용왕', en: 'Dragon King' },
	daebyeol: { ko: '대별왕', en: 'Big Star' },
	yumla: { ko: '염라', en: 'Yumla' },
	yongnyeo: { ko: '구삼신', en: 'Gusamsin' },
	bari: { ko: '바리', en: 'Bari' },
	kangrim: { ko: '강림', en: 'Kangrim' },
	haewonmek: { ko: '해원맥', en: 'Haewonmek' },
	taripa: { ko: '탈의파', en: 'Taripa' },
	hyuniong: { ko: '현의옹', en: 'Hyuniong' },
	dangun: { ko: '단군', en: 'Dangun' },
	sulmun: { ko: '설문', en: 'Sulmun' },
	jacheongbi: { ko: '자청비', en: 'Jachungbi' },
	gameunjang: { ko: '가믄장', en: 'Gamunjang' },
	sanbangdeok: { ko: '산방덕', en: 'Sanbangduk' }
};

function god(id: string, parent: string | null): PantheonNode {
	const card = godCardOf({ id });
	const name = NAMES[id] ?? { ko: id, en: id };
	return {
		id,
		parent,
		...name,
		grade: card ? GRADE_TITLES[card.grade].labelKo : '',
		tone: card?.dept ?? 'creator',
		retired: card?.retired
	};
}

const HANUL: PantheonNode = {
	id: 'dept:hanul',
	ko: GOD_DEPARTMENTS.hanul.ko,
	en: GOD_DEPARTMENTS.hanul.en,
	grade: '',
	tone: 'hanul'
};

/** Ids of every carded god in a department and grade range, for folded nodes. */
function countWhere(dept: GodDepartment, test: (grade: number) => boolean): number {
	return PROFILES.filter((p) => {
		const c = godCardOf(p);
		return c && c.dept === dept && test(c.grade);
	}).length;
}

/** The whole tree, or one branch of it. `realms` stops at the four heads. */
export function pantheonNodes(focus: PantheonFocus | null, step = 'courts'): PantheonNode[] {
	if (focus === 'heaven')
		return [
			god('hwanin', null),
			god('hwanung', 'hwanin'),
			god('dangun', 'hwanung')
		];
	if (focus === 'tamla')
		return [
			god('sobyeol', null),
			...['sulmun', 'jacheongbi', 'gameunjang', 'sanbangdeok'].map((id) => god(id, 'sobyeol'))
		];

	const top = focus ? null : 'hwanin';
	const heads: PantheonNode[] = [
		{ ...HANUL, parent: top },
		god('sara', top),
		god('sobyeol', top),
		god('daebyeol', top)
	];
	const keep = (n: PantheonNode) =>
		!focus ||
		(focus === 'flower' && n.tone === 'seochun') ||
		(focus === 'living' && n.tone === 'isung') ||
		(focus === 'underworld' && n.tone === 'jeosung');

	const out: PantheonNode[] = focus ? [] : [god('hwanin', null)];
	out.push(...heads.filter(keep));
	if (step === 'realms' && !focus) return out;

	const staff: PantheonNode[] = [
		// Hanul: Hannim's own office
		god('heavenearthking', HANUL.id),
		god('hwanung', HANUL.id),
		{ id: 'fourfuries', parent: HANUL.id, ko: '사신장', en: 'Four Furies', grade: '5급', tone: 'hanul' },
		god('mundoryeong', HANUL.id),
		// Seochun
		god('saradoryeong', 'sara'),
		god('rabbitking', 'sara'),
		god('mujangsung', 'sara'),
		// Isung
		god('haemosu', 'sobyeol'),
		god('yuhwa', 'haemosu'),
		god('samsin', 'sobyeol'),
		god('ibiga', 'sobyeol'),
		god('dragonking', 'sobyeol'),
		{
			id: 'placegods',
			parent: 'sobyeol',
			ko: `지방신 ${countWhere('isung', (g) => g >= 7)}`,
			en: 'Place gods',
			grade: '7–9급',
			tone: 'isung'
		},
		{
			id: 'founders',
			parent: 'sobyeol',
			ko: `반신 ${countWhere('isung', (g) => g === 0)}`,
			en: 'Founders',
			grade: GRADE_TITLES[0].labelKo,
			tone: 'isung'
		},
		// Jeosung
		god('yumla', 'daebyeol'),
		god('kangrim', 'yumla'),
		god('haewonmek', 'yumla'),
		god('taripa', 'yumla'),
		god('hyuniong', 'yumla'),
		god('yongnyeo', 'daebyeol'),
		god('bari', 'daebyeol')
	];
	out.push(...staff.filter(keep));
	if (focus) for (const n of out) if (n.parent === top) n.parent = null;
	return out;
}

/** The note under the chart. */
export function pantheonFoot(focus: PantheonFocus | null): { ko: string; en: string } {
	if (focus === 'heaven') return { ko: '하늘', en: 'Hanul · the mandate line' };
	if (focus === 'tamla') return { ko: '탐라', en: 'Tamla · under Isung' };
	if (focus === 'underworld') return { ko: '저승', en: 'Jeosung · the dead' };
	if (focus === 'living') return { ko: '이승', en: 'Isung · the living' };
	if (focus === 'flower') return { ko: '서천', en: 'Seochun · the flower garden' };
	return { ko: '삼계', en: 'Hannim, his office, and the Three Realms' };
}
