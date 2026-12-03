import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * Bukjeok: the grass sea north of the Chinese states, about 300 BC, where the Donghu and the first
 * Xiongnu ride. King Wuling of Zhao took up their trousers and their mounted archery in 307 BC: record.
 * Felt tents, burial mounds, old deer stones: record. The herdsman, the drum shaman and the horse
 * keeper are ours.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const bukjeok: LevelFile = {
	id: 'bukjeok',
	stop: 'bukjeok',
	name: L('Bukjeok', '북적'),
	backdrop: 'bukjeok',
	heading: -1,
	guardians: [
		{
			id: 'herdsman',
			name: L('The Donghu Herdsman', '동호 목동'),
			role: L('keeps the river crossing', '강 나루를 지킨다'),
			asks: L('My sheep eat grass. I eat what travellers give.', '내 양은 풀을 먹고, 나는 길손이 주는 걸 먹지.'),
			thanks: L('Ride the raft on the rope. The river is cold.', '줄 뗏목을 타라. 강물이 차다.'),
			dress: { kind: 'servant', robe: '#7a5a3a', trim: '#c8b090', legs: '#4a3a2a', height: 1.7, beard: true }
		},
		{
			id: 'shaman',
			name: L('The Drum Shaman', '북 무당'),
			role: L('keeps the mound of the old kings', '옛 임금의 무덤을 지킨다'),
			asks: L('The dead under this mound are hungry too. Feed me, and I feed them.', '이 무덤 아래 죽은 이들도 배고프다. 나를 먹이면 내가 그들을 먹인다.'),
			thanks: L('The drum will lift you. Do not look down at the mounds.', '북소리가 너를 들어 올린다. 무덤을 내려다보지 마라.'),
			dress: { kind: 'lady', robe: '#e6dcc8', trim: '#2b5fb3', skirt: '#7a2a2a', height: 1.64 }
		},
		{
			id: 'horsekeeper',
			name: L('The Horse Keeper', '말지기'),
			role: L('keeps the camp of the riders', '말 탄 이들의 진을 지킨다'),
			asks: L('No one walks out of the camp on foot. Unless he pays.', '걸어서 진을 나가는 자는 없다. 값을 치르지 않는다면.'),
			thanks: L('West of the gobi the mountains go up into the sky.', '고비 서쪽에선 산이 하늘로 솟는다.'),
			dress: { kind: 'guard', robe: '#5a3a2a', trim: '#c8a060', armour: '#7a6a4a', height: 1.74, beard: true, spear: true },
			gate: 'palisade'
		}
	],
	ending: {
		title: L('O', 'f'),
		text: L('풀', '바')
	},
	sections: [
		{
			id: 'steppe',
			name: L('The grass sea', '풀바다'),
			look: 'steppe',
			// prettier-ignore
			rows: [
				'                               ooo                             B                                ooo                     ',
				'                   ooo                              ooo        B                          o                             ',
				'                                                               B             ooo     o                                  ',
				'  c                             g    T  T                    P B P G F   c   T         #####     g    T       H  P S  F ',
				'###############     r      ######################    r     #############################################################',
				'###############~~~~~~~~~~~~######################~~~~~~~~~~#############################################################',
				'###############~~~~~~~~~~~~######################~~~~~~~~~~#############################################################',
				'###############~~~~~~~~~~~~######################~~~~~~~~~~#############################################################',
			]
		},
		{
			id: 'kurgan',
			name: L('The burial mounds', '무덤 언덕'),
			look: 'kurgan',
			// prettier-ignore
			rows: [
				'                     ooo    oo                                                                   ',
				'                        H        l                                                               ',
				'                  o ############                    o                                            ',
				'                    ############                   o o                              o            ',
				'             o #################                                                                 ',
				'               #################                         o     ooo             o #####   o       ',
				'          ######################                                                 #####           ',
				'        o ######################              o ###   #####               o ###############      ',
				'  c       ###################### L     G T      ###   #####     g    T      ############### P  H ',
				'###################################################   ###########################################',
				'###################################################~~~###########################################',
				'###################################################~~~###########################################',
				'###################################################~~~###########################################',
			]
		},
		{
			id: 'gobi',
			name: L('The gobi', '고비'),
			look: 'gobi',
			// prettier-ignore
			rows: [
				'                                                            v    v               ',
				'                                                                                 ',
				'                                                                                 ',
				'                                                                                 ',
				'                                                                                 ',
				'                            o                       oo                   o       ',
				'                B          o o    ooo              o  o                 o o      ',
				'                B                                                                ',
				'                B                          ooo           oooooooooo              ',
				' F  E  P      P B P G F            g    T     T                                H ',
				'###########################   #####################    #################   ######',
				'###########################   #####################    #################   ######',
				'###########################   #####################    #################   ######',
				'###########################   #####################    #################   ######',
			]
		}
	]
};

export default bukjeok;
