import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Seventy-Eight Paths: in the Chasa bonpuri the road to the underworld splits into many ways, and
 * Kangrim is shown the one that goes to the king of the dead: song. Here the paths are planks over the
 * dark, up and down; the road guide and the two lost souls are ours. Drawn on black.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const seventy: LevelFile = {
	id: 'seventy',
	stop: 'seventy',
	name: L('Seventy-Eight Paths', '일흔여덟 갈래'),
	backdrop: 'seventy',
	heading: -1,
	guardians: [
		{
			id: 'lost1',
			name: L('A Lost Soul', '길 잃은 넋'),
			role: L('keeps the first branching', '첫 갈래를 지킨다'),
			asks: L('I have walked seventy of these paths. All of them come back here.', '이 길 일흔 개를 걸었다. 다 여기로 돌아오더라.'),
			thanks: L('Take the high planks. I always took the low ones.', '높은 널판으로 가라. 나는 늘 낮은 데로 갔다.'),
			dress: { kind: 'servant', robe: '#3a3844', trim: '#6a6876', legs: '#26242e', height: 1.66 }
		},
		{
			id: 'guide',
			name: L('The Road Guide', '길토래비'),
			role: L('knows the one road', '한 길을 안다'),
			asks: L('I know which path is the true one. Knowing it does not feed me.', '어느 길이 참길인지 나는 안다. 안다고 배가 부르진 않지.'),
			thanks: L('Up, and left, and up. Always left, as you walk.', '위로, 왼쪽으로, 또 위로. 걷는 대로 늘 왼쪽이다.'),
			dress: { kind: 'official', robe: '#2a2832', trim: '#c8c0a0', height: 1.72, beard: true, grey: true }
		},
		{
			id: 'lost2',
			name: L('A Soul Who Turned Back', '돌아선 넋'),
			role: L('keeps the last branching', '마지막 갈래를 지킨다'),
			asks: L('I got this far and turned back. Do not do what I did.', '여기까지 와서 돌아섰다. 나처럼 하지 마라.'),
			thanks: L('The flowers are next. You will smell them before you see them.', '다음은 꽃밭이다. 보기 전에 냄새가 날 거다.'),
			dress: { kind: 'servant', robe: '#2e2c36', trim: '#5a5866', legs: '#1e1c24', height: 1.64 },
			gate: 'spirit'
		}
	],
	ending: {
		title: L('Out of the seventy-eight paths', '일흔여덟 갈래를 벗어나다'),
		text: L('Seventy-seven paths go nowhere. He kept to the red thread and took the seventy-eighth.', '일흔일곱 갈래는 어디로도 가지 않는다. 그는 붉은 실을 따라 일흔여덟째 길로 갔다.')
	},
	sections: [
		{
			id: 'paths1',
			name: L('The first branchings', '첫 갈래들'),
			look: 'paths',
			// prettier-ignore
			rows: [
				'         o                                                                              ',
				'        o o    ooo                                                                      ',
				'                                                                                        ',
				'                               o                                                        ',
				'  c             g    T    T                                                             ',
				'########   ################## ===  o                                                    ',
				'########   ##################                         oooo                              ',
				'########   ##################     ===           o                                       ',
				'########   ##################                  o o   ======       B                     ',
				'########   ##################         ===                         B                     ',
				'########   ##################                                     B                     ',
				'########   ##################                                   P B P G F        P S  F ',
				'########   ##################            ######   ######################################',
				'########   ##################            ######   ######################################',
				'########   ##################            ######   ######################################',
				'########   ##################            ######   ######################################',
			]
		},
		{
			id: 'paths2',
			name: L('The plank maze', '널판 미로'),
			look: 'paths',
			// prettier-ignore
			rows: [
				'                oooo                                                              ',
				'         oo                                                                       ',
				'        o  o   ======                                                ooo          ',
				'                                                                                  ',
				'                          oo                             ooo                      ',
				'  c                            l                                        m         ',
				'########    ##################                        o ##########          ######',
				'########    ##################                          ##########          ######',
				'########    ##################                     ###############          ######',
				'########    ##################                   o ###############          ######',
				'########    ##################                     ###############          ######',
				'########    ##################              o ####################          ######',
				'########    ################## L     G T      ####################          ######',
				'########    ######################################################          ######',
				'########    ######################################################          ######',
				'########    ######################################################          ######',
				'########    ######################################################          ######',
			]
		},
		{
			id: 'paths3',
			name: L('The one path', '한 길'),
			look: 'paths',
			// prettier-ignore
			rows: [
				'                           v    v                                                          ',
				'                                                                                           ',
				'                                                      o                                    ',
				'                                                 T                                         ',
				'                                              ###### ===  o                                ',
				'                                            o ######                                       ',
				'                B                             ######     ===           o                   ',
				'                B                        ###########                  o o    ooo           ',
				'                B         oooooooo     o ###########         ===                           ',
				' F  E  P      P B P G F                  ###########                                       ',
				'####################################################                          g    T  T    ',
				'####################################################            ######   ##################',
				'####################################################            ######   ##################',
				'####################################################            ######   ##################',
				'####################################################            ######   ##################',
				'####################################################            ######   ##################',
				'####################################################            ######   ##################',
				'####################################################            ######   ##################',
				'####################################################            ######   ##################',
				'####################################################            ######   ##################',
				'####################################################            ######   ##################',
				'####################################################            ######   ##################',
			]
		}
	]
};

export default seventy;
