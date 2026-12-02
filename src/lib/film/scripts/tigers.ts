/**
 * Back When Tigers Smoked. The book's own sentences, staged: one quiet line on
 * black, a chariot falls out of heaven onto the white mountain and
 * its rider wakes to a gardener holding out a flower, the old kingdom falls,
 * the small kingdoms ink themselves onto the peninsula one by one, and the
 * three great ones rise over them. The gods stay a hint and are not named; the
 * man in the chariot is not named either.
 */
import type { StageSiteId } from '$lib/stage/sites';
import type { CutScene, FilmScript, Fx, MapFocus, MapPaint, PlateMove, Realm, ScriptBeat, StageShot, Visual } from '../types';
import type { PaperId } from '../paper/scenes';

const still = (id: string, move: PlateMove = 'push'): Visual => ({ kind: 'still', id, src: '', move });
const paper = (scene: PaperId): Visual => ({ kind: 'paper', scene });
const BLACK: Visual = { kind: 'black' };

/** One camera on a 3D site, for a beat that leaves the scene's set. */
function cam(
	site: StageSiteId,
	view: string,
	year: number,
	hour: number,
	shot: Omit<StageShot, 'view'> = {}
): Visual {
	return { kind: 'stage', site, year, hour, shot: { view, ...shot } };
}

/** The tilted relief. The camera eases on from wherever the last map shot left it. */
function land(focus: MapFocus, paint: MapPaint = 'none', o: { lit?: Realm; arrows?: 'draw' | 'hold' | 'fade'; year?: number } = {}): Visual {
	return { kind: 'peninsula', focus, paint, lit: o.lit, arrows: o.arrows, year: o.year };
}

function card(en: string, ko: string, visual?: Visual, hold?: number, fx?: Fx[], enter?: ScriptBeat['enter'], crest?: ScriptBeat['crest']): ScriptBeat {
	return { kind: 'card', en, ko, visual, hold, fx, enter, crest };
}

function title(en: string, ko: string, visual?: Visual, hold = 2.6, fx?: Fx[]): ScriptBeat {
	return { kind: 'title', en, ko, visual, hold, fx };
}

/** The gardener's lines, in the field between the living and the dead. Nobody names him. */
function gardener(en: string, ko: string, hold: number, visual?: Visual): ScriptBeat {
	return { kind: 'line', look: 'field', en, ko, hold, visual };
}

/** The fallen man, through his own eyes: a thought, or (aloud) the few words he manages. Nobody names him either. */
function him(en: string, ko: string, hold: number, visual?: Visual, aloud = false): ScriptBeat {
	return { kind: 'line', look: aloud ? 'field' : 'thought', en, ko, hold, visual };
}

/** A real line from the story, in the speaker's own mouth. */
function say(person: string, en: string, ko: string, visual?: Visual, fx?: Fx[], enter?: ScriptBeat['enter']): ScriptBeat {
	return { kind: 'line', person, en, ko, visual, fx, enter };
}

/**
 * One of the three: the map zooms in under where it happened, dives through cloud into
 * the shadow box while the line says who did it, and the name stands over the palace as it rises.
 */
function founding(
	realm: Realm,
	focus: MapFocus,
	where: [string, string],
	who: [string, string],
	name: [string, string],
	box: PaperId,
	color: string,
	fx: Fx[] = []
): ScriptBeat[] {
	return [
		card(where[0], where[1], land(focus, 'realms', { lit: realm }), 2.4, fx, 'fade'),
		card(who[0], who[1], paper(box), 6.2, undefined, 'mist', { en: name[0], ko: name[1], color })
	];
}

const SKY = { kind: 'stage' as const, site: 'skypalace' as const, year: 600, hour: 17, look: 'inkcolor' as const, people: false, shots: [{ view: 'highest', dolly: 0.12, orbit: 16, rise: 0.1 }] };

export const TIGERS: FilmScript = {
	look: 'watercolor',
	scenes: [],
	cut: [
		{
			label: 'Back when tigers smoked',
			ko: '호랑이 담배 피우던 시절',
			enter: 'fade',
			set: { kind: 'still' },
			fx: [],
			beats: [{ ...title('Back when tigers used to smoke...', '호랑이 담배 피우던 시절…', BLACK, 3.4), small: true }]
		},
		{
			label: 'Heaven',
			ko: '하늘',
			enter: 'fade',
			set: SKY,
			fx: [{ id: 'motes', amount: 0.65, color: '#ffe7a8' }],
			beats: [
				card('', '', cam('skypalace', 'highest', 600, 17, { dolly: 0.14, orbit: 16, rise: 0.1, fov: 46 }), 3.6, [{ id: 'stars', amount: 1 }]),
				card('', '', cam('skypalace', 'isles', 600, 17, { dolly: 0.2, orbit: -16, fov: 50 }), 2.8, undefined, 'fly'),
				card(
					'Heaven sent down a man to the earth.',
					'하늘이 사람 하나를 땅으로 내려보냈다.',
					{ kind: 'descent' },
					10.5,
					[{ id: 'motes', amount: 0.35, color: '#ffe2a0' }],
					'fade'
				)
			]
		},
		{
			label: 'The gardener',
			ko: '정원사',
			enter: 'wake',
			set: { kind: 'still' },
			fx: [],
			beats: [
				{ ...him('W-where am I…?', '어, 어디지… 여기가…?', 2.6, still('prologue-wake-shadow', 'pull')), fx: [{ id: 'snow', amount: 0.55 }] },
				card('', '', still('prologue-wake-face', 'push'), 2.4, [{ id: 'snow', amount: 0.45 }]),
				gardener('There you are.', '왔구나.', 2.6, still('prologue-wake-below', 'push')),
				gardener('Smell. Soul-Whole. The last one.', '맡아. 혼살이꽃. 맨 마지막이야.', 3.2, still('prologue-wake-crouch', 'push')),
				card('', '', still('prologue-wake-smell', 'push'), 2.6, [{ id: 'scent', amount: 1.1, color: '#f0e2a8', at: [0.42, 0.5] }]),
				gardener('Awake. Good.', '깨어났네. 됐다.', 2.6, still('prologue-wake-rise', 'rise')),
				card('', '', still('prologue-wake-pair', 'left'), 2.6, [{ id: 'snow', amount: 0.4 }]),
				{ ...him('……', '……', 3, still('prologue-wake-look', 'left')), fx: [{ id: 'snow', amount: 0.4 }] },
				him('Thank you…', '고맙구나…', 2.2, undefined, true),
				{ ...him('…Hm?', '…응?', 2.6, still('prologue-wake-gone', 'push'), true), fx: [{ id: 'snow', amount: 0.3 }] },
				card('', '', paper('peak'), 4.6, [{ id: 'snow', amount: 0.55 }], 'mist'),
				card(
					'He fell in love with a woman and produced a son, who established the first kingdom.',
					'그는 한 여인과 사랑에 빠져 아들을 낳았고, 그 아들이 첫 나라를 세웠다.',
					paper('love'),
					7.2,
					[
						{ id: 'petals', amount: 0.85, color: '#f3e2b0' },
						{ id: 'scent', amount: 1.15, color: '#f0e2a8', at: [0.5, 0.36] }
					],
					'fade'
				),
				card(
					'He ruled as the Wanggum — the King for All, and established cordial relations with all peoples, north, south, east, west.',
					'그는 왕검, 곧 모두의 왕으로 다스리며 동서남북 모든 백성과 사이좋게 지냈다.',
					paper('born'),
					9.4,
					[{ id: 'wisps', amount: 0.55, color: '#e7c56a' }],
					'fade'
				)
			]
		},
		{
			label: '108 BC',
			ko: '기원전 108년',
			enter: 'fade',
			set: { kind: 'still' },
			fx: [],
			beats: [
				{ ...title('108 BC', '기원전', BLACK, 2.6, [{ id: 'embers', amount: 0.35, color: '#ff8a3d' }]), roll: { from: -100, to: -108, span: 2.2 } },
				card(
					'Then... invasion! A new Emperor arose in the west, sent an army, and destroyed the kingdom.',
					'그러다… 침략! 서쪽에서 새 황제가 일어나 군대를 보내 그 나라를 무너뜨렸다.',
					paper('invasion'),
					6.4,
					[
						{ id: 'speed', amount: 0.9, color: '#1a0806' },
						{ id: 'embers', amount: 1.3, color: '#ff8a3d' },
						{ id: 'rain', amount: 0.6 }
					],
					'flash'
				),
				card('', '', paper('refugees'), 4.6, [{ id: 'snow', amount: 0.5 }], 'fade'),
				card(
					'The people fled in all directions as refugees, establishing dozens of small new kingdoms.',
					'백성은 사방으로 흩어져 피란길에 올랐고, 수십 개의 작은 나라를 새로 세웠다.',
					land('wide', 'found', { arrows: 'draw' }),
					8.6,
					[{ id: 'snow', amount: 0.35 }],
					'fade'
				)
			]
		},
		{
			label: 'Three kingdoms',
			ko: '세 나라',
			enter: 'cut',
			set: { kind: 'still' },
			fx: [],
			beats: [
				card('Eventually, three great kingdoms arose among them.', '마침내 그 가운데 세 큰 나라가 일어섰다.', land('wide', 'rise', { arrows: 'fade' }), 7.2),
				...founding(
					'silla',
					'southeast',
					['In the plains of the southeast...', '동남쪽 들판에서는…'],
					['Six Elders elected a new leader to form the kingdom of Silla.', '여섯 촌장이 새 지도자를 뽑아 신라를 세웠다.'],
					['Silla', '신라'],
					'elders',
					'#7eb6f5',
					[{ id: 'motes', amount: 0.45, color: '#9ec4ff' }]
				),
				...founding(
					'goguryeo',
					'north',
					['In the mountains of the north...', '북쪽 산골에서는…'],
					['Five Tribes came together to form the kingdom of Goguryeo.', '다섯 부족이 모여 고구려를 세웠다.'],
					['Goguryeo', '고구려'],
					'tribes',
					'#e24b4b',
					[{ id: 'fog', amount: 0.4 }, { id: 'snow', amount: 0.35 }]
				),
				...founding(
					'baekje',
					'southwest',
					['In the coasts of the southwest...', '서남쪽 바닷가에서는…'],
					['Ten Attendants migrated down to form the kingdom of Baekje.', '열 신하가 남쪽으로 내려와 백제를 세웠다.'],
					['Baekje', '백제'],
					'attendants',
					'#e2c15a',
					[{ id: 'fog', amount: 0.3, color: '#e7d7b0' }]
				),
				card(
					'Together, they came to be known as Samhan (the Three Hans).',
					'이 세 나라를 함께 일러 삼한이라 했다.',
					land('wide', 'realms'),
					6.2,
					[{ id: 'motes', amount: 0.35, color: '#f4e2a8' }],
					'fade'
				)
			]
		},
		{
			label: '7th Century AD',
			ko: '7세기',
			enter: 'fade',
			set: { kind: 'still' },
			fx: [],
			beats: [
				{ ...title('', '', BLACK, 4.4, [{ id: 'stars', amount: 0.8 }]), roll: { from: -108, to: 632, span: 6.6 } },
				card(
					'Samhan has been split into Three Kingdoms for centuries. However, there remained a hope in the hearts of the common folk, that someday a new King for All would emerge and unite the people.',
					'삼한은 수백 년째 세 나라로 갈라져 있다. 그러나 백성의 마음속에는 희망 하나가 남아 있었다. 언젠가 새로운 모두의 왕이 나타나 사람들을 하나로 묶으리라는.',
					land('wide', 'year', { year: 632 }),
					7.6,
					undefined,
					'fade'
				),
				card(
					'And... perhaps by fate? A new generation arises to meet the age.',
					'그리고… 운명이었을까? 새로운 세대가 그 시대를 맞으러 일어선다.',
					paper('generation'),
					6,
					[{ id: 'stars', amount: 1.2 }],
					'fade'
				)
			]
		},
		feeling(
			'Love',
			'사랑',
			'prologue-love',
			[
				{ id: 'petals', amount: 1, color: '#e7a0b0' },
				{ id: 'scent', amount: 0.7, color: '#f0c0cc', at: [0.5, 0.4] },
				{ id: 'motes', amount: 0.4, color: '#ffd2dc' }
			],
			[
				say('sunduk', 'I’ll do it no matter what. I just don’t know if I can.', '무슨 일이 있어도 할 걸세. 다만 해낼 수 있을지를 모르겠어.'),
				say('yushin', 'Whether you do it well or badly — that is what “no matter what” means.', '잘하든, 못하든, 그게 “무조건”이라는 거니까요.', still('prologue-gal-love', 'orbit'))
			],
			'fade'
		),
		feeling(
			'Revenge',
			'복수',
			'prologue-revenge',
			[
				{ id: 'embers', amount: 1.1, color: '#ff7a32' },
				{ id: 'heartbeat', amount: 0.45 }
			],
			[
				say('chunchu', 'I have no such thing as pride. I only have my goal…!', '저한테 자존심 같은 건 없습니다. 오직 목표만 있을 뿐이지요…!'),
				say(
					'chunchu',
					'And whoever gets in my way will be ripped apart, straight into hell…!',
					'그리고 그 길을 막는 자는 누구든, 갈가리 찢겨 곧장 지옥으로 갈 겁니다…!',
					still('prologue-gal-revenge', 'punch'),
					[{ id: 'speed', amount: 0.7, color: '#1a0806' }],
					'flash'
				)
			]
		),
		feeling(
			'Betrayal',
			'배신',
			'prologue-rage',
			[
				{ id: 'flicker', amount: 0.8 },
				{ id: 'embers', amount: 0.8, color: '#f3e6b8', at: [0.5, 0.15] }
			],
			[
				say('bidam', 'Princess Sungman, and the tyranny of Kim Chunchu — I stand against both.', '승만공주와, 김춘추의 횡포 — 둘 다 반대다.'),
				say(
					'bidam',
					'We are rebels.',
					'우리는 역적이오.',
					still('prologue-gal-rage-never', 'punch'),
					[
						{ id: 'heartbeat', amount: 0.9 },
						{ id: 'speed', amount: 0.6 }
					],
					'flash'
				)
			]
		),
		feeling(
			'Greed',
			'탐욕',
			'prologue-greed',
			[
				{ id: 'flicker', amount: 0.55 },
				{ id: 'embers', amount: 0.7, color: '#f0c060', at: [0.5, 0.8] },
				{ id: 'motes', amount: 0.45, color: '#ffd98a' }
			],
			[say('euija', 'Two. I am in a mighty generous mood.', '둘. 맘이 후허구먼.', still('prologue-gal-greed', 'rise'))]
		),
		feeling(
			'Loyalty',
			'충성',
			'prologue-loyalty',
			[
				{ id: 'rain', amount: 0.65 },
				{ id: 'motes', amount: 0.35, color: '#e6c86a' }
			],
			[
				say('gyebek', 'Men of Baekje —', '백제의 장병들이여 —'),
				say('gyebek', 'If even death showed up early, we must be on time.', '죽음이 일찍 왔다면, 우리는 제시각인 겨.', still('prologue-gal-loyalty', 'push'))
			]
		),
		feeling(
			'Pride',
			'긍지',
			'prologue-pride',
			[
				{ id: 'wisps', amount: 0.5, color: '#e8b0a8' },
				{ id: 'embers', amount: 0.7, color: '#ff5a3a' }
			],
			[
				say(
					'gesomun',
					'I don’t want a crown. I want walls that hold and people who eat.',
					'저는 왕관 필요 없습니다. 버티는 성벽, 배부른 겨레면 됩니다.',
					still('prologue-gal-pride', 'orbit'),
					[{ id: 'snow', amount: 0.5 }]
				)
			]
		),
		feeling(
			'Rage',
			'분노',
			'scenes-daeya-gumil-face',
			[
				{ id: 'heartbeat', amount: 0.9 },
				{ id: 'embers', amount: 1.2, color: '#ff8a3d', at: [0.5, 0.85] },
				{ id: 'flicker', amount: 0.6 }
			],
			[
				say(
					'gumil',
					'Why was I even born in this wretched country, to suffer like this!!',
					'내는 와 이런 망할 나라에 태어나가 이 고생을 하고 있노!!',
					still('scenes-daeya-granary-fire', 'punch'),
					[{ id: 'speed', amount: 0.6, color: '#1a0806' }],
					'flash'
				)
			]
		),
		{
			label: 'The King for All',
			ko: '왕검',
			enter: 'iris',
			set: { kind: 'still' },
			fx: [
				{ id: 'stars', amount: 1 },
				{ id: 'wisps', amount: 0.4, color: '#e7c56a' }
			],
			beats: [
				card(
					'This is the story to crown the new leader to lead the people out from the darkness.',
					'어둠 속에서 백성을 이끌어 낼 새 지도자에게 왕관을 씌우는 이야기.',
					paper('generation'),
					5.6
				),
				title('The King for All!', '삼한왕검!', paper('wanggum'), 4.4, [{ id: 'stars', amount: 1.4 }])
			]
		}
	]
};

/** One of the seven: the word slams onto its first picture, then the people in it say their own lines. */
function feeling(en: string, ko: string, open: string, fx: Fx[], lines: ScriptBeat[], enter: CutScene['enter'] = 'flash'): CutScene {
	return {
		label: en,
		ko,
		enter,
		set: { kind: 'still' },
		fx,
		beats: [title(`${en}.`, `${ko}.`, still(open, 'punch'), 1.4), ...lines]
	};
}
