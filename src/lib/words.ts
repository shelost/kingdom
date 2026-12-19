/**
 * Native words the chronicle keeps coming back to (Heewon, 2026-12-19): the seven parts of a
 * person, and four words for where a person stands (root, world, heart, people).
 *
 * Each is a wiki Idea. `nature` runs RECORD (what the word is, in the dictionaries), READING
 * (a popular etymology, flagged as one) and INVENTION (what the chronicle does with it). The
 * etymologies come from Wiktionary and memory and were not checked at the source; the notes
 * in `docs/brain/world/seven-parts-of-a-person.md` and `docs/brain/story/keywords.md` carry the
 * rules for using them.
 *
 * Aliases are Latin spellings and full phrases only. A bare Hangul syllable such as 얼 or 몸
 * would link inside every sentence that holds it.
 */

import type { Person } from '$lib/people';

const word = (p: Omit<Person, 'entity' | 'conceptKind' | 'ideaBook' | 'kingdom'>): Person => ({
	entity: 'concept',
	conceptKind: 'idea',
	ideaBook: 'kfa',
	kingdom: 'other',
	color: '#7a5c2e',
	...p
});

export const WORDS: Person[] = [
	word({
		id: 'seven-parts',
		name: 'The Seven of a Person',
		korean: '사람의 일곱',
		weight: 58,
		title: 'What a person is made of',
		tagline: 'Seed, soul, breath, body, flow, dream, friend. Seven native words, and only one of them cannot be split.',
		quote: 'You only have one soul. You cannot split your soul in two, no matter how hard you try.',
		nature:
			'INVENTION (Heewon, 2026-12-19): the list is the chronicle’s own. No source of the seventh century, and no Korean tradition we know of, counts a person in exactly these seven. What is real is each word: all seven are old native Korean, and not one is a Chinese loan. ' +
			'씨 Ssi, seed: 씨앗 is the seed itself; 씨 is also the clan (김씨, 씨족), so a person’s seed is also their line. ' +
			'얼 Ǒl, soul: the self that makes you you. 얼빠지다 is to be dazed, as if the soul had gone out. RECORD (Wiktionary, from the Seokbo Sangjeol of 1447; not checked at the source): in Middle Korean 얼굴 meant “form, shape” and not yet “face”. READING, a folk etymology and not scholarship: 얼굴 as “the cave of the soul” (얼 + 굴). The chronicle likes it and says so. ' +
			'숨 Sūm, breath: 숨결 is the flow of breath, and 목숨 (life) is commonly given as 목, throat, plus 숨, breath. ' +
			'몸 Mōm, body: 몸소 is “in one’s own person”. ' +
			'결 Gyul, flow: grain, ripple, texture. 물결 (water), 숨결 (breath), 살결 (skin), 나뭇결 (wood), 바람결 (wind). It is also a person’s temper: 결이 곱다 is “of a fine grain”. ' +
			'꿈 Kūm, dream: also an aspiration. You do not have a dream in Korean, you dream it: 꿈을 꾸다. ' +
			'벗 Bǔt, friend: the older, warmer word, where 친구 (親舊) is Chinese. It sounds like the verb 벗다, to take off, which is a coincidence of sound, not a shared root, as far as we know. ' +
			'IN THE STORY (Heewon, 2026-12-20): the Hwarang yard is built to cultivate the soul (classics, character), breath (meditation), body (stones, ssireum), flow (slow martial forms), dream (the Long Wall of the great Hwarang) and friend (the whole programme). The seed is fixed: it cannot be trained, only carried, and Silla laughed at Yushin, Seohyun and Chunchu for theirs. A boy who leaves one ring untended comes out a flawed man. CHINESE: the seven have no hanja of their own; the Sinic words are 種/氏, 魂/靈, 息, 身/體, 理/流, 夢, 友/朋 (from memory). ' +
			'The chronicle’s other word for soul is 넋 (the Samsin myth hands out 넋). PROPOSED: 넋 is the soul as the gods deal it and the reaper carries it; 얼 is the self that cannot be shared out. Not settled.',
		arc: 'At Great Gaya (562) an old lord answers Muryuk’s “both” with one line: you have one soul and cannot split it. At Chunchu’s bed (661) Munhee counts the seven on the quilt and says where each goes: the seed stays in the boy at the door, the soul has gone with the escort, the breath goes out of the open door, the body to the ground, the flow to the well, the dream to Bupmin, and the friend is still in the yard.',
		events: [
			{ year: 562, label: 'Great Gaya: “You only have one soul.”' },
			{ year: 661, label: 'Munhee counts the seven at Chunchu’s bed.' }
		],
		aliases: ['The Seven of a Person', 'Seven of a Person', 'seven parts of a person', 'the seven parts', '사람의 일곱']
	}),
	word({
		id: 'word-ppuri',
		name: 'Ppuri',
		korean: '뿌리',
		weight: 52,
		title: 'Root, origin',
		tagline: 'The root is what you come from. A person without one is called rootless, and it is a terrible thing to be called.',
		quote: 'The wind carries the seed. People keep the root.',
		nature:
			'RECORD: 뿌리 is plain native Korean for a root, and for where a thing began. 뿌리를 내리다 is to put down roots; 뿌리 뽑다 is to pull up by the roots, to stamp out. Middle Korean had it as 불휘, in the famous line of the Yongbi Eocheon Ga (1445, Joseon, from memory): a tree with deep roots does not sway in the wind. ' +
			'INVENTION, and Heewon’s own view: a person who cannot name their forefathers is rootless (뿌리 없는 사람). It is one of the worst things anyone can be called, and the story never sneers at it. ' +
			'The Sinic pair is 근본 (根本). The story prefers the native word in a mouth that means it.',
		arc: 'Gyebek has no house and is made someone by a king’s word. The ghost children are struck from the rolls and want their surnames back. Hyukgose tells Munmu, “Roots first. Then lean wherever you like.” See the brain note 뿌리.',
		events: [{ label: 'Hyukgose to Munmu: “Roots first.”' }],
		aliases: ['Ppuri', 'ppuri']
	}),
	word({
		id: 'word-nuri',
		name: 'Nuri',
		korean: '누리',
		weight: 48,
		title: 'World, the whole of the living',
		tagline: 'The old native word for the world. Not a place on a map; everywhere there is someone to live in it.',
		quote: 'The sky may sit above. The world is built from below.',
		nature:
			'RECORD: 누리 is an old native word for “world”, kept in 온누리 (the whole world) and, from 2021, in the name of the Korean launch rocket 누리호. The usual word now is 세상 (世上), Sinic. ' +
			'INVENTION: the chronicle uses 누리 where it means the whole stage the living stand on, the Land of the Living above all (see Four Realms), and keeps 세상 for the busy human one. Sky and world are a pair: 하늘 above, 누리 below.',
		arc: 'Spoken by gods and old people who look at the whole of it at once, and by Hannim’s absence: the world is large, and no one in it has yet been given its King.',
		events: [{ label: 'The word of the whole living stage, kept for the gods’ mouths.' }],
		aliases: ['Nuri', 'nuri']
	}),
	word({
		id: 'word-maeum',
		name: 'Maeum',
		korean: '마음',
		weight: 52,
		title: 'Heart and mind in one word',
		tagline: 'English splits heart from mind. Korean never did.',
		quote: 'The heart rents a room in the body.',
		nature:
			'RECORD: 마음 is native Korean and covers what English divides into heart, mind, feeling, intent and care. 마음먹다 is to make up one’s mind, 마음 쓰다 to take care of, 마음이 아프다 to be hurt. Middle Korean ᄆᆞᅀᆞᆷ. The Sinic pair is 心 (심) and 정신 (精神). ' +
			'INVENTION: in English lines the story renders it as heart or as mind by what the line needs, and the wiki says so. It is the word of the person you cannot see: what a man means, as against what he does.',
		arc: 'The word a mother uses of her son and a soldier of his word. Gyebek’s “word” and Yushin’s “loyalty is soil” are both 마음 in the mouth of the Samhan.',
		events: [{ label: 'The word for the inside of a person, before and after the war.' }],
		aliases: ['Maeum', 'maeum']
	}),
	word({
		id: 'word-gyeore',
		name: 'Gyeore',
		korean: '겨레',
		weight: 52,
		title: 'Kin, a people, one’s own',
		tagline: 'The native word for a people. The Sinic one is 民族, and it is newer than it sounds.',
		quote: 'Blood is the weft, land is the warp, and a people is the cloth.',
		nature:
			'RECORD (Wiktionary, not checked at the source): 겨레 is first found in 1481, in the Samgang Haengsildo, as 결에, from the verb 겯다 (to weave, to plait) and an ending. Its older sense was kin; “a people, a nation” came in the twentieth century. 민족 (民族) is first found in Korean print in 1897, and is often said to be a Japanese coinage, which I did not confirm. ' +
			'INVENTION: the chronicle lets the Samhan say 겨레 and lets the court say 민족 only where a court would. It is the word for the one blood without the word “nation”, and it fits the CANON that the Samhan are one people because they are one blood.',
		arc: 'Munmu counts the graves of Baekje and the north as his ancestors’ and calls them his own. The Wanggeom song’s “friends and brothers made foes” is a song about 겨레.',
		events: [{ year: 673, label: 'Munmu: the enemy’s dead are his dead.' }],
		aliases: ['Gyeore', 'gyeore', 'Gyure', 'gyure']
	})
];
