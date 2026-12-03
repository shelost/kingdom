import type { GameMeta } from '../core/types';

/** The seek-and-find game: a reaper, a warrant of names and a crowded town. Brief: `docs/games/mission.md`. */
const meta: GameMeta = {
	id: 'mission',
	en: 'Haewonmek’s Mission',
	ko: '해원맥의 소임',
	blurb: {
		en: 'A reaper in a market town at dusk, with a warrant of names. Find those souls in the crowd, and only those, before the light goes.',
		ko: '해 질 녘 장터에 선 저승차사와 이름이 적힌 적패지. 빛이 지기 전에 군중 속에서 그 혼들만 찾아냅니다.'
	},
	genre: { en: 'Seek & Find', ko: '사람 찾기' },
	category: 'other',
	basis: {
		kind: 'legend',
		en: 'Legend: in the Jeju Chasa bonpuri, reapers come for the dead with a red warrant (jeokpaeji) bearing the names of those whose time has come. The rite here, the name said three times, and Haewonmek’s “Any last words?” are this chronicle’s. The market town, its people, their names and trades, and the two minutes of light are invention.',
		ko: '전설: 제주 「차사본풀이」에서 저승차사는 명이 다한 이들의 이름이 적힌 붉은 적패지를 들고 망자를 데리러 옵니다. 이름을 세 번 부르는 이 의식과 해원맥의 “유언은?”은 이 연대기의 것입니다. 장터 고을과 사람들, 그 이름과 생업, 두 분의 빛은 창작입니다.'
	},
	icon: 'person_search',
	tint: '#4a4168',
	status: 'ready',
	order: 70,
	realm: 'living',
	controls: [
		{ keys: 'W A S D', touch: { en: 'Left thumb', ko: '왼손 엄지' }, en: 'walk the square', ko: '장터 걷기' },
		{ keys: 'Shift', touch: { en: 'Run', ko: '달리기' }, en: 'run (the crowd parts a little)', ko: '달리기 (사람들이 조금 비켜섭니다)' },
		{ keys: 'Space (hold)', touch: { en: 'Call (hold)', ko: '부르기 (길게)' }, en: 'read the warrant over whoever is in reach: the name three times', ko: '곁에 있는 이에게 적패지 읽기: 이름을 세 번' },
		{ keys: 'Click', touch: { en: 'Tap', ko: '누르기' }, en: 'walk to someone, or somewhere', ko: '그 사람이나 그곳으로 걸어가기' },
		{ keys: 'Drag · Wheel', touch: { en: 'Drag · Pinch', ko: '끌기 · 두 손가락' }, en: 'look round; from his shoulder up to the whole square', ko: '둘러보기: 어깨 너머에서 장터 전체까지' },
		{ keys: 'M', touch: { en: 'Places', ko: '장소' }, en: 'step at once to the gate, the well, the stalls or the shrine', ko: '서문·우물·가게·서낭당으로 바로 가기' }
	],
	touch: {
		stick: true,
		look: true,
		buttons: [
			{ id: 'a', en: 'Call', ko: '부르기' },
			{ id: 'd', en: 'Run', ko: '달리기' }
		]
	},
	load: () => import('./game')
};

export default meta;
