/**
 * Everything the Home hub shows, worked out on the server from the whole
 * chronicle and cast, so the page itself ships a few kilobytes of JSON instead
 * of the multi-megabyte story bundle. Built once per server instance.
 */
import { dev } from '$app/environment';
import { VOLUMES } from '$lib/books';
import { lineNear } from '$lib/comicSay';
import { PARTS, EPISODE_TOTAL, STORY_RANGE } from '$lib/episodeDirectory';
import { storyImg } from '$lib/img';
import { avatarOf, byId, KINGDOMS, nameOf, PROFILES, type Person } from '$lib/people';
import { volumeCover } from '$lib/posters.svelte';
import { episodes, episodeNavLabel, episodeQueryId } from '$lib/reading.svelte';
import { spineColor } from '$lib/spine.svelte';
import { type Block } from '$lib/story';
import { chapters } from '$lib/storyFull';
import { partStills, storyStills } from '$lib/thumbnail.svelte';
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

export type HomeVolume = { id: string; number: number; title: Copy; cover?: string; spine: string; ink: string };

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
		volumes: VOLUMES.slice(0, 12).map((v) => ({
			id: v.id,
			number: v.number,
			title: { en: v.title, ko: v.ko || v.title },
			cover: volumeCover(v.id),
			spine: spineColor(v.id),
			ink: v.spineInk
		}))
	};
}

let cached: HomeData | null = null;

/** Rebuilt on every request in dev, where the story is edited live. */
export function homeData(): HomeData {
	if (dev) return buildHome();
	return (cached ??= buildHome());
}
