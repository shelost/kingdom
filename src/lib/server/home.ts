/**
 * Everything the Home hub shows, worked out on the server from the whole
 * chronicle and cast, so the page itself ships a few kilobytes of JSON instead
 * of the multi-megabyte story bundle. Built once per server instance.
 */
import { dev } from '$app/environment';
import { BOOK_PARTS, SHELVES, VOLUMES, restPose } from '$lib/books';
import { lineNear } from '$lib/comicSay';
import { isLoveEpisode } from '$lib/loveEpisodes';
import { stillMood } from '$lib/sceneMood';
import { PARTS, EPISODE_TOTAL, STORY_RANGE } from '$lib/episodeDirectory';
import { storyImg } from '$lib/img';
import { avatarOf, byId, KINGDOMS, nameOf, PROFILES, type Person } from '$lib/people';
import { episodePosterSrc, volumeCover } from '$lib/posters.svelte';
import { episodes, episodeNavLabel, episodeQueryId } from '$lib/reading.svelte';
import { entryId } from '$lib/story';
import { spineColor } from '$lib/spine.svelte';
import { type Block } from '$lib/story';
import { chapters } from '$lib/storyFull';
import { episodeStills, partStills, storyStills } from '$lib/thumbnail.svelte';
import { WORLD_PLACES, WORLD_STILLS, WORLD_WIKI, WORLD_WORDS } from '$lib/worldAtlas';

type Copy = { en: string; ko: string };

export type HomeStill = { src: string; line?: Copy & { name?: string } };

export type HomePart = {
	id: string;
	label: string;
	title: Copy;
	range: string;
	episodes: number;
	/** `?ep=` of the part's first story episode. */
	ep: string | null;
	still: string | null;
	synopsis: Copy | null;
};

export type HomeFace = { id: string; name: string; korean?: string; title?: string; avatar: string; color: string };

export type HomeKingdom = { id: string; label: string; korean?: string; color: string; flag?: string; people: number };

export type HomeVolume = {
	id: string;
	number: number;
	title: Copy;
	cover?: string;
	spine: string;
	ink: string;
	/** Width, height and spine depth, as the read page's shelf has them. */
	size: [number, number, number];
	/** Where the read page's shelf stands it (centre of the book), and its turn. */
	at: [number, number, number];
	yaw: number;
	/** `?ep=` of every episode inside, so the page can find the volume being read. */
	eps: string[];
	/** Which shelf row it stands on (0 = the top, Part I). */
	row: number;
};

/** One board of the read page's shelf: the top of the board, how wide its row of books runs, and its part. */
export type HomeShelf = { y: number; width: number; part: string; title: Copy };

/**
 * A part as the desk calendar shows it: its years, and the year of each episode in it, so the
 * calendar can turn to the part being read and ring the year of the episode.
 */
export type HomeCalendar = {
	label: string;
	title: Copy;
	hanja?: string;
	from: number;
	to: number;
	/** `?ep=` and year of every episode in the part; null where the year is not a number ("Long ago"). */
	eps: [string, number | null][];
};

/** A still from a love scene the default experience can show, and the episode it opens. */
export type HomeRomance = { src: string; ep: string; title: Copy };

export type HomeData = {
	stats: {
		range: string;
		parts: number;
		episodes: number;
		words: number;
		wiki: number;
		stills: number;
		places: number;
		people: number;
	};
	first: { ep: string; label: Copy } | null;
	gallery: HomeStill[];
	parts: HomePart[];
	cast: HomeFace[];
	kingdoms: HomeKingdom[];
	volumes: HomeVolume[];
	shelves: HomeShelf[];
	romance: HomeRomance[];
	/** A love episode's 3:4 key art, for the large frame. */
	poster: HomeRomance | null;
	calendar: HomeCalendar[];
};

const still = (src: string) => storyImg(src, { kind: 'cue', widths: [640] }).src;

const isMortal = (p: Person) => !p.entity;

function flatten(blocks: Block[]): Block[] {
	return blocks.flatMap((b) => (b.kind === 'flashback' ? flatten(b.blocks) : [b]));
}

/** The people who speak most across the chronicle, with a face to show. */
function leadCast(n: number): HomeFace[] {
	const lines = new Map<string, number>();
	for (const chapter of chapters)
		for (const entry of chapter.entries)
			for (const b of flatten(entry.blocks))
				if (b.kind === 'dialogue' && b.person) lines.set(b.person, (lines.get(b.person) ?? 0) + 1);
	const faces: HomeFace[] = [];
	for (const [id] of [...lines].sort((a, b) => b[1] - a[1])) {
		const p = byId.get(id);
		const avatar = p && isMortal(p) ? avatarOf(p) : null;
		if (!p || !avatar) continue;
		faces.push({
			id,
			name: nameOf(p),
			korean: p.korean,
			title: p.title,
			avatar: storyImg(avatar, { kind: 'cue', widths: [384] }).src,
			color: p.color ?? KINGDOMS[p.kingdom]?.color ?? 'var(--gold)'
		});
		if (faces.length === n) break;
	}
	return faces;
}

/**
 * Love scenes the default experience can show: one landscape still from each love episode (♡),
 * a romance still if it has one, then romance stills from the rest; never the Intimate art.
 * Spread evenly across the chronicle.
 */
function romanceStills(n: number): HomeRomance[] {
	const loves: HomeRomance[] = [];
	const others: HomeRomance[] = [];
	for (const chapter of chapters)
		for (const entry of chapter.entries) {
			const eid = entryId(chapter.id, entry.title);
			const ep = episodes.find((e) => e.kind === 'entry' && e.id === eid);
			const shown = episodeStills(entry, eid, 6).filter((t) => !t.slot.nsfw);
			const love = isLoveEpisode(eid);
			const pick = shown.find((t) => stillMood(t.slot) === 'romance') ?? (love ? shown[0] : undefined);
			if (!pick) continue;
			(love ? loves : others).push({
				src: still(pick.src),
				ep: ep ? episodeQueryId(ep) : eid,
				title: ep ? { en: episodeNavLabel(ep, false), ko: episodeNavLabel(ep, true) } : { en: entry.title, ko: entry.title }
			});
		}
	const found = [...loves, ...others];
	if (found.length <= n) return found;
	return Array.from({ length: n }, (_, i) => found[Math.floor(((i + 0.5) * found.length) / n)]);
}

/** The first year in an episode's date ("632", "540–576", "−59–−38"); null for "Long ago" and the like. */
function yearOf(text: string): number | null {
	const m = text.replace(/−/g, '-').match(/^\s*(-?\d+)/);
	return m ? Number(m[1]) : null;
}

/** Love episodes whose key art the home desk hangs, best first. Gotaso's is the one painted for it. */
const POSTER_FIRST = ['five-principles-gotaso', 'goguryeo-tang-war-jumong'];

function lovePoster(): HomeRomance | null {
	const loves = episodes.filter((e) => e.kind === 'entry' && isLoveEpisode(e.id));
	const ranked = [...POSTER_FIRST.map((id) => loves.find((e) => e.id === id)).filter((e) => !!e), ...loves];
	for (const ep of ranked) {
		const src = episodePosterSrc(ep.id);
		if (src) return { src, ep: episodeQueryId(ep), title: { en: episodeNavLabel(ep, false), ko: episodeNavLabel(ep, true) } };
	}
	return null;
}

function buildHome(): HomeData {
	const firstEntry = episodes.find((ep) => ep.kind === 'entry') ?? episodes[0];
	const mortals = PROFILES.filter(isMortal);
	return {
		stats: {
			range: STORY_RANGE,
			parts: PARTS.length,
			episodes: EPISODE_TOTAL,
			words: WORLD_WORDS,
			wiki: WORLD_WIKI,
			stills: WORLD_STILLS,
			places: WORLD_PLACES,
			people: mortals.length
		},
		first: firstEntry
			? {
					ep: episodeQueryId(firstEntry),
					label: { en: episodeNavLabel(firstEntry, false), ko: episodeNavLabel(firstEntry, true) }
				}
			: null,
		gallery: storyStills(16).map(({ slot, src }) => {
			const say = lineNear(slot.id);
			const who = say?.person ? byId.get(say.person) : undefined;
			return {
				src: still(src),
				line: say?.en && say.ko ? { en: say.en, ko: say.ko, name: who ? nameOf(who) : undefined } : undefined
			};
		}),
		parts: PARTS.map((part) => {
			const eps = part.arcs.flatMap((arc) => arc.episodes);
			const lead = eps[0];
			const pic = partStills(part, 1)[0];
			return {
				id: part.id,
				label: part.label,
				title: { en: part.title ?? part.label, ko: part.korean ?? part.title ?? part.label },
				range: part.range,
				episodes: eps.length,
				ep: lead?.queryId ?? null,
				still: pic ? still(pic.src) : null,
				synopsis: lead?.synopsis.en ? lead.synopsis : null
			};
		}),
		cast: leadCast(12),
		kingdoms: (['goguryeo', 'baekje', 'silla'] as const).map((id) => ({
			id,
			label: KINGDOMS[id].label,
			korean: KINGDOMS[id].korean,
			color: KINGDOMS[id].color,
			flag: KINGDOMS[id].flag,
			people: mortals.filter((p) => p.kingdom === id).length
		})),
		volumes: VOLUMES.map((v) => {
			const pose = restPose(v.id);
			return {
				id: v.id,
				number: v.number,
				title: { en: v.title, ko: v.ko || v.title },
				cover: volumeCover(v.id),
				spine: spineColor(v.id),
				ink: v.spineInk,
				size: [v.w, v.h, v.d] as [number, number, number],
				at: pose.position,
				yaw: pose.rotation[1],
				eps: v.chapters.map((c) => c.queryId),
				row: Math.max(0, BOOK_PARTS.findIndex((r) => r.volumes.some((x) => x.id === v.id)))
			};
		}),
		shelves: SHELVES.map((b) => ({
			y: b.y,
			width: b.width,
			part: b.part,
			title: { en: b.partTitle ?? b.part, ko: b.partKorean ?? b.partTitle ?? b.part }
		})),
		romance: romanceStills(3),
		poster: lovePoster(),
		calendar: PARTS.map((part) => {
			const [from, to] = (part.range.match(/-?\d+/g) ?? []).map(Number);
			return {
				label: part.label,
				title: { en: part.title ?? part.label, ko: part.korean ?? part.title ?? part.label },
				hanja: part.hanja,
				from: from ?? 0,
				to: to ?? from ?? 0,
				eps: part.arcs.flatMap((arc) => arc.episodes.map((e): [string, number | null] => [e.queryId, yearOf(e.year)]))
			};
		})
	};
}

let cached: HomeData | null = null;

/** Rebuilt on every request in dev, where the story is edited live. */
export function homeData(): HomeData {
	if (dev) return buildHome();
	return (cached ??= buildHome());
}
