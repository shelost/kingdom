/**
 * The Military layer's campaigns (Heewon, 2026-12-10): the great marches and sea landings of the ages,
 * each drawn as an arc through the sky from where the host set out to where it struck, its pulses running
 * the way it went, its width growing with its numbers. A fleet skims low over the water.
 *
 * Sources: the Samguk Sagi (annals of each kingdom), the Gwanggaeto stele (396, 400), the Sanguo zhi and
 * Jin shu (244, 342), the Sui shu (598, 612), the Old and New Books of Tang and the Zizhi tongjian (645,
 * 660–676), the Nihon shoki (663). Numbers are the records' own and often swollen; where no record gives
 * one, none is drawn. Routes run through the places the records name; between them the line is ours.
 */
import type { PolityId } from '$lib/borders';
import { whenOf as w } from '$lib/storyChronicle';
import DATA from '$world/map/campaigns';

export type LonLat = [number, number];

export interface Fight {
	at: LonLat;
	from: number;
	to: number;
	en: string;
	ko: string;
}

export interface Campaign {
	id: string;
	en: string;
	ko: string;
	/** first and last year the host is in the field */
	from: number;
	to?: number;
	/** who marched: the arc wears this realm's colour */
	side: PolityId;
	/** the record's number of men, if it gives one */
	troops?: number;
	/** a fleet: the arc skims low over the sea */
	naval?: boolean;
	/** where it set out, the places it passed, where it struck */
	route: LonLat[];
	/** when the host reached each stop of the route (`whenOf`: year + lunar month), so its arrow grows month by month in the story view */
	at?: number[];
	/** the fights on the way, each burning while it lasts (a month by default) */
	fights?: Fight[];
	/** the battle or siege at its end */
	battle?: { en: string; ko: string };
	/** how it went for the side that marched */
	outcome: 'won' | 'lost' | 'mixed';
	sure: 'record' | 'approx';
	note: string;
}

const P = {
	hanseong: [127.12, 37.53] as LonLat,
	pyongyang: [125.75, 39.02] as LonLat,
	gungnae: [126.18, 41.12] as LonLat,
	hwando: [126.13, 41.17] as LonLat,
	gyeongju: [129.21, 35.84] as LonLat,
	gimhae: [128.88, 35.23] as LonLat,
	sabi: [126.91, 36.28] as LonLat,
	gwansan: [127.57, 36.3] as LonLat,
	goryeong: [128.26, 35.73] as LonLat,
	daeya: [128.17, 35.57] as LonLat,
	yodong: [123.17, 41.27] as LonLat,
	ansi: [122.69, 40.82] as LonLat,
	gaemo: [123.55, 41.62] as LonLat,
	sinseong: [123.9, 41.9] as LonLat,
	bisa: [121.9, 39.1] as LonLat,
	donglai: [119.94, 37.18] as LonLat,
	chengshan: [122.6, 37.4] as LonLat,
	liucheng: [120.45, 41.57] as LonLat,
	liaoFord: [122.4, 41.45] as LonLat,
	xuantu: [123.9, 41.85] as LonLat,
	salsu: [125.65, 39.6] as LonLat,
	yaluFord: [124.5, 40.2] as LonLat,
	taedongMouth: [125.1, 38.72] as LonLat,
	hanMouth: [126.55, 37.72] as LonLat,
	deokmul: [126.15, 37.23] as LonLat,
	gibeolpo: [126.68, 36.0] as LonLat,
	hwangsan: [127.18, 36.2] as LonLat,
	tanhyeon: [127.42, 36.3] as LonLat,
	baekgang: [126.75, 36.03] as LonLat,
	nanotsu: [130.4, 33.6] as LonLat,
	tsushima: [129.3, 34.4] as LonLat,
	maeso: [127.07, 38.08] as LonLat,
	adan: [127.1, 37.56] as LonLat,
	silsaNorth: [127.45, 37.75] as LonLat,
	jukryeong: [128.4, 36.85] as LonLat,
	samcheok: [129.17, 37.45] as LonLat,
	uljin: [129.4, 36.99] as LonLat,
	mijilbu: [129.35, 36.11] as LonLat,
	baegam: [123.33, 41.43] as LonLat,
	jupil: [122.8, 40.9] as LonLat,
	okmun: [129.087, 35.87] as LonLat,
	chiljung: [126.95, 37.93] as LonLat,
	bukhansan: [126.98, 37.66] as LonLat,
	sasu: [125.66, 38.92] as LonLat,
	pyoha: [126.4, 38.3] as LonLat,
	juryu: [126.8, 36.08] as LonLat,
	imjon: [126.79, 36.63] as LonLat,
	namcheon: [127.44, 37.27] as LonLat,
	ungjin: [127.12, 36.46] as LonLat,
	ogol: [124.07, 40.45] as LonLat,
	seokseong: [126.83, 36.2] as LonLat,
	seokmun: [126.1, 38.4] as LonLat,
	horo: [126.97, 38.02] as LonLat,
	cheonseong: [126.68, 37.77] as LonLat,
	buyeoFort: [124.37, 43.17] as LonLat,
	sillaWest: [127.6, 36.02] as LonLat,
	musan: [127.66, 35.98] as LonLat,
	gahye: [128.0, 35.62] as LonLat,
	seokLiao: [122.9, 39.8] as LonLat,
	suguk: [126.55, 38.05] as LonLat,
	bakjak: [124.45, 40.15] as LonLat,
	gaeseong: [126.55, 37.97] as LonLat,
	gongsan: [128.6, 35.87] as LonLat,
	jeonju: [127.15, 35.82] as LonLat,
	gochang: [126.7, 35.44] as LonLat,
	illicheon: [128.3, 36.2] as LonLat
};

export const CAMPAIGNS: Campaign[] = DATA?.campaigns ?? [];

const MONTH = 1 / 12;
/** How long an arrow stays on the map after the host reaches its goal, in the story view. */
const LINGER = 2 * MONTH;

/** When a campaign starts and ends (its first and last stop, or its years). */
export function campaignSpan(c: Campaign): [number, number] {
	if (c.at?.length) return [c.at[0], c.at[c.at.length - 1]];
	return [c.from, (c.to ?? c.from) + 11 * MONTH];
}

/** A campaign in the field: `reach` is how far along its route the host has come, in stops (0 … stops − 1). */
export interface CampaignNow {
	c: Campaign;
	reach: number;
	/** the host has reached its goal */
	done: boolean;
}

/**
 * The campaigns in the field. In the story view (`monthly`) `when` is the start of a lunar month and the
 * whole month counts: a host shows from the month it sets out until two months after it arrives, its
 * arrow as long as the road it has covered by the month's end. In the other views the whole year counts
 * and every arrow is drawn whole.
 */
export function campaignsAt(when: number, monthly = false): CampaignNow[] {
	const out: CampaignNow[] = [];
	for (const c of CAMPAIGNS) {
		const [a, b] = campaignSpan(c);
		const last = c.route.length - 1;
		if (!monthly) {
			const y = Math.floor(when);
			if (y >= Math.floor(a) && y <= Math.floor(b)) out.push({ c, reach: last, done: true });
			continue;
		}
		const end = when + MONTH;
		/* a host stays while its last fight burns (Ansi's siege outlasts the march by three months) */
		const gone = Math.max(b + LINGER, ...(c.fights ?? []).map((f) => f.to));
		if (a >= end - 1e-6 || gone < when) continue;
		let reach = last;
		if (c.at?.length === c.route.length && end < b) {
			const t = c.at;
			reach = 0;
			for (let i = 1; i < t.length; i++) {
				if (end >= t[i]) reach = i;
				else {
					reach = i - 1 + Math.max(0, (end - t[i - 1]) / Math.max(1e-6, t[i] - t[i - 1]));
					break;
				}
			}
		}
		out.push({ c, reach, done: end >= b });
	}
	return out;
}

/** A battle burning now: its place, its name and the side that marched to it. */
export interface FireNow {
	key: string;
	at: LonLat;
	en: string;
	ko: string;
	c: Campaign;
}

/**
 * The battles burning: in the story view every fight whose days touch the month; in the other views
 * every fight of the year, and a campaign with no dated fights burns at its goal for its whole span.
 */
export function firesAt(when: number, monthly = false): FireNow[] {
	const out: FireNow[] = [];
	for (const c of CAMPAIGNS) {
		const [a, b] = campaignSpan(c);
		const fights: Fight[] =
			c.fights ?? (c.battle ? [{ at: c.route[c.route.length - 1], from: a, to: b, en: c.battle.en, ko: c.battle.ko }] : []);
		fights.forEach((f, i) => {
			const live = monthly ? f.from < when + MONTH - 1e-6 && f.to >= when : Math.floor(when) >= Math.floor(f.from) && Math.floor(when) <= Math.floor(f.to);
			/* two hosts at one siege (Sabi 660, Pyongyang 668) make one fire */
			if (live && !out.some((o) => o.en === f.en && o.at[0] === f.at[0] && o.at[1] === f.at[1])) out.push({ key: `${c.id}:${i}`, at: f.at, en: f.en, ko: f.ko, c });
		});
	}
	return out;
}
