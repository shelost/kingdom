import { L } from '../../core/types';
import type { LevelFile } from '../level';
import { TUNING } from '../physics';

/**
 * Bukjeok: the grass sea north of the Chinese states, about 300 BC, where the Donghu and the first
 * Xiongnu ride. King Wuling of Zhao took up their trousers and their mounted archery in 307 BC: record.
 * Felt tents, burial mounds, old deer stones: record. Here he is on horseback, as the steppe is crossed,
 * at a gallop that carries him on by itself (he can rein in); there is no river on the whole of it: a dry
 * grass sea of gullies, mounds and the gobi. The riders, the shaman and the horse keeper are ours.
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
	mode: 'ride',
	tuning: { run: TUNING.run * 1.5, sprint: TUNING.sprint * 1.5, apexSpeed: TUNING.apexSpeed * 1.4 },
	guardians: [
		{
			id: 'herdsman',
			name: L('The Donghu Herdsman', '동호 목동'),
			role: L('keeps the herd gate', '가축 문을 지킨다'),
			asks: L('My sheep eat grass. I eat what travellers give.', '내 양은 풀을 먹고, 나는 길손이 주는 걸 먹지.'),
			thanks: L('Ride on. The grass goes to the end of the sky.', '달려가라. 풀은 하늘 끝까지 이어진다.'),
			dress: { kind: 'servant', robe: '#7a5a3a', trim: '#c8b090', legs: '#4a3a2a', height: 1.7, beard: true },
			gate: 'palisade'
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
				'                       oo                                                                                                                                                 ',
				'                     oo  oo                                                           oo                            ooo                                                   ',
				'                                     ooo                    B                       oo  oo     ooo                 o   o                       ooo                        ',
				'                              o                             B                                                                           o                                 ',
				'                o                                           B              oooo                                           oooo     o                                      ',
				'  c               ###      #####      g     T             P B P G F   c                         g     T       T               T      #####      g     T         H  P S  F ',
				'#####################      #########################################################      #########################     ##################################################',
				'#####################      #########################################################      #########################     ##################################################',
				'#####################      #########################################################      #########################     ##################################################',
				'#####################      #########################################################      #########################     ##################################################',
			]
		},
		{
			id: 'kurgan',
			name: L('The burial mounds', '무덤 언덕'),
			look: 'kurgan',
			// prettier-ignore
			rows: [
				'                                             v    v    v                                                                                    ',
				'                                                                                                                                            ',
				'                                                                                                                                            ',
				'                                  oo                                                     oo                                                 ',
				'                                oo  oo                                                 oo  oo                                o              ',
				'                                                                                                                                            ',
				'               ooo                       o                             B                        o      ooo              o #####   o         ',
				'                                                                       B                                                  #####             ',
				'        o                  o ###      #####  oooooooooooo    oooo      B          o ###      #####                 o ###############        ',
				'  c             g     T      ###      #####                      H   P B P G F      ###      #####      g     T      ###############   P  H ',
				'################################      #################################################      ###############################################',
				'################################      #################################################      ###############################################',
				'################################      #################################################      ###############################################',
				'################################      #################################################      ###############################################',
			]
		},
		{
			id: 'gobi',
			name: L('The gobi', '고비'),
			look: 'gobi',
			// prettier-ignore
			rows: [
				'                                                  v    v    v                                              v    v    v                    ',
				'                                                                                                                                          ',
				'                                                                                                                                          ',
				'                                                                                                                                          ',
				'                                                                                                                                          ',
				'                                           ooo                       oo                             ooo                       oo          ',
				'                B            ooo          o   o                    oo  oo     ooo                  o   o                    oo  oo        ',
				'                B                        o     o                                                  o     o                                 ',
				'                B                                 oooooooooooo                           oooo              oooooooooooo                   ',
				' F  E  P      P B P G F       g     T                                          g     T       T                                          H ',
				'#########################################       ###################      #########################       ###################      ########',
				'#########################################       ###################      #########################       ###################      ########',
				'#########################################       ###################      #########################       ###################      ########',
				'#########################################       ###################      #########################       ###################      ########',
			]
		}
	]
};

export default bukjeok;
