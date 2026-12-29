/**
 * The notable tombs on the map (Heewon, 2026-12-10: "add notable tomb sites, researching the shape of
 * the tombs"). Each stands as a small model of its own kind of tomb, the way the forts stand as castles:
 * Goguryeo's stepped stone pyramids, the square and round earth mounds over painted chambers, Silla's
 * great round and double mounds, the late Silla kerbs of zodiac stones, Gaya's ridges of mounds, the
 * keyhole tombs of the Yeongsan, Baekje's brick vault, the dolmens, and Munmu's rock in
 * the sea.
 *
 * Measures are metres from the surveys (the note says where they disagree). The map draws each tomb far
 * larger than life, as a sign, but keeps its proportions; heights are raised a little so a mound reads.
 * `sure`: `record` (dug or standing, and who lies there is written), `approx` (the site is sure but
 * whose it is, or its exact measure, is a reading), `story` (legend).
 */
import type { Person } from '$lib/people';
import { TOMB_TEXT, type Buried, type TombIdent } from '$lib/tombText';
import DATA from '$world/map/tombs';
export type TombSide = 'goguryeo' | 'baekje' | 'silla' | 'gaya' | 'mahan' | 'gojoseon';

/** A mound's place in a group, in metres from the group's middle (+x east, +z south), with its diameter and height. */
export type Mound = [x: number, z: number, d: number, h: number];

export type TombShape =
	/** Stepped stone pyramid (계단식 돌무지무덤): square tiers of dressed or rough stone. */
	| { kind: 'stepped'; side: number; h: number; tiers: number; stone: 'dressed' | 'rubble'; buttress?: boolean; chamber?: boolean; stele?: [x: number, z: number]; companion?: [x: number, z: number] }
	/** A truncated square earth mound (방대형 봉토), over a stone chamber; `kerb` a dressed stone foot; `passage` the stone-lined way to the door; `mural` the painted chamber's glow at the door. */
	| { kind: 'square'; side: number; h: number; top: number; kerb?: boolean; passage?: boolean; mural?: boolean }
	/** Round earth mounds, one or a group. `kerb`: the stone foot; `rail` a stone railing; `stele` a turtle-borne stele in front; `door` the opened passage; `trees` a ring of pines; `serpent` the great snake of the Five Tombs; `table` the stone offering table and lantern of a kept tomb. */
	| { kind: 'round'; mounds: Mound[]; kerb?: 'natural' | 'zodiac' | 'two-tier'; rail?: boolean; stele?: [x: number, z: number]; door?: 'brick'; wall?: number; ridge?: boolean; trees?: number; serpent?: boolean; table?: boolean }
	/** Two round mounds joined back to back (표형분, the gourd), north and south. */
	| { kind: 'gourd'; length: number; width: number; h: number; others?: Mound[] }
	/** Keyhole (전방후원형): a round mound behind, a square front, terraced; `moats` rings of water. */
	| { kind: 'keyhole'; length: number; d: number; front: number; h: number; tiers: number; moats: number }
	/** Dolmens: `table` (northern, four walls under a cap) or `board` (southern, a cap on low stones), `n` of them. */
	| { kind: 'dolmen'; style: 'table' | 'board'; n: number; spread: number }
	/** Munmu's rock in the East Sea: a ring of rocks round a pool cut in a cross, a slab under the water. */
	| { kind: 'searock'; d: number };

export type Tomb = {
	id: string;
	en: string;
	ko: string;
	hanja?: string;
	lon: number;
	lat: number;
	/** The year it was raised (a reading where the record gives none). It stands from then on. */
	from: number;
	side: TombSide;
	sure: 'record' | 'approx' | 'story';
	/** 1: drawn at every distance. 2: only once the view comes close (a tomb crowded by a greater one nearby). */
	rank: 1 | 2;
	/** Who lies there, if the chronicle has a page for them. */
	who?: string;
	/** Other names a reader may search by. */
	aliases?: string[];
	shape: TombShape;
	/** What it looks like and how we know; record, reading and invention marked. */
	note: string;
};

/** A ridge of mounds, biggest at the crest, as Gaya laid its kings along the hilltops. Seeded, so it never shifts. */
function ridge(n: number, len: number, big: number, seed: number, bend = 0.2): Mound[] {
	let s = seed;
	const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
	const out: Mound[] = [];
	for (let i = 0; i < n; i++) {
		const t = i / (n - 1) - 0.5;
		const crest = 1 - Math.abs(t) * 1.3;
		const d = big * (0.35 + 0.65 * crest) * (0.75 + rnd() * 0.4);
		out.push([t * len, Math.sin(t * Math.PI) * len * bend + (rnd() - 0.5) * big * 0.5, d, d * (0.2 + rnd() * 0.05)]);
	}
	return out;
}

export const TOMBS: Tomb[] = DATA?.tombs ?? [];


const KIND_EN: Record<TombShape['kind'], string> = {
	stepped: 'Stepped stone pyramid',
	square: 'Square earth mound',
	round: 'Round earth mound',
	gourd: 'Double round mound',
	keyhole: 'Keyhole tomb',
	dolmen: 'Dolmens',
	searock: 'Tomb in the sea'
};
export const tombKind = (t: Tomb) => KIND_EN[t.shape.kind];
export const tombWiki = (id: string) => `tomb-${id}`;

const KINGDOM: Record<Tomb['side'], Person['kingdom']> = DATA?.nationOf ?? {};
/** How sure we are whose tomb it is — the four marks on a tomb's card (Heewon, 2026-12-11). */
export const IDENT: Record<TombIdent, { en: string; ko: string; hint: string; color: string }> = {
	confirmed: { en: 'Confirmed', ko: '확인', hint: 'A known figure, named by an inscription or by the histories with nothing against it.', color: '#2f8f5b' },
	speculation: { en: 'Speculation', ko: '추정', hint: 'A known figure, but the naming is the scholars’ (or tradition’s) reading.', color: '#c8932b' },
	legend: { en: 'Legend', ko: '전승', hint: 'Only the old stories say who lies here.', color: '#8a5fbf' },
	unknown: { en: 'Unknown', ko: '미상', hint: 'A real tomb of someone nobody can name.', color: '#7b8591' }
};
const when = (y: number) => (y < 0 ? `c. ${-y} BCE` : `c. ${y}`);

/** The tombs a person lies in (or is said to), for the backlink on their own page. */
export const TOMBS_OF = new Map<string, { tomb: Tomb; b: Buried }[]>();
for (const t of TOMBS)
	for (const b of TOMB_TEXT[t.id]?.buried ?? [])
		if (b.id) TOMBS_OF.set(b.id, [...(TOMBS_OF.get(b.id) ?? []), { tomb: t, b }]);

/** A wiki article for every tomb: its 3D model as the picture, the tomb, who lies there, how sure we are, and its timeline. */
export const TOMB_PROFILES: Person[] = TOMBS.map((t) => {
	const x = TOMB_TEXT[t.id];
	return {
		id: tombWiki(t.id),
		name: t.en,
		korean: t.ko,
		hanja: t.hanja,
		title: `${tombKind(t)} · tomb`,
		entity: 'place',
		kingdom: KINGDOM[t.side],
		model: `tomb:${t.id}`,
		summary: x?.summary,
		tagline: `${tombKind(t)}, ${when(t.from)}. ${x ? x.lies.en + '. ' : ''}${x ? IDENT[x.ident].en : 'Unknown'}.`,
		arc: x?.story ?? t.note,
		events: x?.events,
		tags: ['tomb'],
		aliases: [t.en, t.ko, ...(t.hanja ? [t.hanja] : []), ...(t.aliases ?? [])]
	};
});

/** What a tomb's card says under its name: how sure, who lies there, and the regnal number of the first king or queen. */
export function tombPlaque(wikiId: string): { ident: TombIdent; who: string; whoKo: string; more: number; id?: string; n?: number; ids: string[] } | null {
	const t = TOMBS.find((x) => tombWiki(x.id) === wikiId);
	const x = t && TOMB_TEXT[t.id];
	if (!t || !x) return null;
	const first = x.buried[0];
	return { ident: x.ident, who: first?.en ?? x.lies.en, whoKo: first?.ko ?? x.lies.ko, more: Math.max(0, x.buried.length - 1), id: first?.id, n: first?.n, ids: x.buried.flatMap((b) => (b.id ? [b.id] : [])) };
}
