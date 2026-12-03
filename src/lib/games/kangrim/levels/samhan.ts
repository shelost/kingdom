import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Three Hans: the first stop on Kangrim's road, and the first level. He leaves a village by its
 * gate, crosses the rice terraces and a river, climbs a pass and comes down to the western shore.
 *
 * The sections are listed as he walks them, east to west; each is drawn west on the left, so he comes
 * in at a section's right edge and leaves by its left. The marks are explained in `level.ts`.
 *
 * What is whose: the errand, the red cord, the rice cakes and the road money are the song's (the
 * Chasa bonpuri of Jeju). This road and the three who keep it are ours. Dated to about 300 BC, the late
 * Mumun: pit houses under low thatch, bird poles (sotdae) at the village mouth, palisaded villages and
 * rice paddies are record; the name Samhan is the chronicle's, two centuries early. The carved
 * guardian posts (jangseung) and the seonang shrine of a pass are later, so the keepers here are a
 * keeper of the bird poles and a keeper of the pass cairn. The song's own helpers (the old woman of
 * the hearth, the old man of the door) wait further west.
 */
const samhan: LevelFile = {
	id: 'samhan',
	stop: 'samhan',
	name: L('The Three Hans', '삼한'),
	backdrop: 'samhan',
	heading: -1,
	guardians: [
		{
			id: 'post',
			name: L('The Keeper of the Bird Poles', '솟대지기'),
			role: L('keeps the village mouth', '마을 어귀를 지킨다'),
			dress: { kind: 'servant', robe: '#d8cdb4', trim: '#8a6a45', legs: '#b8ab90', height: 1.68, beard: true, grey: true },
			asks: L('No one leaves on an empty word. I have stood here hungry since the harvest.', '빈말로는 못 나간다. 가을걷이 뒤로 내내 굶고 서 있었다.'),
			thanks: L('Still warm. Your wife steamed this. Go. Come back, if they let you.', '아직 따뜻하구나. 네 아내가 쪘겠지. 가거라. 보내 주거든 돌아오고.')
		},
		{
			id: 'seonang',
			name: L('The Keeper of the Pass Cairn', '고개 돌무더기지기'),
			role: L('keeps the pass', '고개를 지킨다'),
			dress: { kind: 'lady', robe: '#f2eee4', trim: '#c8301e', skirt: '#8a7a5a', height: 1.62 },
			asks: L('Travellers leave me a stone. A stone is not supper.', '길손들은 돌 하나 얹고 간다. 돌로는 배가 차지 않는다.'),
			thanks: L('Stand on the mist. It bears up those who have paid.', '안개 위에 서라. 값을 치른 이는 받쳐 준다.')
		},
		{
			id: 'gate',
			name: L('The Keeper of the West Gate', '서문지기'),
			role: L('keeps the western shore', '서쪽 바닷가를 지킨다'),
			dress: { kind: 'servant', robe: '#cfc3a4', trim: '#6b4a2f', legs: '#a8987a', height: 1.78, beard: true, grey: true, spear: true },
			gate: 'palisade',
			asks: L('West of this gate is not ours. I keep it shut, and I keep hungry.', '이 문 서쪽은 우리 땅이 아니다. 나는 문을 닫아 두고, 배를 곯는다.'),
			thanks: L('Your last one. Then you mean to go the whole way.', '마지막 떡이로구나. 끝까지 갈 작정이군.')
		}
	],
	ending: {
		title: L('Out by the west gate', '서문을 나서다'),
		text: L('The Three Hans are behind him. Sixteen lands lie between him and the judge of the dead.', '삼한을 뒤로하고 떠난다. 저승의 판관까지 열여섯 땅이 남았다.')
	},
	sections: [
		{
			id: 'village',
			name: L('The village', '마을'),
			look: 'village',
			// prettier-ignore
			rows: [
				'                  oo                                    ',
				'                                                        ',
				'       B         ====  ooo   oo                         ',
				'       B                    o  o                        ',
				'       B              =====         H     ooo           ',
				' FF  P B P G  H                  #######  T    H   S FF ',
				'#############################  #########################',
				'#############################~~#########################',
				'#############################~~#########################',
				'#############################~~#########################',
			]
		},
		{
			id: 'terraces',
			name: L('The rice terraces', '다랑논'),
			look: 'terraces',
			// prettier-ignore
			rows: [
				'                ooo                                             ',
				'             o                     ooo                          ',
				'                   T         oo             o                   ',
				'         oo    #######      o  o   ===     o o                  ',
				'        g      #######  H                       oo              ',
				'      ######   #############       g    c             oo        ',
				' oo T ######   #############    ###########   ######            ',
				'   #########   #############    ###########   ############ T c  ',
				'############   #############    ###########   ##################',
				'############~~~#############~~~~###########~~~##################',
				'############~~~#############~~~~###########~~~##################',
				'############~~~#############~~~~###########~~~##################',
			]
		},
		{
			id: 'river',
			name: L('The river', '강나루'),
			look: 'river',
			// prettier-ignore
			rows: [
				'                          h                                             ',
				'                                                                        ',
				'                       o     o                                          ',
				'                        o   o                                           ',
				'                         ooo                                            ',
				'              ooo                        oooo            oooo           ',
				'      T  g  T     T              T c             ooo                    ',
				'######################          ######            T              T  c T ',
				'######################          ######    r     ######    r     ########',
				'######################~~~~~~~~~~######~~~~~~~~~~######~~~~~~~~~~########',
				'######################~~~~~~~~~~######~~~~~~~~~~######~~~~~~~~~~########',
				'######################~~~~~~~~~~######~~~~~~~~~~######~~~~~~~~~~########',
			]
		},
		{
			id: 'pass',
			name: L('The pass', '고개'),
			look: 'pass',
			// prettier-ignore
			rows: [
				'         v                                                   v   v   v                  ',
				'                                                                                        ',
				'                                                                                        ',
				'                                           h                                            ',
				'                                                                                        ',
				'                                        o     o                                         ',
				'                                         o   o                                          ',
				'                                          ooo                                           ',
				'       ooooo         g         oooo                            ooooo                    ',
				'   T         T     ########         c             T c   g               c   l           ',
				'################   ########   #########          ##########################             ',
				'################   ########   #########          ##########################             ',
				'################   ########   #########          ##########################             ',
				'################   ########   #########          ##########################             ',
				'################   ########   #########          ##########################             ',
				'################   ########   #########          ##########################             ',
				'################   ########   #########          ########################## L    G  T   ',
				'################   ########   #########          #######################################',
				'################   ########   #########          #######################################',
				'################~~~########~~~#########~~~~~~~~~~#######################################',
				'################~~~########~~~#########~~~~~~~~~~#######################################',
				'################~~~########~~~#########~~~~~~~~~~#######################################',
			]
		},
		{
			id: 'shore',
			name: L('The western shore', '서쪽 바닷가'),
			look: 'shore',
			// prettier-ignore
			rows: [
				'                                                         T  ',
				'                                                  oo  ######',
				'                                                      ######',
				'                                             oo  ==== ######',
				'                                                      ######',
				'        B                               oo  ====      ######',
				'        B                                             ######',
				'        B              oooo            ====           ######',
				' F P  E B P G    T   g        g  T  c                 ######',
				'############################################################',
				'############################################################',
				'############################################################',
				'############################################################',
			]
		}
	]
};

export default samhan;
