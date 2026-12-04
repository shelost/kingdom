import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Three Rivers: a white, a black and a red river on the road of the dead, as the shamans sing them.
 * Munjeon, the god of the door, appears in the Chasa bonpuri as the old man who shows Kangrim the way:
 * song. The washerwoman and the ferry keeper are ours.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const rivers: LevelFile = {
	id: 'rivers',
	stop: 'rivers',
	name: L('Three Rivers', '삼색천'),
	backdrop: 'rivers',
	heading: -1,
	guardians: [
		{
			id: 'munjeon',
			name: L('Munjeon, the Old Man of the Door', '문전 하르방'),
			role: L('keeps the white river, in the song', '노래 속 흰 강을 지킨다'),
			asks: L('I kept your door all your life. Not one cake, in all those years.', '평생 네 집 문을 지켰는데, 그 오랜 세월 떡 하나 없더구나.'),
			thanks: L('Raft, then raft again. The white river is the kind one.', '뗏목, 또 뗏목. 흰 강이 그중 순하다.'),
			dress: { kind: 'official', robe: '#3a4a6a', trim: '#d8d4c8', height: 1.7, beard: true, grey: true }
		},
		{
			id: 'washer',
			name: L('The Washerwoman of the Black River', '검은 강 빨래하는 이'),
			role: L('keeps the black river', '검은 강을 지킨다'),
			asks: L('I wash the clothes of the dead. They never come clean.', '죽은 이들 옷을 빤다. 아무리 빨아도 깨끗해지지 않는다.'),
			thanks: L('Go up by the rope. Leave your shadow here, it is heavy.', '밧줄로 올라가라. 그림자는 두고 가. 무겁다.'),
			dress: { kind: 'lady', robe: '#2a2a30', trim: '#8a8a96', skirt: '#1a1a20', height: 1.6 }
		},
		{
			id: 'redferry',
			name: L('The Keeper of the Red Ford', '붉은 나루지기'),
			role: L('keeps the red river', '붉은 강을 지킨다'),
			asks: L('The red river runs from the battles of the living. It never runs dry.', '붉은 강은 산 자들의 싸움에서 흘러온다. 마를 날이 없다.'),
			thanks: L('Three paths ahead. Take the one with the grass on it.', '앞에 세 갈래 길. 풀이 난 길로 가라.'),
			dress: { kind: 'guard', robe: '#4a1a1c', trim: '#8a6a6a', armour: '#3a2a2a', height: 1.8, spear: true },
			gate: 'spirit'
		}
	],
	ending: {
		title: L('Over the three rivers', '세 강을 건너다'),
		text: L('He has crossed the white, the black and the red. The road splits in three.', '흰 강, 검은 강, 붉은 강을 건넜다. 길이 세 갈래로 갈린다.')
	},
	sections: [
		{
			id: 'whiteriver',
			name: L('The white river', '흰 강'),
			look: 'whiteriver',
			// prettier-ignore
			rows: [
				'                                                   B           ooo                   ',
				'                   ooo                 ooo         B                                 ',
				'      ooo                                          B                                 ',
				'  c   P                                          P B P G F      g    T     P  P S  F ',
				'###############     r      ########     r      ######################################',
				'###############~~~~~~~~~~~~########~~~~~~~~~~~~######################################',
				'###############~~~~~~~~~~~~########~~~~~~~~~~~~######################################',
				'###############~~~~~~~~~~~~########~~~~~~~~~~~~######################################',
			]
		},
		{
			id: 'blackriver',
			name: L('The black river', '검은 강'),
			look: 'blackriver',
			// prettier-ignore
			rows: [
				'                                              oo                                               ',
				'                                                   l                                           ',
				'                                          o ######                                             ',
				'                                            ######                                             ',
				'                                       ###########                                             ',
				'                                     o ###########               ooo                           ',
				'                    ooo                ###########                               ooo           ',
				'                                o ################                                             ',
				'  c   H                           ################ L     G T      g    T                  T  P ',
				'###############      r       ################################################     r      ######',
				'###############~~~~~~~~~~~~~~################################################~~~~~~~~~~~~######',
				'###############~~~~~~~~~~~~~~################################################~~~~~~~~~~~~######',
				'###############~~~~~~~~~~~~~~################################################~~~~~~~~~~~~######',
			]
		},
		{
			id: 'redriver',
			name: L('The red river', '붉은 강'),
			look: 'redriver',
			// prettier-ignore
			rows: [
				'                            o                                                       ',
				'                B          o o    ooo                                               ',
				'                B                                 ooo                 ooo           ',
				'                B                                                                   ',
				' F  E  P      P B P G F            g    T                                         P ',
				'###########################   ################     r      ########     r      ######',
				'###########################~~~################~~~~~~~~~~~~########~~~~~~~~~~~~######',
				'###########################~~~################~~~~~~~~~~~~########~~~~~~~~~~~~######',
				'###########################~~~################~~~~~~~~~~~~########~~~~~~~~~~~~######',
			]
		}
	]
};

export default rivers;
