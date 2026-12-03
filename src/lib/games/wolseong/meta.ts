import type { GameMeta } from '../core/types';

/** The first game: the open world of the Moon Palace. It lives at its own route, `/stage/walk`. */
const meta: GameMeta = {
	id: 'wolseong',
	en: 'Wolseong',
	ko: '월성',
	blurb: {
		en: 'Walk the Moon Palace as Kim Yushin on the morning of the New Year audience of 651.',
		ko: '651년 정월 하례의 아침, 김유신이 되어 월성을 걷습니다.'
	},
	genre: { en: 'Open world', ko: '열린 세계' },
	basis: {
		kind: 'mixed',
		en: 'The rampart, moats and finds follow the excavation of Wolseong. The halls are reconstructions, and the people and what they say are ours.',
		ko: '성벽과 해자, 출토 유물은 월성 발굴을 따랐습니다. 전각은 복원이며, 사람들과 그들의 말은 창작입니다.'
	},
	icon: 'castle',
	tint: '#1f4c9e',
	status: 'ready',
	order: 0,
	href: '/stage/walk'
};

export default meta;
