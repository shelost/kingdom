import type { GameMeta } from '../core/types';

const meta: GameMeta = {
	id: 'arena',
	en: 'Samhan Arena',
	ko: '삼한 겨루기',
	blurb: {
		en: 'One against one in the training yard: Yushin, Gyebek, Yeon Gesomun and the rest, each with their own blade and their own way of winning.',
		ko: '수련장에서 벌이는 일대일 승부. 김유신, 계백, 연개소문 등이 저마다의 칼과 저마다의 방식으로 싸웁니다.'
	},
	genre: { en: '3D Fighter', ko: '3D 대전' },
	category: 'fighters',
	basis: {
		kind: 'invention',
		en: 'None of these bouts happened: most of these people never crossed blades. Their dress and arms are the chronicle’s, drawn from excavated swords, tomb murals and the histories. Their strength follows the chronicle’s own ranking only loosely, so that anyone can win.',
		ko: '이 대결들은 실제로 없었습니다. 대부분은 서로 칼을 맞댄 적이 없습니다. 복식과 무기는 출토 유물과 고분 벽화, 사서를 따른 연대기의 것이며, 강함은 연대기의 순위를 느슨하게만 따라 누구든 이길 수 있게 했습니다.'
	},
	icon: 'sports_martial_arts',
	tint: '#a81b22',
	status: 'ready',
	order: 10,
	controls: [
		{ keys: 'W A S D', touch: { en: 'Left thumb', ko: '왼손 엄지' }, en: 'move: toward, away and round the other', ko: '이동: 다가서기, 물러서기, 돌기' },
		{ keys: 'J · Space', touch: { en: 'Cut', ko: '베기' }, en: 'cut: press again to string three', ko: '베기: 이어 누르면 삼연타' },
		{ keys: 'K · F', touch: { en: 'Heavy', ko: '강타' }, en: 'heavy blow: slow, breaks a guard', ko: '강타: 느리지만 방어를 깹니다' },
		{ keys: 'L · E', touch: { en: 'Guard', ko: '방어' }, en: 'guard: raise it just in time to turn a cut', ko: '방어: 제때 올리면 받아넘깁니다' },
		{ keys: 'Shift', touch: { en: 'Slip', ko: '피하기' }, en: 'slip aside', ko: '옆으로 피하기' },
		{ keys: 'Mouse', touch: { en: 'Drag · pinch', ko: '끌기 · 오므리기' }, en: 'look round, come closer or stand back', ko: '둘러보기, 가까이 또는 멀리' }
	],
	touch: {
		stick: true,
		look: true,
		buttons: [
			{ id: 'a', en: 'Cut', ko: '베기' },
			{ id: 'b', en: 'Heavy', ko: '강타' },
			{ id: 'c', en: 'Guard', ko: '방어' },
			{ id: 'd', en: 'Slip', ko: '피하기' }
		]
	},
	load: () => import('./game')
};

export default meta;
