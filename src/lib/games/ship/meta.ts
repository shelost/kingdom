import type { GameMeta } from '../core/types';

/** The open world by sea: Kim Chunchu’s small boat on the Yellow Sea, 648. Brief: `docs/games/ship.md`. */
const meta: GameMeta = {
	id: 'ship',
	en: 'Chunchu’s Ship',
	ko: '춘추의 배',
	blurb: {
		en: '648, the sea between Tang and Silla. Sail Kim Chunchu’s small boat where you will, through fog, islands and shoals, while Goguryeo’s patrol ships hunt for him and On Gunhae holds their eyes in his cap.',
		ko: '648년, 당과 신라 사이의 바다. 온군해가 춘추의 관을 쓰고 순라선의 눈을 붙잡는 사이, 안개와 섬과 여울 사이로 김춘추의 작은 배를 마음대로 몰아 갑니다.'
	},
	genre: { en: 'Open World · Sea', ko: '열린 세계 · 바다' },
	category: 'open',
	medium: { en: 'Sea', ko: '바다' },
	basis: {
		kind: 'mixed',
		en: 'Record (Samguk Sagi, annals of Queen Jinduk, her second year, 648): coming home from Tang, Chunchu met Goguryeo patrols at sea. His attendant On Gunhae put on his high cap and robes and sat on the ship; the patrol took him for Chunchu and killed him, and Chunchu reached Silla in a small boat. The queen named On Gunhae Deachan after his death. Dukmul Island and Danghang are in the record too, though it does not say where he came ashore. Ours: the wind, the fog, the islands and shoals, the patrols’ beats, the fishers’ cove and the wreck. The Dragon King’s rock follows the fishers’ custom of offerings to the sea.',
		ko: '기록(『삼국사기』 진덕왕 2년, 648): 당에서 돌아오던 춘추는 바다에서 고구려 순라병을 만났습니다. 종자 온군해가 춘추의 높은 관과 옷을 입고 배 위에 앉아 있자, 순라병은 그를 춘추로 여겨 죽였고, 춘추는 작은 배로 신라에 닿았습니다. 왕은 온군해에게 대아찬을 추증했습니다. 덕물도와 당항성도 기록에 나오지만, 춘추가 어디에 내렸는지는 기록에 없습니다. 창작: 바람과 안개, 섬과 여울, 순라선의 뱃길, 어부들의 포구와 난파선. 용왕바위는 바다에 제를 올리는 어부들의 풍속을 따랐습니다.'
	},
	icon: 'sailing',
	tint: '#1d6f8f',
	status: 'ready',
	order: 40,
	realm: 'living',
	controls: [
		{ keys: 'A D · ← →', touch: { en: 'Left thumb', ko: '왼손 엄지' }, en: 'steer with the oar over the stern', ko: '고물의 키로 방향 잡기' },
		{ keys: 'W · ↑', touch: { en: 'Sail +', ko: '돛 +' }, en: 'let the sail out: faster, and seen from farther', ko: '돛 펴기: 빨라지지만 더 멀리서 보입니다' },
		{ keys: 'S · ↓', touch: { en: 'Sail −', ko: '돛 −' }, en: 'take the sail in: slower, and harder to see', ko: '돛 줄이기: 느려지지만 잘 안 보입니다' },
		{ keys: 'M', touch: { en: 'The round chart', ko: '둥근 해도' }, en: 'the chart: the journal of places, and a jump to one reached on this crossing', ko: '해도: 닿은 곳의 일지, 이번 뱃길에 닿은 곳으로 건너뛰기' },
		{ keys: 'Mouse · + −', touch: { en: 'Drag · pinch', ko: '끌기 · 오므리기' }, en: 'look round; pull far back to see the whole sea', ko: '둘러보기, 멀리 물러나 바다 전체 보기' }
	],
	touch: {
		stick: true,
		look: true,
		buttons: [
			{ id: 'a', en: 'Sail +', ko: '돛 +' },
			{ id: 'b', en: 'Sail −', ko: '돛 −' }
		]
	},
	load: () => import('./game')
};

export default meta;
