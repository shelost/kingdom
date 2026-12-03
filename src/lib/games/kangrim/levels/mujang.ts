import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * Mujangseung: in the Bari gongju the giant who keeps the water of life at the end of the world, and
 * makes Bari work for it three years each at fetching water, cutting wood and tending fire: song. Here
 * he keeps the spring for Kangrim too. Drawn on white, near the realm of Heaven: the clouds and lotus
 * leaves he crosses on, and the two who serve the spring, are ours.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const mujang: LevelFile = {
	id: 'mujang',
	stop: 'mujang',
	name: L('Mujangsung', '무장승'),
	backdrop: 'mujang',
	heading: -1,
	guardians: [
		{
			id: 'watercarrier',
			name: L('The Water Carrier', '물 긷는 이'),
			role: L('keeps the cloud ford', '구름 나루를 지킨다'),
			asks: L('Three years I have carried water for him. Three more to go.', '세 해를 그를 위해 물을 길었소. 세 해가 남았지.'),
			thanks: L('Step onto the cloud when it comes. It is softer than it looks.', '구름이 오면 올라서시오. 보기보다 푹신하오.'),
			dress: { kind: 'servant', robe: '#e6e4dc', trim: '#8aa0b0', legs: '#c8c6bc', height: 1.66 }
		},
		{
			id: 'woodcutter',
			name: L('The Woodcutter', '나무하는 이'),
			role: L('keeps the pine slope', '솔 비탈을 지킨다'),
			asks: L('I cut his wood. He eats everything I bring and gives me back the bones.', '그의 나무를 하지. 가져오는 건 다 먹고 뼈만 돌려준다오.'),
			thanks: L('The basket will lift you to the spring.', '바구니가 샘까지 올려 줄 것이오.'),
			dress: { kind: 'servant', robe: '#7a6a50', trim: '#d8cfb6', legs: '#5a4a38', height: 1.72, beard: true }
		},
		{
			id: 'mujangseung',
			name: L('Mujangseung, Keeper of the Spring', '무장승'),
			role: L('keeps the water of life, in the song', '노래 속 생명수를 지킨다'),
			asks: L('Bari gave me nine years for this water. What will you give?', '바리는 이 물에 아홉 해를 주었다. 너는 무엇을 주겠느냐?'),
			thanks: L('A cake. Well. You are in a hurry; she was not. Go.', '떡이라. 그래. 너는 급하구나. 그녀는 그렇지 않았지. 가라.'),
			dress: { kind: 'guard', robe: '#3a5a4a', trim: '#e6dfcc', armour: '#6a7a6a', height: 2.15, beard: true, grey: true },
			gate: 'spirit'
		}
	],
	ending: {
		title: L('W', 'a'),
		text: L('샘', '물')
	},
	sections: [
		{
			id: 'clouds',
			name: L('The cloud ford', '구름 나루'),
			look: 'spring',
			// prettier-ignore
			rows: [
				'         o                                                                          ',
				'        o o    ooo             ooo                 ooo        B                     ',
				'                                                              B                     ',
				'                                       ooo                    B                     ',
				'  c             g    T            m    H  P           m     P B P G F  T     P S  F ',
				'########   ################           ##########          ##########################',
				'########   ################           ##########          ##########################',
				'########   ################           ##########          ##########################',
				'########   ################           ##########          ##########################',
			]
		},
		{
			id: 'pines',
			name: L('The pine slope', '솔 비탈'),
			look: 'spring',
			// prettier-ignore
			rows: [
				'                  ooo                                                 ',
				'                                                                      ',
				'                           oo                                         ',
				'  c      T           m          l                                     ',
				'###############          ######                                       ',
				'###############          ######                                       ',
				'###############          ######                                       ',
				'###############          ######               ooo                     ',
				'###############          ######                                       ',
				'###############          ######                          o            ',
				'###############          ###### L     G T      g    T                 ',
				'###############          ##################################   o       ',
				'###############          ##################################           ',
				'###############          #######################################      ',
				'###############          #######################################      ',
				'###############          #############################################',
				'###############          #############################################',
				'###############          #############################################',
				'###############          #############################################',
			]
		},
		{
			id: 'spring',
			name: L('The spring', '샘'),
			look: 'spring',
			// prettier-ignore
			rows: [
				'                                                  oooo                         ',
				'                                                                               ',
				'                                      ooo        ======           ooo          ',
				'                                                                               ',
				'                                                                               ',
				'                                       g    T                        m         ',
				'                B               o ############################           ######',
				'                B                 ############################           ######',
				'                B          o #################################           ######',
				' F  E  P      P B P G F      #################################           ######',
				'##############################################################           ######',
				'##############################################################           ######',
				'##############################################################           ######',
				'##############################################################           ######',
				'##############################################################           ######',
				'##############################################################           ######',
				'##############################################################           ######',
				'##############################################################           ######',
				'##############################################################           ######',
				'##############################################################           ######',
				'##############################################################           ######',
			]
		}
	]
};

export default mujang;
