import type { GameMeta } from '../core/types';

/** The 2D fighter: a platform fighter on a fortress wall top. Brief: `docs/games/brawl.md`. */
const meta: GameMeta = {
	id: 'brawl',
	en: 'Samhan Brawl',
	ko: '삼한 난투',
	blurb: {
		en: 'The Arena’s two-dimensional sibling. Fighters are thrown about the top of a fortress wall, and the more you are hit the further you fly.',
		ko: '삼한 겨루기의 2D 판입니다. 산성 성벽 위에서, 맞을수록 더 멀리 날아가는 난투를 벌입니다.'
	},
	genre: { en: '2D Fighter', ko: '2D 대전' },
	category: 'fighters',
	basis: {
		kind: 'invention',
		en: 'None of this happened, and most of these people lived centuries apart. Their dress and arms are the chronicle’s.',
		ko: '실제로 있었던 일이 아니며, 대부분은 수백 년을 사이에 둔 인물들입니다. 복식과 무기는 연대기의 것입니다.'
	},
	icon: 'sports_kabaddi',
	tint: '#b5482a',
	status: 'soon',
	order: 20,
	realm: 'living'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
