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
		en: 'The Samguk Sagi records that in 642 Yeon Gesomun called a review of troops and a banquet, killed more than a hundred ministers and then the king, and that he wore five swords. The fight with the guards as played here, and his sparing of the State Shaman, are ours.',
		ko: '『삼국사기』는 642년 연개소문이 열병과 잔치를 열어 대신 백여 명과 왕을 죽였고, 몸에 칼 다섯 자루를 찼다고 기록합니다. 여기서 벌이는 호위병과의 싸움과 국무를 베지 않는 장면은 창작입니다.'
	},
	icon: 'bolt',
	tint: '#6d1414',
	status: 'soon',
	order: 100,
	realm: 'living'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
