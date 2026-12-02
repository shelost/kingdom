/**
 * Nation flag badges — SVG chips under episode titles, and on nation profiles.
 * Files live in /static/flag_*.svg.
 */

import { staticAsset } from '$lib/staticAsset.svelte';

export const FLAG_IDS = [
	'silla',
	'baekje',
	'goguryeo',
	'tang',
	'wa',
	'gaya',
	'tamla',
	'laterbaekje',
	'latergoguryeo',
	'majin',
	'taebong',
	'goryeo'
] as const;

export type FlagId = (typeof FLAG_IDS)[number];

export const FLAG_LABEL: Record<FlagId, { label: string; ko: string }> = {
	silla: { label: 'Silla', ko: '신라' },
	baekje: { label: 'Baekje', ko: '백제' },
	goguryeo: { label: 'Goguryeo', ko: '고구려' },
	tang: { label: 'the West', ko: '서국' },
	wa: { label: 'the East', ko: '동국' },
	gaya: { label: 'Gaya', ko: '가야' },
	tamla: { label: 'Tamla', ko: '탐라' },
	laterbaekje: { label: 'Later Baekje', ko: '후백제' },
	latergoguryeo: { label: 'Later Goguryeo', ko: '후고구려' },
	majin: { label: 'Majin', ko: '마진' },
	taebong: { label: 'Taebong', ko: '태봉' },
	goryeo: { label: 'Goryeo', ko: '고려' }
};

/** SVG for the first age. The later kingdoms were drawn as PNG and never added here. */
const FLAG_FILE: Record<FlagId, string> = {
	silla: '/flag_silla.svg',
	baekje: '/flag_baekje.svg',
	goguryeo: '/flag_goguryeo.svg',
	tang: '/flag_tang.svg',
	wa: '/flag_wa.svg',
	gaya: '/flag_gaya.svg',
	tamla: '/flag_tamla.svg',
	laterbaekje: '/flag_baekje_later.png',
	latergoguryeo: '/flag_goguryeo_later.png',
	majin: '/flag_majin.png',
	taebong: '/flag_taebong.png',
	goryeo: '/flag_goryeo.png'
};

/** badge token → flag id. Legacy emoji kingdom markers map here too. */
const TOKEN: Record<string, FlagId> = {
	'silla': 'silla',
	'baekje': 'baekje',
	'goguryeo': 'goguryeo',
	'tang': 'tang',
	'wa': 'wa',
	'yamato': 'wa',
	'gaya': 'gaya',
	'tamla': 'tamla',
	'laterbaekje': 'laterbaekje',
	'later goguryeo': 'latergoguryeo',
	'latergoguryeo': 'latergoguryeo',
	'majin': 'majin',
	'taebong': 'taebong',
	'goryeo': 'goryeo',
	// legacy emoji / glyphs used as kingdom chips
	'🌙': 'silla',
	'🟡': 'baekje',
	'⚙️': 'goguryeo',
	'唐': 'tang',
	'🇨🇳': 'tang',
	'🌸': 'wa',
	'🟣': 'gaya',
	'🟠': 'tamla'
};

export function flagSrc(id: FlagId): string {
	const file = FLAG_FILE[id];
	return staticAsset(file) ?? file;
}

/** If this badge string is a nation flag, return its id; else null. */
export function flagOf(badge: string): FlagId | null {
	const raw = badge.trim();
	if (!raw) return null;
	// explicit: flag:silla / @silla
	const m = raw.match(/^(?:flag:|@)([a-z]+)$/i);
	if (m) {
		const id = m[1].toLowerCase() as FlagId;
		return FLAG_IDS.includes(id) ? id : null;
	}
	return TOKEN[raw] ?? null;
}

export function isFlagBadge(badge: string): boolean {
	return flagOf(badge) != null;
}
