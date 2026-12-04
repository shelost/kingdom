import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Land of Water: Bulim, an old Chinese name for the far west, drawn here as the Aegean shore of
 * Macedon about 220 BC, under the Antigonid king Philip V, with Olympus behind. Record: Doric temples, the
 * phalanx with its sarissa, the royal tumulus of Vergina, triremes, olives, cypress, round silver coin,
 * the Illyrian raiders who harried these coasts in their light boats (Queen Teuta's war with Rome was in
 * 229), and the slingers with their cast lead bullets. He is given a sling here. The raiders on his road,
 * the fisherman, the priestess and the harbour master are ours.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const bulim: LevelFile = {
	id: 'bulim',
	stop: 'bulim',
	name: L('Land of Water', '불림'),
	backdrop: 'bulim',
	heading: -1,
	weapon: 'sling',
	guardians: [
		{
			id: 'fisher',
			name: L('The Fisherman', '어부'),
			role: L('keeps the boats at the cove', '포구의 배를 지킨다'),
			asks: L('The sea gave nothing today. Perhaps a stranger will.', '오늘은 바다가 아무것도 안 줬소. 나그네는 줄지도.'),
			thanks: L('Step from boat to boat. They will hold.', '배에서 배로 건너 디디시오. 버텨 줄 거요.'),
			dress: { kind: 'servant', robe: '#c8bca0', trim: '#5a7a9a', legs: '#8a7a60', height: 1.7, beard: true }
		},
		{
			id: 'priestess',
			name: L('The Priestess of the Temple', '신전의 여사제'),
			role: L('keeps the temple on the cliff', '벼랑 위 신전을 지킨다'),
			asks: L('The goddess takes honey cakes. I take whatever is left.', '여신은 꿀떡을 받고, 나는 남는 걸 받지요.'),
			thanks: L('There is a place past the sea where no ship goes. You are going there.', '바다 너머 배가 가지 않는 곳이 있지요. 당신은 거기로 가는군요.'),
			dress: { kind: 'lady', robe: '#f4f0e6', trim: '#2a5aa0', skirt: '#f4f0e6', height: 1.66 }
		},
		{
			id: 'harbourmaster',
			name: L('The Harbour Master', '항구지기'),
			role: L('keeps the end of the mole', '방파제 끝을 지킨다'),
			asks: L('No ship sails west of here. No man walks there either. What is that?', '여기서 서쪽으론 배도 안 가고 사람도 안 걷소. 그게 뭐요?'),
			thanks: L('Then walk on the water, if you must. The living end here.', '꼭 가야 한다면 물 위를 걸으시오. 산 자의 땅은 여기서 끝나오.'),
			dress: { kind: 'official', robe: '#7a3a2a', trim: '#e6dfcc', height: 1.74, beard: true, grey: true },
			gate: 'stone'
		}
	],
	ending: {
		title: L('Out past the white temples', '흰 신전들을 지나'),
		text: L('The sea runs on to the edge of the world. At the edge there is a pond with no bottom.', '바다는 세상 끝까지 이어진다. 그 끝에 바닥 없는 못이 있다.')
	},
	sections: [
		{
			id: 'cliffs',
			name: L('The white cliffs', '흰 벼랑'),
			look: 'cliffs',
			// prettier-ignore
			rows: [
				'                         h                                                          ',
				'                                                                                    ',
				'                        ooo                                                         ',
				'                       o   o                                                        ',
				'                      o     o                      o                                ',
				'                                     ooo     o    o o    ooo                        ',
				'                                 c                                                  ',
				'             o #####           ################                     o               ',
				'               #####           ################           g    T k                  ',
				'        o ##########           ###################   #################              ',
				'  c       ##########           ###################   #################    P  P S  F ',
				'####################           ###################   ###############################',
				'####################~~~~~~~~~~~###################~~~###############################',
				'####################~~~~~~~~~~~###################~~~###############################',
				'####################~~~~~~~~~~~###################~~~###############################',
			]
		},
		{
			id: 'harbour',
			name: L('The harbour', '항구'),
			look: 'harbour',
			// prettier-ignore
			rows: [
				'       oo                                                                                                 ',
				'  c         l                                                                                             ',
				'###########                                                                                               ',
				'###########                                                                                               ',
				'###########                                                                                               ',
				'###########               ooo                                                                     B       ',
				'###########                                      ooo                  ooo             ooo         B       ',
				'###########                                                                                       B       ',
				'########### L     G T      g    T  T   k                    P                                   P B P G F ',
				'############################################      r       ########     r      ####     r      ############',
				'############################################~~~~~~~~~~~~~~########~~~~~~~~~~~~####~~~~~~~~~~~~############',
				'############################################~~~~~~~~~~~~~~########~~~~~~~~~~~~####~~~~~~~~~~~~############',
				'############################################~~~~~~~~~~~~~~########~~~~~~~~~~~~####~~~~~~~~~~~~############',
			]
		},
		{
			id: 'isle',
			name: L('The last isle', '마지막 섬'),
			look: 'isle',
			// prettier-ignore
			rows: [
				'                                                                      v    v                                    ',
				'                                                                                                                ',
				'                                                                                                                ',
				'                                                                                               h                ',
				'                                                                                                                ',
				'                                                                                              ooo               ',
				'                                                           ooo                               o   o              ',
				'                                                                                            o     o             ',
				'                                                                     oooooooo   ooo                             ',
				'                                                            g    T              T    k                 c   H  P ',
				'                                                     o ###################################           ###########',
				'                                                       ###################################           ###########',
				'                                                o ########################################           ###########',
				'                B                                 ########################################           ###########',
				'                B               ooo          #############################################           ###########',
				'                B                          o #############################################           ###########',
				' F  E  P   k  P B P G F                      #############################################           ###########',
				'############################     r      ##################################################           ###########',
				'############################~~~~~~~~~~~~##################################################~~~~~~~~~~~###########',
				'############################~~~~~~~~~~~~##################################################~~~~~~~~~~~###########',
				'############################~~~~~~~~~~~~##################################################~~~~~~~~~~~###########',
			]
		}
	]
};

export default bulim;
