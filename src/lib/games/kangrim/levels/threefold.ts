import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Threefold Path: a fork in the road of the dead. Princess Bari, the abandoned daughter who went
 * to the end of the world for the water of life and became the guide of the dead, is from the Bari
 * gongju: song. That she waits at this fork, and the two who keep it with her, are ours.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const threefold: LevelFile = {
	id: 'threefold',
	stop: 'threefold',
	name: L('The Threefold Path', '세갈래길'),
	backdrop: 'threefold',
	heading: -1,
	guardians: [
		{
			id: 'oldwoman',
			name: L('The Old Woman at the Fork', '갈림길 노파'),
			role: L('keeps the first fork', '첫 갈림길을 지킨다'),
			asks: L('Three roads, and I have walked none of them. My legs are tired from sitting.', '길이 셋인데 하나도 걸어 보지 못했다. 앉아만 있어도 다리가 아프구나.'),
			thanks: L('Up the planks. The high road is the true one.', '널판을 타고 올라가라. 높은 길이 참길이다.'),
			dress: { kind: 'lady', robe: '#c8c0b0', trim: '#5a4a6a', skirt: '#6a6476', height: 1.5 }
		},
		{
			id: 'bari',
			name: L('Princess Bari', '바리공주'),
			role: L('guides the dead, in the song', '노래 속 죽은 이의 길잡이'),
			asks: L('I walked this road for the water of life. You walk it for a name. Share your cake?', '나는 생명수를 찾아 이 길을 걸었다. 너는 이름 하나 때문에 걷는구나. 떡을 나누겠느냐?'),
			thanks: L('Go west. A giant keeps the spring there, and he will make you work.', '서쪽으로 가라. 샘을 지키는 거인이 너를 부릴 것이다.'),
			cast: 'bari'
		},
		{
			id: 'mender',
			name: L('The Road Mender', '길 닦는 이'),
			role: L('keeps the mended road', '닦은 길을 지킨다'),
			asks: L('I mend this road for the dead. None of them has ever paid.', '죽은 이들 위해 이 길을 닦는다. 값 치른 이가 없었다.'),
			thanks: L('You are the first. Walk on what I have mended.', '네가 처음이다. 내가 닦은 길을 밟고 가라.'),
			dress: { kind: 'servant', robe: '#7a7466', trim: '#b8b0a0', legs: '#4a4640', height: 1.68, beard: true },
			gate: 'spirit'
		}
	],
	ending: {
		title: L('The narrow way of three', '세 갈래 중 좁은 길'),
		text: L('Of the three paths he took the narrow one, where the grass grows thick. It leads to the giant of the spring.', '세 갈래 중 풀이 무성한 좁은 길을 골랐다. 그 길은 샘물의 거인에게로 간다.')
	},
	sections: [
		{
			id: 'fork',
			name: L('The fork', '갈림길'),
			look: 'fork',
			// prettier-ignore
			rows: [
				'               o                                                            ',
				'              o o    ooo                                                    ',
				'                                                                            ',
				'      ooo                            o                                      ',
				'  c   T  T            g    T    T                                           ',
				'##############   ################## ===  o                                  ',
				'##############   ##################                                         ',
				'##############   ##################     ===                                 ',
				'##############   ##################                   B                     ',
				'##############   ##################         ===       B                     ',
				'##############   ##################                   B                     ',
				'##############   ##################                 P B P G F     P  P S  F ',
				'##############   ##################            #############################',
				'##############   ##################            #############################',
				'##############   ##################            #############################',
				'##############   ##################            #############################',
			]
		},
		{
			id: 'highroad',
			name: L('The high road', '높은 길'),
			look: 'fork',
			// prettier-ignore
			rows: [
				'        v    v                                                                       ',
				'                                                                                     ',
				'                                                                                     ',
				'                                                                                     ',
				'                                                                                     ',
				'                     o                                                               ',
				'                    o o                                                              ',
				'                                                                                     ',
				'       oooooooo          oo                                                          ',
				'  c                           l                                                      ',
				'####################   ######                                               oo       ',
				'####################   ######                        ooo        ooo        o  o      ',
				'####################   ######                                                        ',
				'####################   ######                                                        ',
				'####################   ###### L     G T                 m        g    T         T  P ',
				'####################   ###########################          ###############    ######',
				'####################   ###########################          ###############    ######',
				'####################   ###########################          ###############    ######',
				'####################   ###########################          ###############    ######',
				'####################   ###########################          ###############    ######',
				'####################   ###########################          ###############    ######',
				'####################   ###########################          ###############    ######',
				'####################   ###########################          ###############    ######',
				'####################   ###########################          ###############    ######',
				'####################   ###########################          ###############    ######',
				'####################   ###########################          ###############    ######',
			]
		},
		{
			id: 'grassway',
			name: L('The grassy way', '풀 난 길'),
			look: 'spring',
			// prettier-ignore
			rows: [
				'                                  oooo             ooo             o ######',
				'                            o                                        ######',
				'                B          o o   ======                       o ###########',
				'                B                                   g    T      ###########',
				'                B                            o ############################',
				' F  E  P      P B P G F                        ############################',
				'###########################   #############################################',
				'###########################   #############################################',
				'###########################   #############################################',
				'###########################   #############################################',
				'###########################   #############################################',
				'###########################   #############################################',
				'###########################   #############################################',
				'###########################   #############################################',
				'###########################   #############################################',
				'###########################   #############################################',
			]
		}
	]
};

export default threefold;
