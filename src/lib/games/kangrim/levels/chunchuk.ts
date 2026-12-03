import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Land of Earth: the Ganga plain under Chandragupta Maurya, about 300 BC. Megasthenes saw
 * Pataliputra's long wall of timber; punch-marked silver bars, banyans and palms, war elephants, and
 * wandering ascetics of the Buddhist and Jain orders are all record. Ashoka and his pillars are a
 * generation later, so there are none. The mahout and the elephants that carry him over are ours.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const chunchuk: LevelFile = {
	id: 'chunchuk',
	stop: 'chunchuk',
	name: L('Land of Earth', '천축'),
	backdrop: 'chunchuk',
	heading: -1,
	guardians: [
		{
			id: 'ascetic',
			name: L('The Wandering Ascetic', '떠도는 수행자'),
			role: L('keeps the road by the banyan', '반얀나무 곁 길을 지킨다'),
			asks: L('I own a bowl and nothing else. The bowl is empty.', '나는 바리때 하나뿐이고, 그것도 비었소.'),
			thanks: L('All that walks the road walks toward an ending. Go gently.', '길을 걷는 모든 것은 끝을 향해 걷소. 살살 가시오.'),
			dress: { kind: 'monk', robe: '#c8a050', height: 1.7, skin: '#9a6a48' }
		},
		{
			id: 'mahout',
			name: L('The Mahout', '코끼리몰이'),
			role: L('keeps the elephants at the ford', '나루의 코끼리를 지킨다'),
			asks: L('My elephant eats a field a day. I eat less. Something?', '내 코끼리는 하루에 밭 하나를 먹고, 나는 그보다 덜 먹지. 뭐 좀?'),
			thanks: L('Climb on its back when it comes near. It does not mind.', '가까이 오면 등에 올라타시오. 싫어하지 않으니.'),
			dress: { kind: 'servant', robe: '#f0e6d2', trim: '#c8301e', legs: '#f0e6d2', height: 1.66, skin: '#8a5a3a', beard: true }
		},
		{
			id: 'wallwarden',
			name: L('The Warden of the Timber Wall', '나무 성벽지기'),
			role: L('keeps a gate of Pataliputra', '파탈리푸트라의 문을 지킨다'),
			asks: L('Sixty-four gates in this wall, and I keep the hungriest.', '이 성벽엔 문이 예순네 개, 나는 그중 제일 배고픈 문을 지키지.'),
			thanks: L('West, past the deserts, they worship fire.', '서쪽 사막 너머에선 불을 섬기오.'),
			dress: { kind: 'guard', robe: '#e8e0cc', trim: '#c8301e', armour: '#8a6a3a', height: 1.78, skin: '#8a5a3a', beard: true, spear: true },
			gate: 'palisade'
		}
	],
	ending: {
		title: L('O', 'u'),
		text: L('꽃', '의')
	},
	sections: [
		{
			id: 'plain',
			name: L('The Ganga plain', '갠지스 들판'),
			look: 'plain',
			// prettier-ignore
			rows: [
				'                                     oooo                                      ',
				'                                                 o                             ',
				'             o           B          ======      o o    ooo                     ',
				'                         B                                                     ',
				'        o ##### ooo      B                                                     ',
				'  c       #####        P B P G F                        g    T    P  H  P S  F ',
				'################################################   ############################',
				'################################################~~~############################',
				'################################################~~~############################',
				'################################################~~~############################',
			]
		},
		{
			id: 'ganga',
			name: L('The Ganga', '갠지스강'),
			look: 'ganga',
			// prettier-ignore
			rows: [
				'                                                                                         oo                   ',
				'                                                                                              l               ',
				'                               ooo                                                   o ######                 ',
				'                   ooo                         ooo                   ooo               ######                 ',
				'                                                                                o ###########                 ',
				'  c      P                      g    T                                            ########### L     G T     H ',
				'###############     r      ################     r      ##########     r      #################################',
				'###############~~~~~~~~~~~~################~~~~~~~~~~~~##########~~~~~~~~~~~~#################################',
				'###############~~~~~~~~~~~~################~~~~~~~~~~~~##########~~~~~~~~~~~~#################################',
				'###############~~~~~~~~~~~~################~~~~~~~~~~~~##########~~~~~~~~~~~~#################################',
			]
		},
		{
			id: 'pataliputra',
			name: L('Pataliputra', '파탈리푸트라'),
			look: 'pataliputra',
			// prettier-ignore
			rows: [
				'                                         v    v                                   ',
				'                                                                                  ',
				'                                                                                  ',
				'                                                                                  ',
				'                                                                  oooo            ',
				'                                  o                                               ',
				'                B                o o                  ooo        ======           ',
				'                B                                                                 ',
				'                B        ooo          oooooooooo                                  ',
				' F  E  P      P B P G F  T                             g    T                   P ',
				'#################################   ##############################################',
				'#################################~~~##############################################',
				'#################################~~~##############################################',
				'#################################~~~##############################################',
			]
		}
	]
};

export default chunchuk;
