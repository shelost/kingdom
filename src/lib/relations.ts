/**
 * Character relationships — edges that carry their own profiles — and the
 * layout for the floating relationship chart.
 */

import type { BondKind, Person, TieKind } from '$lib/people';
import BONDS from '$world/wiki/entries/bonds';
import CHART from '$world/wiki/chart';
import CHART_ERAS from '$world/wiki/config/chartEras';
import NEVER_MET from '$world/wiki/config/historicalTag';

export const BOND_LABEL: Record<BondKind, string> = {
	love: 'Love',
	affair: 'Affair',
	rival: 'Rival',
	kin: 'Kin',
	sworn: 'Sworn',
	mentor: 'Mentor',
	ally: 'Ally'
};

/** Card-tag label and fill for each tie (the icon itself lives in `CardTag`). */
export const TIE_META: Record<TieKind, { label: string; ko: string; color: string }> = {
	romance: { label: 'Romance', ko: '연인', color: '#d6336c' },
	liege: { label: 'Lord & Servant', ko: '주군과 신하', color: '#b8901f' },
	parent: { label: 'Parent & Child', ko: '부모와 자식', color: '#3f8f6b' },
	mother: { label: 'Mother & Son', ko: '어머니와 아들', color: '#2f6b4f' },
	step: { label: 'Stepmother', ko: '계모', color: '#8a6a3a' },
	sibling: { label: 'Siblings', ko: '형제자매', color: '#4f86c6' },
	spouse: { label: 'Married', ko: '부부', color: '#b0507a' },
	family: { label: 'Family', ko: '가족', color: '#6f8550' },
	friend: { label: 'Friends', ko: '벗', color: '#2b9a9a' },
	rival: { label: 'Rivals', ko: '라이벌', color: '#d9711c' },
	enemy: { label: 'Enemies', ko: '원수', color: '#8b1e1e' },
	mentor: { label: 'Mentor', ko: '스승과 제자', color: '#6b5bb5' },
	ally: { label: 'Allies', ko: '동지', color: '#5a7d9a' }
};

/** The corner tag for a group whose members never met. */
export const HISTORICAL_TAG: { label: string; ko: string; color: string } = NEVER_MET ?? {
	label: 'Historical group — they never met',
	ko: '역사가 묶은 무리 — 서로 만난 적 없음',
	color: '#8a7650'
};

const TIE_BY_BOND: Record<BondKind, TieKind> = {
	love: 'romance',
	affair: 'romance',
	rival: 'rival',
	kin: 'family',
	sworn: 'friend',
	mentor: 'mentor',
	ally: 'ally'
};

/** Every stage a relationship passes through, in order; each stage is the ties that hold at once. */
export function tieStages(p: Person): TieKind[][] {
	if (p.ties?.length) return p.ties.map((s) => (Array.isArray(s) ? s : [s]));
	return [[p.tie ?? TIE_BY_BOND[p.bond ?? 'kin']]];
}

/** Where a relationship ends up: the last tie of its last stage. */
export function tieOf(p: Person): TieKind {
	return tieStages(p).at(-1)!.at(-1)!;
}

/** One stage as a label: "Lord & Servant + Romance" when several ties hold at once. */
export function tieStageLabel(stage: TieKind[]): { label: string; ko: string } {
	return {
		label: stage.map((t) => TIE_META[t].label).join(' + '),
		ko: stage.map((t) => TIE_META[t].ko).join(' + ')
	};
}

/** A relationship's stages as one label, e.g. "Lord & Servant → Enemies". */
export function tieTrail(p: Person): { label: string; ko: string } {
	const stages = tieStages(p).map(tieStageLabel);
	return { label: stages.map((s) => s.label).join(' → '), ko: stages.map((s) => s.ko).join(' → ') };
}

/** Chart era bands — present chronicle vs historical flashbacks vs mythology. */
export type ChartEra = 'present' | 'past' | 'myth';

export type ChartNode = {
	id: string;
	x: number;
	y: number;
	rank: 1 | 2 | 3;
	era: ChartEra;
	gender: 'm' | 'f';
};

export const ERA_META: Record<ChartEra, { label: string; hint: string }> = CHART_ERAS ?? {
	present: { label: 'Present', hint: '' },
	past: { label: 'Past', hint: '' },
	myth: { label: 'Myth', hint: '' }
};

/**
 * People on the relationship chart.
 * `rank` 3 = leads (largest), 2 = major, 1 = supporting (smallest).
 * Bands: Present (top) → Past → Myth (bottom). Clusters by kingdom within each band.
 */
export const CHART_NODES: ChartNode[] = CHART ?? [];

/** Pixel diameter for each importance rank — minimal dots. */
export const RANK_SIZE: Record<1 | 2 | 3, number> = {
	1: 10,
	2: 14,
	3: 20
};

/** The bonds: pages with `entity: 'relationship'`, so an edge opens in the same side panel as a person. */
export const RELATIONSHIPS: Person[] = BONDS ?? [];

export function relationOf(a: string, b: string): Person | undefined {
	return RELATIONSHIPS.find(
		(r) => r.between && ((r.between[0] === a && r.between[1] === b) || (r.between[0] === b && r.between[1] === a))
	);
}
