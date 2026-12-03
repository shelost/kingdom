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
		en: 'Legend: in the Igong bonpuri, a shaman song of Jeju, Hallakgungi becomes warden of the Western Flower Field, and with its flowers (bone, flesh, blood, breath, soul) raises his murdered mother and ends the house that killed her. In the Princess Bari song she walks west for the life-flowers and the healing water for her parents; the children who die young tending the rows is a Jeju telling. Ours: the nine beds, the growing and watering, the order of work, and Bari coming to this gate for the five.',
		ko: '전승: 제주 무속 서사시 「이공본풀이」에서 할락궁이는 서천꽃밭의 꽃감관이 되고, 그 꽃들(뼈·살·피·숨·혼살이꽃)로 죽은 어머니를 살리고 어머니를 죽인 집안을 멸합니다. 「바리공주」에서 바리는 부모를 살릴 생명꽃과 약수를 구하러 서천으로 갑니다. 일찍 죽은 아이들이 꽃밭에 물을 준다는 것도 제주의 전승입니다. 창작: 아홉 이랑, 자라고 물 주는 방식, 일의 차례, 그리고 바리가 이 문에서 다섯 꽃을 받는다는 설정.'
	},
	icon: 'local_florist',
	tint: '#c2567a',
	status: 'ready',
	order: 80,
	realm: 'flower',
	controls: [
		{ keys: 'W A S D', touch: { en: 'Left thumb', ko: '왼손 엄지' }, en: 'walk', ko: '걷기' },
		{ keys: 'Space', touch: { en: 'Work', ko: '일하기' }, en: 'work the bed before you: till, sow, water, weed, gather; fill the jar at the spring; give Bari her flowers', ko: '앞 이랑 일하기: 갈고, 심고, 물 주고, 김매고, 거두기. 샘에서 물 긷기, 바리에게 꽃 주기' },
		{ keys: 'K · 1–5', touch: { en: 'Seed', ko: '씨앗' }, en: 'choose the seed', ko: '씨앗 고르기' },
		{ keys: 'Click', touch: { en: 'Tap', ko: '누르기' }, en: 'walk to a bed and work it', ko: '이랑으로 가서 일하기' },
		{ keys: 'Drag · Wheel', touch: { en: 'Right thumb · pinch', ko: '오른손 엄지 · 오므리기' }, en: 'look round; from his shoulder up to the whole field', ko: '둘러보기, 어깨 너머에서 꽃밭 전체까지' },
		{ keys: 'M', touch: { en: 'Places', ko: '장소' }, en: 'go at once to the beds, the spring or the gate', ko: '이랑, 샘, 문으로 바로 가기' }
	],
	touch: {
		stick: true,
		look: true,
		buttons: [
			{ id: 'a', en: 'Work', ko: '일하기' },
			{ id: 'b', en: 'Seed', ko: '씨앗' }
		]
	},
	load: () => import('./game')
};

export default meta;
