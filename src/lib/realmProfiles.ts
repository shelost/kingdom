/**
 * The realms side by side as a game would measure them (Heewon, 2026-12-10): a temper, how each is
 * governed, strengths and weaknesses, a score on the usual measures of a kingdom, and what it would
 * be like to play. Shown as the table in the map's stats dialog (`MapStats.svelte`).
 *
 * What is real, and what is ours:
 *   - RECORD behind the lines: the Harmony Council where one dissent stops a decision (New Book of
 *     Tang), Silla's bone-rank system, Baekje's eight great clans (Book of Sui) and the builders,
 *     books and Buddhism it sent to Yamato (Nihon shoki), Yeon Gesomun's coup of 642 (Samguk Sagi),
 *     the iron of Byeonhan and Gaya traded across the sea (Records of the Three Kingdoms), the
 *     failed siege of Ansi in 645 and the Yamato fleet lost at the White River in 663.
 *   - INVENTION: every score (the chronicle's reading of the age of the wars, about 550–668, not a
 *     count) and every line of play. Nothing under `play` is built; they are ideas for a game.
 *
 * The temper, strengths and weaknesses follow each nation's wiki profile (`character` in
 * `people.ts`) and the houses note (`docs/brain/world/nation-houses.md`); the scores and the play
 * follow `docs/brain/world/a-simulation-someday-a-game.md`.
 */
import type { PolityId } from '$lib/borders';
import DATA from '$world/map/realms';

export type Text = { en: string; ko: string };
export type Score = 1 | 2 | 3 | 4 | 5;

/** The measures a kingdom is usually judged by, in the order the table shows them. */
export const SCORE_KEYS = ['military', 'economy', 'government', 'stability', 'diplomacy', 'technology', 'culture', 'mobility'] as const;
export type ScoreKey = (typeof SCORE_KEYS)[number];

export const SCORES: Record<ScoreKey, { icon: string; en: string; ko: string; note: Text }> = {
	military: { icon: 'swords', en: 'Military', ko: '군사', note: { en: 'Armies, castles and the will to fight.', ko: '군대와 성, 싸우려는 의지.' } },
	economy: { icon: 'payments', en: 'Economy', ko: '경제', note: { en: 'Wealth, trade, ports and workshops.', ko: '재물, 무역, 항구, 공방.' } },
	government: { icon: 'account_balance', en: 'Government', ko: '통치', note: { en: 'How centralised its rule is: one hand on the wheel, or many.', ko: '얼마나 중앙집권적인가. 한 손이 키를 쥐는가, 여럿인가.' } },
	stability: { icon: 'balance', en: 'Stability', ko: '안정', note: { en: 'How safe a seat is from coup, purge and revolt.', ko: '쿠데타, 숙청, 반란으로부터 자리가 얼마나 안전한가.' } },
	diplomacy: { icon: 'handshake', en: 'Diplomacy', ko: '외교', note: { en: 'Alliances, envoys, marriages and favours abroad.', ko: '동맹, 사신, 혼인, 바깥에서의 호의.' } },
	technology: { icon: 'build', en: 'Technology', ko: '기술', note: { en: 'Iron, building, ships and new weapons.', ko: '철, 건축, 배, 새 무기.' } },
	culture: { icon: 'temple_buddhist', en: 'Culture & faith', ko: '문화·신앙', note: { en: 'Learning, temples, rites and what it gives its neighbours.', ko: '학문, 사찰, 의례, 이웃에게 주는 것.' } },
	mobility: { icon: 'trending_up', en: 'Social mobility', ko: '신분 이동', note: { en: 'How far merit, not birth, decides who rises.', ko: '출신이 아닌 능력이 얼마나 출세를 정하는가.' } }
};

export interface RealmProfile {
	/** The temper in one line. */
	heart: Text;
	/** How it is governed, in one line. */
	seat: Text;
	strengths: Text[];
	weaknesses: Text[];
	score: Record<ScoreKey, Score>;
	/** What it could be like to play: hypothetical, none of it built. */
	play: Text[];
}

/** The realms the stats dialog shows (`STAT_REALMS`); a realm with no profile is left out of the table. */
export const REALM_PROFILES: Partial<Record<PolityId, RealmProfile>> = DATA?.profiles ?? {};
