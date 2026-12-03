import type { Text } from '../core/types';
import type { CourtId } from './gods';

/**
 * What the servants say in passing: only what a servant would see on the islet before the meeting.
 * Every line is ours, and a draft for the author. A god never speaks from this file: a god's words
 * come from `people.ts` (see `gods.ts`). Nobody here speaks of Hannim.
 */
export type Saying = { court?: CourtId; line: Text };

const S = (en: string, ko: string, court?: CourtId): Saying => ({ court, line: { en, ko } });

export const SAYINGS: Saying[] = [
	S('The Dragon King came up by the east water. His sleeves are still wet.', '동해용왕께서 동쪽 물로 오르셨어. 소매가 아직 젖어 계셔.'),
	S('Don’t stop on the bridge. The Living keep crossing it.', '다리 위에 서 있지 마. 이승 분들이 자꾸 건너오셔.'),
	S('Lanterns lit, cushions laid. Now we wait.', '등불 켜고 방석 깔았어. 이제 기다리면 돼.'),
	S('Bow before you speak. They notice.', '말씀 올리기 전에 먼저 절해. 다 알아보셔.'),
	S('The river god brought all three daughters this year.', '올해는 하백님이 따님 셋을 다 데려오셨네.'),
	S('Give the four generals room. The air crackles round them.', '네 장군님 곁은 비워 둬. 그 둘레는 공기가 탁탁 튀어.'),
	S('Sit a while. Nothing starts until every court is here.', '좀 앉아. 세 궁이 다 모이기 전엔 아무것도 시작 안 해.'),
	S('The reapers came without a sound again.', '차사님들은 또 소리도 없이 오셨네.', 'dead'),
	S('Keep your hems out of the dark water. It is cold all the way down.', '검은 물에 옷자락 담그지 마. 바닥까지 차가워.', 'dead'),
	S('The old couple from the river stand nearest their own water.', '강가의 노부부는 자기네 물 가까이 서 계셔.', 'dead'),
	S('We ran the whole way from the spring. The flowers are fine.', '샘에서부터 내내 뛰어왔어. 꽃은 괜찮아.', 'flower'),
	S('The pink water smells of the field. Can you smell it?', '분홍 물에서 꽃밭 냄새가 나. 너도 맡아져?', 'flower'),
	S('The Little Star stands where the bridge comes in. He always does.', '소별왕님은 다리 들어오는 자리에 서 계셔. 늘 그러셔.', 'living'),
	S('Samsin’s daughters are laughing again. Don’t ask at what.', '삼신님 따님들이 또 웃으셔. 뭣 때문인지는 묻지 마.', 'living')
];
