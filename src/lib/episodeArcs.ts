/**
 * How an episode moves a character's arc, from both sides: ask an episode who it changes,
 * or ask a character which episodes changed them. Keyed by the `story.json` entry title,
 * the same key `LifeArcStep.episode` uses. `before` and `after` are LifeArc step titles
 * where the character has a life arc, otherwise a plain role. Cover an episode only when
 * it really changes someone; a quiet appearance gets no entry.
 */

export type ArcEffect = {
	/** Wiki id. */
	person: string;
	/** Where they stand when the episode opens. */
	before: string;
	/** Where they stand when it closes. */
	after: string;
	/** One or two sentences: what happens to them here and why it moves them. */
	effect: string;
	effectKo: string;
};

const e = (x: ArcEffect): ArcEffect => x;

export const EPISODE_ARC_EFFECTS: Record<string, ArcEffect[]> = {
	Gi: [
		e({
			person: 'bidam',
			before: 'Rival at the table',
			after: 'Man with his hand down alone',
			effect: 'He takes the Council’s first chair and refuses the queen’s cousin alone. This is the stand that costs him his life.',
			effectKo: '화백의 첫 자리에 앉아 여왕의 사촌에게 홀로 손을 내리지 않는다. 이 한 번의 버팀이 그의 목숨 값이 된다.'
		}),
		e({
			person: 'sunduk',
			before: 'Queen under a question mark',
			after: 'Queen falling',
			effect: 'She collapses in the chamber. The reign she held together by outlasting the question begins its last act.',
			effectKo: '궁 안에서 쓰러진다. 그 물음을 견뎌 내며 지켜 온 치세가 마지막 막에 들어선다.'
		})
	],
	Seung: [
		e({
			person: 'yushin',
			before: 'Fetching Marshal',
			after: 'Man asked the one question',
			effect: 'Five nights of tea. On the fifth, Bidam asks the question Yushin has avoided since Surabol: whether he is Silla or merely useful to it.',
			effectKo: '닷새 밤의 차. 다섯째 밤, 비담이 서라벌 이래 유신이 피해 온 물음을 던진다. 신라 사람이냐, 신라에 쓸모 있는 사람일 뿐이냐.'
		}),
		e({
			person: 'bidam',
			before: 'Man with his hand down alone',
			after: 'Friend asking for an answer',
			effect: 'He gives Yushin one last honest chance to say what he is. The answer he gets is silence, and it hardens him.',
			effectKo: '유신에게 자신이 누구인지 말할 마지막 기회를 정직하게 준다. 돌아온 것은 침묵이고, 그것이 그를 굳힌다.'
		})
	],
	Jeon: [
		e({
			person: 'bidam',
			before: 'Friend asking for an answer',
			after: 'Rebel',
			effect: 'The sixth night turns to insult and the cavern throws him out. With the water refusing him too, he has nothing left to lose and everything to prove.',
			effectKo: '여섯째 밤의 차가 모욕으로 변하고 동굴이 그를 내쫓는다. 물마저 그를 거부하자 잃을 것은 없고 증명할 것만 남는다.'
		}),
		e({
			person: 'yumjong',
			before: 'Advisor between two camps',
			after: 'Man who chooses a side',
			effect: 'Questioned in a cellar and sent back, he decides on the eighth night to disobey Bidam and warn Yushin. He dies for it.',
			effectKo: '지하실에서 심문받고 돌려보내진 뒤, 여드레째 밤 비담의 뜻을 어기고 유신에게 경고하기로 한다. 그 결심이 그를 죽인다.'
		}),
		e({
			person: 'seohyeon',
			before: 'Father at the gate',
			after: 'Ghost in the cavern',
			effect: 'Yushin leaves the gate for one night to sit by him. That night is the last time the father looks at the son he raised.',
			effectKo: '유신이 하룻밤 문을 떠나 그의 곁에 앉는다. 아들을 바라보는 아버지의 마지막 밤이다.'
		}),
		e({
			person: 'yushin',
			before: 'Man asked the one question',
			after: 'Emptied Marshal',
			effect: 'He loses his advisor on his own sword and his father in the same week, and the gate still has to hold. He begins the loss he will not finish counting until the war is over.',
			effectKo: '같은 주에 제 칼 아래서 조언자를, 병상에서 아버지를 잃고도 성문은 지켜야 한다. 전쟁이 끝나기 전에는 다 셀 수 없을 상실이 시작된다.'
		})
	],
	Gyul: [
		e({
			person: 'bidam',
			before: 'Rebel',
			after: 'Dead rival, former friend',
			effect: 'The gate opens from the inside and the score finally breaks. He dies on Yushin’s order, and the last thing he says is Yushin’s whole name.',
			effectKo: '문이 안에서 열리고 점수가 마침내 깨진다. 유신의 명령으로 죽고, 마지막 말은 유신의 온 이름이다.'
		}),
		e({
			person: 'sunduk',
			before: 'Queen falling',
			after: 'Dead queen',
			effect: 'She dies in Yushin’s arms as the siege breaks. The love between them is never said, only held.',
			effectKo: '포위가 풀릴 때 유신의 품에서 숨진다. 둘 사이의 사랑은 끝내 말해지지 않고 안겨 있을 뿐이다.'
		}),
		e({
			person: 'yushin',
			before: 'Emptied Marshal',
			after: 'Chosen Brother',
			effect: 'All four who made him are dead. In the cavern after, Narim refuses to tell him who he is for and sends him to the yard that is still standing. He leaves carrying no one’s name.',
			effectKo: '그를 만든 네 사람이 모두 죽었다. 그 뒤 동굴에서 나림은 그가 누구를 위한 사람인지 일러 주지 않고, 아직 서 있는 마당으로 그를 돌려보낸다. 그는 남의 이름 없이 나온다.'
		})
	],
	'Queen Jinduk': [
		e({
			person: 'jinduk',
			before: 'Cousin in the shadow',
			after: 'Queen',
			effect: 'She is crowned over the blood on the yard, wearing a crown made for someone else and padded at the temples. She is chosen, not inherited, and Yushin tells her so.',
			effectKo: '마당의 피 위에서 즉위한다. 다른 사람에게 맞춰 만든 왕관을 관자놀이에 솜을 대어 쓴다. 이어받은 것이 아니라 선택받은 것이고, 유신이 그렇게 말해 준다.'
		}),
		e({
			person: 'yushin',
			before: 'Chosen Brother',
			after: 'Man with a family he chose',
			effect: 'He kneels to Sungman with open eyes, takes his sister’s thanks without speeches, ties his nephew’s headband, and lets Chunchu call him brother. He stops being anyone’s man and starts being his own.',
			effectKo: '눈을 뜨고 승만 앞에 꿇는다. 누이의 말없는 인사를 받고, 조카의 머리띠를 묶어 주고, 춘추가 형님이라 부르는 것을 그대로 둔다. 남의 사람이기를 그치고 제 사람이 되기 시작한다.'
		}),
		e({
			person: 'munhee',
			before: 'Sister who waits at the gate',
			after: 'Keeper of the chosen family',
			effect: 'She counts her brother in before he reaches the gate and hands him a bowl instead of questions. The household she holds is the one he comes home to.',
			effectKo: '오라비가 문에 닿기 전에 먼저 그의 수를 헤아리고, 묻는 대신 그릇을 건넨다. 그녀가 지키는 집이 그가 돌아올 집이다.'
		}),
		e({
			person: 'munmu',
			before: 'Prince among the Hwarang',
			after: 'Nephew under his uncle’s hand',
			effect: 'Asks his uncle to tie the headband. Yushin takes on the training that makes him the next Kim to carry Silla.',
			effectKo: '외삼촌에게 머리띠를 묶어 달라고 청한다. 유신은 그를 신라를 짊어질 다음 김으로 키우는 일을 맡는다.'
		}),
		e({
			person: 'chunchu',
			before: 'Friend and brother in law',
			after: 'Brother, sent to sea',
			effect: 'Before he sails, he says the word “brother” in front of Yushin for the first time, and means friend and in-law at once. The bond is spoken before the voyage tests it.',
			effectKo: '출항 전, 처음으로 유신 앞에서 ‘형님’이라 말한다. 벗과 처남의 뜻이 한 번에 담긴다. 항해가 시험하기 전에 그 유대가 입 밖에 나온다.'
		})
	],
	Wa: [
		e({
			person: 'chunchu',
			before: 'Brother, sent to sea',
			after: 'Envoy refused',
			effect: 'The sea lands him in Wa. He is received and sent on, with no soldiers. He learns what Silla’s friends are worth, which is the cost of the next voyage.',
			effectKo: '바다가 그를 왜에 내려놓는다. 맞아들여지고 또 보내질 뿐, 군사는 얻지 못한다. 신라의 벗이 얼마나 되는지 알게 되고, 그것이 다음 항해의 값이다.'
		})
	]
};

/** Every effect an episode has on its cast. */
export const effectsInEpisode = (title: string): ArcEffect[] => EPISODE_ARC_EFFECTS[title] ?? [];

/** Every episode that moved a character, in the order written here (story order). */
export const effectsOnPerson = (person: string): { episode: string; effect: ArcEffect }[] =>
	Object.entries(EPISODE_ARC_EFFECTS).flatMap(([episode, list]) => list.filter((x) => x.person === person).map((effect) => ({ episode, effect })));
