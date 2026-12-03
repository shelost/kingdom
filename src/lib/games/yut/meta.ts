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
	status: 'soon',
	order: 130,
	realm: 'living'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
