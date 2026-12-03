import type { GameMeta } from '../core/types';

/** The slasher: Yeon Gesomun and his five blades, 642. Brief: `docs/games/revolt.md`. */
const meta: GameMeta = {
	id: 'revolt',
	en: 'Yeon’s Revolt',
	ko: '연개소문의 정변',
	blurb: {
		en: '642, outside Pyongyang. Yeon Gesomun, who wears five swords, learns the court means to kill him, and strikes first.',
		ko: '642년, 평양성 밖. 다섯 자루 칼을 찬 연개소문이 조정이 자신을 죽이려 함을 알고 먼저 칩니다.'
	},
	genre: { en: 'Slasher', ko: '베기 액션' },
	category: 'other',
	basis: {
		kind: 'mixed',
		en: 'The Samguk Sagi records that in 642 Yeon Gesomun called a review of troops and a banquet south of the fortress, killed more than a hundred ministers and then the king, and it calls this treason. The histories also say he wore five swords. The fight with the guards as played here, the ground as it is built, the throw of the five blades, and his sparing of the State Shaman are ours.',
		ko: '『삼국사기』는 642년 연개소문이 성 남쪽에 열병과 잔치를 열어 대신 백여 명을 죽이고 이어 왕을 죽였다고 기록하며, 이를 대역이라 했습니다. 사서는 그가 몸에 칼 다섯 자루를 찼다고도 전합니다. 여기서 벌이는 호위병과의 싸움, 이렇게 꾸민 열병장, 다섯 자루를 던지는 수, 국무를 베지 않는 장면은 창작입니다.'
	},
	icon: 'bolt',
	tint: '#6d1414',
	status: 'ready',
	order: 100,
	realm: 'living',
	controls: [
		{ keys: 'W A S D', touch: { en: 'Left thumb', ko: '왼손 엄지' }, en: 'move: his cuts go to whoever stands the way you push', ko: '이동: 미는 쪽에 선 적에게 칼이 갑니다' },
		{ keys: 'J · Space', touch: { en: 'Cut', ko: '베기' }, en: 'cut: press again to string three', ko: '베기: 이어 누르면 삼연타' },
		{ keys: 'K · F', touch: { en: 'Heavy', ko: '강타' }, en: 'heavy blow: breaks a guard, and throws the five blades when the meter is full', ko: '강타: 방어를 깨고, 기가 차면 다섯 자루를 던집니다' },
		{ keys: 'L · E', touch: { en: 'Guard', ko: '방어' }, en: 'guard: raise it just in time to turn a cut', ko: '방어: 제때 올리면 받아넘깁니다' },
		{ keys: 'Shift', touch: { en: 'Slip', ko: '피하기' }, en: 'slip out of the ring', ko: '포위 밖으로 피하기' },
		{ keys: 'Mouse', touch: { en: 'Drag · pinch', ko: '끌기 · 오므리기' }, en: 'look round; from his shoulder out to the whole ground', ko: '둘러보기: 어깨 너머에서 열병장 전체까지' },
		{ keys: 'M', touch: { en: 'Places', ko: '둘러보기' }, en: 'look at the awnings, the altar or the gate; the fight holds', ko: '차일, 제단, 성문 보기: 그동안 싸움은 멈춥니다' }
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
