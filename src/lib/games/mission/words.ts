import type { Band, Text, Work } from './town';

/**
 * Every word the game puts on screen, in English and Korean. Haewonmek speaks in fragments and stern
 * 반말 (“Any last words?” / “유언은?” are his, from `people.ts`); Kangrim is dry and brotherly with him.
 * The dying answer quietly: nobody screams and nobody runs.
 */

const T = (en: string, ko: string): Text => ({ en, ko });

export const W = {
	title: T('The market at dusk', '해 질 녘 장터'),
	light: T('Light', '빛'),
	ask: T('Any last words?', '유언은?'),
	open: T('The red book is open.', '붉은 명부가 열렸다.'),
	kangrimStart: T('Five names before the light goes. I’ll keep the gate.', '해 지기 전에 다섯 이름이다. 문은 내가 지키지.'),
	kangrimWin: T('Five. Clean work, brother.', '다섯이군. 깔끔하다, 아우.'),
	kangrimLose: T('The light’s gone. The rest walk another night.', '빛이 졌다. 나머지는 다른 밤에 걷겠지.'),
	stranger: T('…did someone say something?', '…누가 불렀나?'),
	burn: T('Not on the warrant. It burns: −10 s', '명부에 없는 이. 적패지가 탄다: −10초'),
	find: T('Find the names on the warrant', '적패지의 이름을 찾으세요'),
	hold: T('Hold to read the warrant', '길게 눌러 적패지 읽기'),
	holdThumb: T('Hold Call to read the warrant', '부르기를 길게 눌러 적패지 읽기'),
	lead: T('Lead them to the west gate', '서문으로 데려가세요'),
	gone: T('gone west', '떠남'),
	follows: T('follows', '따라옴'),
	places: T('Places', '장소'),
	placesTitle: T('Step through the dusk to…', '어스름을 건너 어디로'),
	begin: T('The warrant is open', '적패지가 열렸다'),
	wonTitle: T('Five on the road west', '다섯, 서쪽 길로'),
	lostTitle: T('The light is gone', '빛이 졌다')
};

export function timeText(s: number): string {
	const n = Math.max(0, Math.ceil(s));
	return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

/** The last words of the dying, by trade and by look. */
const LAST: Record<Work, Partial<Record<Band, Text>>> = {
	potter: {
		old: T('The big jar on the left has a crack. Tell my son not to sell it.', '왼쪽 큰 독에 금이 갔소. 아들한테 팔지 말라 하시오.'),
		grown: T('The kiln is still warm. Someone should bank the fire.', '가마가 아직 따뜻하오. 누가 불을 묻어 줘야 할 텐데.')
	},
	fisher: {
		old: T('Sixty years on that water. I hoped to go on it.', '그 물에서 예순 해요. 물 위에서 가고 싶었는데.'),
		grown: T('The nets are mended. That is something.', '그물은 다 기웠소. 그거면 됐지.')
	},
	smith: {
		old: T('Leave the hammer on the anvil. My boy will know.', '망치는 모루 위에 두시오. 아들놈이 알 거요.'),
		grown: T('I never did finish that blade.', '그 칼은 끝내 못 벼렸구먼.')
	},
	weaver: {
		old: T('Fold the blue cloth for my granddaughter’s wedding.', '푸른 베는 손녀 혼례에 쓰게 개어 두시오.'),
		grown: T('Half a bolt left on the loom. Other hands now.', '베틀에 반 필이 남았소. 이제 남의 손이겠지.')
	},
	farmer: {
		old: T('The barley is in. I waited for that.', '보리는 다 거뒀소. 그것만 기다렸지.'),
		grown: T('Tell my wife the seed rice is under the floor.', '볍씨는 마루 밑에 있다고 안사람한테 전해 주시오.')
	},
	monk: {
		old: T('All things pass. So do I.', '모든 것은 지나가오. 나도.'),
		grown: T('I meant to finish the sutra I was copying.', '베끼던 경을 마저 쓰려 했는데.')
	}
};

export function lastWords(w: Work, b: Band): Text {
	return LAST[w][b] ?? LAST[w].grown!;
}
