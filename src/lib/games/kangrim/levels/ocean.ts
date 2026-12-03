import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Ocean of Life (yaksu): the weak water at the edge of the other world, which in Korean and
 * Chinese tradition will not bear up a feather, so that only a boat of the gods crosses it. Its boats,
 * masts and ferryman here are ours.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const ocean: LevelFile = {
	id: 'ocean',
	stop: 'ocean',
	name: L('Ocean of Life', '약수'),
	backdrop: 'ocean',
	heading: -1,
	guardians: [
		{
			id: 'ferryman',
			name: L('The Ferryman', '뱃사공'),
			role: L('keeps the first boats', '첫 배들을 지킨다'),
			asks: L('This water holds up nothing, not even a feather. My boats are the only thing that floats.', '이 물은 깃털 하나도 못 띄운다. 뜨는 건 내 배뿐이다.'),
			thanks: L('Boat to boat. Never touch the water.', '배에서 배로. 물엔 절대 닿지 마라.'),
			dress: { kind: 'servant', robe: '#3a4a5a', trim: '#8aa0b0', legs: '#2a3440', height: 1.72, beard: true, grey: true }
		},
		{
			id: 'drowned',
			name: L('A Sailor Who Did Not Cross', '건너지 못한 뱃사람'),
			role: L('keeps the mast-rock', '돛대 바위를 지킨다'),
			asks: L('I tried to swim it. Now I keep this rock, and I am always hungry.', '헤엄쳐 건너려 했지. 이제 이 바위를 지키고, 늘 배가 고프다.'),
			thanks: L('The rope goes up. Take it before the tide turns.', '밧줄이 올라간다. 물때가 바뀌기 전에 잡아라.'),
			dress: { kind: 'servant', robe: '#4a5a6a', trim: '#9aaab4', legs: '#3a4654', height: 1.7 }
		},
		{
			id: 'farshore',
			name: L('The Keeper of the Far Shore', '건너편 기슭지기'),
			role: L('keeps the far shore', '건너편 기슭을 지킨다'),
			asks: L('No one has come over in a hundred years. And you bring cake?', '백 년 동안 아무도 건너오지 않았다. 그런데 떡을 가져왔다고?'),
			thanks: L('Seventy-eight paths ahead. Only one goes to the judge.', '앞에 일흔여덟 갈래 길. 판관에게 가는 길은 하나뿐이다.'),
			dress: { kind: 'guard', robe: '#1e2a36', trim: '#6a8aa0', armour: '#2a3440', height: 1.8, spear: true },
			gate: 'spirit'
		}
	],
	ending: {
		title: L('O', 'v'),
		text: L('약', '수')
	},
	sections: [
		{
			id: 'weakwater',
			name: L('The weak water', '약수'),
			look: 'ocean',
			// prettier-ignore
			rows: [
				'                                                                     B                     ',
				'                    ooo                  ooo             ooo         B                     ',
				'                                                                     B                     ',
				'  c   P                                                            P B P G F  T     P S  F ',
				'###############      r       ########     r      ####     r      ##########################',
				'###############~~~~~~~~~~~~~~########~~~~~~~~~~~~####~~~~~~~~~~~~##########################',
				'###############~~~~~~~~~~~~~~########~~~~~~~~~~~~####~~~~~~~~~~~~##########################',
				'###############~~~~~~~~~~~~~~########~~~~~~~~~~~~####~~~~~~~~~~~~##########################',
			]
		},
		{
			id: 'mastrock',
			name: L('The mast-rock', '돛대 바위'),
			look: 'ocean',
			// prettier-ignore
			rows: [
				'                                     ooo    oo                                                    ',
				'                                        P        l                                                ',
				'                                  o ############                     h                            ',
				'                                    ############                                                  ',
				'                             o #################                    ooo                           ',
				'                               #################                   o   o            ooo           ',
				'             ooo          ######################                  o     o                         ',
				'                        o ######################                                                  ',
				'  c                       ###################### L     G T                   c       g    T       ',
				'#########     r      ###########################################           #######################',
				'#########~~~~~~~~~~~~###########################################~~~~~~~~~~~#######################',
				'#########~~~~~~~~~~~~###########################################~~~~~~~~~~~#######################',
				'#########~~~~~~~~~~~~###########################################~~~~~~~~~~~#######################',
			]
		},
		{
			id: 'farshore',
			name: L('The far shore', '건너편 기슭'),
			look: 'ocean',
			// prettier-ignore
			rows: [
				'                B           ooo                                                 ',
				'                B                            ooo                  ooo           ',
				'                B                                                               ',
				' F  E  P      P B P G F      g    T                     T                  H    ',
				'########################################      r       ########     r      ######',
				'########################################~~~~~~~~~~~~~~########~~~~~~~~~~~~######',
				'########################################~~~~~~~~~~~~~~########~~~~~~~~~~~~######',
				'########################################~~~~~~~~~~~~~~########~~~~~~~~~~~~######',
			]
		}
	]
};

export default ocean;
