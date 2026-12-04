/**
 * The gods as a civil service. The class tiers stay (`Person.godTier`); each tier
 * is cut into grades of the modern Korean civil service (1급 … 9급), and every
 * Musok god holds a post in one of four departments, with an ID card to prove it.
 *
 *   Tier I   → 1급        Tier III → 4–6급
 *   Tier II  → 2–3급      Tier IV  → 7–9급
 *   Demigods → 별정직 (a special appointment, outside the ladder)
 *
 * Hannim holds no card. He is not on the roster; he is the one who signs it.
 * Foreign gods (Buddhist, Daoist, Christian) are not in this service either.
 *
 * Departments follow the cosmos (`GOD_REALMS` in CosmosGods.svelte): the sun,
 * the sky and life sit with the Living; Hanul keeps the Heaven–Earth King,
 * Hwanung and the Four Furies; the Western Flower Field keeps its wardens and
 * the gate. This grading is the chronicle's invention, not a musok source.
 */
import type { GodTier, Person } from '$lib/people';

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

/** 1–9 for the ladder; 0 for 별정직 (demigods). */
export type GodGrade = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** Modern Korean civil-service grade titles. */
export const GRADE_TITLES: Record<GodGrade, { ko: string; en: string; label: string; labelKo: string }> = {
	1: { ko: '관리관', en: 'Director-General', label: 'Grade 1', labelKo: '1급' },
	2: { ko: '이사관', en: 'Senior Director', label: 'Grade 2', labelKo: '2급' },
	3: { ko: '부이사관', en: 'Director', label: 'Grade 3', labelKo: '3급' },
	4: { ko: '서기관', en: 'Deputy Director', label: 'Grade 4', labelKo: '4급' },
	5: { ko: '사무관', en: 'Assistant Director', label: 'Grade 5', labelKo: '5급' },
	6: { ko: '주사', en: 'Senior Officer', label: 'Grade 6', labelKo: '6급' },
	7: { ko: '주사보', en: 'Officer', label: 'Grade 7', labelKo: '7급' },
	8: { ko: '서기', en: 'Clerk', label: 'Grade 8', labelKo: '8급' },
	9: { ko: '서기보', en: 'Junior Clerk', label: 'Grade 9', labelKo: '9급' },
	0: { ko: '별정직', en: 'Special Appointment', label: 'Special', labelKo: '별정직' }
};

/** Which grades each class tier spans. */
export const TIER_GRADES: Record<Exclude<GodTier, 'S'>, GodGrade[]> = {
	I: [1],
	II: [2, 3],
	III: [4, 5, 6],
	IV: [7, 8, 9],
	demigod: [0]
};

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
	// ── Hanul 하늘 ──────────────────────────────
	heavenearthking: { dept: 'hanul', grade: 1, role: { en: 'Former Steward of the Three Realms', ko: '전 삼계 총괄' }, retired: true },
	hwanung: { dept: 'hanul', grade: 2, role: { en: 'Heir · Envoy to Taebek', ko: '태자 · 태백 파견' } },
	hwadeok: { dept: 'hanul', grade: 5, role: { en: 'Fury of Fire', ko: '화(火) 집행' } },
	beongae: { dept: 'hanul', grade: 5, role: { en: 'Fury of Lightning', ko: '번개 집행' } },
	byeorak: { dept: 'hanul', grade: 5, role: { en: 'Fury of the Thunderbolt', ko: '벼락 집행' } },
	pungudosa: { dept: 'hanul', grade: 5, role: { en: 'Fury of Wind and Rain', ko: '풍우 집행' } },
	mundoryeong: { dept: 'hanul', grade: 8, role: { en: 'Courier from the Sky', ko: '하늘 전령' } },

	// ── Seochun 서천 ────────────────────────────
	sara: { dept: 'seochun', grade: 1, role: { en: 'Head Gardener of the Flower Field', ko: '꽃밭 총관' }, head: true },
	saradoryeong: { dept: 'seochun', grade: 1, role: { en: 'Former Master of the Flower Field', ko: '전 꽃밭 주인' }, retired: true },
	rabbitking: { dept: 'seochun', grade: 4, role: { en: 'Warden of the West End', ko: '서쪽 끝 관리' } },
	mujangsung: { dept: 'seochun', grade: 5, role: { en: 'Gate Guardian of the Western Heavens', ko: '서천 문지기' } },

	// ── Isung 이승 ──────────────────────────────
	sobyeol: { dept: 'isung', grade: 1, role: { en: 'Lord of the Living', ko: '이승 대왕' }, head: true },
	haemosu: { dept: 'isung', grade: 2, role: { en: 'Keeper of the Sun', ko: '태양 담당' } },
	samsin: { dept: 'isung', grade: 2, role: { en: 'Keeper of Birth', ko: '출산 담당' } },
	ibiga: { dept: 'isung', grade: 3, role: { en: 'Keeper of the Sky', ko: '하늘 담당' } },
	yuhwa: { dept: 'isung', grade: 4, role: { en: 'Keeper of the Moon', ko: '달 담당' } },
	dragonking: { dept: 'isung', grade: 4, role: { en: 'Warden of the East Sea', ko: '동해 관리' } },
	habek: { dept: 'isung', grade: 7, role: { en: 'Warden of the Amnok', ko: '압록강 관리' } },
	jeonggyeon: { dept: 'isung', grade: 7, role: { en: 'Warden of Mount Gaya', ko: '가야산 관리' } },
	sulmun: { dept: 'isung', grade: 7, role: { en: 'Builder of Tamla', ko: '탐라 조성' } },
	ungnyeo: { dept: 'isung', grade: 7, role: { en: 'Mother of Joseon', ko: '조선 시조모' } },
	jacheongbi: { dept: 'isung', grade: 7, role: { en: 'Keeper of the Five Grains', ko: '오곡 담당' } },
	cheoyong: { dept: 'isung', grade: 8, role: { en: 'Gatekeeper against Plague', ko: '역신 방어' } },
	gameunjang: { dept: 'isung', grade: 8, role: { en: 'Keeper of Fortune', ko: '운 담당' } },
	baekjuto: { dept: 'isung', grade: 8, role: { en: 'Keeper of the Songdang Fields', ko: '송당 농사' } },
	socheonguk: { dept: 'isung', grade: 8, role: { en: 'Keeper of the Hunt', ko: '사냥 담당' } },
	sanbangdeok: { dept: 'isung', grade: 8, role: { en: 'Warden of Sanbang Cliff', ko: '산방 관리' } },
	hwahye: { dept: 'isung', grade: 8, role: { en: 'River Daughter, Eldest', ko: '하백 장녀' } },
	wihye: { dept: 'isung', grade: 8, role: { en: 'River Daughter, Second', ko: '하백 차녀' } },
	narim: { dept: 'isung', grade: 9, role: { en: 'Steam Cavern, Eldest', ko: '증기 동굴 첫째' } },
	hyulle: { dept: 'isung', grade: 9, role: { en: 'Steam Cavern, Middle', ko: '증기 동굴 둘째' } },
	golhwa: { dept: 'isung', grade: 9, role: { en: 'Steam Cavern, Youngest', ko: '증기 동굴 막내' } },
	dangun: { dept: 'isung', grade: 0, role: { en: 'Founder of Joseon', ko: '조선 개국' } },
	jumong: { dept: 'isung', grade: 0, role: { en: 'Founder of Goryeo', ko: '고려 개국' } },
	yuri: { dept: 'isung', grade: 0, role: { en: 'Second King of Goryeo', ko: '고려 2대' } },
	hyukgose: { dept: 'isung', grade: 0, role: { en: 'Founder of Surabol', ko: '서라벌 개국' } },
	alyoung: { dept: 'isung', grade: 0, role: { en: 'First Queen of Surabol', ko: '서라벌 첫 왕비' } },
	go_tamla: { dept: 'isung', grade: 0, role: { en: 'First King of Tamla', ko: '탐라 개국' } },
	yang_tamla: { dept: 'isung', grade: 0, role: { en: 'Prince of Samsunghyul', ko: '삼성혈 양씨' } },
	bu_tamla: { dept: 'isung', grade: 0, role: { en: 'Prince of Samsunghyul', ko: '삼성혈 부씨' } },

	// ── Jeosung 저승 ────────────────────────────
	daebyeol: { dept: 'jeosung', grade: 1, role: { en: 'Lord of the Dead', ko: '저승 대왕' }, head: true },
	yumla: { dept: 'jeosung', grade: 2, role: { en: 'Chief Judge, Siwang Court', ko: '시왕 재판장' } },
	yongnyeo: { dept: 'jeosung', grade: 3, role: { en: 'Keeper of the Young Dead', ko: '어린 넋 담당' } },
	bari: { dept: 'jeosung', grade: 3, role: { en: 'Guide of the Dead', ko: '망자 인도' } },
	kangrim: { dept: 'jeosung', grade: 5, role: { en: 'Reaper, Summons', ko: '차사 · 소환' } },
	haewonmek: { dept: 'jeosung', grade: 6, role: { en: 'Reaper, Escort', ko: '차사 · 호송' } },
	taripa: { dept: 'jeosung', grade: 6, role: { en: 'Clerk of Clothing, Removal', ko: '옷 벗김' } },
	hyuniong: { dept: 'jeosung', grade: 6, role: { en: 'Clerk of Clothing, Weighing', ko: '옷 달기' } }
};

/**
 * The order the gods joined the pantheon, earliest first. Hannim is 0001 and holds
 * no card; Hwanung is 0002 and the Heaven–Earth King 0003. The staff number is
 * the place in this list, so a new god is added where they arrive in the story.
 */
export const JOINED: string[] = [
	'hwanin',
	'hwanung',
	'heavenearthking',
	'saradoryeong',
	'daebyeol',
	'sobyeol',
	'yumla',
	'samsin',
	'yongnyeo',
	'ibiga',
	'haemosu',
	'hwadeok',
	'pungudosa',
	'beongae',
	'byeorak',
	'bari',
	'kangrim',
	'haewonmek',
	'taripa',
	'hyuniong',
	'mujangsung',
	'sara',
	'habek',
	'yuhwa',
	'rabbitking',
	'dragonking',
	'hwahye',
	'wihye',
	'jeonggyeon',
	'ungnyeo',
	'dangun',
	'sulmun',
	'jacheongbi',
	'mundoryeong',
	'gameunjang',
	'baekjuto',
	'socheonguk',
	'cheoyong',
	'narim',
	'hyulle',
	'golhwa',
	'sanbangdeok',
	'jumong',
	'hyukgose',
	'alyoung',
	'yuri',
	'go_tamla',
	'yang_tamla',
	'bu_tamla'
];

const JOINED_AT = new Map(JOINED.map((id, i) => [id, i + 1]));

export type GodIdCard = Post & {
	id: string;
	/** Staff number, four digits, by order of joining: 0002. */
	number: string;
};

/** How a card is dressed, by grade. */
export type GradeBand = 'chief' | 'senior' | 'mid' | 'junior' | 'special';

export function bandOf(grade: GodGrade): GradeBand {
	return grade === 0 ? 'special' : grade === 1 ? 'chief' : grade <= 3 ? 'senior' : grade <= 6 ? 'mid' : 'junior';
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
	return g === 0 ? 10 : g;
}

export function gradeOf(p: Pick<Person, 'id'>): GodGrade | null {
	return POSTS[p.id]?.grade ?? null;
}

/** The card link a QR code carries. */
export const CARD_ORIGIN = 'https://www.kingforall.com';

/** Every carded id, for tests. */
export const CARDED_IDS = Object.keys(POSTS);
