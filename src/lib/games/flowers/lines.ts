import { L, type Text } from '../core/types';
import { FLOWER, type Need, type Seed } from './beds';

/**
 * Every word the field says, in both languages. Bari's lines are drafts for the author: quiet and
 * exact, plain 반말 that still sounds like a rite (her `voice` in `src/lib/people.ts`).
 */

export const nameOf = (s: Seed): Text => L(FLOWER[s].name, FLOWER[s].korean);

export const BARI = {
	open: L('Five flowers, for my mother and my father. Bone, flesh, blood, breath, soul. In that order.', '어머니 아버지께 드릴 꽃 다섯. 뼈, 살, 피, 숨, 혼. 그 차례로.'),
	took: {
		bone: L('Bone. That is the first.', '뼈. 첫째야.'),
		flesh: L('Flesh, on the bone.', '뼈 위에 살.'),
		blood: L('Blood, in the flesh.', '살 속에 피.'),
		breath: L('Breath, in the chest.', '가슴에 숨.'),
		soul: L('And the soul last, so they wake as themselves.', '혼은 맨 나중. 그래야 제 모습으로 깨어나.')
	} satisfies Record<Seed, Text>,
	empty: L('Nothing yet. I can wait.', '아직 없구나. 기다릴게.'),
	/** Every name of the five ends in 꽃, so the particle is always 이. */
	notYet: (next: Seed): Text => L(`Not that one yet. ${FLOWER[next].name} comes first.`, `그건 아직. ${FLOWER[next].korean}이 먼저야.`)
};

export const WORDS = {
	title: L('The Western Flower Field', '서천꽃밭'),
	waits: (s: Seed): Text => L(`Bari waits for ${FLOWER[s].name}`, `바리가 ${FLOWER[s].korean}을 기다린다`),
	seed: L('Seed', '씨앗'),
	jar: L('Jar', '물동이'),
	basket: L('Basket', '바구니'),
	bari: L('Bari', '바리'),
	bariRole: L('Guide of the dead', '저승길 안내'),
	places: L('Places', '장소'),
	whole: L('The whole field', '꽃밭 전체'),
	dryJar: L('The jar is empty. Fill it at the spring.', '물동이가 비었다. 샘에서 길어 오자.'),
	growing: L('Growing. Let it be.', '자라는 중. 가만 두자.'),
	full: L('The jar is full.', '물동이가 가득하다.'),
	dropped: (s: Seed): Text => L(`${FLOWER[s].name} went over. Its petals are down.`, `${FLOWER[s].korean}이 지고 말았다.`),
	ruin: L('Ruin-Human. It ends a house. Not today.', '수레멸망악심꽃. 한 집안을 끝내는 꽃이지. 오늘은 말고.'),
	chose: (s: Seed): Text => L(`Seed: ${FLOWER[s].name}`, `씨앗: ${FLOWER[s].korean}`),
	endTitle: L('The field’s day is done', '꽃밭의 하루가 저문다'),
	endText: L('Bari lays the five on in their order, bone to soul, and takes the western road home.', '바리는 뼈에서 혼까지 다섯 꽃을 차례로 올리고, 서쪽 길로 돌아간다.'),
	tally: (time: string, wasted: number, best: string | null): Text =>
		L(
			`Time ${time} · Wasted ${wasted}${best ? ` · Best ${best}` : ''}`,
			`걸린 시간 ${time} · 버린 꽃 ${wasted}송이${best ? ` · 최고 ${best}` : ''}`
		)
};

/** What Work does at a bed, said on the prompt. */
export function workWord(n: Need, s: Seed | null): Text {
	switch (n) {
		case 'till':
			return L('Till', '갈기');
		case 'sow':
			return L(`Sow ${FLOWER[s!].name}`, `${FLOWER[s!].korean} 심기`);
		case 'water':
			return L('Water', '물 주기');
		case 'weed':
			return L('Pull the weeds', '김매기');
		case 'wait':
			return L('Growing', '자라는 중');
		case 'gather':
			return L(`Gather ${FLOWER[s!].name}`, `${FLOWER[s!].korean} 거두기`);
	}
}

export const SPRING_WORD = L('Fill the jar', '물 긷기');
export const GATE_WORD = L('Give Bari the flowers', '바리에게 꽃 주기');
export const RUIN_WORD = L('The last row', '끝 이랑');
