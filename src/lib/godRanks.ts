/**
 * The gods as a civil service, for a world that keeps one. Each god can hold a grade (S above the
 * nine, 1 highest), a post in a department, and a staff card. The class tier a grade belongs to:
 * S; 1 → I; 2–3 → II; 4–6 → III; 7–8 → IV; 9 → demigods. Departments, grade names and the order of
 * joining are the world's (`wiki/config.json` → gods); the posts sit on the pages.
 */
import type { Person } from '$lib/people';
import RANKS from '$world/wiki/config/gods';
import POST_OF from '$world/wiki/by/post';
import SITE from '$world/world/site';

export type GodDepartment = string;

export const GOD_DEPARTMENTS: Record<
	GodDepartment,
	{ en: string; ko: string; hanja: string; color: string; ink: string }
> = RANKS?.departments ?? {};

export const DEPARTMENT_ORDER: GodDepartment[] = RANKS?.departmentOrder ?? Object.keys(GOD_DEPARTMENTS);

/** 1–9 for the ladder, above it S. */
export type GodGrade = 'S' | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** Modern Korean civil-service grade titles. */
const plainGrade = (g: GodGrade) => ({ ko: '', en: '', label: `Grade ${g}`, labelKo: g === 'S' ? 'S' : `${g}급` });
/** What each grade is called. */
export const GRADE_TITLES: Record<GodGrade, { ko: string; en: string; label: string; labelKo: string }> =
	RANKS?.grades ?? Object.fromEntries((['S', 1, 2, 3, 4, 5, 6, 7, 8, 9] as GodGrade[]).map((g) => [g, plainGrade(g)]));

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

/** A god's post, from their page (`meta.post`). Keyed by wiki id. */
const POSTS: Record<string, Post> = POST_OF;

/** The order the gods joined; the staff number is the place in this list. A new god goes in where they arrive in the story. */
export const JOINED: string[] = RANKS?.joined ?? [];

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

/** A god's post and ID card, or null when they hold none. */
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

/** The card link a QR code carries: the world's own site. */
export const CARD_ORIGIN: string = SITE ?? '';

/** Every carded id, for tests. */
export const CARDED_IDS = Object.keys(POSTS);
