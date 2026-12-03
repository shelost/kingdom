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
		en: 'In the Chasa bonpuri the reapers carry a red warrant with the names of those whose time has come. The town, the names, the trades and the clock are ours.',
		ko: '「차사본풀이」에서 저승차사는 명이 다한 이들의 이름이 적힌 붉은 적패지를 지니고 다닙니다. 고을과 이름, 생업과 시간 제한은 창작입니다.'
	},
	icon: 'person_search',
	tint: '#4a4168',
	status: 'soon',
	order: 70,
	realm: 'living'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
