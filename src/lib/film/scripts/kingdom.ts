/**
 * The Paper Kingdom: the prologue film again, with nothing painted flat until the seven.
 * It follows `TIGERS` sentence for sentence. The chariot comes down, and the man in it wakes in
 * the story's own painted pictures, with the gardener standing over him; as the last of them ends
 * the picture goes on in the round, on the rim of a mountain that is really there. Every place
 * after that is the stage's own model of it, seen small and
 * bright like a kingdom on a table: the commandery on the conquered capital, the three
 * first cities reached by diving through cloud out of the relief map, the hall of crowns.
 * The seven carry the book's record and legend beside their pictures.
 */
import { EMOTIONS, type Emotion } from '$lib/prologue/script';
import type { StageSiteId } from '$lib/stage/sites';
import { pektuCast } from '../sets';
import { WAKE_HOUR, WAKE_YEAR } from '../sets/pektu';
import type { CutScene, FilmScript, FilmSet, Fx, MapFocus, MapPaint, PlateMove, Realm, ScriptBeat, Sound, StageShot, Visual } from '../types';

const still = (id: string, move: PlateMove = 'push'): Visual => ({ kind: 'still', id, src: '', move });
const BLACK: Visual = { kind: 'black' };

/** One camera on a 3D site, for a beat outside the scene's own set. */
function cam(site: StageSiteId, view: string, year: number, hour: number, shot: Omit<StageShot, 'view'> = {}, people = true): Visual {
	return { kind: 'stage', site, year, hour, people, shot: { view, ...shot } };
}

/** The tilted relief. The camera eases on from wherever the last map shot left it. */
function land(focus: MapFocus, paint: MapPaint = 'none', o: { lit?: Realm; arrows?: 'draw' | 'hold' | 'fade'; year?: number; names?: boolean } = {}): Visual {
	return { kind: 'peninsula', focus, paint, lit: o.lit, arrows: o.arrows, year: o.year, names: o.names };
}

function card(en: string, ko: string, visual?: Visual, hold?: number, fx?: Fx[], enter?: ScriptBeat['enter'], crest?: ScriptBeat['crest']): ScriptBeat {
	return { kind: 'card', en, ko, visual, hold, fx, enter, crest };
}

function title(en: string, ko: string, visual?: Visual, hold = 2.6, fx?: Fx[]): ScriptBeat {
	return { kind: 'title', en, ko, visual, hold, fx };
}

/** What the score strikes as a beat's picture lands. */
const snd = (beat: ScriptBeat, hit: Sound['hit'], act: Sound['act'], after?: number): ScriptBeat => ({ ...beat, sound: { hit, act, after } });

/* ── the white mountain ─────────────────────────────────────────── */

const PEKTU: FilmSet = { kind: 'stage', site: 'paektu', year: WAKE_YEAR, hour: WAKE_HOUR, look: 'natural', people: false, shots: [{ view: 'wake-gone' }] };

/** A camera on the rim. `act` is what is done there while it looks. */
function wake(view: string, act: string, shot: Omit<StageShot, 'view' | 'act'> = {}): Visual {
	return { kind: 'stage', shot: { view, act, near: 0.06, ...shot } };
}

const snow = (amount: number): Fx[] => [{ id: 'snow', amount }];

/** The gardener's lines, in the field between the living and the dead. Nobody names him. */
function gardener(en: string, ko: string, hold: number, visual?: Visual): ScriptBeat {
	return { kind: 'line', look: 'field', en, ko, hold, visual };
}

/** The fallen man: a thought, or (aloud) the few words he manages. Nobody names him either. */
function him(en: string, ko: string, hold: number, visual?: Visual, aloud = false): ScriptBeat {
	return { kind: 'line', look: aloud ? 'field' : 'thought', en, ko, hold, visual };
}

/** A painted picture between two of the story's own, to carry the eye across. Left out until it is painted. */
function between(id: string, hold: number, move: PlateMove = 'push', fx?: Fx[]): ScriptBeat {
	return { ...card('', '', still(id, move), hold, fx), between: true };
}

/* ── the three ──────────────────────────────────────────────────── */

type City = { site: StageSiteId; year: number; hour: number; view: string; shot: Omit<StageShot, 'view'> };

/**
 * One of the three: the map closes in over where it happened and names the small kingdoms it
 * grew out of, dives into the cloud, and the cloud opens on the city itself coming up out of
 * its ground, with the name over it.
 */
function founding(realm: Realm, focus: MapFocus, where: [string, string], who: [string, string], name: [string, string], city: City, color: string, fx: Fx[] = []): ScriptBeat[] {
	return [
		card(where[0], where[1], land(focus, 'realms', { lit: realm, names: true }), 4.2, fx, 'fade'),
		snd(card(who[0], who[1], cam(city.site, city.view, city.year, city.hour, { build: true, ...city.shot }), 7.4, fx, 'mist', { en: name[0], ko: name[1], color }), 'drum', 'three', 1.5)
	];
}

/* ── the seven ──────────────────────────────────────────────────── */

type Place = { visual: Visual; hold: number };

/**
 * One of the seven. The word, whose it is, the record and the legend are laid over the frame from
 * the book's own notes; under them the place it happens in, then the story's stills.
 */
function feeling(e: Emotion, place: Place, moves: PlateMove[], fx: Fx[], enter: CutScene['enter'] = 'flash'): CutScene {
	const [first, second, third] = e.stills;
	return {
		label: e.en,
		ko: e.ko,
		enter,
		set: { kind: 'still' },
		fx,
		emotion: e.id,
		beats: [
			snd(card('', '', place.visual, place.hold), 'drum', 'feel'),
			card('', '', still(first, moves[0] ?? 'punch'), 3.6, undefined, 'flash'),
			card('', '', still(second, moves[1] ?? 'push'), 3.8, undefined, 'fade'),
			card('', '', still(third, moves[2] ?? 'left'), 3.4, undefined, 'fade')
		]
	};
}

const E = Object.fromEntries(EMOTIONS.map((e) => [e.id, e])) as Record<Emotion['id'], Emotion>;

/** Where each of the seven happens, on the stage's own model of it. */
const PLACE: Record<Emotion['id'], Place> = {
	// the star tower she built, as the first stars she reads come out
	love: { visual: cam('moon', 'tower', 651, 19.25, { dolly: 0.16, orbit: 14 }), hold: 3.4 },
	// the fortress his daughter died in, at the end of its last day
	revenge: { visual: cam('daeya', 'river', 642, 18.6, { dolly: 0.14, orbit: -10 }), hold: 3.2 },
	// its granary, from the yard, that night
	betrayal: { visual: cam('daeya', 'yard', 642, 19.1, { dolly: 0.12, orbit: 16 }), hold: 3.2 },
	// the last king's palace
	greed: { visual: cam('sabi', 'palace', 640, 18.5, { dolly: 0.14, orbit: 12 }), hold: 3.2 },
	// the river the kingdom ends on, as that day goes out behind the hill
	loyalty: { visual: cam('sabi', 'river', 640, 19.2, { dolly: 0.1, orbit: -8 }), hold: 3.2 },
	// the fortress the largest empire on earth went home from
	pride: { visual: cam('ansi', 'board', 645, 7.5, { dolly: 0.12, orbit: 10 }), hold: 3.2 },
	// the hill fort he camped in, the night the star fell
	rage: { visual: cam('moon', 'radiance', 651, 19.4, { dolly: 0.14, orbit: -14 }), hold: 3.4 }
};

export const PAPER_KINGDOM: FilmScript = {
	look: 'diorama',
	live: true,
	score: true,
	casts: { paektu: pektuCast },
	scenes: [],
	cut: [
		{
			label: 'Back when tigers smoked',
			ko: '호랑이 담배 피우던 시절',
			enter: 'fade',
			set: { kind: 'still' },
			beats: [snd({ ...title('Back when tigers used to smoke...', '호랑이 담배 피우던 시절…', BLACK, 3.4), small: true }, 'bell', 'myth')]
		},
		{
			label: 'Heaven',
			ko: '하늘',
			enter: 'fade',
			set: { kind: 'stage', site: 'skypalace', year: 600, hour: 17, look: 'inkcolor', people: false, shots: [{ view: 'highest', dolly: 0.12, orbit: 16, rise: 0.1 }] },
			fx: [{ id: 'motes', amount: 0.65, color: '#ffe7a8' }],
			beats: [
				snd(card('', '', cam('skypalace', 'highest', 600, 17, { dolly: 0.14, orbit: 16, rise: 0.1, fov: 46 }, false), 3.6, [{ id: 'stars', amount: 1 }]), 'gong', 'myth'),
				card('', '', cam('skypalace', 'isles', 600, 17, { dolly: 0.2, orbit: -16, fov: 50 }, false), 2.8, undefined, 'fly'),
				// the drum is the mountain
				snd(card('Heaven sent down a man to the earth.', '하늘이 사람 하나를 땅으로 내려보냈다.', { kind: 'descent' }, 10.5, [{ id: 'motes', amount: 0.35, color: '#ffe2a0' }], 'fade'), 'drum', 'fall', 8.75)
			]
		},
		{
			// the waking, in the story's own painted pictures: through his eyes first, then beside him
			label: 'The gardener',
			ko: '정원사',
			enter: 'wake',
			set: { kind: 'still' },
			beats: [
				{ ...him('W-where am I…?', '어, 어디지… 여기가…?', 2.6, still('prologue-wake-shadow', 'pull')), fx: snow(0.55) },
				between('prologue-wake-face', 2.4, 'push', snow(0.45)),
				gardener('There you are.', '왔구나.', 2.6, still('prologue-wake-below', 'push')),
				gardener('Smell. Soul-Whole. The last one.', '맡아. 혼살이꽃. 맨 마지막이야.', 3.2, still('prologue-wake-crouch', 'push')),
				between('prologue-wake-kneel', 2.2, 'left', snow(0.35)),
				card('', '', still('prologue-wake-smell', 'push'), 2.6, [{ id: 'scent', amount: 1.1, color: '#f0e2a8', at: [0.42, 0.5] }]),
				between('prologue-wake-eyes', 1.9, 'push'),
				snd(gardener('Awake. Good.', '깨어났네. 됐다.', 2.6, still('prologue-wake-rise', 'rise')), 'bell', 'myth'),
				between('prologue-wake-pair', 2.6, 'left', snow(0.4)),
				between('prologue-wake-walk', 2.3, 'push', snow(0.4)),
				{ ...him('……', '……', 3, still('prologue-wake-look', 'left')), fx: snow(0.4) },
				// said to the picture before it, until its own is painted
				{ ...him('Thank you…', '고맙구나…', 2.2, still('prologue-wake-thanks', 'push'), true), fx: snow(0.4) },
				{ ...him('…Hm?', '…응?', 2.6, still('prologue-wake-gone', 'push'), true), fx: snow(0.3) }
			]
		},
		{
			// and the last picture goes on in the round: the same snow, the flower, the man at the lip, and the mountain under him
			label: 'The white mountain',
			ko: '흰 산',
			enter: 'fade',
			set: PEKTU,
			fx: snow(0.45),
			beats: [
				card('', '', wake('wake-gone', 'turn', { dolly: 0.07 }), 3.6),
				// the painted picture of him above the lake, alive: the wind in his hair, the ice moving on the water
				card('', '', wake('wake-look', 'alone', { dolly: 0.03, rise: 0.02 }), 4.6, snow(0.45), 'fly'),
				// and out, until the whole mountain stands in the cloud
				snd(card('', '', { kind: 'stage', shot: { view: 'board', act: 'alone', dolly: -0.06, orbit: 8 } }, 5.4, snow(0.4), 'fly'), 'gong', 'myth', 0.8)
			]
		},
		{
			label: 'The first kingdom',
			ko: '첫 나라',
			enter: 'fly',
			set: PEKTU,
			beats: [
				snd(card(
					'He fell in love with a woman and produced a son, who established the first kingdom.',
					'그는 한 여인과 사랑에 빠져 아들을 낳았고, 그 아들이 첫 나라를 세웠다.',
					{ kind: 'stage', shot: { view: 'rim', act: 'after', dolly: 0.1, orbit: 22, rise: 0.05 } },
					7.2,
					[
						{ id: 'petals', amount: 0.85, color: '#f3e2b0' },
						{ id: 'scent', amount: 1.15, color: '#f0e2a8', at: [0.5, 0.36] }
					]
				), 'bell', 'myth'),
				snd(card(
					'He ruled as the Wanggum — the King for All, and established cordial relations with all peoples, north, south, east, west.',
					'그는 왕검, 곧 모두의 왕으로 다스리며 동서남북 모든 백성과 사이좋게 지냈다.',
					// his land inks out from its capital in gold, and his roads go out to the four quarters
					land('wide', 'first', { arrows: 'draw' }),
					9.4,
					[{ id: 'wisps', amount: 0.55, color: '#e7c56a' }],
					'mist'
				), 'gong', 'myth', 1.2)
			]
		},
		{
			label: '108 BC',
			ko: '기원전 108년',
			enter: 'fade',
			set: { kind: 'still' },
			beats: [
				snd({ ...title('108 BC', '기원전', BLACK, 2.6, [{ id: 'embers', amount: 0.35, color: '#ff8a3d' }]), roll: { from: -100, to: -108, span: 2.2 } }, 'roll', 'fall'),
				snd(card(
					'Then... invasion! A new Emperor arose in the west, sent an army, and destroyed the kingdom.',
					'그러다… 침략! 서쪽에서 새 황제가 일어나 군대를 보내 그 나라를 무너뜨렸다.',
					// the conquered capital under the conqueror's banners, its watch fires lit against the dusk
					cam('pyongyang', 'drum-whole', 32, 18.6, { dolly: 0.26, orbit: -16, rise: 0.03 }),
					7,
					[
						{ id: 'speed', amount: 0.9, color: '#1a0806' },
						{ id: 'embers', amount: 1.3, color: '#ff8a3d' },
						{ id: 'rain', amount: 0.6 }
					],
					'flash'
				), 'drum', 'fall', 0.25),
				card(
					'The people fled in all directions as refugees, establishing dozens of small new kingdoms.',
					'백성은 사방으로 흩어져 피란길에 올랐고, 수십 개의 작은 나라를 새로 세웠다.',
					land('wide', 'found', { arrows: 'draw', names: true }),
					10.4,
					[{ id: 'snow', amount: 0.35 }],
					'fade'
				),
				// down over the south, where most of them stood, as the roads they came by fade…
				card('', '', land('south', 'statelets', { arrows: 'fade', names: true }), 2.6),
				// …and every one of them named, held so the names can be read
				card('', '', land('south', 'statelets', { names: true }), 5.4)
			]
		},
		{
			label: 'Three kingdoms',
			ko: '세 나라',
			enter: 'cut',
			set: { kind: 'still' },
			beats: [
				card('Eventually, three great kingdoms arose among them.', '마침내 그 가운데 세 큰 나라가 일어섰다.', land('wide', 'rise', { names: true }), 7.2),
				...founding(
					'silla',
					'southeast',
					['In the plains of the southeast...', '동남쪽 들판에서는…'],
					['Six Elders elected a new leader to form the kingdom of Silla.', '여섯 촌장이 새 지도자를 뽑아 신라를 세웠다.'],
					['Silla', '신라'],
					{ site: 'moon', year: 500, hour: 6.6, view: 'board', shot: { dolly: 0.2, orbit: 12, rise: 0.04 } },
					'#7eb6f5',
					[{ id: 'motes', amount: 0.45, color: '#9ec4ff' }]
				),
				...founding(
					'goguryeo',
					'north',
					['In the mountains of the north...', '북쪽 산골에서는…'],
					['Five Tribes came together to form the kingdom of Goguryeo.', '다섯 부족이 모여 고구려를 세웠다.'],
					['Goguryeo', '고구려'],
					{ site: 'jolbon', year: -37, hour: 9, view: 'mesa', shot: { dolly: 0.18, orbit: -12, rise: 0.03 } },
					'#e24b4b',
					[{ id: 'snow', amount: 0.35 }]
				),
				...founding(
					'baekje',
					'southwest',
					['In the coasts of the southwest...', '서남쪽 바닷가에서는…'],
					['Ten Attendants migrated down to form the kingdom of Baekje.', '열 신하가 남쪽으로 내려와 백제를 세웠다.'],
					['Baekje', '백제'],
					// the walled city on the river flat, in the gold of a late afternoon
					{ site: 'wirye', year: 470, hour: 16.3, view: 'city', shot: { dolly: 0.14, orbit: 10, rise: 0.04 } },
					'#e2c15a',
					[{ id: 'motes', amount: 0.3, color: '#e7d7b0' }]
				),
				snd(card('Together, they came to be known as Samhan (the Three Hans).', '이 세 나라를 함께 일러 삼한이라 했다.', land('wide', 'realms'), 6.2, [{ id: 'motes', amount: 0.35, color: '#f4e2a8' }], 'mist'), 'gong', 'three', 1.4)
			]
		},
		{
			label: '7th Century AD',
			ko: '7세기',
			enter: 'fade',
			set: { kind: 'still' },
			beats: [
				snd({ ...title('', '', BLACK, 4.4, [{ id: 'stars', amount: 0.8 }]), roll: { from: -108, to: 632, span: 6.6 } }, 'bell', 'age'),
				card(
					'Samhan has been split into Three Kingdoms for centuries. However, there remained a hope in the hearts of the common folk, that someday a new King for All would emerge and unite the people.',
					'삼한은 수백 년째 세 나라로 갈라져 있다. 그러나 백성의 마음속에는 희망 하나가 남아 있었다. 언젠가 새로운 모두의 왕이 나타나 사람들을 하나로 묶으리라는.',
					land('wide', 'year', { year: 632 }),
					8.2,
					undefined,
					'fade'
				),
				snd(card(
					'And... perhaps by fate? A new generation arises to meet the age.',
					'그리고… 운명이었을까? 새로운 세대가 그 시대를 맞으러 일어선다.',
					// the capital they are born into, as the lamps come on…
					cam('moon', 'board', 651, 18.75, { dolly: 0.2, orbit: -14, rise: 0.05 }),
					4.6,
					[{ id: 'stars', amount: 1.2 }],
					'mist'
				), 'roll', 'age', 1.2),
				// …and the yard its young train in
				card('', '', cam('moon', 'hwarang', 651, 18.75, { dolly: 0.14, orbit: 12 }), 3.4, [{ id: 'stars', amount: 1.2 }], 'fly')
			]
		},
		feeling(E.love, PLACE.love, ['punch', 'orbit', 'push'], [
			{ id: 'petals', amount: 1, color: '#e7a0b0' },
			{ id: 'motes', amount: 0.4, color: '#ffd2dc' }
		]),
		feeling(E.revenge, PLACE.revenge, ['punch', 'punch', 'left'], [
			{ id: 'embers', amount: 1.1, color: '#ff7a32' },
			{ id: 'heartbeat', amount: 0.45 }
		]),
		feeling(E.betrayal, PLACE.betrayal, ['punch', 'punch', 'right'], [
			{ id: 'heartbeat', amount: 0.9 },
			{ id: 'embers', amount: 1.2, color: '#ff8a3d', at: [0.5, 0.85] },
			{ id: 'flicker', amount: 0.6 }
		]),
		feeling(E.greed, PLACE.greed, ['punch', 'rise', 'left'], [
			{ id: 'flicker', amount: 0.55 },
			{ id: 'embers', amount: 0.7, color: '#f0c060', at: [0.5, 0.8] },
			{ id: 'motes', amount: 0.45, color: '#ffd98a' }
		]),
		feeling(E.loyalty, PLACE.loyalty, ['punch', 'push', 'right'], [
			{ id: 'rain', amount: 0.65 },
			{ id: 'motes', amount: 0.35, color: '#e6c86a' }
		]),
		feeling(E.pride, PLACE.pride, ['punch', 'orbit', 'rise'], [
			{ id: 'snow', amount: 0.5 },
			{ id: 'embers', amount: 0.7, color: '#ff5a3a' }
		]),
		feeling(E.rage, PLACE.rage, ['punch', 'push', 'punch'], [
			{ id: 'flicker', amount: 0.8 },
			{ id: 'embers', amount: 0.8, color: '#f3e6b8', at: [0.5, 0.15] }
		]),
		{
			label: 'The King for All',
			ko: '왕검',
			enter: 'iris',
			// the hall is shown sharp: the miniature's soft focus would melt the crowns it is there to show
			set: { kind: 'stage', site: 'crowns', year: 500, look: 'natural', people: false, shots: [{ view: 'board' }] },
			fx: [
				{ id: 'stars', amount: 1 },
				{ id: 'wisps', amount: 0.4, color: '#e7c56a' }
			],
			beats: [
				snd(card(
					'This is the story of every emotion humans can feel, encapsulated like never before.',
					'이것은 인간이 느낄 수 있는 모든 감정의 이야기다. 일찍이 없던 방식으로 담아낸.',
					{ kind: 'stage', shot: { view: 'board', dolly: 0.12, orbit: -10 } },
					5
				), 'bell', 'crown'),
				card(
					'This is the story we’ve all heard of before, but never quite like this.',
					'우리 모두 한 번쯤 들어 본 이야기. 그러나 이런 이야기는 처음일 것이다.',
					{ kind: 'stage', shot: { view: 'board', dolly: 0.3, orbit: 12, rise: -0.04 } },
					5,
					undefined,
					'fly'
				),
				snd(card(
					'This is the story to crown the new leader to lead the people out from the darkness.',
					'어둠 속에서 백성을 이끌어 낼 새 지도자에게 왕관을 씌우는 이야기.',
					{ kind: 'stage', shot: { view: 'row-0', dolly: 0.1, orbit: 18 } },
					5.8,
					undefined,
					'fly'
				), 'roll', 'crown'),
				snd(title('The King for All!', '삼한왕검!', { kind: 'stage', shot: { view: 'row-0', dolly: 0.34, orbit: -24 } }, 5, [{ id: 'stars', amount: 1.4 }]), 'gong', 'crown')
			]
		}
	]
};
