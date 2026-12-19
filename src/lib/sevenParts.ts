/**
 * The seven of a person, innermost ring first: 씨 seed, 얼 soul, 숨 breath, 몸 body, 결 flow,
 * 꿈 dream, 벗 friend. The words in the diagram's panels. INVENTION as a scheme (Heewon,
 * 2026-12-19); the words and their compounds are real Korean. The notes are in
 * `docs/brain/world/seven-parts-of-a-person.md`.
 */

export type SevenPart = {
	id: 'seed' | 'soul' | 'breath' | 'body' | 'flow' | 'dream' | 'friend';
	ko: string;
	/** Heewon's spelling, as in the brain note. */
	rom: string;
	en: string;
	/** A line that says what the ring is, in both tongues. */
	head: { en: string; ko: string };
	body: { en: string; ko: string };
	/** Real compounds and neighbours of the word. */
	words: { ko: string; en: string }[];
	/** Where the story says it. */
	story: { en: string; ko: string; where: string };
};

export const SEVEN_PARTS: SevenPart[] = [
	{
		id: 'seed',
		ko: '씨',
		rom: 'Ssi',
		en: 'Seed',
		head: { en: 'What you were handed, kept in the heart', ko: '받은 것, 가슴에 지킨다' },
		body: {
			en: 'Your mother’s line, your father’s, every hand that fed the fire in your house. The old men put it low in the body. The Marshal puts it where a thing is kept: in the heart. You do not spend it. You keep it, and one day you hand it on.',
			ko: '어머니 쪽, 아버지 쪽, 집에 불 때 준 손이란 손. 옛 어른들은 몸 아래쪽에 둔다 했다. 장군은 간직할 것이 있는 곳, 가슴에 둔다. 쓰는 것이 아니라 지키는 것이고, 언젠가 넘겨주는 것이다.'
		},
		words: [
			{ ko: '씨앗', en: 'the seed itself' },
			{ ko: '씨족', en: 'clan' },
			{ ko: '김씨', en: 'the Kim line: 씨 is also the clan’s name' }
		],
		story: {
			en: 'It is what you were handed. You do not spend it. You keep it.',
			ko: '받은 기다. 쓰는 게 아이다. 지키는 기다.',
			where: 'Yushin, on the river bank (641)'
		}
	},
	{
		id: 'soul',
		ko: '얼',
		rom: 'Ǒl',
		en: 'Soul',
		head: { en: 'The one that cannot be divided', ko: '둘로 쪼갤 수 없는 것' },
		body: {
			en: 'The one thing in you that is yours and nobody else’s. Every other ring can be lent, shared or taken. This one has no copy, and it will not split in two, however hard you try.',
			ko: '네 것이고 누구의 것도 아닌 단 하나. 다른 테는 다 빌려주고 나누고 빼앗길 수 있다. 이것은 사본이 없고, 아무리 애써도 둘로 쪼개지지 않는다.'
		},
		words: [
			{ ko: '얼굴', en: 'face; in Middle Korean “form”. A folk reading: the cave of the soul' },
			{ ko: '얼빠지다', en: 'to be dazed, as if the soul had gone out' }
		],
		story: {
			en: 'You only have one soul! You cannot split your soul in two, no matter how hard you try.',
			ko: '얼은 하나뿐이데이! 아무리 용을 써도 얼을 둘로는 몬 쪼갠다 아이가.',
			where: 'An old lord of Great Gaya, to Muryuk (562)'
		}
	},
	{
		id: 'breath',
		ko: '숨',
		rom: 'Sūm',
		en: 'Breath',
		head: { en: 'How the soul is paid out', ko: '얼이 풀려 나가는 길' },
		body: {
			en: 'The soul paid out a little at a time, all day. Stop it and the house has no fire. It is the one ring that touches the world at every moment, in and out, and the only one a hwarang is taught to watch.',
			ko: '얼이 하루 내내 조금씩 풀려 나가는 길. 끊기면 집에 불이 없다. 매 순간 바깥과 닿는 유일한 테, 화랑이 지켜보라고 배우는 유일한 테.'
		},
		words: [
			{ ko: '숨결', en: 'the flow of breath' },
			{ ko: '목숨', en: 'life: given as throat + breath' },
			{ ko: '숨 쉬다', en: 'to breathe' }
		],
		story: {
			en: 'Breath. Leave the door open. The wind will have it, not the room.',
			ko: '숨. 문은 열어 두거라. 방이 아이고 바람이 가져갈 끼다.',
			where: 'Munhee, at Chunchu’s bed (661)'
		}
	},
	{
		id: 'body',
		ko: '몸',
		rom: 'Mōm',
		en: 'Body',
		head: { en: 'Borrowed from the ground', ko: '땅에서 빌린 것' },
		body: {
			en: 'The one you oil and the girls look at. It is borrowed, and the ground will want it back. A body can wear two coats. That is all the body can do twice.',
			ko: '네가 기름 바르고 아이들이 쳐다보는 그것. 빌린 것이라 땅이 도로 달라 한다. 몸은 옷을 두 벌 걸칠 수 있다. 몸이 두 번 할 수 있는 건 그뿐이다.'
		},
		words: [
			{ ko: '몸소', en: 'in one’s own person' },
			{ ko: '몸살', en: 'the body’s ache, a fever' },
			{ ko: '몸짓', en: 'a gesture' }
		],
		story: {
			en: 'Body. To the ground. We only borrowed it.',
			ko: '몸. 흙으로. 잠깐 빌렸던 거야.',
			where: 'Munhee, at Chunchu’s bed (661)'
		}
	},
	{
		id: 'flow',
		ko: '결',
		rom: 'Gyul',
		en: 'Flow',
		head: { en: 'The grain of a person', ko: '사람의 바탕' },
		body: {
			en: 'The grain of you: the way you ride and the way you speak, the thing that makes your ride not his. Water has it, wood has it, skin and breath have it. A person lives along it. You see it best when it is spoiled.',
			ko: '네 바탕. 말 타는 모양, 말하는 모양, 네 말 타기가 남의 것과 다른 까닭. 물에도 나무에도 살갗에도 숨에도 있다. 사람은 제 결대로 산다. 망가졌을 때 가장 잘 보인다.'
		},
		words: [
			{ ko: '물결', en: 'water’s ripple' },
			{ ko: '나뭇결', en: 'wood grain' },
			{ ko: '살결', en: 'the grain of skin' },
			{ ko: '결이 곱다', en: 'of a fine grain, of a gentle nature' }
		],
		story: {
			en: 'Flow. Pour a bowl of water down the well. Water goes where it likes.',
			ko: '결. 우물에 물 한 그릇 부어 주라. 물은 가고 싶은 데로 간다.',
			where: 'Munhee, at Chunchu’s bed (661)'
		}
	},
	{
		id: 'dream',
		ko: '꿈',
		rom: 'Kūm',
		en: 'Dream',
		head: { en: 'Past the skin, and handed on', ko: '살갗 밖에서, 넘겨지는 것' },
		body: {
			en: 'Past the skin now. You got it from someone and you will hand it on. A dream outlives the one who dreamed it. In Korean you do not have a dream, you dream it: 꿈을 꾸다.',
			ko: '이제 살갗 밖이다. 누구에게 받아 또 누구에게 넘기는 것. 꿈은 꾼 사람보다 오래 산다. 우리말에서는 꿈을 가지는 게 아니라 꿈을 꾼다.'
		},
		words: [
			{ ko: '꿈을 꾸다', en: 'to dream a dream' },
			{ ko: '꿈', en: 'also an aim, a hope' }
		],
		story: {
			en: 'Dream. That he can’t take. Bupmin has it. He said it wrong, and a thing said wrong doesn’t die.',
			ko: '꿈. 그건 이이가 못 가져간다. 법민이가 쥐었다. 틀리게 말했제. 틀리게 말한 거는 안 죽는다.',
			where: 'Munhee, at Chunchu’s bed (661)'
		}
	},
	{
		id: 'friend',
		ko: '벗',
		rom: 'Bǔt',
		en: 'Friend',
		head: { en: 'The ring that is not you', ko: '네가 아닌 테' },
		body: {
			en: 'The ring that is not you at all. Nobody is born with it and nobody can give it to you. You have to go and get it. It is the outermost ring, and not the last place in the row.',
			ko: '네가 전혀 아닌 테. 타고나지도 않고 누가 주지도 않는다. 가서 구해 와야 한다. 맨 바깥 테이지, 줄 맨 뒤가 아니다.'
		},
		words: [
			{ ko: '벗', en: 'friend: the native word, warmer than 친구 (親舊)' },
			{ ko: '벗하다', en: 'to befriend, to keep company' },
			{ ko: '벗다', en: 'to take off: a sound-alike, not the same root' }
		],
		story: {
			en: 'Last ring. Not last place.',
			ko: '맨 바깥 테다. 맨 뒤가 아이고.',
			where: 'Yushin to Uisang, on the river bank (641)'
		}
	}
];
