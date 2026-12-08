/**
 * The gods as a civil service. Each god holds a grade, S above the nine grades of
 * the modern Korean civil service (1급 … 9급), a post in one of four departments,
 * and a staff card. The class tier a grade belongs to:
 *
 *   S      → Hannim, Hwanung, Dangun
 *   1급    → the four realm lords and Sara, the retired master of the garden
 *   2–3급  → the great domains: judge, birth, death, sun, sky, the guide
 *   4–6급  → warriors and ministers (4), the Rabbit and Dragon Kings (5),
 *            the reapers and the two elders (6)
 *   7–8급  → mountain and river gods (7), everyone else (8)
 *   9급    → the founders and demigods
 *
 * Foreign gods (Buddhist, Daoist, Christian) are not in this service. The grading
 * is the chronicle's invention, not a musok source.
 */
import type { Person } from '$lib/people';

export type GodDepartment = 'hanul' | 'seochun' | 'isung' | 'jeosung';

export const GOD_DEPARTMENTS: Record<
	GodDepartment,
	{ en: string; ko: string; hanja: string; color: string; ink: string }
> = {
	hanul: { en: 'Heaven', ko: '하늘', hanja: '天', color: '#f6e7a6', ink: '#3a3216' },
	seochun: { en: 'Garden', ko: '서천', hanja: '苑', color: '#2f7d5b', ink: '#ffffff' },
	isung: { en: 'Life Realm', ko: '이승', hanja: '生', color: '#b8372f', ink: '#ffffff' },
	jeosung: { en: 'Death Realm', ko: '저승', hanja: '死', color: '#2c4f8f', ink: '#ffffff' }
};

export const DEPARTMENT_ORDER: GodDepartment[] = ['hanul', 'seochun', 'isung', 'jeosung'];

/** 1–9 for the ladder, above it S. */
export type GodGrade = 'S' | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** Modern Korean civil-service grade titles. */
export const GRADE_TITLES: Record<GodGrade, { ko: string; en: string; label: string; labelKo: string }> = {
	S: { ko: '최고위', en: 'Sovereign', label: 'Grade S', labelKo: 'S' },
	1: { ko: '관리관', en: 'Director-General', label: 'Grade 1', labelKo: '1급' },
	2: { ko: '이사관', en: 'Senior Director', label: 'Grade 2', labelKo: '2급' },
	3: { ko: '부이사관', en: 'Director', label: 'Grade 3', labelKo: '3급' },
	4: { ko: '서기관', en: 'Deputy Director', label: 'Grade 4', labelKo: '4급' },
	5: { ko: '사무관', en: 'Assistant Director', label: 'Grade 5', labelKo: '5급' },
	6: { ko: '주사', en: 'Senior Officer', label: 'Grade 6', labelKo: '6급' },
	7: { ko: '주사보', en: 'Officer', label: 'Grade 7', labelKo: '7급' },
	8: { ko: '서기', en: 'Clerk', label: 'Grade 8', labelKo: '8급' },
	9: { ko: '서기보', en: 'Junior Clerk', label: 'Grade 9', labelKo: '9급' }
};

/** Class tier of each grade: S, then I (1급) down to the demigods (9급). */
export type RankTier = 'S' | 'I' | 'II' | 'III' | 'IV' | 'demigod';

export function tierOfGrade(g: GodGrade): RankTier {
	return g === 'S' ? 'S' : g === 1 ? 'I' : g <= 3 ? 'II' : g <= 6 ? 'III' : g <= 8 ? 'IV' : 'demigod';
}

type Post = {
	dept: GodDepartment;
	grade: GodGrade;
	role: { en: string; ko: string };
	/** Head of the department. */
	head?: boolean;
	/** Retired: the card stays, stamped. */
	retired?: boolean;
};

/** Every Musok god's post. Keyed by wiki id. */
const POSTS: Record<string, Post> = {
	// ── S ───────────────────────────────────────
	hwanin: { dept: 'hanul', grade: 'S', role: { en: 'Creator · Lord of Heaven', ko: '창조주 · 하늘의 주' }, head: true },
	hwanung: { dept: 'hanul', grade: 'S', role: { en: 'Heir · Envoy to Taebek', ko: '태자 · 태백 파견' } },
	dangun: { dept: 'isung', grade: 'S', role: { en: 'King of Joseon · Earthly Steward', ko: '조선의 왕 · 지상의 관리자' } },

	// ── 1급 ─────────────────────────────────────
	heavenearthking: { dept: 'hanul', grade: 1, role: { en: 'Former Steward of the Three Realms', ko: '전 삼계 총괄' }, retired: true },
	sobyeol: { dept: 'isung', grade: 1, role: { en: 'Lord of the Living', ko: '이승 대왕' }, head: true },
	daebyeol: { dept: 'jeosung', grade: 1, role: { en: 'Lord of the Dead', ko: '저승 대왕' }, head: true },
	sara: { dept: 'seochun', grade: 1, role: { en: 'Head Gardener of the Flower Field', ko: '꽃밭 총관' }, head: true },
	saradoryeong: { dept: 'seochun', grade: 1, role: { en: 'Former Master of the Flower Field', ko: '전 꽃밭 주인' }, retired: true },

	// ── 2급 ─────────────────────────────────────
	yumla: { dept: 'jeosung', grade: 2, role: { en: 'Chief Judge, Siwang Court', ko: '시왕 재판장' } },
	samsin: { dept: 'isung', grade: 2, role: { en: 'Keeper of Birth', ko: '출산 담당' } },
	yongnyeo: { dept: 'jeosung', grade: 2, role: { en: 'Keeper of the Young Dead', ko: '어린 넋 담당' } },

	// ── 3급 ─────────────────────────────────────
	haemosu: { dept: 'isung', grade: 3, role: { en: 'Keeper of the Sun', ko: '태양 담당' } },
	ibiga: { dept: 'isung', grade: 3, role: { en: 'Keeper of the Sky', ko: '하늘 담당' } },
	bari: { dept: 'jeosung', grade: 3, role: { en: 'Guide of the Dead', ko: '망자 인도' } },

	// ── 4급: the divine warriors and ministers ──
	byeorak: { dept: 'hanul', grade: 4, role: { en: 'Divine Warrior · Thunderbolt', ko: '신장 · 벼락' } },
	beongae: { dept: 'hanul', grade: 4, role: { en: 'Divine Warrior · Lightning', ko: '신장 · 번개' } },
	hwadeok: { dept: 'hanul', grade: 4, role: { en: 'Divine Warrior · Fire', ko: '신장 · 불' } },
	pungbaek: { dept: 'hanul', grade: 4, role: { en: 'Divine Minister · Wind', ko: '신하 · 바람' } },
	usa: { dept: 'hanul', grade: 4, role: { en: 'Divine Minister · Rain', ko: '신하 · 비' } },
	unsa: { dept: 'hanul', grade: 4, role: { en: 'Divine Minister · Clouds', ko: '신하 · 구름' } },
	pungudosa: { dept: 'hanul', grade: 8, role: { en: 'Storm Spirit · Wind and Rain', ko: '정령 · 바람과 비' } },

	mujangsung: { dept: 'seochun', grade: 4, role: { en: 'Divine Warrior · Gate of the Western Heavens', ko: '신장 · 서천 문지기' } },

	// ── 5급 ─────────────────────────────────────
	rabbitking: { dept: 'seochun', grade: 5, role: { en: 'Warden of the West End', ko: '서쪽 끝 관리' } },
	dragonking: { dept: 'isung', grade: 5, role: { en: 'Warden of the East Sea', ko: '동해 관리' } },

	// ── 6급 ─────────────────────────────────────
	kangrim: { dept: 'jeosung', grade: 6, role: { en: 'Grim Reaper · Summons', ko: '차사 · 소환' } },
	haewonmek: { dept: 'jeosung', grade: 6, role: { en: 'Grim Reaper · Escort', ko: '차사 · 호송' } },
	taripa: { dept: 'jeosung', grade: 6, role: { en: 'Elder · Clothes-Tearing', ko: '노파 · 옷 벗김' } },
	hyuniong: { dept: 'jeosung', grade: 6, role: { en: 'Elder · Clothes-Weighing', ko: '노옹 · 옷 달기' } },

	// ── 7급: mountain and river gods ────────────
	habek: { dept: 'isung', grade: 7, role: { en: 'God of the Amnok River', ko: '압록강의 신' } },
	jeonggyeon: { dept: 'isung', grade: 7, role: { en: 'Goddess of Mount Gaya', ko: '가야산의 여신' } },
	sulmun: { dept: 'isung', grade: 7, role: { en: 'Goddess of Mount Halla', ko: '한라산의 여신' } },
	sanbangdeok: { dept: 'isung', grade: 7, role: { en: 'Goddess of Sanbang Cliff', ko: '산방산의 여신' } },
	ungnyeo: { dept: 'isung', grade: 7, role: { en: 'Goddess of Mount Taebek', ko: '태백산의 여신' } },
	narim: { dept: 'isung', grade: 7, role: { en: 'Goddess of Mt. Narim · Samsin’s Eldest', ko: '나림산신 · 삼신의 첫째' } },
	hyulle: { dept: 'isung', grade: 7, role: { en: 'Goddess of Mt. Hyullé · Samsin’s Middle', ko: '혈레산신 · 삼신의 둘째' } },
	golhwa: { dept: 'isung', grade: 7, role: { en: 'Goddess of Mt. Golhwa · Samsin’s Youngest', ko: '골화산신 · 삼신의 막내' } },
	// the Five Maidens of Goguryeo's mountain: one rock, five tribes, a grade under Samsin's daughters
	hwangnyeo: { dept: 'isung', grade: 8, role: { en: 'Yellow Maiden of Onyeosan · the Gyeru, the centre', ko: '오녀산 황녀 · 계루부, 가운데' } },
	cheongnyeo: { dept: 'isung', grade: 8, role: { en: 'Blue Maiden of Onyeosan · the Sunno, the east', ko: '오녀산 청녀 · 순노부, 동쪽' } },
	jeongnyeo: { dept: 'isung', grade: 8, role: { en: 'Red Maiden of Onyeosan · the Gwanno, the south', ko: '오녀산 적녀 · 관노부, 남쪽' } },
	baengnyeo: { dept: 'isung', grade: 8, role: { en: 'White Maiden of Onyeosan · the Sono, the west', ko: '오녀산 백녀 · 소노부, 서쪽' } },
	heungnyeo: { dept: 'isung', grade: 8, role: { en: 'Black Maiden of Onyeosan · the Jeollo, the north', ko: '오녀산 흑녀 · 절노부, 북쪽' } },
	hwahye: { dept: 'isung', grade: 7, role: { en: 'River Goddess, Eldest', ko: '강의 여신 · 첫째' } },
	wihye: { dept: 'isung', grade: 7, role: { en: 'River Goddess, Second', ko: '강의 여신 · 둘째' } },

	// ── 8급: everyone else ──────────────────────
	yuhwa: { dept: 'isung', grade: 8, role: { en: 'Keeper of the Moon', ko: '달 담당' } },
	cheoyong: { dept: 'isung', grade: 8, role: { en: 'Gatekeeper against Plague', ko: '역신 방어' } },
	jacheongbi: { dept: 'isung', grade: 8, role: { en: 'Keeper of the Five Grains', ko: '오곡 담당' } },
	mundoryeong: { dept: 'hanul', grade: 8, role: { en: 'Courier from the Sky', ko: '하늘 전령' } },
	gameunjang: { dept: 'isung', grade: 8, role: { en: 'Keeper of Fortune', ko: '운 담당' } },
	baekjuto: { dept: 'isung', grade: 8, role: { en: 'Keeper of the Songdang Fields', ko: '송당 농사' } },
	socheonguk: { dept: 'isung', grade: 8, role: { en: 'Keeper of the Hunt', ko: '사냥 담당' } },

	// ── 9급: the founders ───────────────────────
	jumong: { dept: 'isung', grade: 9, role: { en: 'Founder of Goryeo', ko: '고려 개국' } },
	yuri: { dept: 'isung', grade: 9, role: { en: 'Second King of Goryeo', ko: '고려 2대' } },
	hyukgose: { dept: 'isung', grade: 9, role: { en: 'Founder of Surabol', ko: '서라벌 개국' } },
	alyoung: { dept: 'isung', grade: 9, role: { en: 'First Queen of Surabol', ko: '서라벌 첫 왕비' } },
	go_tamla: { dept: 'isung', grade: 9, role: { en: 'First King of Tamla', ko: '탐라 개국' } },
	yang_tamla: { dept: 'isung', grade: 9, role: { en: 'Prince of Samsunghyul', ko: '삼성혈 양씨' } },
	bu_tamla: { dept: 'isung', grade: 9, role: { en: 'Prince of Samsunghyul', ko: '삼성혈 부씨' } }
};

/**
 * The order the gods joined the pantheon, earliest first, read from the tales.
 * Hannim is 0001, Hwanung 0002, the Heaven–Earth King 0003. The two suns come
 * with him (Haemosu, then the extra sun who becomes Haewonmek, long before
 * Yumla), then Sara, the Furies and the gate-keeper who was Hwadeok, the twins
 * and their realms, Sulmun's island, Yumla and his court, Samsin's cluster with
 * her three daughters, the Joseon line, the Tamla tales, the Amnok and the
 * founders, Gaya, and last Cheoyong (Heongang's reign). The staff number is the
 * place in this list; a new god goes in where they arrive in the story.
 */
export const JOINED: string[] = [
	'hwanin',
	'hwanung',
	'heavenearthking',
	'haemosu',
	'haewonmek',
	'saradoryeong',
	'pungudosa',
	'byeorak',
	'beongae',
	'hwadeok',
	'pungbaek',
	'usa',
	'unsa',
	'mujangsung',
	'daebyeol',
	'sobyeol',
	'sulmun',
	'yumla',
	'taripa',
	'hyuniong',
	'sara',
	'bari',
	'rabbitking',
	'dragonking',
	'samsin',
	'yongnyeo',
	'narim',
	'hyulle',
	'golhwa',
	'hwangnyeo',
	'cheongnyeo',
	'jeongnyeo',
	'baengnyeo',
	'heungnyeo',
	'kangrim',
	'ungnyeo',
	'dangun',
	'go_tamla',
	'yang_tamla',
	'bu_tamla',
	'jacheongbi',
	'mundoryeong',
	'gameunjang',
	'baekjuto',
	'socheonguk',
	'habek',
	'hwahye',
	'wihye',
	'yuhwa',
	'jumong',
	'yuri',
	'hyukgose',
	'alyoung',
	'ibiga',
	'jeonggyeon',
	'sanbangdeok',
	'cheoyong'
];

const JOINED_AT = new Map(JOINED.map((id, i) => [id, i + 1]));

export type GodIdCard = Post & {
	id: string;
	/** Staff number, four digits, by order of joining: 0002. */
	number: string;
};

/** How a card is dressed, by grade. */
export type GradeBand = 'sovereign' | 'chief' | 'senior' | 'mid' | 'junior' | 'special';

export function bandOf(grade: GodGrade): GradeBand {
	return grade === 'S' ? 'sovereign' : grade === 1 ? 'chief' : grade <= 3 ? 'senior' : grade <= 6 ? 'mid' : grade <= 8 ? 'junior' : 'special';
}

/** A god's post and ID card, or null for Hannim, foreign gods and mortals. */
export function godCardOf(p: Pick<Person, 'id'>): GodIdCard | null {
	const post = POSTS[p.id];
	if (!post) return null;
	return { ...post, id: p.id, number: String(JOINED_AT.get(p.id) ?? 0).padStart(4, '0') };
}

/** Sort key: grade (1 highest, special last). */
export function gradeRank(p: Pick<Person, 'id'>): number {
	const g = POSTS[p.id]?.grade;
	if (g == null) return 99;
	return g === 'S' ? 0 : g;
}

export function gradeOf(p: Pick<Person, 'id'>): GodGrade | null {
	return POSTS[p.id]?.grade ?? null;
}

/** The card link a QR code carries. */
export const CARD_ORIGIN = 'https://www.kingforall.com';

/** Every carded id, for tests. */
export const CARDED_IDS = Object.keys(POSTS);
