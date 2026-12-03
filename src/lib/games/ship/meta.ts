import type { GameMeta } from '../core/types';

/** The open world by sea: Kim Chunchu’s small boat on the Yellow Sea, 648. Brief: `docs/games/ship.md`. */
const meta: GameMeta = {
	id: 'ship',
	en: 'Chunchu’s Ship',
	ko: '춘추의 배',
	blurb: {
		en: '648, the sea between Tang and Silla. Sail Kim Chunchu’s small boat where you will, through fog and islands, while Goguryeo’s patrol ships hunt for him.',
		ko: '648년, 당과 신라 사이의 바다. 고구려 순라선이 뒤쫓는 가운데 안개와 섬 사이로 김춘추의 작은 배를 마음대로 몰아 갑니다.'
	},
	genre: { en: 'Open World · Sea', ko: '열린 세계 · 바다' },
	category: 'open',
	medium: { en: 'Sea', ko: '바다' },
	basis: {
		kind: 'mixed',
		en: 'The Samguk Sagi records that in 648, on his way home from Tang, Chunchu met Goguryeo patrols at sea; his attendant On Gunhae put on his cap and robes and was killed in his place, and Chunchu came through in a small boat. The wind, the fog, the islands and the routes are ours.',
		ko: '『삼국사기』에 따르면 648년 당에서 돌아오던 김춘추는 바다에서 고구려 순라병을 만났고, 종자 온군해가 그의 관과 옷을 입고 대신 죽었으며 춘추는 작은 배로 빠져나왔습니다. 바람과 안개, 섬과 뱃길은 창작입니다.'
	},
	icon: 'sailing',
	tint: '#1d6f8f',
	status: 'soon',
	order: 40,
	realm: 'living'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
