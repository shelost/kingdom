import type { GameMeta } from '../core/types';

/** The farming sim: the beds of the Western Flower Field. Brief: `docs/games/flowers.md`. */
const meta: GameMeta = {
	id: 'flowers',
	en: 'Hallakgungi’s Flower Fields',
	ko: '할락궁이의 꽃밭',
	blurb: {
		en: 'Till, sow, water and gather in the Western Flower Field, where the flowers that raise the dead grow beside the one that ends a family.',
		ko: '죽은 이를 살리는 꽃과 집안을 멸하는 꽃이 한 이랑에 피는 서천꽃밭에서, 갈고 심고 물 주고 거둡니다.'
	},
	genre: { en: 'Farming Sim', ko: '꽃밭 가꾸기' },
	category: 'other',
	basis: {
		kind: 'legend',
		en: 'From the Igong bonpuri, a shaman epic of Jeju: Hallakgungi becomes the warden of the Western Flower Field, whose flowers bring the dead back and bring ruin. The beds, the growing times and the day’s request are ours.',
		ko: '제주 무속 서사시 「이공본풀이」에서: 할락궁이는 서천꽃밭의 꽃감관이 되고, 그 꽃들은 죽은 이를 살리기도 멸망을 부르기도 합니다. 이랑과 자라는 시간, 그날의 부탁은 창작입니다.'
	},
	icon: 'local_florist',
	tint: '#c2567a',
	status: 'soon',
	order: 80,
	realm: 'flower'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
