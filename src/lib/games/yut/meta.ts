import type { GameMeta } from '../core/types';

/** A real game: yut, against Yeon Soryu. Brief: `docs/games/yut.md`. */
const meta: GameMeta = {
	id: 'yut',
	en: 'Yutnori',
	ko: '윷놀이',
	blurb: {
		en: 'Four sticks, four pieces a side, twenty-nine stations. Play it out across the mat against Yeon Soryu, old friend of the Yeon house.',
		ko: '윷가락 넷, 말 넷, 스물아홉 밭. 연씨 집안의 오랜 벗 연소류와 멍석을 사이에 두고 한 판 겨룹니다.'
	},
	genre: { en: 'Board Game', ko: '판놀이' },
	category: 'real',
	with: { en: 'with Yeon Soryu', ko: '연소류와 함께' },
	basis: {
		kind: 'mixed',
		en: 'Chinese histories list a stick game, jeopo, among Baekje’s pastimes; whether it was yut as played now is not known. The rules here are today’s. That the five throws are named for Buyeo’s offices, and the board for the stars, are later readings. That these two played is invention.',
		ko: '중국 사서는 백제의 놀이로 저포(樗蒲)를 들지만, 그것이 지금의 윷놀이였는지는 알 수 없습니다. 규칙은 오늘날의 것입니다. 다섯 끗수가 부여의 관직에서, 윷판이 별자리에서 왔다는 풀이는 후대의 해석입니다. 두 사람이 윷을 놀았다는 것은 창작입니다.'
	},
	icon: 'casino',
	tint: '#c99424',
	status: 'ready',
	order: 130,
	realm: 'living',
	controls: [
		{ keys: 'Space', touch: { en: 'Throw', ko: '던지기' }, en: 'throw the sticks (or tap the sticks themselves)', ko: '윷을 던집니다 (윷가락을 눌러도 됩니다)' },
		{ keys: 'Click', touch: { en: 'Tap', ko: '누르기' }, en: 'pick one of your pieces, then a lit station', ko: '내 말을 고른 뒤 빛나는 밭을 고릅니다' },
		{ keys: '1 – 5', touch: { en: 'Do · Gae · Geol…', ko: '도 · 개 · 걸…' }, en: 'with more than one throw in hand, choose which to spend: the row at the foot of the screen shows them', ko: '던진 것이 여럿이면 어느 것을 쓸지 고릅니다. 화면 아래 줄에 보입니다' },
		{ keys: 'B', touch: { en: 'Board', ko: '판 보기' }, en: 'look straight down at the board, and back again', ko: '판을 위에서 내려다보고, 다시 돌아옵니다' },
		{ keys: 'Drag · Wheel', touch: { en: 'Drag · pinch', ko: '끌기 · 오므리기' }, en: 'circle the mat, come close or stand back', ko: '멍석을 돌아보고, 다가서거나 물러섭니다' }
	],
	// every finger on the scene is a tap or a look: the buttons are the HUD's own row, clear of the board
	touch: { look: true },
	load: () => import('./game')
};

export default meta;
