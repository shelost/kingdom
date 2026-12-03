import { L } from '../../core/types';
import type { LevelFile } from '../level';
import { TUNING } from '../physics';

/**
 * The Flower Field of the West (Seocheon kkotbat): the garden of flowers of life and death in the
 * Igong bonpuri, of which Hallakgungi becomes the keeper: song. Bright, as the Flower realm is drawn. He
 * jumps higher among the flowers (tuning, ours); the two flower children are ours.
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
		title: L('O', 'u'),
		text: L('꽃', '밭')
	},
	sections: [
		{
			id: 'flowers',
			name: L('The flowers of life', '살이꽃'),
			look: 'flowers',
			// prettier-ignore
			rows: [
				'                     oo                                                         ',
				'         ooo        o  o                                                        ',
				'                                                                                ',
				'                           o                                                    ',
				'  c       g    T                                                                ',
				'####################    #####   o              ooo        B                     ',
				'####################    #####                             B                     ',
				'####################    ########## ooo                    B                     ',
				'####################    ##########                m     P B P G F        P S  F ',
				'####################    ####################          ##########################',
				'####################    ####################          ##########################',
				'####################    ####################          ##########################',
				'####################    ####################          ##########################',
			]
		},
		{
			id: 'meadow',
			name: L('The meadow of breath', '숨살이꽃 들'),
			look: 'meadow',
			// prettier-ignore
			rows: [
				'         ooo             ooo                                                       ',
				'                                                                                   ',
				'                                  oo                                               ',
				'  c       g    T            m          l                                           ',
				'#####################           ######                                             ',
				'#####################           ######               oo                            ',
				'#####################           ######              o  o                           ',
				'#####################           ######                                             ',
				'#####################           ######                          o                  ',
				'#####################           ###### L     G T           T                       ',
				'#####################           ####################    ###### ===  o              ',
				'#####################           ####################    ######                     ',
				'#####################           ####################    ######     ===             ',
				'#####################           ####################    ######                     ',
				'#####################           ####################    ######         ===         ',
				'#####################           ####################    ######                     ',
				'#####################           ####################    ######                H    ',
				'#####################           ####################    ######            #########',
				'#####################           ####################    ######            #########',
				'#####################           ####################    ######            #########',
				'#####################           ####################    ######            #########',
				'#####################           ####################    ######            #########',
				'#####################           ####################    ######            #########',
				'#####################           ####################    ######            #########',
				'#####################           ####################    ######            #########',
			]
		},
		{
			id: 'flowers2',
			name: L('The last flowers', '마지막 꽃'),
			look: 'flowers',
			// prettier-ignore
			rows: [
				'                                                      oooo              ######',
				'                                                                      o ######',
				'                B           ooo            ooo       ======             ######',
				'                B                                                  ###########',
				'                B                                                o ###########',
				' F  E  P      P B P G F      g    T           m                    ###########',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
				'########################################          ############################',
			]
		}
	]
};

export default flowers;
