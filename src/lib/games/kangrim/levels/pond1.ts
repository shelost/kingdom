import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Infinite Pond (Henggi-mot): a pond without a bottom on the road of the dead, in the Jeju songs.
 * The pond that opens the edge of the world, between the living lands and the Twelve Passes. He does not fight and does not climb here: he walks to the edge, jumps in, and comes up on the
 * far side. A crossing between the parts of the road, not a level. Drawn on black.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const pond1: LevelFile = {
	id: 'pond1',
	stop: 'pond1',
	name: L('Infinite Pond', '헹기못'),
	backdrop: 'pond1',
	heading: -1,
	mode: 'dive',
	guardians: [

	],
	ending: {
		title: L('Up on the far bank', '건너편 둑으로 올라서다'),
		text: L('He comes up out of the black water with the cord still in his hand.', '검은 물에서 올라온 그의 손에 붉은 줄이 그대로 쥐여 있다.')
	},
	sections: [
		{
			id: 'pond',
			name: L('The pond', '못'),
			look: 'pond',
			// prettier-ignore
			rows: [
				'                                                                            ',
				'                                                                            ',
				'                                                                            ',
				'                                                                            ',
				'                                                                            ',
				'                                                                            ',
				'                                                                            ',
				'                                                                            ',
				'                                                                            ',
				'   P    E                                                           S    P  ',
				'################                                            ################',
				'################~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~################',
				'################~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~################',
				'################~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~################',
			]
		}
	]
};

export default pond1;
