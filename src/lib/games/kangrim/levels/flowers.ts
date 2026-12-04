import { L } from '../../core/types';
import type { LevelFile } from '../level';
import { TUNING } from '../physics';

/**
 * The Flower Field of the West (Seocheon kkotbat): in the Igong bonpuri the garden of flowers of life
 * and death lies at the centre of the sea of life (Yaksu, the water of life), and Hallakgungi becomes its
 * keeper: song. Here he crosses that sea in a big boat that sails by itself (lotus pads drift higher over
 * it for the money) and lands in the garden at the middle of it. He jumps higher among the flowers
 * (tuning, ours); the two flower children are ours.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const flowers: LevelFile = {
	id: 'flowers',
	stop: 'flowers',
	name: L('The Flower Field', '서천꽃밭'),
	backdrop: 'flowers',
	heading: -1,
	raftW: 9,
	raftSpeed: 3,
	tuning: { jump: TUNING.jump * 1.07 },
	guardians: [
		{
			id: 'flowerchild1',
			name: L('A Flower Child', '꽃동이'),
			role: L('waters the flowers of laughter', '웃음꽃에 물을 준다'),
			asks: L('These flowers make you laugh. I have been laughing for a year. I am starving.', '이 꽃은 사람을 웃게 해. 일 년째 웃고 있어. 배고파 죽겠어.'),
			thanks: L('Ride the lotus over the pond. Do not pick anything.', '연잎을 타고 못을 건너. 아무것도 꺾지 마.'),
			dress: { kind: 'servant', robe: '#f4a8c4', trim: '#ffffff', legs: '#f6d070', height: 1.34 }
		},
		{
			id: 'hallakgungi',
			name: L('Hallakgungi, Keeper of the Flowers', '할락궁이'),
			role: L('keeps the flower field, in the song', '노래 속 꽃밭을 지킨다'),
			asks: L('I grew a flower that brings back the dead, and one that kills. Which is your cake?', '죽은 이를 살리는 꽃도, 죽이는 꽃도 길렀다. 네 떡은 어느 쪽이냐?'),
			thanks: L('The judge waits past the pond and the tree. Go before the flowers close.', '판관은 못과 나무 너머에서 기다린다. 꽃이 닫히기 전에 가라.'),
			cast: 'hallakgungi'
		},
		{
			id: 'flowerchild2',
			name: L('A Flower Child', '꽃동이'),
			role: L('waters the flowers of breath', '숨살이꽃에 물을 준다'),
			asks: L('The breath flowers need watering every hour. I never get to eat.', '숨살이꽃은 시간마다 물을 줘야 해. 밥 먹을 틈이 없어.'),
			thanks: L('Out the gate is the pond with no bottom. Step light.', '문 밖은 바닥 없는 못이야. 가볍게 디뎌.'),
			dress: { kind: 'servant', robe: '#a8e0ff', trim: '#ffffff', legs: '#f0a0c0', height: 1.3 },
			gate: 'wicker'
		}
	],
	ending: {
		title: L('Out of the flower field', '꽃밭을 나서다'),
		text: L('Hallakgungi\'s flowers stand behind him, the flowers of life and of death. The road goes down into the dark.', '할락궁이의 꽃들, 살리는 꽃과 죽이는 꽃이 뒤에 서 있다. 길은 어둠 속으로 내려간다.')
	},
	sections: [
		{
			id: 'quay',
			name: L('The quay of the sea of life', '약수의 나루'),
			look: 'meadow',
			// prettier-ignore
			rows: [
				'                 B                     ',
				'                 B                     ',
				'         oo      B                     ',
				'     c         P B P G F        P S  F ',
				'#######################################',
				'#######################################',
				'#######################################',
			]
		},
		{
			id: 'sea',
			name: L('The sea of life', '약수바다'),
			look: 'meadow',
			// prettier-ignore
			rows: [
				'                                                                                                                    oooo                ',
				'                                                                                                                                        ',
				'                                                                                                                                        ',
				'                                                                      m                                                  m              ',
				'                  o              o              o              o              o              o              o              o            ',
				'                       o              o              o              o              o              o              o                      ',
				'                            o              o              o              o              o              o              o                 ',
				'                                                                                                                                   r    ',
				'######~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
				'######~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
				'######~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
			]
		},
		{
			id: 'garden',
			name: L('The garden at the centre', '바다 한가운데 꽃밭'),
			look: 'flowers',
			// prettier-ignore
			rows: [
				'                                                   B                             ',
				'                                                   B                             ',
				'                B           ooo                    B        ooo     o            ',
				'                B                                P B P G F  H                    ',
				'                B                            o #######################           ',
				' F  E  P      P B P G F      g    T            #######################  c        ',
				'#################################################################################',
				'#################################################################################',
				'#################################################################################',
			]
		}
	]
};

export default flowers;
