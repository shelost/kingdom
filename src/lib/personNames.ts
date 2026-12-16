/**
 * Every name a person goes by, for the wiki's Names table (canon, Heewon, 2026-12-16).
 *
 * People in the Samhan carried several names at once: what their mother called them, what
 * the court wrote down, a Buddhist or Confucian name taken later, a reign or temple name,
 * and whatever the street called them. Each row says what kind of name it is, what it
 * means, which layer of the language it comes from, who gave it, and whether the name is
 * in the record, in legend, or ours. See docs/brain/world/names-and-their-layers.md.
 *
 * People not listed here get a table built from what `people.ts` already holds
 * (their name, birth name, stages and sobriquets): see `namesOf`.
 */
import GIVEN from '$lib/data/given-names.json';
import type { Person } from '$lib/people';

/** Which layer of the language a name comes from. */
export type NameLayer =
	/** Plain native Korean (고유어), spoken, never written in the period. */
	| 'native'
	/** A native word written in characters by their meaning (훈차): 코가시 → 鼻荊. */
	| 'meaning'
	/** A native word written in characters by their sound (음차): 이세 → 異斯. */
	| 'sound'
	/** A Chinese-style name, chosen for what the characters mean. */
	| 'sinic'
	/** From the sutras, or a name taken in religion. */
	| 'buddhist'
	/** From the Confucian classics and histories. */
	| 'confucian'
	/** A posthumous, temple or reign name given to a ruler. */
	| 'royal'
	/** A rank or address worn with the name (-rang, -gong, 공주, 대막리지). */
	| 'title'
	/** What people called them. */
	| 'epithet';

/** Record (the histories), legend (the histories' own wonders, or the song), reading (a scholar's reconstruction), late (a clan genealogy or folk list, no early source), or invention (ours). */
export type NameTruth = 'record' | 'legend' | 'reading' | 'late' | 'invention';

export interface PersonName {
	/** What kind of name: Birth name, Childhood name, Court name… */
	kind: string;
	kindKo: string;
	name: string;
	korean?: string;
	hanja?: string;
	meaning?: string;
	meaningKo?: string;
	/** Unset on rows built from the person record, which cannot know it. */
	layer?: NameLayer;
	/** Who gave it and how. */
	from?: string;
	fromKo?: string;
	truth?: NameTruth;
	/** What is record and what is ours, when the row mixes them. */
	note?: string;
	noteKo?: string;
	/** The person's own wiki entry, when there is one: the name links to it. */
	id?: string;
	/** Revealed late in the story: the table hides it until the reader asks. */
	spoiler?: boolean;
}

export const LAYER_LABEL: Record<NameLayer, { en: string; ko: string }> = {
	native: { en: 'Native Korean', ko: '고유어' },
	meaning: { en: 'Native, by meaning', ko: '훈차' },
	sound: { en: 'Native, by sound', ko: '음차' },
	sinic: { en: 'Chinese-style', ko: '한자 이름' },
	buddhist: { en: 'Buddhist', ko: '불교' },
	confucian: { en: 'Confucian', ko: '유교' },
	royal: { en: 'Royal name', ko: '왕호 · 시호' },
	title: { en: 'Title', ko: '칭호' },
	epithet: { en: 'Epithet', ko: '별명' }
};

export const TRUTH_LABEL: Record<NameTruth, { en: string; ko: string }> = {
	record: { en: 'Record', ko: '기록' },
	legend: { en: 'Legend', ko: '전승' },
	reading: { en: 'Reading', ko: '해석' },
	late: { en: 'Late tradition', ko: '후대 전승' },
	invention: { en: 'Ours', ko: '창작' }
};

/** Hand-written tables, by person id. */
export const PERSON_NAMES: Record<string, PersonName[]> = {
	yongsu: [
		{
			kind: 'Birth name',
			kindKo: '본명',
			name: 'Kim Yongsu',
			korean: '김용수',
			hanja: '金龍樹',
			meaning: '“Dragon Tree”: Nāgārjuna, the Indian sage, in his Chinese name',
			meaningKo: '“용 나무”. 인도의 논사 나가르주나의 한자 이름',
			layer: 'buddhist',
			from: 'The sutra name King Jinji meant for his first son. An old palace maid brought it to Dohwa’s hut three days after the birth: “It belongs to Silla.”',
			fromKo: '진지왕이 첫아들에게 주려던 불경 이름. 해산 사흘 뒤 궁의 늙은 시녀가 도화의 오두막에 가져왔다. “신라 거예요.”',
			truth: 'record',
			note: 'The Samguk Yusa gives Chunchu’s father as Yongchun, “some say Yongsu”. That the maid brought it is ours.',
			noteKo: '삼국유사는 춘추의 아버지를 용춘이라 하고 “용수라고도 한다”고 적는다. 시녀가 가져왔다는 건 창작이다.'
		},
		{
			kind: 'Childhood nickname',
			kindKo: '어릴 적 별명',
			name: 'Kogasi',
			korean: '코가시',
			meaning: '“Nose-Thorn”',
			meaningKo: '“코 가시”',
			layer: 'native',
			from: 'What the children of Saryang ward call him. They say it is for his nose, sharp as a thorn. The word started with his mother.',
			fromKo: '사량부 아이들이 부르던 이름. 가시처럼 뾰족한 코 때문이라고들 한다. 처음 그 말을 한 건 어머니였다.',
			truth: 'reading',
			note: 'Scholars read 鼻荊 by meaning as native 코 + 가시. The native form is a reading; that the children used it is ours.',
			noteKo: '학자들은 鼻荊을 뜻으로 읽어 고유어 코 + 가시로 본다. 고유어 꼴은 해석이고, 아이들이 그렇게 불렀다는 건 창작이다.'
		},
		{
			kind: 'Court name',
			kindKo: '궁에서 쓴 이름',
			name: 'Bihyung',
			korean: '비형',
			hanja: '鼻荊',
			meaning: '“Nose-Thorn”, the same word in characters: 鼻 nose, 荊 thorn',
			meaningKo: '“코 가시”를 그대로 한자로. 鼻 코, 荊 가시',
			layer: 'meaning',
			from: 'King Jinpyung, the night he takes him into the palace in 594, so that nobody hears the sutra name. He writes the street name in characters by meaning. With the young lord’s -rang it is Bihyung-rang, 鼻荊郞.',
			fromKo: '594년, 궁에 데려온 첫날 밤 진평왕이 지어 준 이름. 불경 이름을 아무도 듣지 못하게, 골목 이름을 뜻 그대로 한자로 옮겼다. 도련님을 뜻하는 -랑을 붙이면 비형랑(鼻荊郞).',
			truth: 'record',
			note: 'Bihyung-rang is the Samguk Yusa’s name for him (桃花女 鼻荊郞). Who wrote it down, and why, is ours.',
			noteKo: '비형랑은 삼국유사(도화녀 비형랑)의 이름이다. 누가 왜 그렇게 적었는지는 창작이다.'
		},
		{
			kind: 'Adult name',
			kindKo: '어른 이름',
			name: 'Kim Yongchun',
			korean: '김용춘',
			hanja: '金龍春',
			meaning: '“Dragon Spring”',
			meaningKo: '“용의 봄”',
			layer: 'confucian',
			from: 'He takes it himself in 602, after reading the Spring and Autumn Annals (春秋) of Confucius, and longing for the world in that book, where a man could rise by what he did and not by his bone.',
			fromKo: '602년, 공자의 『춘추』를 읽고 스스로 지은 이름. 사람이 뼈가 아니라 한 일로 올라설 수 있던 그 책 속 세상을 그리며.',
			truth: 'record',
			note: 'Yongchun is the Samguk Sagi’s and the Samguk Yusa’s name for Chunchu’s father. That he took it from the Annals is ours.',
			noteKo: '용춘은 삼국사기와 삼국유사가 춘추의 아버지를 부르는 이름이다. 『춘추』에서 따왔다는 건 창작이다.'
		},
		{
			kind: 'The name his mother gave',
			kindKo: '어머니가 준 이름',
			name: 'Kkotgassi',
			korean: '꽃갓이',
			meaning: '“Flower Child”',
			meaningKo: '“꽃 같은 아이”',
			layer: 'native',
			from: 'What Dohwa really called him: even from a rotten seed, let him bloom. The lane heard Kogasi and made it about his nose. Kangrim reads it out of the register of the dead on the Ghost Bridge in 654.',
			fromKo: '도화가 정말로 부른 이름. 썩은 씨에서 났어도 곱게 피라고. 골목은 그걸 코가시로 듣고 코 이야기로 만들었다. 654년 귀교 위에서 강림이 저승 명부에서 읽어 준다.',
			truth: 'invention',
			spoiler: true
		},
		{
			kind: 'Epithet',
			kindKo: '별명',
			name: 'The Ghost Child',
			korean: '귀자',
			hanja: '鬼子',
			meaning: 'The ghost’s son; also what the orphans of the purge call themselves',
			meaningKo: '귀신의 아들. 숙청의 고아들이 스스로를 부르던 이름이기도 하다',
			layer: 'epithet',
			from: 'Surabol, from the song: the child of King Jinji’s ghost. The Ghost Children (귀자) in the reeds take it as their own name and wait for him.',
			fromKo: '서라벌이 노래에서 붙인 이름. 진지왕 혼령의 아이. 갈대숲의 귀자들은 그 말을 제 이름으로 삼고 그를 기다린다.',
			truth: 'legend',
			note: 'The Samguk Yusa makes him the son of King Jinji’s ghost. The Ghost Children as a band are ours.',
			noteKo: '삼국유사는 그를 진지왕 혼령의 아들로 적는다. 무리로서의 귀자들은 창작이다.'
		},
		{
			kind: 'Epithet',
			kindKo: '별명',
			name: 'The Madman of Surabol',
			korean: '서라벌 미치광이',
			layer: 'epithet',
			from: 'The court and the city, from 604, for the forty years he plays mad so that nobody will count his house.',
			fromKo: '604년부터 궁과 도성이 부른 이름. 집안을 세지 못하게 마흔 해를 미친 척하며 산 그에게.',
			truth: 'invention'
		},
		{
			kind: 'Epithet',
			kindKo: '별명',
			name: 'Chunmyungbu',
			korean: '천명부',
			hanja: '千名夫 · 天明夫',
			meaning: '“The man with a thousand names”, and “Chunmyung’s husband”',
			meaningKo: '“이름이 천 개인 사내”, 그리고 “천명의 지아비”',
			layer: 'epithet',
			from: 'A pun: 천명 is both a thousand names (千名) and his wife’s name (天明), and -bu (夫) is the old suffix for a man, and a husband. Of all his names it is the one he answers to fastest.',
			fromKo: '말장난이다. 천명은 이름 천 개(千名)이자 아내의 이름(天明)이고, -부(夫)는 사내에게 붙이던 옛 꼬리말이자 지아비라는 뜻이다. 그 많은 이름 중에 그가 가장 빨리 대답하는 이름.',
			truth: 'invention'
		}
	],

	dohwa: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Dohwa',
			korean: '도화',
			hanja: '桃花',
			meaning: '“Peach Blossom”',
			meaningKo: '“복숭아꽃”',
			layer: 'meaning',
			from: 'What Saryang ward calls her for her beauty. Her own name is not recorded.',
			fromKo: '사량부가 그 고운 얼굴을 두고 부른 이름. 본래 이름은 전하지 않는다.',
			truth: 'record',
			note: 'The Samguk Yusa calls her 桃花女, “the peach-blossom girl”; -nyeo (女) is “girl”, not part of a name.',
			noteKo: '삼국유사는 그녀를 도화녀(桃花女), “복숭아꽃 여자”라 부른다. -녀(女)는 이름이 아니라 “여자”라는 말이다.'
		}
	],

	jinji: [
		{
			kind: 'Birth name',
			kindKo: '본명',
			name: 'Kim Saryun',
			korean: '김사륜',
			hanja: '金舍輪',
			meaning: 'The wheel: the turning wheel of the Buddhist universal king',
			meaningKo: '바퀴. 불교에서 세상을 다스리는 전륜왕의 바퀴',
			layer: 'buddhist',
			from: 'His father the Cloud King, who named his sons for the wheel-turning king of the sutras.',
			fromKo: '아들들에게 불경 속 전륜왕의 이름을 붙인 아버지 진흥왕.',
			truth: 'record',
			note: 'The Samguk Sagi gives 舍輪, “some say 金輪”; his elder brother was Dongnyun (銅輪), Bronze Wheel. The Buddhist reading is the scholars’.',
			noteKo: '삼국사기는 사륜(舍輪), “금륜(金輪)이라고도 한다”고 적는다. 형은 동륜(銅輪). 불교식 풀이는 학자들의 해석이다.'
		},
		{
			kind: 'Royal name',
			kindKo: '왕호',
			name: 'King Jinji',
			korean: '진지왕',
			hanja: '眞智王',
			meaning: '“True Wisdom”',
			meaningKo: '“참된 지혜”',
			layer: 'royal',
			from: 'The court, after his death.',
			fromKo: '죽은 뒤 조정이 붙인 이름.',
			truth: 'record'
		},
		{
			kind: 'Epithet',
			kindKo: '별명',
			name: 'The Outcast King',
			korean: '폐왕',
			layer: 'epithet',
			from: 'The Council deposed him in 579. The Samguk Yusa says the people did it, for his debauchery.',
			fromKo: '579년 화백이 폐위했다. 삼국유사는 음란하여 나라 사람들이 폐했다고 적는다.',
			truth: 'invention'
		}
	],

	jinpyung: [
		{
			kind: 'Birth name',
			kindKo: '본명',
			name: 'Kim Baekjung',
			korean: '김백정',
			hanja: '金白淨',
			meaning: '“White and Pure”: Śuddhodana, the Buddha’s father',
			meaningKo: '“희고 깨끗함”. 석가의 아버지 정반왕의 이름',
			layer: 'buddhist',
			from: 'The royal house. His queen was named Maya, the Buddha’s mother, and his brothers took the names of the Buddha’s uncles: the house was casting itself as the Buddha’s family.',
			fromKo: '왕실이 지은 이름. 왕비 이름은 석가의 어머니 마야였고, 아우들은 석가의 숙부들 이름을 썼다. 왕실이 스스로를 석가의 집안으로 꾸민 것이다.',
			truth: 'record',
			note: 'Baekjung, Queen Maya, and the brothers Baekban (伯飯) and Gukban (國飯) are all in the Samguk Sagi. The Buddha’s-family reading is the scholars’.',
			noteKo: '백정, 마야부인, 아우 백반(伯飯)과 국반(國飯)은 모두 삼국사기에 있다. 석가 집안으로 읽는 건 학자들의 해석이다.'
		},
		{
			kind: 'Royal name',
			kindKo: '왕호',
			name: 'King Jinpyung',
			korean: '진평왕',
			hanja: '眞平王',
			meaning: '“True Peace”',
			meaningKo: '“참된 평안”',
			layer: 'royal',
			truth: 'record'
		}
	],

	sunduk: [
		{
			kind: 'Birth name',
			kindKo: '본명',
			name: 'Kim Dukman',
			korean: '김덕만',
			hanja: '金德曼',
			meaning: '“Virtue”, with 曼 from the Buddhist names of the house',
			meaningKo: '“덕”. 曼은 왕실의 불교식 이름에서 온 글자',
			layer: 'buddhist',
			truth: 'record'
		},
		{
			kind: 'Royal name',
			kindKo: '왕호',
			name: 'Queen Sunduk',
			korean: '선덕여왕',
			hanja: '善德女王',
			meaning: '“Good Virtue”',
			meaningKo: '“착한 덕”',
			layer: 'royal',
			truth: 'record',
			note: 'Some scholars tie the name to a sutra that foretells a woman named 善德 who will rule: a reading.',
			noteKo: '여인 선덕이 왕이 된다고 예언한 불경과 이 이름을 잇는 학자들이 있다. 해석이다.'
		},
		{
			kind: 'Title',
			kindKo: '칭호',
			name: 'Seongjo Hwanggo',
			korean: '성조황고',
			hanja: '聖祖皇姑',
			meaning: '“Holy-Ancestor Imperial Lady”',
			meaningKo: '“성스러운 조상의 여황”',
			layer: 'title',
			from: 'The people of the country, says the Samguk Sagi.',
			fromKo: '나라 사람들이 올린 칭호라고 삼국사기가 적는다.',
			truth: 'record'
		},
		{
			kind: 'Epithet',
			kindKo: '별명',
			name: 'The Woman King · The Blue Moon',
			korean: '여왕 · 푸른 달',
			layer: 'epithet',
			truth: 'invention'
		}
	],

	jinduk: [
		{
			kind: 'Birth name',
			kindKo: '본명',
			name: 'Kim Sungman',
			korean: '김승만',
			hanja: '金勝曼',
			meaning: 'Śrīmālā, the queen who preaches in the Śrīmālā Sutra',
			meaningKo: '승만. 『승만경』에서 설법하는 왕비의 이름',
			layer: 'buddhist',
			truth: 'record',
			note: 'The name is record; the sutra’s queen is the usual reading of it.',
			noteKo: '이름은 기록이고, 승만경의 왕비로 읽는 건 통설이다.'
		},
		{
			kind: 'Royal name',
			kindKo: '왕호',
			name: 'Queen Jinduk',
			korean: '진덕여왕',
			hanja: '眞德女王',
			meaning: '“True Virtue”',
			meaningKo: '“참된 덕”',
			layer: 'royal',
			truth: 'record'
		}
	],

	jinheung: [
		{
			kind: 'Birth name',
			kindKo: '본명',
			name: 'Sumek',
			korean: '심맥',
			hanja: '深麥 · 彡麥',
			layer: 'sound',
			from: 'A native name, written in characters for its sound. Its meaning is lost.',
			fromKo: '소리로 한자를 빌려 적은 고유어 이름. 뜻은 전하지 않는다.',
			truth: 'record',
			note: 'The Samguk Sagi writes it 彡麥宗, “or 深麥夫”. -jong and -bu are the same honorific suffix for a man, written two ways; the name is the part before it.',
			noteKo: '삼국사기는 삼맥종(彡麥宗), “심맥부(深麥夫)라고도 한다”고 적는다. -종과 -부는 같은 남자 존칭 꼬리말을 두 가지로 적은 것이고, 이름은 그 앞부분이다.'
		},
		{
			kind: 'Royal name',
			kindKo: '왕호',
			name: 'King Jinheung',
			korean: '진흥왕',
			hanja: '眞興王',
			meaning: '“True Rising”',
			meaningKo: '“참되게 일어남”',
			layer: 'royal',
			truth: 'record'
		},
		{
			kind: 'Name in religion',
			kindKo: '법명',
			name: 'Dharma Cloud',
			korean: '법운',
			hanja: '法雲',
			layer: 'buddhist',
			from: 'Himself, when he shaved his head at the end of his life.',
			fromKo: '말년에 머리를 깎고 스스로 지은 이름.',
			truth: 'record'
		},
		{
			kind: 'Epithet',
			kindKo: '별명',
			name: 'The Cloud King',
			korean: '구름왕',
			layer: 'epithet',
			from: 'The chronicle, from Dharma Cloud.',
			fromKo: '이 연대기가 법운에서 따온 이름.',
			truth: 'invention'
		}
	],

	sukhuljong: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Suul',
			korean: '수을',
			hanja: '首乙 · 肅訖',
			meaning: 'Perhaps “the head, the first” (首); a reading',
			meaningKo: '아마도 “으뜸, 머리”(首). 해석이다',
			layer: 'sound',
			truth: 'record',
			note: 'Recorded as Suulbu (首乙夫), and likely the same man as Sukheuljong (肅訖宗), Kim Yushin’s grandfather. -bu and -jong are honorifics, not his name; that the two are one man is most scholars’ reading.',
			noteKo: '수을부(首乙夫)로 기록되었고, 김유신의 외조부 숙흘종(肅訖宗)과 같은 사람일 가능성이 높다. -부와 -종은 이름이 아니라 존칭이다. 둘이 한 사람이라는 건 대다수 학자의 해석이다.'
		},
		{
			kind: 'How he was addressed',
			kindKo: '부르던 말',
			name: 'Suulbu · Lord Suul',
			korean: '수을부 · 수을 공',
			hanja: '首乙夫',
			layer: 'title',
			from: 'His name with the noble man’s suffix. Men of the Council called each other -gong (公), lord.',
			fromKo: '이름에 귀족 남자의 꼬리말을 붙인 것. 화백의 대등들은 서로를 -공(公)이라 불렀다.',
			truth: 'reading',
			note: 'The suffix may have been spoken -maro or -bo. That is a reconstruction, not settled.',
			noteKo: '이 꼬리말은 -마로나 -보로 발음되었을 수 있다. 재구일 뿐, 정설은 아니다.'
		}
	],

	isabu: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Isa',
			korean: '이사',
			hanja: '異斯 · 苔',
			meaning: '“Moss”',
			meaningKo: '“이끼”',
			layer: 'sound',
			truth: 'record',
			note: 'The record writes him two ways: Isabu (異斯夫), spelling the native word by sound, and Taejong (苔宗), translating it: 苔 is moss. -bu and -jong are the suffix.',
			noteKo: '기록은 그를 두 가지로 적는다. 소리로 적은 이사부(異斯夫)와, 뜻으로 옮긴 태종(苔宗). 苔가 이끼다. -부와 -종은 꼬리말이다.'
		},
		{
			kind: 'Record names',
			kindKo: '기록의 이름',
			name: 'Isabu · Taejong',
			korean: '이사부 · 태종',
			hanja: '異斯夫 · 苔宗',
			layer: 'title',
			truth: 'record'
		}
	],

	geochilbu: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Geochil',
			korean: '거칠',
			hanja: '居柒 · 荒',
			meaning: '“Rough”, “Wild”',
			meaningKo: '“거친”',
			layer: 'sound',
			truth: 'record',
			note: 'Recorded as Geochilbu (居柒夫), spelling the native word 거칠- by sound, and Hwangjong (荒宗), translating it: 荒 is rough. -bu and -jong are the suffix.',
			noteKo: '거칠부(居柒夫)는 고유어 거칠-을 소리로, 황종(荒宗)은 뜻으로 옮긴 것이다. 荒이 거칠다. -부와 -종은 꼬리말이다.'
		},
		{
			kind: 'Record names',
			kindKo: '기록의 이름',
			name: 'Geochilbu · Hwangjong',
			korean: '거칠부 · 황종',
			hanja: '居柒夫 · 荒宗',
			layer: 'title',
			truth: 'record'
		}
	],

	noribu: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Kim Nori',
			korean: '김노리',
			layer: 'sound',
			truth: 'invention',
			note: 'The record names King Guhae’s eldest son Nojong (奴宗). Nori, with -bu, is the chronicle’s; the root is kept without the suffix.',
			noteKo: '기록은 구해왕의 맏아들을 노종(奴宗)이라 한다. 노리(-부)는 이 연대기의 이름이고, 꼬리말을 뗀 뿌리만 남겼다.'
		},
		{
			kind: 'Record name',
			kindKo: '기록의 이름',
			name: 'Nojong',
			korean: '노종',
			hanja: '奴宗',
			layer: 'sound',
			truth: 'record'
		}
	],

	chunchu: [
		{
			kind: 'Birth name',
			kindKo: '본명',
			name: 'Kim Chunchu',
			korean: '김춘추',
			hanja: '金春秋',
			meaning: '“Spring and Autumn”: the year, and the name of the chronicle Confucius edited',
			meaningKo: '“봄과 가을”. 한 해, 그리고 공자가 엮은 역사책의 이름',
			layer: 'confucian',
			from: 'His father, who had just named himself Yongchun out of the same book. “That’s a perfectly sane name,” says his mother.',
			fromKo: '바로 그 책에서 스스로 용춘이라는 이름을 지은 아버지가 지어 주었다. 어머니 말로는 “멀쩡한 이름”.',
			truth: 'record',
			note: 'The name is record; that his father took it from the Annals is ours.',
			noteKo: '이름은 기록이고, 아버지가 『춘추』에서 따왔다는 건 창작이다.'
		},
		{
			kind: 'Royal name',
			kindKo: '시호',
			name: 'King Muyeol',
			korean: '무열왕',
			hanja: '武烈王',
			meaning: '“Martial and Blazing”',
			meaningKo: '“굳세고 맹렬함”',
			layer: 'royal',
			truth: 'record'
		},
		{
			kind: 'Temple name',
			kindKo: '묘호',
			name: 'Taejong',
			korean: '태종',
			hanja: '太宗',
			meaning: '“Great Ancestor”, the temple name of Tang’s own Taizong',
			meaningKo: '“큰 마루”. 당 태종과 같은 묘호',
			layer: 'royal',
			truth: 'record',
			note: 'The Samguk Yusa says Tang objected to Silla using it, and Silla kept it.',
			noteKo: '삼국유사는 당이 이 묘호를 문제 삼았으나 신라가 지켰다고 적는다.'
		},
		{
			kind: 'Epithets',
			kindKo: '별명',
			name: 'The Nine-Tailed Fox · The Magenta Devil · The most cunning man in Samhan',
			korean: '구미호 · 자의악마 · 삼한에서 가장 교활한 자',
			layer: 'epithet',
			truth: 'invention'
		}
	],

	chunmyung: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Chunmyung',
			korean: '천명',
			hanja: '天明',
			meaning: '“Heaven’s Light”, the dawn',
			meaningKo: '“하늘의 밝음”, 새벽',
			layer: 'sinic',
			truth: 'record'
		},
		{
			kind: 'Titles',
			kindKo: '칭호',
			name: 'Princess Chunmyung · Lady Chunmyung',
			korean: '천명공주 · 천명부인',
			hanja: '天明公主 · 天明夫人',
			layer: 'title',
			from: '공주 as the king’s daughter; 부인, lady, as a wife. The Samguk Sagi calls her Lady Chunmyung.',
			fromKo: '임금의 딸로서 공주, 아내로서 부인. 삼국사기는 천명부인이라 적는다.',
			truth: 'record'
		}
	],

	munhee: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Munhee',
			korean: '문희',
			hanja: '文姬',
			meaning: '“Lettered Lady”',
			meaningKo: '“글월 아씨”',
			layer: 'sinic',
			truth: 'record'
		},
		{
			kind: 'Childhood name',
			kindKo: '아명',
			name: 'Aji',
			korean: '아지',
			hanja: '阿之',
			layer: 'sound',
			from: 'Her baby name at home, a native word in sound characters.',
			fromKo: '집에서 부르던 아명. 소리로 적은 고유어.',
			truth: 'record',
			note: 'The Samguk Yusa gives both sisters’ small names: Bohee was Ahae (阿海), Munhee was Aji (阿之).',
			noteKo: '삼국유사는 두 자매의 아명을 적는다. 보희는 아해(阿海), 문희는 아지(阿之).'
		},
		{
			kind: 'Royal name',
			kindKo: '왕후호',
			name: 'Queen Munmyung',
			korean: '문명왕후',
			hanja: '文明王后',
			layer: 'royal',
			truth: 'record'
		}
	],

	bohee: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Bohee',
			korean: '보희',
			hanja: '寶姬',
			meaning: '“Treasure Lady”',
			meaningKo: '“보배 아씨”',
			layer: 'sinic',
			truth: 'record'
		},
		{
			kind: 'Childhood name',
			kindKo: '아명',
			name: 'Ahae',
			korean: '아해',
			hanja: '阿海',
			layer: 'sound',
			truth: 'record',
			note: 'Samguk Yusa. 아해 is also the old word for child.',
			noteKo: '삼국유사. 아해는 아이를 뜻하는 옛말이기도 하다.'
		}
	],

	yushin: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Kim Yushin',
			korean: '김유신',
			hanja: '金庾信',
			layer: 'sinic',
			from: 'His father Seohyun. He dreamed of two stars coming down to him on a gyeongjin (庚辰) night; a child may not be named for a day, but 庚 looks like 庾 and 辰 sounds like 信, and a sage of old had been called Yu Xin (庾信). So: Yushin.',
			fromKo: '아버지 서현. 경진(庚辰)일 밤 두 별이 내려오는 꿈을 꾸었다. 날짜로 이름을 지을 수는 없지만 庚은 庾와 닮았고 辰은 信과 소리가 가까우며, 옛 현인에 유신(庾信)이 있었다. 그래서 유신.',
			truth: 'record',
			note: 'Samguk Sagi, Yushin’s biography. One of the first Chinese-style names in the Silla elite.',
			noteKo: '삼국사기 김유신 열전. 신라 귀족 가운데 가장 이른 한자식 이름의 하나.'
		},
		{
			kind: 'Address',
			kindKo: '부르던 말',
			name: 'Yushin-rang · Yushin-gong',
			korean: '유신랑 · 유신공',
			hanja: '庾信郞 · 庾信公',
			layer: 'title',
			from: '-rang (郞), young lord, while he led the hwarang; -gong (公), lord, once he sat with the great.',
			fromKo: '화랑을 이끌던 때는 -랑(郞), 도련님. 높은 자리에 앉은 뒤로는 -공(公).',
			truth: 'record'
		},
		{
			kind: 'Posthumous title',
			kindKo: '추봉',
			name: 'Heungmu Daewang',
			korean: '흥무대왕',
			hanja: '興武大王',
			meaning: '“Great King who Raised the Martial”',
			meaningKo: '“무를 일으킨 대왕”',
			layer: 'royal',
			from: 'Made a king after death, a century and a half later.',
			fromKo: '죽고 백오십여 년 뒤 왕으로 추봉되었다.',
			truth: 'record'
		},
		{
			kind: 'Epithets',
			kindKo: '별명',
			name: 'The Sword of Silla · The Last Prince of Gaya',
			korean: '신라의 도검 · 가야의 마지막 왕자',
			layer: 'epithet',
			truth: 'invention'
		}
	],

	gesomun: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Yeon Gesomun',
			korean: '연개소문',
			hanja: '淵蓋蘇文',
			layer: 'sound',
			truth: 'record',
			note: 'Mostly a native name in sound characters. Some read the surname 淵 (pool) as the Goguryeo word for water, and 蓋蘇文 as a word for iron; readings, not settled.',
			noteKo: '대체로 소리로 적은 고유어 이름이다. 성 淵(못)을 물을 뜻하는 고구려 말로, 蓋蘇文을 쇠를 뜻하는 말로 읽기도 한다. 해석일 뿐 정설은 아니다.'
		},
		{
			kind: 'Name in Chinese books',
			kindKo: '중국 기록의 이름',
			name: 'Quan Gaisuwen',
			korean: '천개소문',
			hanja: '泉蓋蘇文',
			layer: 'meaning',
			from: 'The Tang histories wrote 泉 (spring) for 淵 (pool): 淵 was the personal name of Tang’s founder, Li Yuan, and could not be written.',
			fromKo: '당의 역사책은 淵 대신 泉을 썼다. 淵이 당 고조 이연의 이름이라 쓸 수 없었기 때문이다.',
			truth: 'record'
		},
		{
			kind: 'Name in Japanese books',
			kindKo: '일본 기록의 이름',
			name: 'Irikasumi',
			korean: '이리가수미',
			hanja: '伊梨柯須彌',
			layer: 'sound',
			from: 'The Nihon Shoki spells his name out by sound: the nearest thing we have to how it was said.',
			fromKo: '일본서기가 소리대로 적은 이름. 실제 발음에 가장 가까운 단서.',
			truth: 'record'
		},
		{
			kind: 'Title',
			kindKo: '칭호',
			name: 'Daemangniji',
			korean: '대막리지',
			hanja: '大莫離支',
			meaning: 'Supreme commander',
			meaningKo: '최고 집정',
			layer: 'title',
			truth: 'record'
		},
		{
			kind: 'Epithets',
			kindKo: '별명',
			name: 'The Eternal General · The Red Sun of Pyongyang',
			korean: '영원한 장군 · 평양의 붉은 해',
			layer: 'epithet',
			truth: 'invention'
		}
	],

	euija: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Buyeo Euija',
			korean: '부여의자',
			hanja: '扶餘義慈',
			meaning: '“Righteous and Merciful”',
			meaningKo: '“의롭고 자애로움”',
			layer: 'confucian',
			truth: 'record'
		},
		{
			kind: 'Epithet',
			kindKo: '별명',
			name: 'Zengzi of the East',
			korean: '해동증자',
			hanja: '海東曾子',
			meaning: 'Zengzi was Confucius’ disciple most famous for devotion to his parents',
			meaningKo: '증자는 효로 이름난 공자의 제자',
			layer: 'confucian',
			from: 'His own time, for how he served his parents and loved his brothers.',
			fromKo: '부모를 섬기고 형제와 우애가 깊다 하여 당대 사람들이 붙인 이름.',
			truth: 'record'
		},
		{
			kind: 'What Baekje called its king',
			kindKo: '백제가 임금을 부르던 말',
			name: 'Eraha · Geongilji',
			korean: '어라하 · 건길지',
			hanja: '於羅瑕 · 鞬吉支',
			layer: 'sound',
			from: 'The court said eraha; the common people said geongilji. Both native words, written by sound.',
			fromKo: '지배층은 어라하, 백성은 건길지라 불렀다. 둘 다 소리로 적은 고유어.',
			truth: 'record',
			note: 'Zhou shu (周書), on Baekje.',
			noteKo: '『주서』 백제전.'
		}
	],

	munmu: [
		{
			kind: 'Birth name',
			kindKo: '본명',
			name: 'Kim Bupmin',
			korean: '김법민',
			hanja: '金法敏',
			meaning: '“Quick in the Dharma”',
			meaningKo: '“법에 밝음”',
			layer: 'buddhist',
			truth: 'record'
		},
		{
			kind: 'Royal name',
			kindKo: '시호',
			name: 'King Munmu',
			korean: '문무왕',
			hanja: '文武王',
			meaning: '“Letters and Arms”',
			meaningKo: '“글과 무”',
			layer: 'royal',
			truth: 'record'
		},
		{
			kind: 'Epithet',
			kindKo: '별명',
			name: 'The Dragon of the East Sea',
			korean: '동해의 용',
			layer: 'epithet',
			from: 'He asked to be buried in the sea so he could guard Silla as a dragon.',
			fromKo: '죽어서 용이 되어 나라를 지키겠다며 바다에 묻어 달라 했다.',
			truth: 'legend',
			note: 'The sea burial is in the Samguk Sagi; the dragon is the Samguk Yusa’s.',
			noteKo: '바다 장례는 삼국사기에, 용은 삼국유사에 있다.'
		}
	],

	gildal: [
		{
			kind: 'Name',
			kindKo: '이름',
			name: 'Gildal',
			korean: '길달',
			hanja: '吉達',
			meaning: 'Perhaps “long hill” (달 is an old word for a height); a reading',
			meaningKo: '아마도 “긴 언덕”(달은 높은 곳을 뜻하던 옛말). 해석이다',
			layer: 'sound',
			truth: 'record',
			note: 'The Samguk Yusa keeps his name, as the goblin who ran as a fox.',
			noteKo: '삼국유사가 여우로 달아난 도깨비로 그 이름을 남겼다.'
		}
	]
};

const YUSA = 'Samguk Yusa';

/**
 * Groups: one row per member, by name, for founding circles whose members mostly have no entry
 * of their own. Sources checked against the Samguk Yusa text (2026-12-16).
 */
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
			['Singwi', '신귀간', '神鬼干', '신귀 臣貴, same sound, new characters']
		] as const
	).map(([name, korean, hanja, renamed], i) => ({
		kind: `Headman ${i + 1}`,
		kindKo: `${i + 1}간`,
		name: `${name}-gan`,
		korean,
		hanja,
		layer: 'sound' as const,
		from: `-gan (干) is the headman's title. After his marriage Suro renamed him ${renamed}.`,
		fromKo: `-간(干)은 우두머리의 칭호. 혼인 뒤 수로가 고쳐 준 이름: ${renamed.split(',')[0]}.`,
		truth: 'legend' as const,
		note: `${YUSA}, Garakgukgi (駕洛國記): all nine names and their renaming are in the text.`,
		noteKo: '삼국유사 가락국기. 아홉 이름과 고친 이름이 모두 본문에 있다.'
	})),

	sixgayakings: [
		{
			kind: 'Geumgwan Gaya · Gimhae',
			kindKo: '금관가야 · 김해',
			name: 'King Suro',
			korean: '수로왕',
			hanja: '首露王',
			id: 'suro',
			layer: 'sound',
			from: 'The first of six golden eggs to hatch on Gujibong. Also called Noejil Cheongye (惱窒靑裔).',
			fromKo: '구지봉 황금알 여섯 가운데 처음 깬 이. 뇌질청예(惱窒靑裔)라고도 한다.',
			truth: 'legend',
			note: 'Garakgukgi in the Samguk Yusa. Noejil Cheongye is from Choe Chiwon’s lost life of Iijeong, quoted in the Sinjeung Dongguk Yeoji Seungnam (1530).',
			noteKo: '삼국유사 가락국기. 뇌질청예는 최치원의 『석이정전』(전하지 않음)을 인용한 『신증동국여지승람』에 있다.'
		},
		{
			kind: 'Great Gaya · Goryeong',
			kindKo: '대가야 · 고령',
			name: 'King Ijinasi',
			korean: '이진아시왕',
			hanja: '伊珍阿豉王',
			id: 'ijinasi',
			layer: 'sound',
			from: 'Also Naejin Juji (內珍朱智) and Noejil Juil (惱窒朱日). In Choe Chiwon’s telling, Suro’s elder brother, both sons of the mountain goddess Jeonggyeon Moju (正見母主) and the sky god Ibigaji (夷毗訶之).',
			fromKo: '내진주지(內珍朱智), 뇌질주일(惱窒朱日)이라고도 한다. 최치원의 이야기에선 수로의 형으로, 가야산신 정견모주(正見母主)와 하늘신 이비가지(夷毗訶之)의 아들.',
			truth: 'record',
			note: 'Ijinasi and Naejin Juji: Samguk Sagi, geography of Goryeong, “sixteen reigns, 520 years”. The goddess story: Sinjeung Dongguk Yeoji Seungnam quoting the lost Seogijeongjeon.',
			noteKo: '이진아시와 내진주지는 삼국사기 지리지 고령군조(“16대 520년”). 산신 이야기는 『석이정전』을 인용한 『신증동국여지승람』.'
		},
		{
			kind: 'Ara Gaya · Haman',
			kindKo: '아라가야 · 함안',
			name: 'King Aro',
			korean: '아로왕',
			hanja: '阿露王',
			layer: 'sound',
			truth: 'late',
			note: 'The Garakgukgi says only that the other five “went to be lords of the five Gaya”, unnamed. No early source names Aro; the name follows the -ro of Suro.',
			noteKo: '가락국기는 나머지 다섯이 “다섯 가야의 임금이 되었다”고만 하고 이름은 적지 않는다. 아로는 이른 기록에 없고, 수로의 -로를 따른 이름이다.'
		},
		{
			kind: 'Little Gaya · Goseong',
			kindKo: '소가야 · 고성',
			name: 'King Malro',
			korean: '말로왕',
			hanja: '末露王',
			layer: 'sound',
			truth: 'late',
			note: 'From the Goseong Kim clan genealogy, not an early history.',
			noteKo: '고성 김씨 족보에서 나온 이름. 이른 역사서에는 없다.'
		},
		{
			kind: 'Star Gaya · Seongju',
			kindKo: '성산가야 · 성주',
			name: 'King Byeokro',
			korean: '벽로왕',
			hanja: '碧露王',
			layer: 'sound',
			truth: 'late',
			note: 'No early source. 碧 is from Byeokjin (碧珍), the other name of Seongsan Gaya.',
			noteKo: '이른 기록에 없다. 碧은 성산가야의 다른 이름 벽진(碧珍)에서 왔다.'
		},
		{
			kind: 'Old Peace Gaya · Hamchang',
			kindKo: '고령가야 · 함창',
			name: 'King Goro',
			korean: '고로왕',
			hanja: '古露王',
			layer: 'sound',
			truth: 'late',
			note: 'No early source. 古 is from Goryeong (古寧), the state’s name.',
			noteKo: '이른 기록에 없다. 古는 나라 이름 고령(古寧)에서 왔다.'
		}
	],

	foundingsix: (
		[
			['alpyung', 'Alpyung', '알평', '謁平', 'Yangsan village at Alcheon', '알천 양산촌', 'Pyoam Peak', '표암봉', 'Geupryang', '급량부', 'Lee', '이', null],
			['sobuldori', 'Sobuldori', '소벌도리', '蘇伐都利', 'Goheo village at Dolsan', '돌산 고허촌', 'Hyeongsan', '형산', 'Saryang', '사량부', 'Jeong', '정', 'Choi in the Samguk Sagi'],
			['gurema', 'Gurema', '구례마', '俱禮馬', 'Daesu village at Musan', '무산 대수촌', 'Isan', '이산', 'Jeomnyang (Moryang)', '점량부(모량부)', 'Son', '손', null],
			['jibekho', 'Jibekho', '지백호', '智伯虎', 'Jinji village at Chwisan', '취산 진지촌', 'Hwasan', '화산', 'Bonpi', '본피부', 'Choi', '최', 'Jeong in the Samguk Sagi'],
			['jita', 'Jita', '지타', '祇沱', 'Gari village at Geumsan', '금산 가리촌', 'Myeonghwal Mountain', '명활산', 'Hangi', '한기부', 'Bae', '배', null],
			['hojin', 'Hojin', '호진', '虎珍', 'Goya village at Myeonghwal Mountain', '명활산 고야촌', 'Geumgang Mountain', '금강산', 'Seupbi', '습비부', 'Seol', '설', null]
		] as const
	).map(([id, name, korean, hanja, village, villageKo, peak, peakKo, bu, buKo, clan, clanKo, differs]) => ({
		kind: village,
		kindKo: villageKo,
		name,
		korean,
		hanja,
		id,
		layer: 'sound' as const,
		from: `Came down from the sky onto ${peak}. His village became the ${bu} department, and his line the ${clan} clan.`,
		fromKo: `하늘에서 ${peakKo}에 내려왔다. 그의 마을은 ${buKo}가 되고, 그 핏줄은 ${clanKo}씨가 되었다.`,
		truth: 'legend' as const,
		note: `Samguk Yusa, on Hyeokgeose. The Samguk Sagi names none of the six chiefs, only their villages.${differs ? ` It gives this department to the ${differs.replace(' in the Samguk Sagi', '')}.` : ''}`,
		noteKo: `삼국유사 혁거세왕조. 삼국사기는 여섯 촌장의 이름 없이 마을만 적는다.${differs ? ` 삼국사기는 이 부를 ${differs.startsWith('Choi') ? '최' : '정'}씨로 적는다.` : ''}`
	})),

	tenattendants: [
		{
			kind: 'Attendant',
			kindKo: '신하',
			name: 'Ogan',
			korean: '오간',
			hanja: '烏干',
			id: 'ogan',
			layer: 'sound',
			truth: 'record',
			note: 'Samguk Sagi, Onjo: “with Ogan, Maryeo and the rest, ten retainers, he went south.”',
			noteKo: '삼국사기 온조왕조. “오간·마려 등 열 신하와 함께 남쪽으로 갔다.”'
		},
		{
			kind: 'Attendant',
			kindKo: '신하',
			name: 'Maryeo',
			korean: '마려',
			hanja: '馬黎',
			id: 'maryeo',
			layer: 'sound',
			truth: 'record',
			note: 'Same passage.',
			noteKo: '같은 대목.'
		},
		{
			kind: 'The other eight',
			kindKo: '나머지 여덟',
			name: 'Not recorded',
			korean: '기록 없음',
			layer: 'title',
			from: 'No source names them. Any fuller list of ten is invention.',
			fromKo: '어떤 기록도 이름을 적지 않는다. 열 명을 다 채운 명단은 모두 지어낸 것이다.',
			truth: 'record'
		},
		{
			kind: 'Not of the ten · Right Minister',
			kindKo: '열 신하 아님 · 우보',
			name: 'Eureum',
			korean: '을음',
			hanja: '乙音',
			layer: 'sound',
			from: 'Onjo’s kinsman of his father’s generation, made Right Minister (右輔) in the second year of the reign.',
			fromKo: '온조의 족부(族父). 즉위 2년에 우보(右輔)가 되었다.',
			truth: 'record',
			note: 'Samguk Sagi. Not said to be one of the ten.',
			noteKo: '삼국사기. 열 신하 가운데 하나라고 적혀 있지는 않다.'
		},
		{
			kind: 'Not of the ten · Right Minister',
			kindKo: '열 신하 아님 · 우보',
			name: 'Haeru',
			korean: '해루',
			hanja: '解婁',
			layer: 'sound',
			from: 'A Buyeo man of the North Department, Right Minister after Eureum died, in the forty-first year.',
			fromKo: '북부 사람으로 본디 부여 출신. 41년, 을음이 죽자 우보가 되었다.',
			truth: 'record',
			note: 'Samguk Sagi. Not said to be one of the ten.',
			noteKo: '삼국사기. 열 신하 가운데 하나라고 적혀 있지는 않다.'
		}
	],

	fivechieftains: (
		[
			['Sono', '소노부', '消奴部 · 涓奴部', 'Biryu (沸流)', 'The first royal house, before Gyeru; Song Yang’s people.'],
			['Jeolno', '절노부', '絶奴部', 'Yeonna (椽那)', 'The queens’ house: kings took wives from it.'],
			['Sunno', '순노부', '順奴部', 'Hwanna (桓那)', null],
			['Gwanno', '관노부', '灌奴部', 'Gwanna (貫那)', null],
			['Gyeru', '계루부', '桂婁部', '—', 'Jumong’s own house, the royal one.']
		] as const
	).map(([name, korean, hanja, sagi, from]) => ({
		kind: 'Department',
		kindKo: '부',
		name: `${name} department`,
		korean,
		hanja,
		layer: 'sound' as const,
		from: from ?? undefined,
		truth: 'record' as const,
		note: `Records of the Three Kingdoms (三國志), on Goguryeo; the Book of the Later Han writes 消奴 for 涓奴. The Samguk Sagi’s own name: ${sagi}. No source names the chiefs at the founding; the animal titles (마가, 우가) are Buyeo’s.`,
		noteKo: `『삼국지』 고구려전. 『후한서』는 연노를 소노로 적는다. 삼국사기의 이름은 ${sagi}. 건국 때 족장들의 이름은 어디에도 없고, 마가·우가 같은 짐승 칭호는 부여의 것이다.`
	})),

	jumongcompanions: [
		...(
			[
				['oi', 'Oi', '오이', '烏伊'],
				['mari', 'Mari', '마리', '摩離'],
				['hyupbo', 'Hyupbo', '협보', '陜父']
			] as const
		).map(([id, name, korean, hanja]) => ({
			kind: 'Fled Buyeo with him',
			kindKo: '부여에서 함께 달아난 이',
			name,
			korean,
			hanja,
			id,
			layer: 'sound' as const,
			truth: 'record' as const,
			note: 'Samguk Sagi, King Dongmyeong.',
			noteKo: '삼국사기 동명성왕조.'
		})),
		...(
			[
				['Jaesa', '재사', '再思', 'a hemp robe', '삼베옷', 'Geuk (克)', '극'],
				['Mugol', '무골', '武骨', 'a patched robe', '누더기', 'Jungsil (仲室)', '중실'],
				['Mukgeo', '묵거', '默居', 'a waterweed robe', '마름옷', 'Sosil (少室)', '소실']
			] as const
		).map(([name, korean, hanja, robe, robeKo, clan, clanKo]) => ({
			kind: 'Met at Motun valley',
			kindKo: '모둔곡에서 만난 이',
			name,
			korean,
			hanja,
			layer: 'sinic' as const,
			from: `Found wearing ${robe}; Jumong gave him the surname ${clan}.`,
			fromKo: `${robeKo}을 입고 있었다. 주몽이 ${clanKo}씨 성을 내렸다.`,
			truth: 'record' as const,
			note: 'Samguk Sagi, King Dongmyeong.',
			noteKo: '삼국사기 동명성왕조.'
		}))
	]
};

/** A row from what the person record already holds, for people with no hand-written table. */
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
	if (given)
		push({ kind: 'Birth name', kindKo: '본명', name: given.english, korean: given.korean, hanja: given.hanja });
	for (const s of p.stages ?? []) {
		if (!s.name || s.lookOnly) continue;
		const royal = /^(King|Queen|Emperor|Empress)\b/.test(s.name);
		push({
			kind: royal ? 'Royal name' : s.until != null && s.from == null ? 'Earlier name' : 'Name',
			kindKo: royal ? '왕호' : s.until != null && s.from == null ? '전의 이름' : '이름',
			name: s.name,
			korean: s.korean,
			hanja: s.hanja
		});
	}
	push({ kind: 'Name', kindKo: '이름', name: p.name, korean: p.korean, hanja: p.hanja });
	return rows.length > 1 ? rows : [];
}

