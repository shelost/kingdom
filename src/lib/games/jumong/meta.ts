import type { GameMeta } from '../core/types';

/** The runner: Jumong’s ride south out of Buyeo. Brief: `docs/games/jumong.md`. */
const meta: GameMeta = {
	id: 'jumong',
	en: 'Jumong’s Escape',
	ko: '주몽의 탈출',
	blurb: {
		en: 'Ride south out of Buyeo with Prince Deso’s horsemen behind you, shooting back from the saddle, to a river with no bridge.',
		ko: '대소 왕자의 기병에 쫓기며 부여를 벗어나 남쪽으로 달리고, 말 위에서 돌아 쏘며 다리 없는 강까지 갑니다.'
	},
	genre: { en: 'Endless Runner', ko: '끝없는 달리기' },
	category: 'other',
	basis: {
		kind: 'mixed',
		en: 'The Gwanggaeto stele (414) and the Samguk Sagi tell of the founder’s flight south from Buyeo and of the turtles that rose to make him a bridge: a legend that is in the record. The lanes, the things on the road and the shots behind are ours.',
		ko: '광개토왕비(414)와 『삼국사기』는 시조가 부여에서 남쪽으로 달아나자 자라들이 떠올라 다리를 놓았다고 전합니다. 기록에 실린 전승입니다. 길 위의 장애물과 뒤로 쏘는 화살은 창작입니다.'
	},
	icon: 'directions_run',
	tint: '#a81b22',
	status: 'ready',
	order: 90,
	realm: 'living',
	controls: [
		{ keys: 'A D · ← →', touch: { en: 'Tap a side · swipe', ko: '좌우 누르기 · 밀기' }, en: 'change lane', ko: '길 바꾸기' },
		{ keys: 'Space · W', touch: { en: 'Jump', ko: '뛰기' }, en: 'jump', ko: '뛰어넘기' },
		{ keys: 'K · F', touch: { en: 'Shoot', ko: '쏘기' }, en: 'shoot behind', ko: '뒤로 쏘기' },
		{ keys: 'Wheel', touch: { en: 'Pinch', ko: '오므리기' }, en: 'pull the view back', ko: '멀리 보기' }
	],
	touch: {
		stick: false,
		buttons: [
			{ id: 'a', en: 'Jump', ko: '뛰기' },
			{ id: 'b', en: 'Shoot', ko: '쏘기' }
		]
	},
	load: () => import('./game')
};

export default meta;
