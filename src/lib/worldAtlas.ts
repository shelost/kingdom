/**
 * A live census of the contained universe — one place that names every room
 * the app already has, with counts taken from the same files the rooms read.
 * No parallel CMS: if a number moves, this page moves.
 */
import { BATTLES } from '$lib/battles';
import { VOLUMES } from '$lib/books';
import { PARTS, EPISODE_TOTAL } from '$lib/episodeDirectory';
import { LEITMOTIFS } from '$lib/leitmotifs';
import { PROFILES, type Person } from '$lib/people';
import { PLACES } from '$lib/places';
import { CHART_NODES } from '$lib/relations';
import { IMAGES as RESEARCH_IMAGES } from '$lib/research';
import { SCENES } from '$lib/scenes';
import { chapters } from '$lib/storyWithImages';
import BLADES from '$world/wiki/by/blades';
import { kindOf, WIKI_KINDS, WIKI_TOTAL } from '$lib/wiki';
import { wikiBookCount, type WikiBookId } from '$lib/wikiBooks';

export type WorldCopy = { en: string; ko: string };

export type WorldDoor = {
	href: string;
	icon: string;
	title: WorldCopy;
	lede: WorldCopy;
	count?: number;
	unit?: WorldCopy;
};

export type WorldLayer = {
	id: string;
	title: WorldCopy;
	note: WorldCopy;
	doors: WorldDoor[];
};

export type WorldKingdom = {
	id: Person['kingdom'];
	label: string;
	korean?: string;
	color: string;
	flag?: string;
	people: number;
};

export type WorldKindRow = {
	id: WikiBookId;
	title: string;
	ko: string;
	count: number;
	href: string;
};

function stillsWithArt(): number {
	let n = 0;
	for (const ch of chapters) {
		for (const entry of ch.entries) {
			for (const im of entry.images ?? []) {
				if (im.hidden) continue;
				if (im.tempImage || im.src) n += 1;
			}
		}
	}
	return n;
}

function wordsInBook(): number {
	let n = 0;
	for (const part of PARTS) {
		for (const arc of part.arcs) {
			for (const ep of arc.episodes) n += ep.words;
		}
	}
	return n;
}
export const WORLD_EPISODES = EPISODE_TOTAL;
export const WORLD_WORDS = wordsInBook();
export const WORLD_VOLUMES = VOLUMES.length;
export const WORLD_WIKI = WIKI_TOTAL;
export const WORLD_STILLS = stillsWithArt();
export const WORLD_PLACES = Object.values(PLACES).filter((p) => p.kind !== 'room').length;
export const WORLD_ROOMS = Object.values(PLACES).filter((p) => p.kind === 'room').length;
export const WORLD_BATTLES = Object.keys(BATTLES).length;
/** Named swords; blades that share one page count one by one. */
export const WORLD_SWORDS =
	PROFILES.filter((p) => p.entity === 'sword').length +
	Object.values(BLADES as Record<string, unknown[]>).reduce((n, set) => n + set.length - 1, 0);
export const WORLD_SCENES = SCENES.length;
export const WORLD_MOTIFS = Object.keys(LEITMOTIFS).length;
export const WORLD_RESEARCH = RESEARCH_IMAGES.length;
export const WORLD_BONDS = CHART_NODES.length;

/** Kind labels used in the census line under wiki doors. */
export const WORLD_KIND_TOTALS = Object.fromEntries(WIKI_KINDS.map((k) => [k.id, wikiBookCount(k.id)])) as Record<
	string,
	number
>;
