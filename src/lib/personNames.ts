/**
 * Every name a person goes by, for the wiki's Names section (canon, Heewon, 2026-12-16).
 *
 * Each row has a kind (a personal name, a title, or an epithet), the language or faith it
 * comes from, and whether it is in the record, in legend, or ours. Hand-written rows live
 * here; everyone else gets rows built from `people.ts` (see `namesOf`).
 * The rules: docs/brain/world/names-and-their-layers.md.
 */
import GIVEN from '$lib/data/given-names.json';
import type { Person } from '$lib/people';

/** What a name is for. Names, titles and epithets are drawn as three groups. */
export type NameKind =
	| 'name'
	| 'birth'
	| 'childhood'
	| 'courtesy'
	| 'religious'
	| 'alias'
	| 'regnal'
	| 'posthumous'
	| 'temple'
	| 'title'
	| 'epithet';

export type NameGroup = 'name' | 'title' | 'epithet';

/** Label, group, Material Symbols icon and colour for each kind. */
export const KIND: Record<NameKind, { en: string; ko: string; group: NameGroup; icon: string; color: string }> = {
	name: { en: 'Name', ko: '이름', group: 'name', icon: 'person', color: '#c9b48a' },
	birth: { en: 'Birth name', ko: '본명', group: 'name', icon: 'person', color: '#e0b04f' },
	childhood: { en: 'Childhood name', ko: '아명', group: 'name', icon: 'child_care', color: '#e8926b' },
	courtesy: { en: 'Chosen name', ko: '자 · 스스로 지은 이름', group: 'name', icon: 'stylus_note', color: '#5fb3a1' },
	religious: { en: 'Religious name', ko: '법명', group: 'name', icon: 'self_improvement', color: '#e3a33b' },
	alias: { en: 'Other name', ko: '다른 이름', group: 'name', icon: 'translate', color: '#8aa3c7' },
	regnal: { en: 'Reign title', ko: '왕호', group: 'title', icon: 'crown', color: '#b48ce0' },
	posthumous: { en: 'Posthumous title', ko: '시호', group: 'title', icon: 'deceased', color: '#9a8fb8' },
	temple: { en: 'Temple name', ko: '묘호', group: 'title', icon: 'account_balance', color: '#c76f6f' },
	title: { en: 'Title', ko: '칭호', group: 'title', icon: 'military_tech', color: '#6f9fd0' },
	epithet: { en: 'Epithet', ko: '별명', group: 'epithet', icon: 'format_quote', color: '#d97aa6' }
};

export const GROUP_LABEL: Record<NameGroup, { en: string; ko: string }> = {
	name: { en: 'Names', ko: '이름' },
	title: { en: 'Titles', ko: '칭호' },
	epithet: { en: 'Epithets', ko: '별명' }
};

/** Where the name comes from: a language, or a faith. */
export type NameOrigin =
	| 'native'
	| 'hanja'
	| 'sound'
	| 'sinic'
	| 'buddhist'
	| 'confucian'
	| 'daoist'
	| 'japanese'
	| 'chinese'
	| 'turkic';

/** Faiths draw their crest; languages draw one Stele character. */
export const ORIGIN: Record<NameOrigin, { en: string; ko: string; crest?: string; glyph?: string }> = {
	native: { en: 'Korean', ko: '고유어', crest: '/crest_musok.svg' },
	hanja: { en: 'Hanja', ko: '한자' , glyph: '字' },
	sound: { en: 'Hanja for sound', ko: '음차', glyph: '音' },
	sinic: { en: 'Chinese-style', ko: '한식', glyph: '漢' },
	buddhist: { en: 'Buddhist', ko: '불교', crest: '/crest_buddhism.svg' },
	confucian: { en: 'Confucian', ko: '유교', crest: '/crest_confucianism.svg' },
	daoist: { en: 'Daoist', ko: '도교', crest: '/crest_daoism.svg' },
	japanese: { en: 'Japanese', ko: '왜', glyph: '和' },
	chinese: { en: 'Chinese', ko: '중국', glyph: '漢' },
	turkic: { en: 'Turkic', ko: '돌궐', glyph: '突' }
};

/** Record, legend, a scholar's reading, a late genealogy or folk list, or ours. */
export type NameTruth = 'record' | 'legend' | 'reading' | 'late' | 'invention';

/** Each truth is a seal by the name. Record is the solid one. */
export const TRUTH: Record<NameTruth, { en: string; ko: string; seal: string }> = {
	record: { en: 'In the record', ko: '기록', seal: '記' },
	legend: { en: 'Legend', ko: '전승', seal: '傳' },
	reading: { en: 'A scholar’s reading', ko: '해석', seal: '解' },
	late: { en: 'Late tradition', ko: '후대 전승', seal: '後' },
	invention: { en: 'Ours', ko: '창작', seal: '創' }
};

export interface PersonName {
	kind: NameKind;
	/** Overrides the kind's label: "Court name", "Geumgwan Gaya". */
	label?: string;
	labelKo?: string;
	/** Romanized: Korean names in the house spelling, foreign ones in their own reading. */
	name: string;
	/** Hangul. For a foreign name, the Korean reading of its hanja. */
	korean?: string;
	hanja?: string;
	/** A foreign name's native reading in its own script (kana), when it helps. */
	native?: string;
	meaning?: string;
	meaningKo?: string;
	origin?: NameOrigin;
	/** Who gave it, in one short sentence. */
	from?: string;
	fromKo?: string;
	truth?: NameTruth;
	/** The source, short: "Samguk Yusa". */
	source?: string;
	sourceKo?: string;
	/** What is record and what is ours, when the row mixes them. */
	note?: string;
	noteKo?: string;
	/** The name's own wiki entry: the name links there. */
	id?: string;
	/** Revealed late in the story: hidden until the reader asks. */
	spoiler?: boolean;
}

const SAGI = { source: 'Samguk Sagi', sourceKo: '삼국사기' };
const YUSA = { source: 'Samguk Yusa', sourceKo: '삼국유사' };
const SHOKI = { source: 'Nihon Shoki', sourceKo: '일본서기' };
const TANG = { source: 'Old and New Book of Tang', sourceKo: '구당서 · 신당서' };

/** Hand-written rows, by person id. */
export const PERSON_NAMES: Record<string, PersonName[]> = {
	dakmir: [
		{
			kind: 'name',
			name: 'Dakmir',
			korean: '닭미르',
			meaning: 'Chicken Dragon',
			meaningKo: '닭 + 미르(용)',
			origin: 'native',
			from: 'The dragon with a chicken’s head at Alyungjung well.',
			fromKo: '알영정에 나타난 닭 머리의 용.',
			truth: 'invention',
			note: 'The Samguk Yusa calls it only Gyeryong, a chicken dragon. The name Dakmir is ours.',
			noteKo: '『삼국유사』는 계룡이라고만 적는다. 닭미르라는 이름은 창작.'
		},
		{
			kind: 'alias',
			label: 'Sinic name',
			labelKo: '한자 이름',
			name: 'Gyeryong',
			korean: '계룡',
			hanja: '雞龍',
			meaning: 'Chicken Dragon',
			meaningKo: '닭 용',
			origin: 'sinic',
			from: 'What the Samguk Yusa writes for the dragon that bore Alyoung.',
			fromKo: '『삼국유사』가 알영을 낳은 용을 적은 말.',
			truth: 'record',
			...YUSA
		}
	],
	dragonking: [
		{
			kind: 'name',
			name: 'Mirhan',
			korean: '미르한',
			meaning: 'Great Dragon',
			meaningKo: '미르(용) + 한(큰)',
			origin: 'native',
			from: 'The Dragon King of the East Sea.',
			fromKo: '동해의 용왕.',
			truth: 'invention',
			note: 'Mir (미르) is the old word for a dragon and han (한) an old word for great. The name is ours.',
			noteKo: '미르는 용, 한은 크다는 뜻의 옛 우리말. 이름은 창작.'
		},
		{ kind: 'title', name: 'Dragon King of the East Sea', korean: '동해용왕', hanja: '東海龍王', truth: 'legend' }
	],
	suhoryong: [
		{
			kind: 'name',
			name: 'Sabimir',
			korean: '사비미르',
			meaning: 'Dragon of Sabi',
			meaningKo: '사비의 용',
			origin: 'native',
			from: 'What the river calls him.',
			fromKo: '강이 부르는 이름.',
			truth: 'invention',
			note: 'Mir (미르) is the old Korean word for a dragon: the Hunmong Jahoe (1527) glosses 龍 with it. The name is ours.',
			noteKo: '미르는 용을 뜻하는 옛 우리말이다. 『훈몽자회』(1527)가 龍을 “미르”로 새겼다. 이름은 창작.'
		}
	],
	yongsu: [
		{
			kind: 'birth',
			name: 'Kim Yongsu',
			korean: '김용수',
			hanja: '金龍樹',
			meaning: 'Dragon Tree: Nāgārjuna',
			meaningKo: '용수: 나가르주나',
			origin: 'buddhist',
			from: 'Jinji’s sutra name for his son. A palace maid brought it to the hut.',
			fromKo: '진지왕이 아들에게 준 불경 이름. 궁의 시녀가 오두막에 가져왔다.',
			truth: 'record',
			...YUSA,
			note: 'The Yusa gives Yongchun, “or Yongsu”. The maid is ours.',
			noteKo: '삼국유사는 용춘, “혹은 용수”라 적는다. 시녀는 창작.'
		},
		{
			kind: 'childhood',
			label: 'Street name',
			labelKo: '골목 이름',
			name: 'Kogasi',
			korean: '코가시',
			meaning: 'Nose-thorn',
			meaningKo: '코 가시',
			origin: 'native',
			from: 'What the lane called him, for his sharp nose.',
			fromKo: '뾰족한 코 때문에 골목에서 부르던 이름.',
			truth: 'reading',
			note: 'Scholars read 鼻荊 as native 코 + 가시. The lane is ours.',
			noteKo: '학자들은 鼻荊을 코 + 가시로 읽는다. 골목 이야기는 창작.'
		},
		{
			kind: 'alias',
			label: 'Court name',
			labelKo: '궁의 이름',
			name: 'Bihyung',
			korean: '비형',
			hanja: '鼻荊',
			meaning: 'Nose-thorn, in characters',
			meaningKo: '코 가시를 한자로',
			origin: 'hanja',
			from: 'Jinpyung wrote Kogasi in characters in 594, so the palace would never hear “Yongsu”.',
			fromKo: '594년 진평왕이 코가시를 한자로 적었다. 궁이 “용수”를 듣지 못하게.',
			truth: 'record',
			...YUSA,
			note: 'Bihyung-rang (鼻荊郞) is the Yusa’s name. Why Jinpyung chose it is ours.',
			noteKo: '비형랑(鼻荊郞)은 삼국유사의 이름. 진평왕이 고른 까닭은 창작.'
		},
		{
			kind: 'courtesy',
			label: 'Name he chose',
			labelKo: '스스로 지은 이름',
			name: 'Kim Yongchun',
			korean: '김용춘',
			hanja: '金龍春',
			meaning: 'Dragon Spring',
			meaningKo: '용의 봄',
			origin: 'confucian',
			from: 'Taken in 602 from the Spring and Autumn Annals, a book with no bone rank in it.',
			fromKo: '602년 『춘추』에서 따왔다. 골품이 없는 책.',
			truth: 'record',
			...SAGI,
			note: 'Both histories call Chunchu’s father Yongchun. The Annals are ours.',
			noteKo: '두 사서 모두 춘추의 아버지를 용춘이라 한다. 『춘추』 이야기는 창작.'
		},
		{
			kind: 'birth',
			label: 'The name his mother gave',
			labelKo: '어머니가 준 이름',
			name: 'Kkotgassi',
			korean: '꽃갓이',
			meaning: 'Flower child',
			meaningKo: '꽃 같은 아이',
			origin: 'native',
			from: 'Dohwa whispered it at his birth: rotten seed or not, bloom. The midwife heard Kogasi.',
			fromKo: '도화가 해산 날 귓가에 한 이름. 썩은 씨라도 피라고. 산파는 코가시로 들었다.',
			truth: 'invention',
			spoiler: true
		},
		{
			kind: 'epithet',
			name: 'The Ghost Child',
			korean: '귀자',
			hanja: '鬼子',
			meaning: 'The ghost’s son',
			meaningKo: '귀신의 아들',
			origin: 'hanja',
			from: 'Surabol’s name for the son of King Jinji’s ghost.',
			fromKo: '진지왕 혼령의 아들을 서라벌이 부른 말.',
			truth: 'legend',
			...YUSA
		},
		{
			kind: 'epithet',
			name: 'The Madman of Surabol',
			korean: '서라벌 미치광이',
			from: 'Forty years of playing mad, from 604.',
			fromKo: '604년부터 마흔 해 미친 척.',
			truth: 'invention'
		},
		{
			kind: 'epithet',
			name: 'Chunmyungbu',
			korean: '천명부',
			hanja: '千名夫 · 天明夫',
			meaning: 'A thousand names; Chunmyung’s husband',
			meaningKo: '이름 천 개; 천명의 지아비',
			origin: 'hanja',
			from: 'Chunmyung’s pun on the Ghost Bridge in 654.',
			fromKo: '654년 귀교에서 천명이 지은 말장난.',
			truth: 'invention'
		}
	],

	dohwa: [
		{
			kind: 'epithet',
			name: 'Dohwa',
			korean: '도화',
			hanja: '桃花',
			meaning: 'Peach blossom',
			meaningKo: '복숭아꽃',
			origin: 'hanja',
			from: 'Saryang ward’s name for her. Her own is lost.',
			fromKo: '사량부가 부른 이름. 본명은 전하지 않는다.',
			truth: 'record',
			...YUSA,
			note: 'The Yusa writes 桃花女, “peach-blossom girl”.',
			noteKo: '삼국유사는 도화녀(桃花女)라 적는다.'
		}
	],

	jinji: [
		{ kind: 'birth', name: 'Kim Saryun', korean: '김사륜', hanja: '金舍輪', meaning: 'The wheel of the wheel-turning king', meaningKo: '전륜왕의 바퀴', origin: 'buddhist', truth: 'record', ...SAGI, note: 'Also written 金輪. His brother was Dongnyun, Bronze Wheel.', noteKo: '금륜(金輪)이라고도 한다. 형은 동륜(銅輪).' },
		{ kind: 'posthumous', name: 'King Jinji', korean: '진지왕', hanja: '眞智王', meaning: 'True Wisdom', meaningKo: '참된 지혜', origin: 'sinic', truth: 'record', ...SAGI },
		{ kind: 'epithet', name: 'The Outcast King', korean: '폐왕', from: 'Deposed by the Council in 579.', fromKo: '579년 화백이 폐위했다.', truth: 'invention' }
	],

	jinpyung: [
		{ kind: 'birth', name: 'Kim Baekjung', korean: '김백정', hanja: '金白淨', meaning: 'Śuddhodana, the Buddha’s father', meaningKo: '석가의 아버지 정반왕', origin: 'buddhist', from: 'His queen was Maya; his brothers took the names of the Buddha’s uncles.', fromKo: '왕비는 마야, 아우들은 석가 숙부들의 이름.', truth: 'record', ...SAGI },
		{ kind: 'posthumous', name: 'King Jinpyung', korean: '진평왕', hanja: '眞平王', meaning: 'True Peace', meaningKo: '참된 평안', origin: 'sinic', truth: 'record', ...SAGI }
	],

	sunduk: [
		{ kind: 'birth', name: 'Kim Dukman', korean: '김덕만', hanja: '金德曼', meaning: 'Virtue', meaningKo: '덕', origin: 'buddhist', truth: 'record', ...SAGI },
		{ kind: 'posthumous', name: 'Queen Sunduk', korean: '선덕여왕', hanja: '善德女王', meaning: 'Good Virtue', meaningKo: '착한 덕', origin: 'buddhist', truth: 'record', ...SAGI, note: 'Some tie it to a sutra’s woman ruler named 善德.', noteKo: '여인 선덕이 왕이 된다는 불경과 잇는 해석이 있다.' },
		{ kind: 'title', name: 'Seongjo Hwanggo', korean: '성조황고', hanja: '聖祖皇姑', meaning: 'Holy-ancestor imperial lady', meaningKo: '성스러운 조상의 여황', origin: 'sinic', from: 'Given by the people of the country.', fromKo: '나라 사람들이 올린 칭호.', truth: 'record', ...SAGI },
		{ kind: 'epithet', name: 'The Blue Moon', korean: '푸른 달', truth: 'invention' }
	],

	jinduk: [
		{ kind: 'birth', name: 'Kim Sungman', korean: '김승만', hanja: '金勝曼', meaning: 'Śrīmālā, queen of a sutra', meaningKo: '『승만경』의 왕비', origin: 'buddhist', truth: 'record', ...SAGI },
		{ kind: 'posthumous', name: 'Queen Jinduk', korean: '진덕여왕', hanja: '眞德女王', meaning: 'True Virtue', meaningKo: '참된 덕', origin: 'sinic', truth: 'record', ...SAGI }
	],

	jinheung: [
		{ kind: 'birth', name: 'Sumek', korean: '심맥', hanja: '深麥 · 彡麥', origin: 'sound', truth: 'record', ...SAGI, note: 'Written 彡麥宗 or 深麥夫. -jong and -bu are one honorific suffix, not part of the name.', noteKo: '삼맥종(彡麥宗) 또는 심맥부(深麥夫). -종과 -부는 같은 존칭이지 이름이 아니다.' },
		{ kind: 'religious', name: 'Beopun', korean: '법운', hanja: '法雲', meaning: 'Dharma Cloud', meaningKo: '법의 구름', origin: 'buddhist', from: 'Taken when he shaved his head, late in life.', fromKo: '말년에 머리를 깎고 지었다.', truth: 'record', ...SAGI },
		{ kind: 'posthumous', name: 'King Jinheung', korean: '진흥왕', hanja: '眞興王', meaning: 'True Rising', meaningKo: '참되게 일어남', origin: 'sinic', truth: 'record', ...SAGI },
		{ kind: 'epithet', name: 'The Cloud King', korean: '구름왕', from: 'From Dharma Cloud.', fromKo: '법운에서.', truth: 'invention' }
	],

	sukhuljong: [
		{ kind: 'birth', name: 'Suul', korean: '수을', hanja: '首乙', origin: 'sound', truth: 'record', ...SAGI, note: 'Probably the same man as Sukheuljong (肅訖宗). That is a reading.', noteKo: '숙흘종(肅訖宗)과 같은 사람일 가능성이 높다. 해석이다.' },
		{ kind: 'title', name: 'Suulbu', korean: '수을부', hanja: '首乙夫', meaning: 'Suul, with the noble suffix', meaningKo: '수을에 귀족 존칭', origin: 'sound', truth: 'record', ...SAGI }
	],

	isabu: [
		{ kind: 'birth', name: 'Isa', korean: '이사', hanja: '異斯', meaning: 'Moss', meaningKo: '이끼', origin: 'sound', truth: 'record', ...SAGI },
		{ kind: 'alias', name: 'Taejong', korean: '태종', hanja: '苔宗', meaning: 'Moss, in characters', meaningKo: '이끼를 한자로', origin: 'hanja', truth: 'record', ...SAGI, note: 'Isabu spells the native word by sound, Taejong by meaning. -bu and -jong are the suffix.', noteKo: '이사부는 소리로, 태종은 뜻으로 적었다. -부와 -종은 존칭.' }
	],

	geochilbu: [
		{ kind: 'birth', name: 'Geochil', korean: '거칠', hanja: '居柒', meaning: 'Rough', meaningKo: '거친', origin: 'sound', truth: 'record', ...SAGI },
		{ kind: 'alias', name: 'Hwangjong', korean: '황종', hanja: '荒宗', meaning: 'Rough, in characters', meaningKo: '거칠을 한자로', origin: 'hanja', truth: 'record', ...SAGI }
	],

	noribu: [
		{ kind: 'birth', name: 'Kim Nori', korean: '김노리', origin: 'sound', truth: 'invention', note: 'Our reading of the man the record calls Nojong.', noteKo: '기록의 노종을 우리가 읽은 이름.' },
		{ kind: 'alias', name: 'Nojong', korean: '노종', hanja: '奴宗', origin: 'sound', truth: 'record', ...SAGI }
	],

	chunchu: [
		{ kind: 'birth', name: 'Kim Chunchu', korean: '김춘추', hanja: '金春秋', meaning: 'Spring and Autumn', meaningKo: '봄과 가을', origin: 'confucian', from: 'His father named him from the Annals: “I said I was saving it.”', fromKo: '아버지가 『춘추』에서 지었다. “아껴 둔다고 했잖아요.”', truth: 'record', ...SAGI, note: 'Taking it from the Annals is ours.', noteKo: '『춘추』에서 따왔다는 건 창작.' },
		{ kind: 'posthumous', name: 'King Muyeol', korean: '무열왕', hanja: '武烈王', meaning: 'Martial and Blazing', meaningKo: '굳세고 맹렬함', origin: 'sinic', truth: 'record', ...SAGI },
		{ kind: 'temple', name: 'Taejong', korean: '태종', hanja: '太宗', meaning: 'Great Ancestor', meaningKo: '큰 마루', origin: 'sinic', from: 'The same as Tang Taizong’s. Tang objected; Silla kept it.', fromKo: '당 태종과 같다. 당이 문제 삼았으나 신라가 지켰다.', truth: 'record', ...YUSA },
		{ kind: 'epithet', name: 'The Nine-Tailed Fox', korean: '구미호', truth: 'invention' },
		{ kind: 'epithet', name: 'The Magenta Devil', korean: '자의악마', truth: 'invention' }
	],

	chunmyung: [
		{ kind: 'birth', name: 'Chunmyung', korean: '천명', hanja: '天明', meaning: 'Heaven’s light; dawn', meaningKo: '하늘의 밝음, 새벽', origin: 'sinic', truth: 'record', ...SAGI },
		{ kind: 'title', name: 'Princess Chunmyung', korean: '천명공주', hanja: '天明公主', meaning: 'The king’s daughter', meaningKo: '임금의 딸', origin: 'sinic', truth: 'record', ...YUSA },
		{ kind: 'title', name: 'Lady Chunmyung', korean: '천명부인', hanja: '天明夫人', meaning: 'As a wife', meaningKo: '아내로서', origin: 'sinic', truth: 'record', ...SAGI }
	],

	munhee: [
		{ kind: 'birth', name: 'Munhee', korean: '문희', hanja: '文姬', meaning: 'Lettered lady', meaningKo: '글월 아씨', origin: 'sinic', truth: 'record', ...SAGI },
		{ kind: 'childhood', name: 'Aji', korean: '아지', hanja: '阿之', origin: 'sound', truth: 'record', ...YUSA },
		{ kind: 'posthumous', name: 'Queen Munmyung', korean: '문명왕후', hanja: '文明王后', meaning: 'Lettered and Bright', meaningKo: '글과 밝음', origin: 'sinic', truth: 'record', ...SAGI }
	],

	bohee: [
		{ kind: 'birth', name: 'Bohee', korean: '보희', hanja: '寶姬', meaning: 'Treasure lady', meaningKo: '보배 아씨', origin: 'sinic', truth: 'record', ...YUSA },
		{ kind: 'childhood', name: 'Ahae', korean: '아해', hanja: '阿海', meaning: 'Child (old word)', meaningKo: '아이 (옛말)', origin: 'sound', truth: 'record', ...YUSA }
	],

	yushin: [
		{ kind: 'birth', name: 'Kim Yushin', korean: '김유신', hanja: '金庾信', origin: 'sinic', from: 'His father dreamed on a 庚辰 night. 庚 looks like 庾, 辰 sounds like 信, and an old sage was named Yu Xin.', fromKo: '아버지가 경진(庚辰)일 밤에 꿈을 꾸었다. 庚은 庾와 닮고 辰은 信과 소리가 같으며, 옛 현인 유신이 있었다.', truth: 'record', ...SAGI },
		{ kind: 'title', name: 'Yushin-rang', korean: '유신랑', hanja: '庾信郞', meaning: 'Young lord, as a hwarang', meaningKo: '화랑 시절의 도련님', origin: 'sinic', truth: 'record', ...SAGI },
		{ kind: 'posthumous', name: 'Heungmu Daewang', korean: '흥무대왕', hanja: '興武大王', meaning: 'Great King who Raised Arms', meaningKo: '무를 일으킨 대왕', origin: 'sinic', from: 'Made a king about 150 years after his death.', fromKo: '죽고 150여 년 뒤 왕으로 추봉되었다.', truth: 'record', ...SAGI },
		{ kind: 'epithet', name: 'The Sword of Silla', korean: '신라의 도검', truth: 'invention' }
	],

	gesomun: [
		{ kind: 'birth', name: 'Yeon Gesomun', korean: '연개소문', hanja: '淵蓋蘇文', origin: 'sound', truth: 'record', ...SAGI, note: 'Some read 淵 as the Goguryeo word for water. A reading.', noteKo: '淵을 물을 뜻하는 고구려 말로 읽기도 한다. 해석이다.' },
		{ kind: 'alias', label: 'In Tang books', labelKo: '당의 기록', name: 'Quan Gaisuwen', korean: '천개소문', hanja: '泉蓋蘇文', origin: 'chinese', from: 'Tang wrote 泉 for 淵, the personal name of its founder.', fromKo: '淵이 당 고조의 이름이라 泉으로 썼다.', truth: 'record', ...TANG },
		{ kind: 'alias', label: 'In Japanese books', labelKo: '일본의 기록', name: 'Irikasumi', korean: '이리가수미', hanja: '伊梨柯須彌', native: 'いりかすみ', origin: 'japanese', from: 'Spelled out by sound. The closest we have to how it was said.', fromKo: '소리대로 적었다. 실제 발음에 가장 가까운 단서.', truth: 'record', ...SHOKI },
		{ kind: 'title', name: 'Daemangniji', korean: '대막리지', hanja: '大莫離支', meaning: 'Supreme commander', meaningKo: '최고 집정', origin: 'sound', truth: 'record', ...SAGI },
		{ kind: 'epithet', name: 'The Red Sun of Pyongyang', korean: '평양의 붉은 해', truth: 'invention' }
	],

	euija: [
		{ kind: 'birth', name: 'Buyeo Euija', korean: '부여의자', hanja: '扶餘義慈', meaning: 'Righteous and Merciful', meaningKo: '의롭고 자애로움', origin: 'confucian', truth: 'record', ...SAGI },
		{ kind: 'title', label: 'What Baekje called its king', labelKo: '백제가 임금을 부르던 말', name: 'Eraha · Geongilji', korean: '어라하 · 건길지', hanja: '於羅瑕 · 鞬吉支', origin: 'sound', from: 'The court said eraha; the people said geongilji.', fromKo: '지배층은 어라하, 백성은 건길지.', truth: 'record', source: 'Zhou shu', sourceKo: '주서' },
		{ kind: 'epithet', name: 'Zengzi of the East', korean: '해동증자', hanja: '海東曾子', meaning: 'Like Confucius’ most filial disciple', meaningKo: '효로 이름난 공자의 제자처럼', origin: 'confucian', truth: 'record', ...SAGI }
	],

	munmu: [
		{ kind: 'birth', name: 'Kim Bupmin', korean: '김법민', hanja: '金法敏', meaning: 'Quick in the Dharma', meaningKo: '법에 밝음', origin: 'buddhist', truth: 'record', ...SAGI },
		{ kind: 'posthumous', name: 'King Munmu', korean: '문무왕', hanja: '文武王', meaning: 'Letters and Arms', meaningKo: '글과 무', origin: 'sinic', truth: 'record', ...SAGI },
		{
			kind: 'epithet',
			name: 'Purumir',
			korean: '푸르미르',
			meaning: 'Blue Dragon',
			meaningKo: '푸른 미르(용)',
			origin: 'native',
			from: 'What the shore calls him once he guards Surabol from the sea.',
			fromKo: '바다에서 서라벌을 지키는 그를 바닷가에서 부르는 이름.',
			truth: 'invention',
			note: 'The Samguk Yusa says he became a dragon that guards the country. The name is ours.',
			noteKo: '『삼국유사』는 그가 호국룡이 되었다고 전한다. 이름은 창작.'
		},
		{ kind: 'epithet', name: 'Dragon of the East Sea', korean: '동해의 용', from: 'Buried at sea to guard Silla as a dragon.', fromKo: '용이 되어 나라를 지키겠다며 바다에 묻혔다.', truth: 'legend', ...YUSA }
	],

	gildal: [
		{ kind: 'birth', name: 'Gildal', korean: '길달', hanja: '吉達', origin: 'sound', truth: 'legend', ...YUSA, note: 'The goblin who ran as a fox.', noteKo: '여우로 달아난 도깨비.' }
	],

	/* —— The West: Tang, and the Chinese before it. Korean reading under each name. —— */

	taizong: [
		{ kind: 'birth', name: 'Li Shimin', korean: '이세민', hanja: '李世民', meaning: 'Save the world, calm the people', meaningKo: '세상을 구하고 백성을 편히', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'title', name: 'Tian Kehan', korean: '천가한', hanja: '天可汗', meaning: 'Heavenly Khan', meaningKo: '하늘의 칸', origin: 'turkic', from: 'Given by the steppe peoples in 630.', fromKo: '630년 초원 부족들이 올렸다.', truth: 'record', ...TANG },
		{ kind: 'temple', name: 'Taizong', korean: '태종', hanja: '太宗', meaning: 'Great Ancestor', meaningKo: '큰 마루', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'The Second Emperor', korean: '두 번째 황제', truth: 'invention' }
	],
	gaozong: [
		{ kind: 'birth', name: 'Li Zhi', korean: '이치', hanja: '李治', meaning: 'To govern', meaningKo: '다스림', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'courtesy', name: 'Weishan', korean: '위선', hanja: '爲善', meaning: 'Do good', meaningKo: '선을 행함', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'temple', name: 'Gaozong', korean: '고종', hanja: '高宗', meaning: 'High Ancestor', meaningKo: '높은 마루', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'The Third Emperor', korean: '세 번째 황제', truth: 'invention' }
	],
	wuzetian: [
		{ kind: 'birth', name: 'Wu Zhao', korean: '무조', hanja: '武曌', meaning: 'Sun and moon over the sky', meaningKo: '해와 달이 하늘 위에', origin: 'chinese', from: 'She made the character 曌 herself.', fromKo: '曌 자는 그녀가 직접 만들었다.', truth: 'record', ...TANG },
		{ kind: 'regnal', name: 'Emperor of Zhou', korean: '주 황제', hanja: '周 聖神皇帝', origin: 'chinese', from: 'The only woman to rule China as emperor in her own name, 690–705.', fromKo: '690–705년, 자기 이름으로 황제가 된 유일한 여자.', truth: 'record', ...TANG },
		{ kind: 'posthumous', name: 'Wu Zetian', korean: '무측천', hanja: '武則天', meaning: 'Wu who modelled Heaven', meaningKo: '하늘을 본받은 무씨', origin: 'chinese', from: 'From her last title, 則天大聖皇帝.', fromKo: '마지막 칭호 측천대성황제에서.', truth: 'record', ...TANG }
	],
	weizheng: [
		{ kind: 'birth', name: 'Wei Zheng', korean: '위징', hanja: '魏徵', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'courtesy', name: 'Xuancheng', korean: '현성', hanja: '玄成', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'posthumous', name: 'Wenzhen', korean: '문정', hanja: '文貞', meaning: 'Lettered and upright', meaningKo: '글과 곧음', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'The Imperial Minister', korean: '황제의 재상', truth: 'invention' }
	],
	chusuiliang: [
		{ kind: 'birth', name: 'Chu Suiliang', korean: '저수량', hanja: '褚遂良', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'courtesy', name: 'Dengshan', korean: '등선', hanja: '登善', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'The Historian', korean: '사관', truth: 'invention' }
	],
	xuerengui: [
		{ kind: 'birth', name: 'Xue Li', korean: '설례', hanja: '薛禮', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'courtesy', name: 'Rengui', korean: '인귀', hanja: '仁貴', meaning: 'Kind and noble', meaningKo: '어질고 귀함', origin: 'chinese', from: 'Known by it: Xue Rengui.', fromKo: '이 이름으로 알려졌다. 설인귀.', truth: 'record', ...TANG },
		{ kind: 'title', name: 'Protector-General of Andong', korean: '안동도호', hanja: '安東都護', meaning: 'Pacify the East', meaningKo: '동쪽을 편안히', origin: 'chinese', from: 'Tang’s governor over conquered Goguryeo, 668.', fromKo: '668년 무너진 고구려를 다스린 당의 도호.', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'The White-Robed General', korean: '백포장군', hanja: '白袍將軍', origin: 'chinese', from: 'He fought in white at Ansi, 645.', fromKo: '645년 안시에서 흰 옷을 입고 싸웠다.', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'White Tiger II', korean: '백호 2세', truth: 'invention' }
	],
	xueliu: [
		{ kind: 'birth', name: 'Lady Liu', korean: '유씨', hanja: '柳氏', origin: 'chinese', truth: 'record', ...TANG, note: 'The record gives only her surname.', noteKo: '기록엔 성만 있다.' },
		{ kind: 'alias', name: 'Liu Yingchun', korean: '유영춘', hanja: '柳迎春', meaning: 'Welcome spring', meaningKo: '봄을 맞음', origin: 'chinese', from: 'Her name in later plays and stories.', fromKo: '후대 희곡과 이야기 속 이름.', truth: 'late' }
	],
	ashinasheer: [
		{ kind: 'birth', name: 'Ashina She’er', korean: '아사나사이', hanja: '阿史那社爾', origin: 'turkic', from: 'Ashina is the royal clan of the Türks; he was a khan’s son.', fromKo: '아사나는 돌궐 왕족의 성. 칸의 아들이었다.', truth: 'record', ...TANG },
		{
			kind: 'alias',
			label: 'In Old Turkic',
			labelKo: '돌궐어로',
			name: 'Ashina Šar',
			korean: '아시나 샬',
			native: '𐰀𐱁𐰣𐰀⁚𐱁𐰺',
			meaning: 'Ashina, the royal clan; Šar for 社爾',
			meaningKo: '아시나, 왕족의 성. 社爾는 샬',
			origin: 'turkic',
			from: 'How the Orkhon script would write it, reading Ashina She’er back from the Chinese.',
			fromKo: '오르콘 문자로 적으면 이렇게 된다. 한자 阿史那社爾에서 거꾸로 읽었다.',
			truth: 'reading',
			note: 'No stone names him. Heewon’s reconstruction from the Chinese spelling, not checked against a Turkologist.',
			noteKo: '그를 적은 비석은 없다. 한자 표기에서 되짚은 Heewon의 복원이며 돌궐학 연구와 대조하지 않았다.'
		},
		{ kind: 'epithet', name: 'The Red Dragon', korean: '적룡', truth: 'invention' }
	],
	qibiheli: [
		{ kind: 'birth', name: 'Qibi Heli', korean: '계필하력', hanja: '契苾何力', origin: 'turkic', from: 'Qibi is his Tiele tribe.', fromKo: '계필은 그의 철륵 부족.', truth: 'record', ...TANG },
		{
			kind: 'alias',
			label: 'In Old Turkic',
			labelKo: '돌궐어로',
			name: 'Kitbit Eltäbär',
			korean: '키트비트 엘테베르',
			native: '𐰚𐱅𐰋𐱅⁚𐰃𐰠𐱅𐰋𐰼',
			meaning: 'Kitbit for 契苾, his tribe; Eltäbär, a chief’s title, for 何力',
			meaningKo: '키트비트는 契苾, 그의 부족. 엘테베르는 何力에 해당하는 수장의 칭호',
			origin: 'turkic',
			from: 'How the Orkhon script would write it, reading Qibi Heli back from the Chinese.',
			fromKo: '오르콘 문자로 적으면 이렇게 된다. 한자 契苾何力에서 거꾸로 읽었다.',
			truth: 'reading',
			note: 'No stone names him. Heewon’s reconstruction from the Chinese spelling, not checked against a Turkologist.',
			noteKo: '그를 적은 비석은 없다. 한자 표기에서 되짚은 Heewon의 복원이며 돌궐학 연구와 대조하지 않았다.'
		},
		{ kind: 'epithet', name: 'The White Dragon', korean: '백룡', truth: 'invention' }
	],
	sudingfang: [
		{ kind: 'birth', name: 'Su Lie', korean: '소열', hanja: '蘇烈', meaning: 'Fierce', meaningKo: '맹렬함', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'courtesy', name: 'Dingfang', korean: '정방', hanja: '定方', meaning: 'Settle the quarters', meaningKo: '사방을 평정함', origin: 'chinese', from: 'Known by it: Su Dingfang.', fromKo: '이 이름으로 알려졌다. 소정방.', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'The Red Fowl', korean: '주작', truth: 'invention' }
	],
	lishiji: [
		{ kind: 'birth', name: 'Xu Shiji', korean: '서세적', hanja: '徐世勣', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'alias', name: 'Li Shiji', korean: '이세적', hanja: '李世勣', origin: 'chinese', from: 'Given the imperial surname Li.', fromKo: '황제의 성 이(李)를 받았다.', truth: 'record', ...TANG },
		{ kind: 'alias', name: 'Li Ji', korean: '이적', hanja: '李勣', origin: 'chinese', from: 'Dropped 世 after Taizong died: it was in the emperor’s name.', fromKo: '태종 사후 世를 뺐다. 황제의 이름자였다.', truth: 'record', ...TANG },
		{ kind: 'courtesy', name: 'Maogong', korean: '무공', hanja: '懋功', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'The Blue Dragon', korean: '청룡', truth: 'invention' }
	],
	zhangsunwuji: [
		{ kind: 'birth', name: 'Zhangsun Wuji', korean: '장손무기', hanja: '長孫無忌', meaning: 'Without scruple', meaningKo: '꺼릴 것 없음', origin: 'chinese', from: 'Zhangsun is a Xianbei clan name.', fromKo: '장손은 선비족의 성.', truth: 'record', ...TANG },
		{ kind: 'courtesy', name: 'Fuji', korean: '보기', hanja: '輔機', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'The Black Dragon', korean: '흑룡', truth: 'invention' }
	],
	liurengui: [
		{ kind: 'birth', name: 'Liu Rengui', korean: '유인궤', hanja: '劉仁軌', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'courtesy', name: 'Zhengze', korean: '정칙', hanja: '正則', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'The Black Tortoise', korean: '현무', truth: 'invention' }
	],
	pangxiaotai: [
		{ kind: 'birth', name: 'Pang Xiaotai', korean: '방효태', hanja: '龐孝泰', origin: 'chinese', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'The White Tiger', korean: '백호', truth: 'invention' }
	],
	simayi: [
		{ kind: 'birth', name: 'Sima Yi', korean: '사마의', hanja: '司馬懿', origin: 'chinese', truth: 'record', source: 'Book of Jin', sourceKo: '진서' },
		{ kind: 'courtesy', name: 'Zhongda', korean: '중달', hanja: '仲達', origin: 'chinese', truth: 'record', source: 'Book of Jin', sourceKo: '진서' },
		{ kind: 'posthumous', name: 'Emperor Xuan of Jin', korean: '진 선제', hanja: '晉宣帝', origin: 'chinese', from: 'Made emperor after death by his grandson, who founded Jin.', fromKo: '진을 세운 손자가 죽은 그를 황제로 올렸다.', truth: 'record', source: 'Book of Jin', sourceKo: '진서' }
	],
	gongsunyuan: [
		{ kind: 'birth', name: 'Gongsun Yuan', korean: '공손연', hanja: '公孫淵', origin: 'chinese', truth: 'record', source: 'Records of the Three Kingdoms', sourceKo: '삼국지' },
		{ kind: 'courtesy', name: 'Wenyi', korean: '문의', hanja: '文懿', origin: 'chinese', truth: 'record', source: 'Records of the Three Kingdoms', sourceKo: '삼국지' },
		{ kind: 'regnal', name: 'King of Yan', korean: '연왕', hanja: '燕王', origin: 'chinese', from: 'Declared himself king in 237; Sima Yi ended it in 238.', fromKo: '237년 스스로 왕이 되었고 238년 사마의에게 망했다.', truth: 'record', source: 'Records of the Three Kingdoms', sourceKo: '삼국지' }
	],
	zhangliang: [
		{ kind: 'birth', name: 'Zhang Liang', korean: '장량', hanja: '張良', origin: 'chinese', truth: 'record', source: 'Records of the Grand Historian', sourceKo: '사기' },
		{ kind: 'courtesy', name: 'Zifang', korean: '자방', hanja: '子房', origin: 'chinese', truth: 'record', source: 'Records of the Grand Historian', sourceKo: '사기' },
		{ kind: 'title', name: 'Marquis of Liu', korean: '유후', hanja: '留侯', origin: 'chinese', truth: 'record', source: 'Records of the Grand Historian', sourceKo: '사기' },
		{ kind: 'posthumous', name: 'Wencheng', korean: '문성', hanja: '文成', origin: 'chinese', truth: 'record', source: 'Records of the Grand Historian', sourceKo: '사기' }
	],

	/* —— The East: Yamato. The name is the Japanese reading; the Korean reading of the hanja sits under it. "no" means "of". —— */

	tenji: [
		{ kind: 'birth', name: 'Katsuragi', korean: '갈성', hanja: '葛城', native: 'かつらぎ', meaning: 'Arrowroot fort (a place)', meaningKo: '칡 성 (땅 이름)', origin: 'japanese', truth: 'record', ...SHOKI },
		{ kind: 'title', label: 'Prince’s title', labelKo: '왕자의 칭호', name: 'Naka no Ōe', korean: '중대형', hanja: '中大兄', native: 'なかのおおえ', meaning: 'The middle great elder brother', meaningKo: '가운데 큰형', origin: 'japanese', from: 'A rank among princes, not a personal name: ōe is the eldest, naka the second.', fromKo: '이름이 아니라 왕자들 사이의 서열. 오에는 맏이, 나카는 둘째.', truth: 'record', ...SHOKI },
		{ kind: 'posthumous', name: 'Tenji', korean: '천지', hanja: '天智', native: 'てんじ', meaning: 'Heaven’s wisdom', meaningKo: '하늘의 지혜', origin: 'chinese', from: 'A Chinese-style name given in the 760s.', fromKo: '760년대에 붙인 한식 시호.', truth: 'record', ...SHOKI },
		{ kind: 'posthumous', label: 'Native posthumous name', labelKo: '일본식 시호', name: 'Ame-mikoto-hirakasu-wake', korean: '천명개별', hanja: '天命開別', native: 'あめみことひらかすわけ', meaning: 'The lord who opened Heaven’s mandate', meaningKo: '하늘의 명을 연 분', origin: 'japanese', truth: 'record', ...SHOKI },
		{ kind: 'epithet', name: 'The Eastern Prince', korean: '동쪽 왕자', truth: 'invention' }
	],
	saimei: [
		{ kind: 'birth', name: 'Takara', korean: '보', hanja: '寶', native: 'たから', meaning: 'Treasure', meaningKo: '보배', origin: 'japanese', truth: 'record', ...SHOKI },
		{ kind: 'posthumous', label: 'First reign, 642–645', labelKo: '첫 재위 642–645', name: 'Kōgyoku', korean: '황극', hanja: '皇極', native: 'こうぎょく', meaning: 'Imperial pole', meaningKo: '황제의 극', origin: 'chinese', truth: 'record', ...SHOKI },
		{ kind: 'posthumous', label: 'Second reign, 655–661', labelKo: '두 번째 재위 655–661', name: 'Saimei', korean: '제명', hanja: '齊明', native: 'さいめい', meaning: 'Even brightness', meaningKo: '고른 밝음', origin: 'chinese', from: 'She reigned twice, with a name for each.', fromKo: '두 번 즉위했고, 시호도 둘이다.', truth: 'record', ...SHOKI },
		{ kind: 'epithet', name: 'The Eastern Empress', korean: '동쪽 여제', truth: 'invention' }
	],
	suiko: [
		{ kind: 'birth', name: 'Nukatabe', korean: '액전부', hanja: '額田部', native: 'ぬかたべ', origin: 'japanese', truth: 'record', ...SHOKI },
		{ kind: 'posthumous', name: 'Suiko', korean: '추고', hanja: '推古', native: 'すいこ', meaning: 'Honouring the old', meaningKo: '옛것을 받듦', origin: 'chinese', truth: 'record', ...SHOKI },
		{ kind: 'posthumous', label: 'Native posthumous name', labelKo: '일본식 시호', name: 'Toyomike-kashikiya-hime', korean: '풍어식취옥희', hanja: '豐御食炊屋姬', meaning: 'Princess of the rich rice-kitchen', meaningKo: '넉넉한 밥 짓는 집의 공주', origin: 'japanese', truth: 'record', ...SHOKI }
	],
	jomei: [
		{ kind: 'birth', name: 'Tamura', korean: '전촌', hanja: '田村', native: 'たむら', meaning: 'Field village', meaningKo: '밭 마을', origin: 'japanese', truth: 'record', ...SHOKI },
		{ kind: 'posthumous', name: 'Jomei', korean: '서명', hanja: '舒明', native: 'じょめい', meaning: 'Unfolding brightness', meaningKo: '펼쳐진 밝음', origin: 'chinese', truth: 'record', ...SHOKI }
	],
	kotoku: [
		{ kind: 'birth', name: 'Karu', korean: '경', hanja: '輕', native: 'かる', meaning: 'Light', meaningKo: '가벼움', origin: 'japanese', truth: 'record', ...SHOKI },
		{ kind: 'posthumous', name: 'Kōtoku', korean: '효덕', hanja: '孝德', native: 'こうとく', meaning: 'Filial virtue', meaningKo: '효와 덕', origin: 'chinese', truth: 'record', ...SHOKI }
	],
	shotoku: [
		{ kind: 'birth', name: 'Umayado', korean: '구호', hanja: '厩戸', native: 'うまやど', meaning: 'Stable door', meaningKo: '마구간 문', origin: 'japanese', from: 'Born, says the Shoki, at a stable door.', fromKo: '일본서기는 마구간 문 앞에서 태어났다고 한다.', truth: 'legend', ...SHOKI },
		{ kind: 'alias', name: 'Toyosatomimi', korean: '풍총이', hanja: '豐聡耳', native: 'とよさとみみ', meaning: 'Rich, wise ears', meaningKo: '밝은 귀', origin: 'japanese', from: 'He could hear ten petitions at once.', fromKo: '열 사람의 말을 한꺼번에 들었다고 한다.', truth: 'legend', ...SHOKI },
		{ kind: 'posthumous', name: 'Shōtoku Taishi', korean: '성덕태자', hanja: '聖德太子', native: 'しょうとくたいし', meaning: 'Crown prince of holy virtue', meaningKo: '거룩한 덕의 태자', origin: 'buddhist', from: 'An honour given after his death.', fromKo: '죽은 뒤 붙은 존칭.', truth: 'record' }
	],
	nintoku: [
		{ kind: 'birth', name: 'Ōsazaki', korean: '대초료', hanja: '大鷦鷯', native: 'おおさざき', meaning: 'Great wren', meaningKo: '큰 굴뚝새', origin: 'japanese', truth: 'legend', ...SHOKI },
		{ kind: 'posthumous', name: 'Nintoku', korean: '인덕', hanja: '仁德', native: 'にんとく', meaning: 'Benevolent virtue', meaningKo: '어진 덕', origin: 'chinese', truth: 'legend', ...SHOKI }
	],
	katsuragi: [
		{ kind: 'birth', name: 'Katsuragi no Sotsuhiko', korean: '갈성습진언', hanja: '葛城襲津彦', native: 'かずらきのそつひこ', meaning: 'Sotsuhiko of Katsuragi', meaningKo: '가쓰라기의 소쓰히코', origin: 'japanese', truth: 'legend', ...SHOKI },
		{ kind: 'alias', label: 'In a Baekje book', labelKo: '백제의 기록', name: 'Sajibigwe', korean: '사지비궤', hanja: '沙至比跪', origin: 'sound', from: 'The Baekje-gi, quoted in the Shoki, spells his name by sound.', fromKo: '일본서기가 인용한 『백제기』가 소리대로 적었다.', truth: 'record', ...SHOKI }
	],
	abe: [
		{ kind: 'birth', name: 'Abe no Hirafu', korean: '아배비라부', hanja: '阿倍比羅夫', native: 'あべのひらふ', meaning: 'Hirafu of the Abe clan', meaningKo: '아베 가문의 히라부', origin: 'japanese', truth: 'record', ...SHOKI }
	],
	kuromaro: [
		{ kind: 'birth', name: 'Takamuko no Kuromaro', korean: '고향현리', hanja: '高向玄理', native: 'たかむこのくろまろ', meaning: 'Kuromaro of Takamuko', meaningKo: '다카무코의 구로마로', origin: 'japanese', from: 'His family came from the peninsula. 玄理 is also read Genri.', fromKo: '집안이 한반도에서 건너왔다. 玄理는 겐리로도 읽는다.', truth: 'record', ...SHOKI },
		{ kind: 'title', name: 'Kuni no hakase', korean: '국박사', hanja: '國博士', native: 'くにのはかせ', meaning: 'Scholar of the realm', meaningKo: '나라의 박사', origin: 'japanese', from: 'Adviser to the Taika reform, 645.', fromKo: '645년 다이카 개신의 자문.', truth: 'record', ...SHOKI }
	],
	takutsu: [
		{ kind: 'birth', name: 'Echi no Takutsu', korean: '박시전래진', hanja: '朴市田來津', native: 'えちのたくつ', meaning: 'Takutsu of Echi', meaningKo: '에치의 다쿠쓰', origin: 'japanese', from: 'Of the Hata, a family from the peninsula. Fell at Baekgang, 663.', fromKo: '한반도에서 건너간 하타 집안. 663년 백강에서 죽었다.', truth: 'record', ...SHOKI }
	]
};

/** Groups: one row per member, for founding circles whose members mostly have no entry of their own. */
export const GROUP_NAMES: Record<string, PersonName[]> = {
	nineheadmen: (
		[
			['Ado', '아도간', '我刀干', '아궁 我躬'],
			['Yeodo', '여도간', '汝刀干', '여해 汝諧'],
			['Pido', '피도간', '彼刀干', '피장 彼藏'],
			['Odo', '오도간', '五刀干', '오상 五常'],
			['Yusu', '유수간', '留水干', '유공 留功'],
			['Yucheon', '유천간', '留天干', '유덕 留德'],
			['Sincheon', '신천간', '神天干', '신도 神道'],
			['Ocheon', '오천간', '五天干', '오능 五能'],
			['Singwi', '신귀간', '神鬼干', '신귀 臣貴']
		] as const
	).map(([name, korean, hanja, renamed], i) => ({
		kind: 'name' as const,
		label: `Headman ${i + 1}`,
		labelKo: `${i + 1}간`,
		name: `${name}-gan`,
		korean,
		hanja,
		origin: 'sound' as const,
		from: `Suro later renamed him ${renamed}.`,
		fromKo: `훗날 수로가 고친 이름: ${renamed}.`,
		truth: 'legend' as const,
		source: 'Samguk Yusa, Garakgukgi',
		sourceKo: '삼국유사 가락국기'
	})),

	sixgayakings: [
		{ kind: 'name', label: 'Geumgwan Gaya', labelKo: '금관가야', name: 'King Suro', korean: '수로왕', hanja: '首露王', id: 'suro', origin: 'sound', from: 'First of six golden eggs to hatch on Gujibong. Also Noejil Cheongye 惱窒靑裔.', fromKo: '구지봉 황금알 여섯 가운데 처음. 뇌질청예(惱窒靑裔)라고도.', truth: 'legend', source: 'Samguk Yusa, Garakgukgi', sourceKo: '삼국유사 가락국기' },
		{ kind: 'name', label: 'Great Gaya', labelKo: '대가야', name: 'King Ijinasi', korean: '이진아시왕', hanja: '伊珍阿豉王', id: 'ijinasi', origin: 'sound', from: 'Also Naejin Juji 內珍朱智. Choe Chiwon makes him Suro’s elder brother, son of the mountain goddess Jeonggyeon Moju.', fromKo: '내진주지(內珍朱智)라고도. 최치원은 그를 수로의 형, 가야산신 정견모주의 아들로 적었다.', truth: 'record', ...SAGI },
		{ kind: 'name', label: 'Ara Gaya', labelKo: '아라가야', name: 'King Aro', korean: '아로왕', hanja: '阿露王', origin: 'sound', truth: 'late', note: 'The early text names none of the other five kings.', noteKo: '이른 기록은 나머지 다섯 왕의 이름을 적지 않는다.' },
		{ kind: 'name', label: 'Little Gaya', labelKo: '소가야', name: 'King Malro', korean: '말로왕', hanja: '末露王', origin: 'sound', truth: 'late', note: 'From the Goseong Kim genealogy.', noteKo: '고성 김씨 족보.' },
		{ kind: 'name', label: 'Star Gaya', labelKo: '성산가야', name: 'King Byeokro', korean: '벽로왕', hanja: '碧露王', origin: 'sound', truth: 'late', note: 'No early source. 碧 is from Byeokjin, the state’s other name.', noteKo: '이른 기록에 없다. 碧은 다른 이름 벽진에서.' },
		{ kind: 'name', label: 'Old Peace Gaya', labelKo: '고령가야', name: 'King Goro', korean: '고로왕', hanja: '古露王', origin: 'sound', truth: 'late', note: 'No early source. 古 is from Goryeong, the state’s name.', noteKo: '이른 기록에 없다. 古는 나라 이름 고령에서.' }
	],

	foundingsix: (
		[
			['alpyung', 'Alpyung', '알평', '謁平', 'Yangsan village', '양산촌', 'Pyoam Peak', '표암봉', 'Lee', '이', ''],
			['sobuldori', 'Sobuldori', '소벌도리', '蘇伐都利', 'Goheo village', '고허촌', 'Hyeongsan', '형산', 'Jeong', '정', 'Choi'],
			['gurema', 'Gurema', '구례마', '俱禮馬', 'Daesu village', '대수촌', 'Isan', '이산', 'Son', '손', ''],
			['jibekho', 'Jibekho', '지백호', '智伯虎', 'Jinji village', '진지촌', 'Hwasan', '화산', 'Choi', '최', 'Jeong'],
			['jita', 'Jita', '지타', '祇沱', 'Gari village', '가리촌', 'Myeonghwal Mountain', '명활산', 'Bae', '배', ''],
			['hojin', 'Hojin', '호진', '虎珍', 'Goya village', '고야촌', 'Geumgang Mountain', '금강산', 'Seol', '설', '']
		] as const
	).map(([id, name, korean, hanja, village, villageKo, peak, peakKo, clan, clanKo, sagi]) => ({
		kind: 'name' as const,
		label: village,
		labelKo: villageKo,
		name,
		korean,
		hanja,
		id,
		origin: 'sound' as const,
		from: `Came down onto ${peak}. Ancestor of the ${clan}.`,
		fromKo: `${peakKo}에 내려왔다. ${clanKo}씨의 시조.`,
		truth: 'legend' as const,
		...YUSA,
		note: sagi ? `The Samguk Sagi gives this village to the ${sagi}.` : undefined,
		noteKo: sagi ? `삼국사기는 이 마을을 ${sagi === 'Choi' ? '최' : '정'}씨로 적는다.` : undefined
	})),

	tenattendants: [
		{ kind: 'name', label: 'Attendant', labelKo: '신하', name: 'Ogan', korean: '오간', hanja: '烏干', id: 'ogan', origin: 'sound', truth: 'record', ...SAGI },
		{ kind: 'name', label: 'Attendant', labelKo: '신하', name: 'Maryeo', korean: '마려', hanja: '馬黎', id: 'maryeo', origin: 'sound', truth: 'record', ...SAGI },
		{ kind: 'name', label: 'The other eight', labelKo: '나머지 여덟', name: 'Not recorded', korean: '기록 없음', from: 'No source names them.', fromKo: '어떤 기록도 이름을 적지 않는다.' },
		{ kind: 'title', label: 'Right Minister, not of the ten', labelKo: '우보, 열 신하 아님', name: 'Eureum', korean: '을음', hanja: '乙音', origin: 'sound', from: 'Onjo’s kinsman, minister in year 2.', fromKo: '온조의 족부. 2년에 우보.', truth: 'record', ...SAGI },
		{ kind: 'title', label: 'Right Minister, not of the ten', labelKo: '우보, 열 신하 아님', name: 'Haeru', korean: '해루', hanja: '解婁', origin: 'sound', from: 'A Buyeo man, minister in year 41.', fromKo: '부여 사람. 41년에 우보.', truth: 'record', ...SAGI }
	],

	fivechieftains: (
		[
			['Sono', '소노부', '消奴部 · 涓奴部', 'The first royal house; Song Yang’s people.', '첫 왕가. 송양의 무리.'],
			['Jeolno', '절노부', '絶奴部', 'The queens’ house.', '왕비를 내던 집.'],
			['Sunno', '순노부', '順奴部', '', ''],
			['Gwanno', '관노부', '灌奴部', '', ''],
			['Gyeru', '계루부', '桂婁部', 'Jumong’s house, the royal one.', '주몽의 집, 왕가.']
		] as const
	).map(([name, korean, hanja, from, fromKo]) => ({
		kind: 'name' as const,
		label: 'Department',
		labelKo: '부',
		name,
		korean,
		hanja,
		origin: 'sound' as const,
		from: from || undefined,
		fromKo: fromKo || undefined,
		truth: 'record' as const,
		source: 'Records of the Three Kingdoms',
		sourceKo: '삼국지',
		note: 'No source names their chiefs at the founding.',
		noteKo: '건국 때 족장의 이름은 어디에도 없다.'
	})),

	jumongcompanions: [
		...(
			[
				['oi', 'Oi', '오이', '烏伊'],
				['mari', 'Mari', '마리', '摩離'],
				['hyupbo', 'Hyupbo', '협보', '陜父']
			] as const
		).map(([id, name, korean, hanja]) => ({
			kind: 'name' as const,
			label: 'Fled Buyeo with him',
			labelKo: '부여에서 함께 달아난 이',
			name,
			korean,
			hanja,
			id,
			origin: 'sound' as const,
			truth: 'record' as const,
			...SAGI
		})),
		...(
			[
				['Jaesa', '재사', '再思', 'hemp', '삼베', 'Geuk 克', '극'],
				['Mugol', '무골', '武骨', 'patches', '누더기', 'Jungsil 仲室', '중실'],
				['Mukgeo', '묵거', '默居', 'waterweed', '마름', 'Sosil 少室', '소실']
			] as const
		).map(([name, korean, hanja, robe, robeKo, clan, clanKo]) => ({
			kind: 'name' as const,
			label: 'Met at Motun valley',
			labelKo: '모둔곡에서 만난 이',
			name,
			korean,
			hanja,
			origin: 'sinic' as const,
			from: `Wore ${robe}. Jumong gave him the surname ${clan}.`,
			fromKo: `${robeKo} 옷을 입었다. 주몽이 ${clanKo}씨 성을 내렸다.`,
			truth: 'record' as const,
			...SAGI
		}))
	]
};

const ROYAL = /^(King|Queen|Emperor|Empress|Grand King)\b/;

/** Rows for a person or group: hand-written if there are any, else built from `people.ts`. */
export function namesOf(p: Person): PersonName[] {
	const hand = PERSON_NAMES[p.id] ?? GROUP_NAMES[p.id];
	if (hand) return hand;
	if (p.entity != null && p.entity !== 'god') return [];
	const rows: PersonName[] = [];
	const seen = new Set<string>();
	const push = (r: PersonName) => {
		const key = (r.korean ?? r.name).replace(/\s+/g, '');
		if (seen.has(key)) return;
		seen.add(key);
		rows.push(r);
	};
	const given = (GIVEN as Record<string, { korean: string; hanja?: string; english: string }>)[p.id];
	if (given) push({ kind: 'birth', name: given.english, korean: given.korean, hanja: given.hanja });
	const named = (n: string, korean?: string, hanja?: string) =>
		push({ kind: ROYAL.test(n) ? 'regnal' : given ? 'alias' : 'name', name: n, korean, hanja });
	for (const s of p.stages ?? []) if (s.name && !s.lookOnly) named(s.name, s.korean, s.hanja);
	named(p.name, p.korean, p.hanja);
	for (const s of new Set(p.sobriquets ?? [])) {
		if (/[가-힣]/.test(s) && p.sobriquets!.some((o) => o !== s && !/[가-힣]/.test(o))) continue;
		push({ kind: 'epithet', name: s });
	}
	return rows.length > 1 ? rows : [];
}
