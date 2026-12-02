/**
 * The plan inside the crescent, in metres from the survey origin (+x east, +z south). One list for
 * both views of the Moon Palace: the stage diorama and the walk. Move a court here and it moves in both.
 *
 * None of these plots is excavated: the named halls are known from the annals, their sites are not.
 */
export type PlanSlot = {
	id: string;
	x: number;
	z: number;
	w: number;
	d: number;
	en: string;
	ko: string;
	/** First year the named building is on record; before it the plot holds something humbler. */
	from?: number;
};

export const WOLSEONG_PLAN: PlanSlot[] = [
	{ id: 'jowon', x: 372, z: -16, w: 124, d: 112, en: 'Jowonjeon', ko: '조원전', from: 651 },
	{ id: 'naejeon', x: 262, z: -78, w: 84, d: 66, en: 'Inner palace', ko: '내전' },
	{ id: 'gangmu', x: 56, z: -104, w: 74, d: 84, en: 'Gangmujeon', ko: '강무전', from: 677 },
	{ id: 'sungnye', x: -300, z: 112, w: 66, d: 56, en: 'Sungnyejeon', ko: '숭례전', from: 698 },
	{ id: 'office1', x: -180, z: 36, w: 54, d: 36, en: 'Office', ko: '관아' },
	{ id: 'office2', x: -58, z: -94, w: 48, d: 34, en: 'Office', ko: '관아' },
	{ id: 'store', x: 458, z: -14, w: 30, d: 28, en: 'Cheonjongo', ko: '천존고', from: 680 },
	{ id: 'ongmun', x: -330, z: 176, w: 40, d: 28, en: 'Ongmunji', ko: '옥문지', from: 632 }
];

export const planSlot = (id: string): PlanSlot => WOLSEONG_PLAN.find((s) => s.id === id)!;
