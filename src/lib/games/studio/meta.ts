import type { GameMeta } from '../core/types';

/** A tool, not a game: any of the cast, in any stance or move, turned round and looked at closely. */
const meta: GameMeta = {
	id: 'studio',
	en: 'Cast studio',
	ko: '배역 살펴보기',
	blurb: {
		en: 'Stand any of the cast up, put them in a stance, play a move and walk round them.',
		ko: '배역을 세워 두고 자세와 동작을 돌려 보는 도구입니다.'
	},
	genre: { en: 'Tool', ko: '도구' },
	category: 'other',
	basis: {
		kind: 'invention',
		en: 'A workbench for the people who build these games. The dress and arms are the hall of dress’s own.',
		ko: '놀이를 만드는 사람을 위한 작업대입니다. 복식과 무기는 복식관의 것입니다.'
	},
	icon: 'accessibility_new',
	tint: '#5c6470',
	status: 'ready',
	order: 999,
	hidden: true,
	controls: [
		{ keys: '[ ]', en: 'stance before, stance after', ko: '자세 바꾸기' },
		{ keys: ', .', en: 'move before, move after', ko: '동작 바꾸기' },
		{ keys: 'Space', en: 'play the move', ko: '동작 재생' },
		{ keys: 'W S', en: 'walk faster, slower', ko: '걷는 속도' },
		{ keys: 'Mouse', en: 'drag to turn, wheel to zoom', ko: '끌어서 돌리기, 휠로 거리' }
	],
	touch: { look: true, buttons: [{ id: 'a', en: 'Play', ko: '재생' }] },
	load: () => import('./game')
};

export default meta;
