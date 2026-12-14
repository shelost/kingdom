/**
 * Wiki profiles for the languages of the world (Heewon, 2026-12-13: a Languages category and a profile for each,
 * "both the historically accurate language and the language we are choosing for our own purposes here").
 * Every profile keeps the same three layers apart, so no reader mistakes a choice for a finding:
 *   real   what the sources and the scholars say the people spoke (RECORD, or a reading, or nothing at all),
 *   mouth  what the story gives their mouths (CANON when Heewon chose it, PROPOSED until he agrees),
 *   modern the nearest living tongue or dialect, and where it is spoken today.
 * The rules and the reasons are in docs/brain/world/languages.md; the dialect map of the peninsula is in
 * docs/brain/world/koreanic-dialects.md. Names, dates and the cast stay in people.ts.
 *
 * Every claim below is from secondary sources (Wikipedia and the papers it cites, found 2026-12-13) or from general
 * history; none was checked against a primary text. Words are given in the form the record or the reconstruction
 * gives them; a reading is a reading.
 */
import type { Person } from '$lib/people';

/** Where a language stands on the shelf; also the order of the sub-chips. */
export type LanguageShelf = 'koreanic' | 'sinitic' | 'steppe' | 'japonic' | 'far' | 'written';

export const LANGUAGE_SHELVES: readonly { id: LanguageShelf; en: string; ko: string; sub: string; subKo: string; icon: string }[] = [
	{ id: 'koreanic', en: 'Koreanic', ko: '한국어 계통', sub: 'The Samhan’s own speech, and the island’s', subKo: '삼한의 말과 섬의 말', icon: 'forum' },
	{ id: 'written', en: 'Written', ko: '글', sub: 'How the tongues were set down', subKo: '말을 적는 법', icon: 'ink_pen' },
	{ id: 'sinitic', en: 'Sinitic', ko: '중국어 계통', sub: 'The Tang', subKo: '당', icon: 'temple_buddhist' },
	{ id: 'steppe', en: 'North & steppe', ko: '북방', sub: 'Turkic, Mongolic and Tungusic', subKo: '튀르크·몽골·퉁구스', icon: 'cruelty_free' },
	{ id: 'japonic', en: 'Japonic', ko: '일본어 계통', sub: 'Yamato and the peoples it pressed', subKo: '야마토와 그 변방', icon: 'sailing' },
	{ id: 'far', en: 'Far lands', ko: '먼나라', sub: 'Tibet, India, Persia, the Arabs, Rome and the southern seas', subKo: '티베트·인도·페르시아·아랍·로마·남해', icon: 'public' }
];

export interface LanguageSpec {
	shelf: LanguageShelf;
	family: string;
	familyKo: string;
	/** How much is known of the tongue itself as the people spoke it then. */
	evidence: 'attested' | 'fragments' | 'unknown';
	/** `canon` Heewon chose the story’s mouth; `proposed` is ours until he agrees. Absent where no choice is made. */
	decision?: 'canon' | 'proposed';
	/** What the sources and scholars say they really spoke. */
	real: string;
	realKo: string;
	/** What the story gives their mouths. */
	mouth: string;
	mouthKo: string;
	/** The nearest living tongue or dialect and where. */
	modern: string;
	modernKo: string;
	/** Parts of the people and their place on today’s map. */
	variants?: { place: string; placeKo: string; modern: string; modernKo: string }[];
	/** How it was written, if it was. */
	script?: string;
	scriptKo?: string;
}

type K = Person['kingdom'];

type Entry = {
	id: string;
	name: string;
	korean: string;
	hanja?: string;
	title: string;
	tagline: string;
	kingdom: K;
	nature: string;
	natureKo: string;
	words?: { name: string; ko?: string; note: string }[];
	aliases?: string[];
	spec: LanguageSpec;
};

function lang(e: Entry): Person {
	return {
		id: `lang-${e.id}`,
		name: e.name,
		korean: e.korean,
		hanja: e.hanja,
		entity: 'language',
		kingdom: e.kingdom,
		title: e.title,
		tagline: e.tagline,
		nature: e.nature,
		natureKo: e.natureKo,
		examples: e.words?.map((w) => ({ name: w.name, ko: w.ko, note: w.note })),
		aliases: e.aliases ?? [],
		language: e.spec
	};
}

export const LANGUAGE_ENTRIES: Entry[] = [
	// ───────────────────────────── Koreanic ─────────────────────────────
	{
		id: 'koreanic',
		name: 'Koreanic',
		korean: '한국어 계통',
		title: 'The family of the Samhan tongues',
		tagline: 'Korean and Jejueo are all that is left of a family. The old kingdoms’ speech sits somewhere under it, and nobody can say how.',
		kingdom: 'other',
		nature: 'The Samhan peoples shared a world, and probably a family of tongues, but no text in any of them survives from before 668. This page is the roof over the Koreanic profiles: what Korean has descended from, and how the story tells the kingdoms apart by ear.',
		natureKo: '삼한의 겨레는 한 세계를 나눠 썼고 말도 한 갈래였을 것이다. 그러나 668년 이전의 글은 어느 말로도 남아 있지 않다. 이 쪽은 한국어 계통의 지붕이다. 오늘의 한국어가 무엇에서 내려왔는지, 이야기가 나라마다 말씨를 어떻게 갈라 놓았는지를 적는다.',
		aliases: ['Korean language', 'Old Korean', 'Middle Korean', '한국어', '고대 한국어'],
		spec: {
			shelf: 'koreanic',
			family: 'Koreanic',
			familyKo: '한국어 계통',
			evidence: 'fragments',
			decision: 'canon',
			real: 'Koreanic is the family of modern Korean and Jejueo. Its oldest written stage, Old Korean, is the Silla language of the unified age (668–935), known from the hyangga poems, place-name glosses and Chinese-character spellings. Middle Korean follows (10th to 16th century), and Hangul arrives in 1443. For the kingdoms before 668 only names, titles, place-name glosses and some notes in Chinese and Japanese survive, so scholars still disagree on how Goguryeo, Baekje, Silla and Gaya speech were related. Some read all of them as Koreanic. Others see a Koreanic Goguryeo that later displaced Japonic speech in the south, a Japanese–Koguryoic family (Beckwith, whom others criticize), or a Japonic Baekje until Silla’s speech spread (Janhunen).',
			realKo: '한국어 계통은 오늘의 한국어와 제주어의 집안이다. 글로 남은 가장 오랜 단계는 통일신라 시기(668~935)의 고대 한국어로, 향가와 지명 풀이, 한자로 적은 말에서 알 수 있다. 그 뒤가 중세 한국어(10~16세기)이고 훈민정음은 1443년에 나온다. 668년 이전 세 나라의 말은 이름과 관직, 지명 풀이, 중국·일본 기록의 몇 마디뿐이라 고구려·백제·신라·가야의 말이 서로 어떤 사이였는지 학자들도 갈린다. 모두 한국어 계통으로 보는 이도 있고, 고구려는 한국어 계통이며 남쪽의 일본어 계통을 밀어냈다고 보는 이도 있고, 백제는 신라 말이 퍼지기 전까지 일본어 계통이었다고 보는 이도 있다.',
			mouth: 'The story speaks every Samhan people in modern Korean and tells them apart by the regional manner of the land each kingdom lies under today: Baekje as Chungcheong, Silla as Gyeongsang, Goguryeo as the north, Tamla as Jeju. The difference is carried in rhythm, what is said first and what is left out, not in spelled dialect.',
			mouthKo: '이야기는 삼한의 모든 겨레를 오늘의 한국어로 말하게 하고, 나라마다 오늘 그 땅의 지역 말씨로 가른다. 백제는 충청, 신라는 경상, 고구려는 북쪽, 탐라는 제주다. 차이는 사투리 표기가 아니라 가락과 말의 순서, 말하지 않는 것으로 싣는다.',
			modern: 'Korean, with its regional dialects, and Jejueo',
			modernKo: '한국어와 지역 방언, 그리고 제주어'
		}
	},
	{
		id: 'baekje',
		name: 'Baekje language',
		korean: '백제어',
		hanja: '百濟語',
		title: 'Baekje’s tongue',
		tagline: 'Unknown, probably Koreanic, a Buyeo court over a Mahan plain. The story gives it Chungcheong: slow, dry and sideways.',
		kingdom: 'baekje',
		nature: 'Baekje’s kings came from Buyeo and ruled the old Mahan lands of the south-west, so the kingdom may have had two speeches, or one grown from both. Nothing in Baekje’s own tongue survives, and the words that do are Chinese and Japanese notes of how the court sounded.',
		natureKo: '백제의 왕실은 부여에서 왔고 다스린 땅은 옛 마한의 서남쪽이었다. 그래서 말이 둘이었는지, 둘이 섞여 하나가 되었는지 알 수 없다. 백제 사람의 말로 쓴 글은 하나도 남지 않았고, 중국과 일본의 기록에 궁중의 말소리가 몇 마디 적혀 있을 뿐이다.',
		aliases: ['Baekje speech', 'Chungcheong dialect', '충청도 말', '충청도 화법'],
		words: [
			{ name: 'eoraha', ko: '어라하', note: 'The king, in the court’s mouth. Recorded in the Book of Zhou (636).' },
			{ name: 'geongilji', ko: '건길지', note: 'The king, as the common people called him (Book of Zhou).' },
			{ name: 'eoryuk', ko: '어륙', note: 'The queen (Book of Zhou).' },
			{ name: 'damro', ko: '담로', note: 'The royal provinces, each held by a prince or kinsman (Book of Liang, 635). Read from 檐魯.' }
		],
		spec: {
			shelf: 'koreanic',
			family: 'Koreanic (disputed)',
			familyKo: '한국어 계통(논쟁 중)',
			evidence: 'fragments',
			decision: 'canon',
			real: 'No Baekje text survives. The language is read from a few words in the Chinese histories and the Nihon Shoki, and from place-name glosses in the Samguk Sagi. The Book of Liang (635) says Baekje speech was like Goguryeo’s, while the Records of the Three Kingdoms (3rd century) says Mahan, Baekje’s old ground, differed from Buyeo. From this comes the idea (Kōno Rokurō, Kim Bang-han) that the court spoke a Buyeo tongue and the commoners another; Vovin finds the evidence thin. Most scholars take it as a form of Old Korean. Janhunen argues instead that it was Japonic until Koreanic spread from Silla.',
			realKo: '백제의 글은 남은 것이 없다. 중국 사서와 『일본서기』에 적힌 몇 마디, 『삼국사기』 지리지의 지명 풀이에서 거꾸로 짐작할 뿐이다. 『양서』(635)는 백제의 말이 고구려와 같다 하고, 『삼국지』(3세기)는 백제의 옛 터전 마한의 말이 부여와 달랐다고 한다. 그래서 왕실은 부여말을, 백성은 다른 말을 썼다는 설(고노 로쿠로, 김방한)이 나왔으나 보바인은 근거가 얕다고 본다. 대부분은 고대 한국어의 한 갈래로 본다. 야나후넨은 신라 말이 퍼지기 전까지 일본어 계통이었다고 주장한다.',
			mouth: 'Chungcheong (Heewon, 2026-12-12). Baekje talks slow, dry and sideways, and is the best talker in the Samhan at the jab that never lands head-on. A modern habit given to the old kingdom as a loving choice, in rhythm and in what is left unsaid, never in spelling. Sabi, Ungjin and Hanbat all lie in Chungcheong, and Heewon is from Daejeon, the old Hanbat.',
			mouthKo: '충청도(Heewon, 2026-12-12). 백제는 느리고 건조하고 비스듬히 말하며, 정면으로 찌르지 않는 한 방에서는 삼한에서 으뜸가는 입담꾼이다. 옛 나라에 오늘의 버릇을 사랑으로 씌운 것이며, 철자가 아니라 가락과 말하지 않은 것으로 싣는다. 사비·웅진·한밭이 모두 충청에 있고 Heewon은 옛 한밭인 대전 사람이다.',
			modern: 'Chungcheong dialect (Daejeon, Gongju, Buyeo)',
			modernKo: '충청 방언(대전·공주·부여)',
			variants: [
				{ place: 'The court: Sabi, Ungjin, Hanbat', placeKo: '궁중: 사비·웅진·한밭', modern: 'Chungcheong (Buyeo, Gongju, Daejeon)', modernKo: '충청(부여·공주·대전)' },
				{ place: 'The Naepo coast: Asan, Dangjin, Seosan, Hongseong', placeKo: '내포: 아산·당진·서산·홍성', modern: 'West Chungcheong, the Naepo speech', modernKo: '충남 서해안, 내포 말' },
				{ place: 'The southern plain: Iksan, Gwangju, Mahan’s old land', placeKo: '남쪽 들: 익산·광주·옛 마한', modern: 'Jeolla (Jeonbuk, Jeonnam)', modernKo: '전라(전북·전남)' },
				{ place: 'Wirye and Hanseong, Baekje on the Han', placeKo: '위례·한성, 한강의 백제', modern: 'Seoul and Gyeonggi', modernKo: '서울·경기' }
			],
			script: 'Chinese characters (Literary Chinese), the court’s paper; no record of a script for the speech.',
			scriptKo: '한자(한문)로 적었다. 말을 적는 글자는 따로 전하지 않는다.'
		}
	},
	{
		id: 'silla',
		name: 'Silla language',
		korean: '신라어',
		hanja: '新羅語',
		title: 'Silla’s tongue',
		tagline: 'The best attested of the old tongues, and the root of Korean. The story gives it Gyeongsang: few words, and the pitch does the work.',
		kingdom: 'silla',
		nature: 'Silla began as Saro, one of the Jinhan towns, and ended as the kingdom whose speech became the written ground of Korean. Its early rulers bore native titles until about 503, when Jijeung took the Chinese wang.',
		natureKo: '신라는 진한의 한 나라 사로로 시작해, 그 말이 훗날 한국어의 글말 바탕이 되는 나라로 끝났다. 초기 임금은 고유한 칭호를 쓰다가 503년경 지증왕 때 중국식 ‘왕’을 받아들였다.',
		aliases: ['Old Silla', 'Gyeongsang dialect', '경상도 말', '경상도 사투리', '서라벌 말'],
		words: [
			{ name: 'geoseogan', ko: '거서간', note: 'The first title, of Hyeokgeose (Samguk Sagi).' },
			{ name: 'chachaung', ko: '차차웅', note: 'The second title, used by the second king, Namhae (Samguk Sagi).' },
			{ name: 'isageum', ko: '이사금', note: 'The third, for rulers from Yuri (Samguk Sagi).' },
			{ name: 'maripgan', ko: '마립간', note: 'The later title, from Naemul (Samguk Sagi), until wang replaced it.' },
			{ name: 'Seorabeol', ko: '서라벌', note: 'Silla’s capital, today’s Gyeongju. A native name, written in characters by sound.' }
		],
		spec: {
			shelf: 'koreanic',
			family: 'Koreanic',
			familyKo: '한국어 계통',
			evidence: 'fragments',
			decision: 'canon',
			real: 'Old Korean is the language of Silla at its unified stage (668–935), and Middle Korean and modern Korean descend from it. What survives is thin: about twenty-five hyangga poems (fourteen in the Samguk Yusa, eleven in the Life of Gyunyeo), place-name glosses, personal names, and inscriptions in Chinese characters set in Korean order, like the Imsin Oath Stone. Before 668 Silla’s speech is known from names and titles alone. Whether Gaya and Baekje spoke it or something near it is open.',
			realKo: '고대 한국어는 통일신라(668~935)의 말이며 중세 한국어와 오늘의 한국어가 거기서 내려왔다. 남은 것은 적다. 향가 스물다섯 수 안팎(『삼국유사』 열네 수, 『균여전』 열한 수), 지명 풀이, 사람 이름, 그리고 임신서기석처럼 한자를 우리말 순서로 늘어놓은 비문이다. 668년 이전의 신라 말은 이름과 칭호로만 안다. 가야와 백제가 같은 말이나 가까운 말을 썼는지는 열려 있다.',
			mouth: 'Gyeongsang (Heewon, 2026-12-13: Silla “with that dialect”). Gyeongju is Silla’s own Seorabeol, and Gyeongsang is the dialect that kept the pitch accent of Middle Korean, which Seoul lost. The court is smooth and ornate, with Chunchu choosing the shelf the room will hear. The yard and the hwarang are terse and flat, the sentence dropped on the listener like a stone, the warmth underneath. Tell: few words, and the pitch does the work.',
            mouthKo: '경상도(Heewon, 2026-12-13: 신라도 그 사투리). 경주는 신라의 서라벌이고, 경상도는 서울이 잃어버린 중세 한국어의 높낮이를 간직한 말이다. 궁중은 매끄럽고 화려하며 춘추는 방이 들을 선반을 골라 말한다. 마당과 화랑은 짧고 평평하다. 돌덩이 같은 말을 툭 던지되 그 밑에 정이 있다. 표지: 말수는 적고 높낮이가 말한다.',
			modern: 'Gyeongsang dialect (Gyeongju, Daegu, Andong)',
			modernKo: '경상 방언(경주·대구·안동)',
			variants: [
				{ place: 'The court: Seorabeol', placeKo: '궁중: 서라벌', modern: 'Gyeongju', modernKo: '경주' },
				{ place: 'The hwarang yard and the army', placeKo: '화랑의 마당과 군영', modern: 'Gyeongsang, northern Gyeongbuk (Andong)', modernKo: '경상, 경북 북부(안동)' },
				{ place: 'The Han front, Silla’s from 553', placeKo: '한강 전선, 553년부터 신라', modern: 'Seoul and Gyeonggi', modernKo: '서울·경기' }
			],
			script: 'Chinese characters; idu and hyangchal for the speech itself (see Idu and Hyangchal).',
			scriptKo: '한자. 말 자체는 이두와 향찰로 적었다(이두·향찰 참고).'
		}
	},
	{
		id: 'goguryeo',
		name: 'Goguryeo language',
		korean: '고구려어',
		hanja: '高句麗語',
		title: 'Goguryeo’s tongue',
		tagline: 'Koreanic, Japonic or its own: the scholars cannot agree. The story gives it the north, blunt and quick with no cushion.',
		kingdom: 'goguryeo',
		nature: 'Goguryeo lasted longest of the three on the northern plains and was the one the Tang came for. Its stelae are in Literary Chinese; its own speech is left in titles, names and place-name glosses.',
		natureKo: '고구려는 북쪽 벌판에서 세 나라 가운데 가장 오래 버텼고 당이 끝내 찾아온 나라다. 비석은 한문이고 고구려 사람의 말은 칭호와 이름, 지명 풀이에만 남았다.',
		aliases: ['Goguryeo speech', 'Koguryo language', 'northern dialect', '평안도 말', '함경도 말', '북한 말'],
		words: [
			{ name: 'hol / kol', ko: '홀(忽)', note: 'Castle, fortress, as the Samguk Sagi’s place-name glosses are read. Compare Middle Korean kol / hol.' },
			{ name: 'gouliu', ko: '구루(溝漊)', note: '“Castle” in Goguryeo, says the Records of the Three Kingdoms. Beckwith sets it beside Old Japanese kura, “storehouse”.' },
			{ name: 'tal', ko: '달(達)', note: 'Mountain, high ground, in the glosses.' },
			{ name: 'na / no', ko: '나(那·奴)', note: 'Land, plain by a river. The five divisions of early Goguryeo all end in it (so-no, jeol-no and the others).' },
			{ name: 'mangniji', ko: '막리지(莫離支)', note: 'The highest office, held by Yeon Gesomun. The source of the word is not known.' }
		],
		spec: {
			shelf: 'koreanic',
			family: 'Koreanic, Japonic or its own, disputed',
			familyKo: '한국어 계통·일본어 계통·독자 계통(논쟁 중)',
			evidence: 'fragments',
			decision: 'canon',
			real: 'No Goguryeo text survives in Goguryeo’s own tongue. The words are the glosses to Goguryeo place names in the Samguk Sagi, some titles and personal names, and notes in Chinese histories. The Records of the Three Kingdoms say the speech of Goguryeo and Buyeo is alike, and Okjeo’s and Dongye’s largely the same. Scholars split. Vovin and Unger call it an early Koreanic that later displaced Japonic speech in the south. Lee and Ramsey put it between Koreanic and Japonic. Beckwith argues for a Japanese–Koguryoic family; Pellard and Byington criticize his methods. Critics add that the place names with possible Japonic cognates lie south of the Taedong line, outside the kingdom’s northern homeland.',
			realKo: '고구려 사람 자신의 말로 쓴 글은 남지 않았다. 『삼국사기』 지리지의 고구려 지명 풀이와 몇몇 칭호·이름, 중국 사서의 기록이 전부다. 『삼국지』는 고구려와 부여의 말이 같고, 옥저와 동예의 말도 대체로 같다고 한다. 학자들은 갈린다. 보바인과 웅거는 이른 한국어 계통이며 뒤에 남쪽의 일본어 계통을 밀어냈다고 보고, 이기문 등은 한국어와 일본어 사이에 놓으며, 벡위스는 일본–고구려어족을 주장하나 펠라르와 바잉턴이 방법을 비판한다. 일본어와 닮은 지명은 대동강 이남에 있어 고구려의 북쪽 본고장이 아니라는 지적도 있다.',
			mouth: 'The north (Heewon, 2026-12-13: Goguryeo “with a North Korean one”). The late court at Pyongyang speaks Pyeongan: blunt, quick, proud, with no cushion. The marches speak Hamgyeong: the hardest voice in the story, clipped and fast, the end of the word eaten. Pyongyang speech is also the base of today’s North Korean standard, so the story’s Goguryeo sounds like the North’s own.',
			mouthKo: '북쪽(Heewon, 2026-12-13: 고구려는 북한 말씨). 평양의 후기 궁중은 평안도 말을 한다. 직설적이고 빠르고 당당하며 쿠션이 없다. 변경은 함경도 말을 한다. 이야기에서 가장 거센 목소리로, 끊어 치고 빠르고 말끝을 삼킨다. 평양말은 오늘 북한 표준어의 바탕이기도 해서, 이야기의 고구려는 북쪽 사람 귀에도 제 말로 들린다.',
			modern: 'Pyeongan and Hamgyeong dialects (Pyongyang, the north-east)',
			modernKo: '평안·함경 방언(평양, 동북)',
			variants: [
				{ place: 'The late court: Pyongyang, Nakrang, Daedong', placeKo: '후기 궁중: 평양·낙랑·대동', modern: 'Pyeongan (Pyongyang)', modernKo: '평안(평양)' },
				{ place: 'The north and the marches: the Amnok and the Duman', placeKo: '북쪽과 변경: 압록·두만', modern: 'Hamgyeong', modernKo: '함경' },
				{ place: 'The old home: Gungnae (Ji’an), Hwando, Yodong', placeKo: '옛 고향: 국내성·환도·요동', modern: 'None; outside any Korean region (the Goguryeo register at its oldest)', modernKo: '없음. 어느 지방도 아니다(고구려 말투의 가장 오랜 모습)' }
			],
			script: 'Chinese characters (Literary Chinese): the Gwanggaeto stele (414).',
			scriptKo: '한자(한문): 광개토왕비(414).'
		}
	},
	{
		id: 'gaya',
		name: 'Gaya language',
		korean: '가야어',
		hanja: '伽耶語',
		title: 'Gaya’s tongue',
		tagline: 'Silla’s near kin, lost with the confederacy in 562. The story gives the harbour towns the quick, loud speech of the south coast.',
		kingdom: 'gaya',
		nature: 'The Gaya towns of the Nakdong valley grew from Byeonhan and fell to Silla between 532 and 562. They left iron and stoneware and almost no words.',
		natureKo: '낙동강 유역의 가야 나라들은 변한에서 자라 532년에서 562년 사이 신라에 넘어갔다. 쇠와 토기는 남겼으나 말은 거의 남기지 않았다.',
		aliases: ['Gaya speech', 'Gyeongnam dialect', '가야 말', '경남 말'],
		words: [
			{ name: 'Gara / Garak', ko: '가라·가락', note: 'The name of the southern towns, which later spelling turns into Gaya. Read from Garakguk and from Japanese Kara.' },
			{ name: 'Imna', ko: '임나', note: 'The Japanese records’ name for Gaya (Mimana). Gaya’s own name for itself is not known.' }
		],
		spec: {
			shelf: 'koreanic',
			family: 'Koreanic (probably)',
			familyKo: '한국어 계통(아마도)',
			evidence: 'unknown',
			decision: 'canon',
			real: 'Nothing of Gaya speech is written. The Records of the Three Kingdoms say Byeonhan and Jinhan live mixed, with language, law and custom alike, so Gaya (Byeonhan’s heir) spoke probably close to early Silla. Only names survive. The fall of Daegaya in 562 ended any chance of a record.',
			realKo: '가야 말로 쓴 글은 없다. 『삼국지』는 변한과 진한이 섞여 살며 말과 법과 풍속이 비슷하다고 하므로, 변한을 이은 가야의 말은 초기 신라와 가까웠을 것이다. 이름만 남았다. 562년 대가야가 망하며 기록의 길도 닫혔다.',
			mouth: 'The Gyeongnam harbour: quick, loud, sharp at a bargain, a laugh inside the argument, salt and iron on the tongue. They sound like Silla’s cousins who left home. (INVENTION, after the folk image of the south coast; no source was found for Busan.)',
			mouthKo: '경남 포구의 말. 빠르고 크고 흥정에 날카로우며 싸움 속에 웃음이 있고 혀에 소금과 쇠 맛이 난다. 집 떠난 신라의 사촌처럼 들린다. (지어낸 것이다. 남해안의 세간 이미지를 따랐고 부산에 대한 근거는 찾지 못했다.)',
			modern: 'Gyeongnam dialect (Gimhae, Busan); Goryeong and Seongju in Gyeongbuk',
			modernKo: '경남 방언(김해·부산), 경북의 고령·성주',
			variants: [
				{ place: 'Golden Gaya (Gimhae)', placeKo: '금관가야(김해)', modern: 'Gimhae and Busan', modernKo: '김해·부산' },
				{ place: 'Great Gaya (Goryeong)', placeKo: '대가야(고령)', modern: 'Goryeong, Gyeongbuk', modernKo: '경북 고령' },
				{ place: 'Water Gaya (Haman)', placeKo: '아라가야(함안)', modern: 'Haman, Gyeongnam', modernKo: '경남 함안' },
				{ place: 'Star Gaya (Seongju)', placeKo: '성산가야(성주)', modern: 'Seongju, Gyeongbuk', modernKo: '경북 성주' }
			]
		}
	},
	{
		id: 'buyeo',
		name: 'Buyeo language',
		korean: '부여어',
		hanja: '夫餘語',
		title: 'Buyeo’s tongue',
		tagline: 'The mother speech of Goguryeo’s and Baekje’s royal houses, or near it. Nothing of it remains but titles and names.',
		kingdom: 'buyeo',
		nature: 'Buyeo stood on the Songhua plain before Goguryeo, and two kingdoms claimed to descend from it: Jumong’s Goguryeo, and Baekje, which renamed itself Nambuyeo (South Buyeo) in 538.',
		natureKo: '부여는 고구려보다 먼저 쑹화강 벌판에 섰고, 두 나라가 자기들이 부여에서 나왔다고 했다. 주몽의 고구려와, 538년에 이름을 남부여로 고친 백제다.',
		aliases: ['Puyŏ language', 'Buyeo speech', 'Puyo'],
		words: [
			{ name: 'maga', ko: '마가(馬加)', note: 'The horse-lord, one of Buyeo’s four ga (Records of the Three Kingdoms).' },
			{ name: 'uga', ko: '우가(牛加)', note: 'The ox-lord.' },
			{ name: 'jeoga', ko: '저가(豬加)', note: 'The pig-lord.' },
			{ name: 'guga', ko: '구가(狗加)', note: 'The dog-lord. The ga is the Chinese rendering of a Buyeo word for chief; the Buyeo sound is not known.' }
		],
		spec: {
			shelf: 'koreanic',
			family: 'Buyeo (Puyŏ) languages, Koreanic or not: disputed',
			familyKo: '부여 계통(한국어 계통 여부는 논쟁 중)',
			evidence: 'unknown',
			decision: 'proposed',
			real: 'The Records of the Three Kingdoms (Wei book) say Goguryeo’s language and many customs are like Buyeo’s, and that Okjeo and Dongye are close too: one speech family on the northern plains. The Book of Liang says Baekje’s speech was like Goguryeo’s. Nothing but a few titles (the four ga) and names is left. Whether “Puyŏ” was one language, and whether it was Koreanic, is argued; some scholars set it apart from Koreanic altogether.',
			realKo: '『삼국지』 위서는 고구려의 말과 많은 풍속이 부여와 같고 옥저·동예도 가깝다고 한다. 북쪽 벌판의 한 말 계통이라는 뜻이다. 『양서』는 백제의 말이 고구려와 같다 한다. 남은 것은 몇 칭호(네 가)와 이름뿐이다. ‘부여어’가 하나의 말이었는지, 한국어 계통인지는 논쟁이 있고, 한국어 계통과 따로 세우는 학자도 있다.',
			mouth: 'PROPOSED, not canon until Heewon agrees: Buyeo and Jolbon speak the north at its oldest, the Goguryeo register with the least Sinic in it, the founders’ myths in their mouths.',
			mouthKo: '제안(Heewon이 동의하기 전까지 정설 아님). 부여와 졸본은 북쪽 말씨의 가장 오랜 모습으로 말한다. 한자어가 가장 적은 고구려 말투, 입에 창업 신화를 올린 말이다.',
			modern: 'None. For the story’s ear, the Pyeongan and Hamgyeong speech at its hardest',
			modernKo: '없음. 이야기의 귀로는 가장 거센 평안·함경 말',
			variants: [
				{ place: 'Buyeo on the Songhua; Jolbon on the Hun', placeKo: '쑹화강의 부여와 훈강의 졸본', modern: 'The Chinese north-east, outside any Korean region', modernKo: '중국 동북, 어느 한국 지방도 아니다' }
			]
		}
	},
	{
		id: 'ye',
		name: 'Okjeo and Dongye speech',
		korean: '옥저·동예의 말',
		hanja: '沃沮·東濊',
		title: 'The east coast’s speech',
		tagline: 'Close kin of Goguryeo’s tongue, say the Chinese records. The story gives Dongye the quiet of the Gangwon hills and Okjeo the Hamgyeong rasp.',
		kingdom: 'other',
		nature: 'Okjeo and Dongye held the long east coast between the mountains and the sea. Both were taken under Goguryeo, and their tongue is known only as “like Goguryeo’s”.',
		natureKo: '옥저와 동예는 산과 바다 사이 긴 동해안을 차지했다. 둘 다 고구려 밑에 들어갔고, 말은 ‘고구려와 같다’는 한마디로만 전한다.',
		aliases: ['Okjeo language', 'Dongye language', 'Yemaek', '예맥', '동예 말', '옥저 말', '강원도 말'],
		spec: {
			shelf: 'koreanic',
			family: 'Yemaek, near Goguryeo',
			familyKo: '예맥, 고구려 가까이',
			evidence: 'unknown',
			decision: 'proposed',
			real: 'The Records of the Three Kingdoms say Okjeo’s language is on the whole like Goguryeo’s with small differences, and that Dongye’s language, laws and customs are on the whole like Goguryeo’s, though the dress differs. They are the Ye and Maek, whose speech is not recorded.',
			realKo: '『삼국지』는 옥저의 말이 고구려와 대체로 같고 조금 다르다 하고, 동예는 말과 법과 풍속이 대체로 고구려와 같으나 옷이 다르다고 한다. 예와 맥에 속하는 이들이고 말은 남아 있지 않다.',
			mouth: 'PROPOSED. Dongye speaks Gangwon: quiet, long-voweled mountain and sea people who say little, and the silence is not hostile. Okjeo speaks Hamgyeong: clipped and fast. (The Gangwon image is the thinnest of the regional images; our reading.)',
			mouthKo: '제안. 동예는 강원 말을 한다. 조용하고 모음이 긴 산과 바다 사람들이 말을 아끼는데 그 침묵은 적의가 아니다. 옥저는 함경 말을 한다. 끊어 치고 빠르다. (강원의 이미지는 지역 이미지 가운데 근거가 가장 얇다. 우리의 읽기다.)',
			modern: 'Gangwon dialect (Yeongdong) for Dongye; Hamgyeong for Okjeo',
			modernKo: '동예는 강원 방언(영동), 옥저는 함경 방언',
			variants: [
				{ place: 'Dongye (East Ye): the Gangwon coast', placeKo: '동예: 강원 동해안', modern: 'Gangwon, Yeongdong', modernKo: '강원 영동' },
				{ place: 'Okjeo: the Hamgyeong coast', placeKo: '옥저: 함경 동해안', modern: 'Hamgyeong', modernKo: '함경' }
			]
		}
	},
	{
		id: 'jejueo',
		name: 'Jejueo',
		korean: '제주어',
		hanja: '濟州語',
		title: 'Tamla’s tongue, and Jeju’s own',
		tagline: 'Still spoken, barely: the one Korean tongue the others must ask about. The story gives Tamla Jejueo.',
		kingdom: 'tamla',
		nature: 'Tamla was its own kingdom on the island under Halla, sending tribute to Baekje, then Silla and Goryeo. Its speech before the mainland came is unknown. Jejueo today is Koreanic, with old features Seoul lost.',
		natureKo: '탐라는 한라산 아래 섬의 독립한 나라로, 백제·신라·고려에 차례로 조공했다. 뭍의 말이 들어오기 전의 말은 알 수 없다. 오늘의 제주어는 한국어 계통이며 서울이 잃은 옛 모습을 간직하고 있다.',
		aliases: ['Jeju language', 'Jeju dialect', 'Jejumal', '제주 말', '제주말', '제주 사투리', 'Tamla speech', 'Tamna language'],
		words: [
			{ name: 'honjeo opseoye', ko: '혼저옵서예', note: 'The island’s welcome: come at once, you are welcome.' },
			{ name: 'samchun', ko: '삼춘', note: 'Any elder, kin or not, of either sex. The word is “uncle” on the mainland.' },
			{ name: 'gwendang', ko: '괸당', note: 'Kinsfolk, and the web of favour between them.' },
			{ name: 'jomnye', ko: '좀녜', note: 'A woman diver (haenyeo). The haenyeo’s diving craft was inscribed by UNESCO in 2016.' },
			{ name: 'yukji', ko: '육지', note: 'The mainland: “the land”, as against the island.' }
		],
		spec: {
			shelf: 'koreanic',
			family: 'Koreanic (the old Tamna tongue unknown)',
			familyKo: '한국어 계통(옛 탐라 말은 알 수 없음)',
			evidence: 'unknown',
			decision: 'canon',
			real: 'Nothing is recorded of Tamla’s speech before the mainland’s: no consensus, and some have proposed links with other families. Jejueo today is a Koreanic language that keeps Middle Korean features Seoul lost (the vowel ㆍ, “arae-a”) and has loans from Mongolian from the Yuan horse ranches (1273–1374) and from other tongues. Linguists increasingly call it a language in its own right. UNESCO lists it critically endangered (2010). A 2017 paper gives 5,000 to 10,000 speakers, mostly past seventy-five, and one study found it at most about 12% intelligible to mainland speakers.',
			realKo: '탐라가 뭍의 말을 받아들이기 전의 말은 기록이 없다. 합의는 없으며 다른 계통과 이으려는 제안도 있다. 오늘의 제주어는 서울이 잃은 중세 한국어의 모습(아래아 ㆍ)을 간직한 한국어 계통의 말이고, 원 지배기의 목마장(1273~1374)에서 들어온 몽골어와 다른 말의 차용어가 섞여 있다. 독자적인 말로 보는 언어학자가 늘고 있다. 유네스코는 2010년 ‘아주 심각한 위기’로 분류했다. 2017년 논문은 화자를 5천~1만 명으로 보고 대부분 75세가 넘었다고 하며, 한 연구는 뭍 사람이 알아듣는 정도가 많아야 12%라고 했다.',
			mouth: 'Jeju is Jeju (Heewon, 2026-12-13). Jejueo itself, half-unintelligible to the mainlanders: short sentences, no ladder of honorifics, women who decide. Tell: the language the others must ask about.',
			mouthKo: '제주는 제주다(Heewon, 2026-12-13). 제주어 그대로, 뭍 사람은 반쯤 알아듣지 못한다. 짧은 문장, 높임의 사다리가 없고, 결정하는 여자들. 표지: 다른 이들이 물어봐야 하는 말.',
			modern: 'Jejueo, on Jeju Island',
			modernKo: '제주어, 제주도',
			variants: [
				{ place: 'Mugun and the island’s north coast; Mount Halla and its pastures', placeKo: '무군과 섬의 북쪽 해안, 한라산 목장', modern: 'Jejueo (Jeju City, Seogwipo)', modernKo: '제주어(제주시·서귀포)' }
			]
		}
	},

	// ───────────────────────────── Written ─────────────────────────────
	{
		id: 'hanmun',
		name: 'Literary Chinese',
		korean: '한문',
		hanja: '漢文',
		title: 'The Latin of East Asia',
		tagline: 'Written by every court and spoken by none. The Sinic layer of every kingdom’s paper.',
		kingdom: 'other',
		nature: 'The state, the archive and the temple wrote in Literary Chinese from Goguryeo to Yamato. It is the layer the story calls Sinic: where a word is from the court, the monastery or the enemy, it is usually from here.',
		natureKo: '고구려에서 야마토까지 나라와 문서와 절은 한문으로 썼다. 이야기가 ‘한자어’라 부르는 층이 바로 이것이다. 궁중과 절과 적의 말이면 대개 여기서 온다.',
		aliases: ['Classical Chinese', 'Hanmun', 'Kanbun', 'Sinic', '한자어', '한자'],
		words: [
			{ name: '日', ko: '일', note: 'Sun, day. Sino-Korean il keeps the Middle Chinese final -t as -l; Mandarin lost it (rì).' },
			{ name: '國', ko: '국', note: 'Country. Sino-Korean guk keeps the final -k (Mandarin guó; Cantonese gwok).' },
			{ name: '十', ko: '십', note: 'Ten. Sino-Korean sip keeps the final -p (Cantonese sap; Mandarin shí).' }
		],
		spec: {
			shelf: 'written',
			family: 'Sinitic (a written register)',
			familyKo: '중국어 계통(글말)',
			evidence: 'attested',
			real: 'Literary Chinese was the written language of all East Asia: the Gwanggaeto stele (414), the epitaph of Baekje’s King Muryeong (525), Silla’s stelae, the Samguk Sagi, the Nihon Shoki. Read aloud, each people gave the characters its own sounds: Sino-Korean, Sino-Japanese, Sino-Vietnamese. Those readings keep Tang-era Chinese: Sino-Korean 일, 국 and 십 hold the final stops -t, -k and -p that Mandarin lost. Native Korean words and Sino-Korean ones sit together in the dictionary, and the proportion of Sino-Korean is estimated at about 57% of the headwords (see Native words and borrowed ones).',
			realKo: '한문은 동아시아 전체의 글말이었다. 광개토왕비(414), 백제 무령왕릉 지석(525), 신라 비석, 『삼국사기』, 『일본서기』가 모두 그렇다. 소리 내어 읽을 때는 겨레마다 제 소리를 붙였다. 한국 한자음, 일본 한자음, 베트남 한자음이다. 이 읽기들은 당나라 때 중국어를 간직해서, 일·국·십의 받침 ㄹ·ㄱ·ㅂ은 북쪽 표준어가 잃은 -t, -k, -p다. 한자어는 사전 표제어의 57% 안팎으로 어림한다(「우리말과 빌린 말」 참고).',
			mouth: 'The register of the state. The court, the monks, the archivists and the Tang speak it, and a common man who reaches for a Sinic word is climbing. In English it is Latinate (sovereign, dynasty, mandate). The story shows the layer; it does not hide it. See Native words and borrowed ones (CANON, 2026-12-12).',
			mouthKo: '나라의 말투다. 궁중과 승려와 기록관과 당나라가 쓰고, 보통 사람이 한자어를 집으면 올라가려는 것이다. 영어로는 라틴계 낱말(sovereign, dynasty, mandate)이 된다. 이야기는 이 층을 보여 주되 감추지 않는다. 「우리말과 빌린 말」(정설, 2026-12-12) 참고.',
			modern: 'Hanja in Korean writing; kanbun in Japanese; Classical Chinese in Chinese schools',
			modernKo: '한국어의 한자, 일본의 간분(漢文), 중국 학교의 고전 중국어',
			script: 'Chinese characters.',
			scriptKo: '한자.'
		}
	},
	{
		id: 'idu',
		name: 'Idu and Hyangchal',
		korean: '이두·향찰',
		hanja: '吏讀·鄕札',
		title: 'Korean speech in Chinese characters',
		tagline: 'How Silla wrote its own tongue before Hangul: Chinese characters used for the sense, and for the sound.',
		kingdom: 'silla',
		nature: 'Where Literary Chinese is the court’s paper, idu and hyangchal are the clerks’ and the poets’ way of getting the native tongue onto it. They carry the only poems that survive from the old kingdoms.',
		natureKo: '한문이 궁중의 문서라면 이두와 향찰은 서리와 시인이 우리말을 거기에 올리는 법이다. 옛 나라들이 남긴 시는 이것으로 적힌 것뿐이다.',
		aliases: ['Idu', 'Hyangchal', 'Hyangga', 'Seol Chong', 'Imsin Oath Stone', '이두', '향찰', '향가', '임신서기석'],
		spec: {
			shelf: 'written',
			family: 'A way of writing Old Korean',
			familyKo: '고대 한국어를 적는 방법',
			evidence: 'attested',
			real: 'Idu (the clerks’ reading) and hyangchal (village script) write Korean with Chinese characters, some for their sense and some for their sound. Hyangchal carries the hyangga poems of the Samguk Yusa and the Life of Gyunyeo. Tradition credits idu to Seol Chong, though the Imsin Oath Stone (dated 552 or 612) already sets Chinese characters in Korean order, so the habit is older. Hangul replaced them in 1443.',
			realKo: '이두(서리의 읽기)와 향찰(마을 글)은 한자를 뜻으로도 소리로도 써서 우리말을 적는다. 향찰은 『삼국유사』와 『균여전』의 향가를 실었다. 전통은 설총을 이두의 시조로 꼽지만, 임신서기석(552년 또는 612년)이 이미 한자를 우리말 순서로 늘어놓았으니 버릇은 더 오래다. 1443년 훈민정음이 이를 대신했다.',
			mouth: 'Silla’s clerks and poets. In the story it is the way a line of Korean gets into the archive: a hyangga can be shown with its characters and its sound side by side.',
			mouthKo: '신라 서리와 시인의 글이다. 이야기에서는 우리말 한 줄이 기록에 오르는 길이어서, 향가는 한자와 소리를 나란히 보여 줄 수 있다.',
			modern: 'None in use: Hangul (1443) replaced it',
			modernKo: '쓰이지 않는다. 훈민정음(1443)이 대신했다',
			script: 'Chinese characters read by sense or by sound.',
			scriptKo: '한자를 뜻으로, 또는 소리로 읽는다.'
		}
	},

	// ───────────────────────────── Sinitic ─────────────────────────────
	{
		id: 'tang',
		name: 'Tang speech',
		korean: '당나라 말',
		hanja: '唐語',
		title: 'Middle Chinese; in the story, Cantonese',
		tagline: 'Middle Chinese, spoken at Chang’an. The story’s ear is Cantonese, which kept the final stops and the tones.',
		kingdom: 'tang',
		nature: 'Tang Chinese is the one great language of the story that nobody ever recorded. It is rebuilt from rime books, poems and the readings kept in Korea and Japan.',
		natureKo: '당나라 말은 이야기의 큰 말 가운데 누구도 소리를 기록해 두지 않은 유일한 말이다. 운서와 시, 한국과 일본에 남은 읽기에서 다시 세운다.',
		aliases: ['Middle Chinese', 'Tang Chinese', 'Cantonese', 'Yue', 'Xi’an dialect', 'Guanzhong', '중고 중국어', '광둥어', '당어'],
		words: [
			{ name: '唐', ko: '당', note: 'Tang. Cantonese tong4; Mandarin táng; Korean dang.' },
			{ name: '長安', ko: '장안', note: 'Chang’an, the capital. Cantonese coeng4 on1; Mandarin Cháng’ān; Korean Jang’an.' },
			{ name: '李世民', ko: '이세민', note: 'Li Shimin, Taizong. Cantonese lei5 sai3 man4; Mandarin Lǐ Shìmín; Korean I Semin.' },
			{ name: '皇帝', ko: '황제', note: 'Emperor. Cantonese wong4 dai3; Mandarin huángdì; Korean hwangje.' }
		],
		spec: {
			shelf: 'sinitic',
			family: 'Sinitic (Middle Chinese)',
			familyKo: '중국어 계통(중고 중국어)',
			evidence: 'fragments',
			decision: 'canon',
			real: 'The Tang spoke Middle Chinese. Nobody recorded it. It is rebuilt from the Qieyun rime book (601), the rhymes of Tang poems and the readings kept in Korean, Japanese and Vietnamese. It had four tones (level, rising, departing, entering), voiced and voiceless initials, and the final stops -p, -t and -k. The court spoke the Chang’an (Guanzhong) speech; the Qieyun is read by many as a composite of northern and southern standards. In writing: Literary Chinese.',
			realKo: '당나라는 중고 중국어를 말했고 누구도 소리를 기록하지 않았다. 『절운』(601) 같은 운서, 당시의 압운, 한국·일본·베트남에 남은 한자음으로 다시 세운다. 성조는 넷(평·상·거·입), 청탁 초성이 갈리고 받침 -p, -t, -k가 있었다. 궁중은 장안(관중) 말을 썼다. 『절운』은 남북 표준의 종합이라는 해석이 많다. 글은 한문이다.',
			mouth: 'Cantonese, Heewon’s lean (2026-12-13: “either modern Xi’an or Cantonese, probably the latter”). Cantonese kept the final stops and a six-to-nine-tone system close to Middle Chinese, and most Tang poems rhyme better in it. The honest limit: Cantonese does not descend from Chang’an speech. It is a southern cousin that kept more of what the north lost. Xi’an is the court’s own ground, but its speech has lost -p, -t, -k and gone over to the Mandarin tones. If Heewon chooses Xi’an instead, this page and the Tang voices change, nothing else.',
			mouthKo: '광둥어(Heewon의 기울기, 2026-12-13: “시안 사투리나 광둥어, 아마 후자”). 광둥어는 받침 -p, -t, -k와 중고 중국어에 가까운 6~9성 체계를 지켰고 당시(唐詩)의 압운도 대개 이쪽이 더 맞는다. 정직한 한계: 광둥어는 장안 말의 후손이 아니다. 북쪽이 잃은 것을 더 간직한 남쪽 사촌이다. 시안은 궁중의 땅이지만 거기 말은 -p, -t, -k를 잃고 만다린 성조로 넘어갔다. Heewon이 시안으로 정하면 이 쪽과 당나라 목소리만 바뀐다.',
			modern: 'Cantonese (Guangzhou, Hong Kong); the alternative is Xi’an (Guanzhong) speech',
			modernKo: '광둥어(광저우·홍콩). 대안은 시안(관중) 말',
			variants: [
				{ place: 'The court: Chang’an', placeKo: '궁중: 장안', modern: 'Xi’an (Guanzhong), the local descendant; Cantonese in the story', modernKo: '시안(관중)이 땅의 후손, 이야기에서는 광둥어' },
				{ place: 'The eastern capital: Luoyang', placeKo: '동도: 낙양', modern: 'Henan (Central Plains Mandarin)', modernKo: '허난(중원 관화)' },
				{ place: 'The Shandong ports: Dengzhou, Laizhou', placeKo: '산둥 항구: 등주·내주', modern: 'Jiaodong speech (Jiaoliao Mandarin)', modernKo: '자오둥 말(자오랴오 관화)' },
				{ place: 'Yingzhou, the north-east garrison', placeKo: '영주, 동북의 진', modern: 'Chaoyang, Liaoning', modernKo: '랴오닝 차오양' }
			],
			script: 'Chinese characters.',
			scriptKo: '한자.'
		}
	},

	// ───────────────────────────── North & steppe ─────────────────────────────
	{
		id: 'turks',
		name: 'Old Turkic',
		korean: '돌궐어',
		hanja: '突厥語',
		title: 'The Göktürks’ tongue',
		tagline: 'Cut in runes on the stones of the Orkhon. The story speaks the Turks in Turkic.',
		kingdom: 'other',
		nature: 'The Turks held the steppe from the Altai to the Liao, broke in 630 and rose again in 682. Their own voice survives on stones cut a century later, in a runic script of their own.',
		natureKo: '돌궐은 알타이에서 요하까지 초원을 쥐었다가 630년에 꺾이고 682년에 다시 일어났다. 그들 자신의 목소리는 한 세기 뒤 돌에 새긴 자기네 룬 문자로 남았다.',
		aliases: ['Göktürk language', 'Turkic', 'Orkhon Turkic', 'Orkhon script', 'Turkish', '튀르크어', '돌궐 말'],
		words: [
			{ name: 'täŋri', ko: '텡그리', note: 'Sky, god. The Turks’ highest power, and the root of the khan’s title Tengri Qaghan.' },
			{ name: 'qaɣan', ko: '가한', note: 'The ruler, the khagan. Kül Tegin’s stone calls itself the stone of the qaghan.' },
			{ name: 'tegin', ko: '테긴', note: 'Prince, a khan’s son.' },
			{ name: 'bilge', ko: '빌게', note: 'Wise. Bilge Qaghan is “the Wise Khan”.' },
			{ name: 'kök', ko: '괵', note: 'Blue, the sky’s colour. Kök Türk, the Blue Turks (the Göktürks).' },
			{ name: 'at', ko: '아트', note: 'Horse.' }
		],
		spec: {
			shelf: 'steppe',
			family: 'Turkic (East Old Turkic)',
			familyKo: '튀르크어 계통(동부 고대 튀르크어)',
			evidence: 'attested',
			decision: 'canon',
			real: 'The Turks’ own words are on the Orkhon stones: Kül Tegin (732), Bilge Qaghan (735) and Tonyukuk (about the 720s), in the runiform Old Turkic script. These stones come after our story’s years, but they are the Turks speaking for themselves. Orkhon Turkic is the earliest attested dialect of East Old Turkic, with Old Uyghur. Earlier Turkic rulers also used Sogdian for their chancery.',
			realKo: '돌궐 자신의 말은 오르콘 비석에 있다. 퀼 테긴(732), 빌게 가한(735), 톤유쿠크(720년대 무렵), 룬 모양의 고대 튀르크 문자다. 이 비들은 이야기의 때보다 뒤지만 돌궐이 제 입으로 말하는 글이다. 오르콘 튀르크어는 동부 고대 튀르크어 가운데 가장 오래된 방언이고 고대 위구르어가 그 짝이다. 앞선 돌궐 군주들은 문서에 소그드어도 썼다.',
			mouth: 'Turkic (Heewon, 2026-12-13: “turks are turkic”). In the story’s ear, Turkish and the steppe Turkic tongues (Kazakh, Kyrgyz): warm, formal, oath-bound. The Turks at the Tang court, Ashina She’er and the Tiele Qibi Heli, speak it among themselves.',
			mouthKo: '튀르크어(Heewon, 2026-12-13: “돌궐은 튀르크”). 이야기의 귀로는 튀르키예어와 초원의 튀르크어(카자흐어·키르기스어), 따뜻하고 격식 있고 맹세에 매인 말이다. 당 궁중의 튀르크 사람 아사나사이와 철륵 계필하력은 저희끼리 이렇게 말한다.',
			modern: 'The Turkic languages: Turkish, Kazakh, Kyrgyz, Uzbek, Uyghur. The nearest descendant of Old Uyghur is Western Yugur (Yellow Uyghur, Gansu)',
			modernKo: '튀르크어들: 튀르키예어·카자흐어·키르기스어·우즈베크어·위구르어. 고대 위구르어의 가장 가까운 후손은 서부 유구르어(황위구르, 간쑤)',
			script: 'The Old Turkic runiform script.',
			scriptKo: '고대 튀르크 룬 문자.'
		}
	},
	{
		id: 'khitan',
		name: 'Khitan',
		korean: '거란어',
		hanja: '契丹語',
		title: 'A sister of Mongolian',
		tagline: 'Para-Mongolic: an extinct sister branch, not Mongolian’s mother. The story speaks the Khitan in Mongolian.',
		kingdom: 'other',
		nature: 'The Khitan were Tang’s neighbours on the Liao and later Goguryeo’s foes and Balhae’s killers. Their own scripts come only in the tenth century.',
		natureKo: '거란은 요하 일대에서 당의 이웃이었고 훗날 발해를 무너뜨린다. 그들의 글자는 10세기에야 나온다.',
		aliases: ['Khitan language', 'Qidan', 'Mongolian', 'Para-Mongolic', 'Daur', '거란 말', '몽골어'],
		words: [
			{ name: 'хаан · khaan', ko: '칸', note: 'Mongolian: ruler. Mongolian, not Khitan.' },
			{ name: 'тэнгэр · tenger', ko: '텡게르', note: 'Mongolian: sky.' },
			{ name: 'морь · mor’', ko: '모르', note: 'Mongolian: horse.' },
			{ name: 'цагаан · tsagaan', ko: '차간', note: 'Mongolian: white.' },
			{ name: 'хөх · khökh', ko: '회흐', note: 'Mongolian: blue.' }
		],
		spec: {
			shelf: 'steppe',
			family: 'Para-Mongolic',
			familyKo: '준몽골어 계통',
			evidence: 'fragments',
			decision: 'canon',
			real: 'Khitan is classed as Para-Mongolic, an extinct sister branch of Mongolic (Janhunen). Its writing comes late: the Khitan large script (about 920) and small script (about 925), only partly deciphered, so the 7th-century speech is known from what those texts show. Word lists set Khitan nearer to Daur, a modern Mongolic language, than to Mongolian: “night” is suni in both. The Xianbei and Tuoba may be Para-Mongolic too; the evidence is slight.',
			realKo: '거란어는 몽골어의 갈래에서 갈라진 이미 사라진 자매 가지, 곧 준몽골어(야나후넨)로 분류한다. 글은 늦다. 거란 대자(920년경)와 소자(925년경)가 있고 일부만 풀렸으니 7세기의 말은 그 글이 보여 주는 것으로 안다. 낱말 비교표는 거란어가 몽골어보다 다우르어(오늘의 몽골어족 언어)에 더 가깝다고 보며 ‘밤’은 둘 다 suni다. 선비와 탁발도 준몽골어일 수 있으나 증거는 가볍다.',
			mouth: 'Mongolian (Heewon, 2026-12-13: “khitan is mongolia”). A stand-in: the best known living tongue of the family, for the reader’s ear. Daur is the nearest to the Khitan by many lists.',
			mouthKo: '몽골어(Heewon, 2026-12-13: “거란은 몽골”). 같은 계통에서 독자가 가장 잘 아는 살아 있는 말을 빌려 쓴다. 낱말 비교로는 다우르어가 거란에 가장 가깝다고 한다.',
			modern: 'Mongolian (Khalkha); Daur (Inner Mongolia, Heilongjiang) is closest to the Khitan by many lists',
			modernKo: '몽골어(할하). 여러 비교에서 거란에 가장 가까운 것은 다우르어(내몽골·헤이룽장)',
			script: 'None in the 7th century. The Khitan large and small scripts come in the 10th.',
			scriptKo: '7세기에는 없다. 거란 대자·소자는 10세기에 나온다.'
		}
	},
	{
		id: 'mohe',
		name: 'Malgal (Mohe)',
		korean: '말갈어',
		hanja: '靺鞨語',
		title: 'The Malgal tongue',
		tagline: 'Almost nothing of it survives. It was probably Tungusic, the speech of the Jurchen and the Manchu. The story speaks the Malgal in Manchu.',
		kingdom: 'other',
		nature: 'The Malgal were the forest peoples of Manchuria, in seven tribes in the Tang histories. The Sumo on the Songhua founded Balhae with Goguryeo’s remnants in 698; the Heishui of the far north-east are held to be forebears of the Jurchen.',
		natureKo: '말갈은 만주 숲의 겨레로 당 사서에는 일곱 부다. 쑹화강의 속말말갈은 698년 고구려 유민과 함께 발해를 세웠고, 먼 동북의 흑수말갈은 여진의 조상으로 여긴다.',
		aliases: ['Mohe language', 'Malgal language', 'Manchu', 'Tungusic', 'Sushen', 'Jurchen', '만주어', '퉁구스어', '숙신', '여진'],
		words: [
			{ name: 'aisin', ko: '아이신', note: 'Manchu: gold. Aisin Gioro, the “golden” clan of the Qing.' },
			{ name: 'morin', ko: '모린', note: 'Manchu: horse.' },
			{ name: 'alin', ko: '알린', note: 'Manchu: mountain.' },
			{ name: 'bira', ko: '비라', note: 'Manchu: river.' },
			{ name: 'gurun', ko: '구룬', note: 'Manchu: a nation, a state. Manchu words (17th century), not Mohe.' }
		],
		spec: {
			shelf: 'steppe',
			family: 'Tungusic (assumed)',
			familyKo: '퉁구스어 계통(추정)',
			evidence: 'unknown',
			decision: 'canon',
			real: 'The Mohe tongue is poorly known. Tungusic is assumed, because the peoples who later held the same lands, the Jurchen (the Jin dynasty, 1115) and then the Manchu, spoke Tungusic. Whether the Mohe and the Jurchen are the same line is debated. The earlier Sushen of the old records are held to be forebears. Jurchen and Manchu are usually treated as stages of one language.',
			realKo: '말갈의 말은 거의 알려지지 않았다. 같은 땅을 뒤에 차지한 여진(금나라, 1115)과 만주족이 퉁구스어를 썼으므로 퉁구스 계통으로 짐작한다. 말갈과 여진이 같은 줄기인지는 논쟁이 있다. 옛 기록의 숙신은 앞선 조상으로 본다. 여진어와 만주어는 보통 한 말의 두 단계로 본다.',
			mouth: 'Manchu (Heewon, 2026-12-13: “malgal is manchu”). A stand-in from the same land: short, hard, vowel-harmonic, a speech for people who know the forest.',
			mouthKo: '만주어(Heewon, 2026-12-13: “말갈은 만주어”). 같은 땅의 말을 빌려 쓴다. 짧고 단단하며 모음조화가 있어 숲을 아는 사람들의 말이다.',
			modern: 'Manchu (nearly extinct); Xibe in Xinjiang keeps its literary form; Nanai and the other Tungusic tongues of the Amur are living cousins',
			modernKo: '만주어(거의 사라짐). 신장의 시버어가 글말을 잇고, 아무르의 나나이어 등 퉁구스어들이 살아 있는 사촌이다',
			script: 'None known. Manchu script (1599) is Mongolian script adapted.',
			scriptKo: '알려진 것이 없다. 만주 문자(1599)는 몽골 문자를 고친 것이다.'
		}
	},
	{
		id: 'xianbei',
		name: 'Xianbei',
		korean: '선비어',
		hanja: '鮮卑語',
		title: 'The Xianbei tongue',
		tagline: 'The Tuoba and the Tang’s grandmothers. The language is lost, probably Mongolic by kin.',
		kingdom: 'other',
		nature: 'The Xianbei founded the Northern Wei, and the Tang’s house married into their line for generations. Their speech was gone from the courts by the time the Tang rose.',
		natureKo: '선비는 북위를 세웠고 당의 황실은 그 계통과 여러 대에 걸쳐 혼인했다. 당이 일어날 무렵 선비의 말은 궁중에서 사라지고 있었다.',
		aliases: ['Xianbei language', 'Tuoba language', 'Särbi', '탁발', '선비 말'],
		spec: {
			shelf: 'steppe',
			family: 'Para-Mongolic (hypothesis)',
			familyKo: '준몽골어 계통(가설)',
			evidence: 'unknown',
			decision: 'proposed',
			real: 'The language is almost unknown: a few titles and names in Chinese transcription. Para-Mongolic is a hypothesis; the evidence is very sparse.',
			realKo: '말은 거의 알려지지 않았다. 중국어로 옮겨 적은 몇몇 칭호와 이름이 전부다. 준몽골어 계통은 가설이고 증거는 아주 드물다.',
			mouth: 'PROPOSED: treat it as Mongolian-sounding, and let the Tang house’s Xianbei grandmother stay a shadow behind the court’s Chinese, as the Tang and the Turks note says.',
			mouthKo: '제안: 몽골어처럼 들리게 하되, 당 황실의 선비 할머니는 궁중의 한어 뒤의 그림자로 남겨 둔다(「당과 돌궐」 노트의 방식).',
			modern: 'Unknown; Mongolic by hypothesis, so Mongolian by the story’s ear',
			modernKo: '알 수 없음. 가설로는 몽골어 계통이라서 이야기의 귀로는 몽골어'
		}
	},

	// ───────────────────────────── Japonic ─────────────────────────────
	{
		id: 'yamato',
		name: 'Old Japanese',
		korean: '야마토어',
		hanja: '倭語',
		title: 'Yamato’s tongue',
		tagline: 'Japonic, first written by the Nara court in Chinese characters. The story gives Asuka the old Nara speech and Tsukushi the lively Kyushu.',
		kingdom: 'yamato',
		nature: 'Yamato’s court sat at Asuka, and its sea gate was Tsukushi on Kyushu. Japonic is the family of Japanese and the Ryukyuan languages, and some scholars think it once reached the peninsula.',
		natureKo: '야마토의 궁은 아스카에, 바다의 문은 규슈의 쓰쿠시에 있었다. 일본어 계통은 일본어와 류큐어의 집안이며, 한때 한반도에도 닿았다고 보는 학자가 있다.',
		aliases: ['Old Japanese', 'Japonic', 'Japanese', 'Nara dialect', 'Kansai dialect', 'Wa language', '일본어', '왜어'],
		words: [
			{ name: 'ōkimi', ko: '오키미', note: 'The great king, the Yamato ruler’s title before tennō. Written 大王.' },
			{ name: 'kami', ko: '가미', note: 'A god, a spirit. Written 神.' },
			{ name: 'ame', ko: '아메', note: 'Sky, heaven. Written 天.' },
			{ name: 'Yamato', ko: '야마토', note: 'The court’s own name for its land, written 倭 or 大和.' }
		],
		spec: {
			shelf: 'japonic',
			family: 'Japonic',
			familyKo: '일본어 계통',
			evidence: 'attested',
			decision: 'proposed',
			real: 'The earliest long texts are the Kojiki (712), the Nihon Shoki (720) and the Man’yōshū, written in man’yōgana, Chinese characters used for sound. The writers keep eight vowels apart, a reconstruction whose phonetic values are debated; a diphthong reading is now current. The 7th century is the stage before. Japonic is related to the Ryukyuan languages. That Japonic was once spoken on the peninsula (Janhunen, Beckwith) is a hypothesis.',
			realKo: '가장 오랜 긴 글은 『고사기』(712), 『일본서기』(720), 『만엽집』이며 소리를 위해 한자를 쓰는 만요가나로 적었다. 글쓴이들은 모음 여덟을 갈라 적는데 그 소릿값은 논쟁이 있고 이중모음으로 읽는 설이 지금은 우세하다. 7세기는 그 앞 단계다. 일본어 계통은 류큐어와 같은 집안이다. 일본어 계통이 한반도에서도 쓰였다는 설(야나후넨, 벡위스)은 가설이다.',
			mouth: 'PROPOSED, from the regional-mouths note: Asuka, the court, speaks the old central dialect of Nara, the Kansai manner, outspoken and funny. Tsukushi, the Kyushu gate, is the lively and direct one.',
			mouthKo: '제안(「지역의 말씨와 기질」 노트에서). 궁이 있는 아스카는 나라의 옛 중앙 말, 간사이 말씨로, 거침없고 익살맞다. 규슈의 문 쓰쿠시는 활기차고 곧은 말이다.',
			modern: 'Japanese: the Nara (Kinki, Kansai) dialect for the court and Fukuoka and Kyushu speech for Tsukushi; Ryukyuan keeps older features',
			modernKo: '일본어: 궁은 나라(긴키·간사이) 방언, 쓰쿠시는 후쿠오카·규슈 말. 류큐어가 더 옛 모습을 간직한다',
			variants: [
				{ place: 'The court: Asuka', placeKo: '궁: 아스카', modern: 'Nara, Kansai', modernKo: '나라, 간사이' },
				{ place: 'The sea gate: Tsukushi, Tsushima', placeKo: '바다의 문: 쓰쿠시·쓰시마', modern: 'Fukuoka and Kyushu', modernKo: '후쿠오카·규슈' }
			],
			script: 'Chinese characters; man’yōgana for the sound (Nara period).',
			scriptKo: '한자. 소리는 만요가나(나라 시대).'
		}
	},
	{
		id: 'emishi',
		name: 'Emishi speech',
		korean: '에미시의 말',
		hanja: '蝦夷',
		title: 'The tongue of the north-east of Honshu',
		tagline: 'Unknown: Ainu, an Ainu-like speech, or a Japonic one. Proposed for the story: Ainu.',
		kingdom: 'yamato',
		nature: 'The Emishi held Tohoku against Yamato’s armies for centuries. What Yamato’s writers called them tells us how Yamato saw them, not how they spoke.',
		natureKo: '에미시는 야마토의 군대에 맞서 수백 년 동안 도호쿠를 지켰다. 야마토의 글쟁이들이 붙인 이름은 야마토가 그들을 어떻게 보았는지를 알려 줄 뿐 그들이 어떻게 말했는지는 알려 주지 않는다.',
		aliases: ['Emishi language', 'Ainu', 'Ezo', '아이누어', '에조'],
		spec: {
			shelf: 'japonic',
			family: 'Ainu, Japonic, or both: unknown',
			familyKo: '아이누어·일본어 계통·또는 둘 다: 알 수 없음',
			evidence: 'unknown',
			decision: 'proposed',
			real: 'Their speech is unknown. Ainu place names survive from Niigata and Fukushima northward, which suggests some Emishi spoke Ainu or an Ainu-like language; others may have spoken a divergent Japonic, and the Emishi were probably not one people. Scholars warn against saying “the Emishi spoke Ainu” without more.',
			realKo: '말은 알 수 없다. 니가타와 후쿠시마 북쪽에 아이누계 지명이 남아 있어 일부 에미시가 아이누어나 그와 닮은 말을 썼음을 짐작하게 하나, 다른 이들은 갈라진 일본어 계통을 썼을 수 있고 에미시는 한 겨레가 아니었을 것이다. “에미시는 아이누어를 썼다”고 잘라 말하지 말라는 경고가 있다.',
			mouth: 'PROPOSED: Ainu for the story’s ear, the living tongue whose place names cover their land. Ask Heewon before using it as a mouth.',
			mouthKo: '제안: 이야기의 귀로는 아이누어, 그 땅에 지명이 덮여 있는 살아 있는 말이다. 입에 올리기 전에 Heewon에게 물을 것.',
			modern: 'Ainu (critically endangered, Hokkaido); Tohoku dialect for the land',
			modernKo: '아이누어(아주 심각한 위기, 홋카이도). 땅으로는 도호쿠 방언'
		}
	},
	{
		id: 'hayato',
		name: 'Kumaso and Hayato speech',
		korean: '구마소·하야토의 말',
		hanja: '熊襲·隼人',
		title: 'The south Kyushu tongue',
		tagline: 'Unrecorded. Satsuma, the old Hayato country, is still the Japanese the others cannot follow.',
		kingdom: 'yamato',
		nature: 'The Kumaso and the Hayato are named in the Kojiki and the Nihon Shoki as the peoples of southern Kyushu whom Yamato pressed into its rule. The Hayato rose in 720.',
		natureKo: '구마소와 하야토는 『고사기』와 『일본서기』에서 야마토가 지배 아래로 눌러 넣은 규슈 남쪽의 겨레로 나온다. 하야토는 720년에 일어났다.',
		aliases: ['Kumaso language', 'Hayato language', 'Satsuma dialect', 'Kagoshima dialect', '사쓰마 방언', '가고시마 말'],
		spec: {
			shelf: 'japonic',
			family: 'Unknown (not checked: no source found)',
			familyKo: '알 수 없음(확인 못 함: 근거를 찾지 못했다)',
			evidence: 'unknown',
			decision: 'proposed',
			real: 'Nothing is recorded of how they spoke, and no source for their language was found. Whether it was a divergent Japonic or something else is not settled.',
			realKo: '어떻게 말했는지 기록이 없고 말에 대한 근거도 찾지 못했다. 갈라져 나간 일본어 계통이었는지 다른 것이었는지는 정해지지 않았다.',
			mouth: 'PROPOSED: Satsuma speech (Kagoshima), the folk image of the hardest Japanese for other Japanese to follow, for the Hayato; Kumamoto speech for the Kumaso.',
			mouthKo: '제안: 하야토에게는 다른 일본인도 알아듣기 가장 어렵다는 세간의 이미지가 붙은 사쓰마(가고시마) 말, 구마소에게는 구마모토 말.',
			modern: 'Kagoshima (Satsuma) dialect for the Hayato; Kumamoto dialect for the Kumaso',
			modernKo: '하야토는 가고시마(사쓰마) 방언, 구마소는 구마모토 방언'
		}
	},

	// ───────────────────────────── Far lands ─────────────────────────────
	{
		id: 'tibetan',
		name: 'Old Tibetan',
		korean: '티베트어',
		hanja: '吐蕃語',
		title: 'The Tubo tongue',
		tagline: 'Spelled with a script made in the 7th century, and spelled the same way today. The story speaks Lhasa Tibetan.',
		kingdom: 'other',
		nature: 'Tubo rose under Songtsen Gampo, took a Tang bride in 641 and a script from India. The spelling froze while the speech moved on.',
		natureKo: '토번은 송첸감포 아래 일어나 641년 당의 공주를 맞고 인도에서 문자를 들여왔다. 철자는 굳었고 말은 흘러갔다.',
		aliases: ['Tibetan', 'Old Tibetan', 'Tubo language', 'Lhasa Tibetan', '티베트어', '토번어'],
		words: [
			{ name: 'btsan-po', ko: '짼포', note: 'The emperor’s title (tsenpo).' },
			{ name: 'lha', ko: '라', note: 'A god. The tamed mountain spirits of Padmasambhava are lha.' },
			{ name: 'jo-bo', ko: '조워', note: 'Lord. The Jowo is the Buddha image the Tang bride brought.' },
			{ name: 'bod', ko: '뵈', note: 'Tibet. Tubo is the Tang rendering of it.' }
		],
		spec: {
			shelf: 'far',
			family: 'Tibetic (Sino-Tibetan)',
			familyKo: '티베트어 계통(한장어족)',
			evidence: 'attested',
			decision: 'proposed',
			real: 'Tradition has Songtsen Gampo send Thonmi Sambhota to India, where he made the Tibetan script on an Indian model, in the 640s. Old Tibetan survives in the Dunhuang manuscripts and on pillars, such as the Zhol pillar (764) and the bilingual Sino-Tibetan treaty pillar at Lhasa (821–822). The spelling froze, while the speech lost its consonant clusters and gained tones; Tibetans still write letters the 7th century pronounced.',
			realKo: '전승은 송첸감포가 톤미 삼보타를 인도로 보내 640년대에 인도 문자를 본떠 티베트 문자를 만들게 했다고 한다. 고대 티베트어는 둔황 문서와 비석, 곧 졸 비(764)와 라싸의 한장 회맹비(821~822)에 남았다. 철자는 굳었고 말은 자음 무리를 잃고 성조를 얻었다. 티베트 사람은 지금도 7세기에 소리 나던 글자를 쓴다.',
			mouth: 'PROPOSED: Lhasa Tibetan, with the old spelling in the written lines.',
			mouthKo: '제안: 라싸 티베트어, 글로 쓴 줄은 옛 철자로.',
			modern: 'Standard Tibetan (Lhasa); Amdo and Ladakhi keep older consonant clusters',
			modernKo: '표준 티베트어(라싸). 암도와 라다크어가 옛 자음 무리를 더 간직한다',
			script: 'The Tibetan script, from an Indian (Brahmi-derived) model.',
			scriptKo: '인도(브라흐미 계열) 문자를 본뜬 티베트 문자.'
		}
	},
	{
		id: 'sanskrit',
		name: 'Sanskrit and the Indian vernaculars',
		korean: '산스크리트와 인도의 말',
		hanja: '梵語',
		title: 'The learned tongue of Cheonchuk',
		tagline: 'Sanskrit for the sutras and Prakrits in the street. It reached Korea in Chinese dress.',
		kingdom: 'other',
		nature: 'Cheonchuk is the land of the Buddha and of Nalanda, where Xuanzang studied from 637 to 642. Sanskrit stands to Korean Buddhism as Greek stands to English thought.',
		natureKo: '천축은 부처의 땅이며 현장이 637년에서 642년까지 공부한 날란다의 땅이다. 한국 불교에 산스크리트는 영어의 사고에 그리스어가 서 있는 자리와 같다.',
		aliases: ['Sanskrit', 'Pali', 'Prakrit', 'Hindi', 'Bengali', '산스크리트', '범어', '팔리어'],
		words: [
			{ name: 'bodhisattva', ko: '보살', note: 'An awakened being. Reached Korea as 菩薩 (bosal).' },
			{ name: 'nirvāṇa', ko: '열반', note: 'The blowing out. 涅槃 (yeolban).' },
			{ name: 'kṣaṇa', ko: '찰나', note: 'A moment. 剎那 (challa).' },
			{ name: 'śarīra', ko: '사리', note: 'The relics. 舍利 (sari).' }
		],
		spec: {
			shelf: 'far',
			family: 'Indo-Aryan',
			familyKo: '인도·아리아어 계통',
			evidence: 'attested',
			decision: 'proposed',
			real: 'Sanskrit was the learned and liturgical language of Buddhist and Brahmin scholars at places like Nalanda. Pali held the Theravada texts, and the Prakrits were the Middle Indo-Aryan tongues of the street. In Korea Sanskrit came through Chinese Buddhist texts, so its words arrive in Sinic dress: 보살, 열반, 찰나, 사리 (see Native words and borrowed ones). The Silla monk Hyecho travelled through India in 723–727.',
			realKo: '산스크리트는 날란다 같은 곳의 불교·브라만 학자들의 학문과 예식의 말이었다. 팔리어는 상좌부 경전을 담았고 프라크리트는 길거리의 중세 인도·아리아어였다. 한국에는 중국어로 옮긴 불경을 통해 들어와서 낱말이 한자어 옷을 입고 온다. 보살, 열반, 찰나, 사리다(「우리말과 빌린 말」 참고). 신라 승려 혜초는 723~727년에 인도를 다녔다.',
			mouth: 'PROPOSED: Sanskrit for the learned and temple register (the Greek of Heewon’s analogy), and a Middle Indo-Aryan vernacular for the street.',
			mouthKo: '제안: 학문과 절의 말투에는 산스크리트(Heewon의 비유 속 그리스어), 거리에는 중세 인도·아리아어.',
			modern: 'Sanskrit survives in liturgy; Hindi–Urdu for the Kannauj heartland, Bengali and Magahi or Maithili toward Nalanda',
			modernKo: '산스크리트는 예식에 남아 있다. 카나우지 일대는 힌디·우르두어, 날란다 쪽은 벵골어와 마가히·마이틸리어',
			script: 'Brahmi-derived scripts.',
			scriptKo: '브라흐미 계열 문자.'
		}
	},
	{
		id: 'persian',
		name: 'Persian and Sogdian',
		korean: '페르시아말과 소그드어',
		hanja: '波斯語',
		title: 'Pasa’s tongues',
		tagline: 'Middle Persian at the Sasanians’ court and Sogdian on the Silk Road. Yaghnobi is Sogdian’s last child.',
		kingdom: 'other',
		nature: 'Sasanian Persia fell to the Arabs in 651, and its heirs sought refuge at the Tang court. Sogdian merchants kept the Silk Road moving and filled the markets of Chang’an.',
		natureKo: '사산조 페르시아는 651년 아랍에 무너지고 그 후손은 당 궁중에 몸을 의탁했다. 소그드 상인들은 비단길을 움직였고 장안의 장터를 채웠다.',
		aliases: ['Persian', 'Middle Persian', 'Pahlavi', 'Sogdian', 'Yaghnobi', 'Dari', '페르시아어', '소그드어', '팔라비어'],
		words: [
			{ name: 'šāhān šāh', ko: '샤한샤', note: 'King of kings, the Sasanian title.' },
			{ name: 'Ērān-šahr', ko: '에란샤르', note: 'The land of the Iranians.' },
			{ name: 'mihr', ko: '미흐르', note: 'Mithra, the sun and the bond of a covenant.' },
			{ name: 'dēn', ko: '덴', note: 'Religion, law, the way of Zoroaster.' }
		],
		spec: {
			shelf: 'far',
			family: 'Iranian (Western: Middle Persian; Eastern: Sogdian)',
			familyKo: '이란어 계통(서부: 중세 페르시아어, 동부: 소그드어)',
			evidence: 'attested',
			decision: 'proposed',
			real: 'Sasanian Persia wrote and spoke Middle Persian (Pahlavi), in a script of its own. Early New Persian (Dari) grows after the 7th century. Sogdian, an Eastern Iranian tongue, was the Silk Road’s trading language, and Sogdian merchants lived in Chang’an and across the Tarim basin.',
			realKo: '사산조 페르시아는 중세 페르시아어(팔라비어)를 제 문자로 쓰고 말했다. 초기 신페르시아어(다리어)는 7세기 이후 자란다. 동이란어인 소그드어는 비단길의 장사 말이었고 소그드 상인은 장안과 타림 분지 곳곳에 살았다.',
			mouth: 'PROPOSED: Persian for the court, Sogdian for the caravans.',
			mouthKo: '제안: 궁중에는 페르시아어, 대상에는 소그드어.',
			modern: 'Persian (Farsi, Dari, Tajik); Yaghnobi, in the Yaghnob valley of Tajikistan, is the living descendant of a Sogdian dialect',
			modernKo: '페르시아어(파르시·다리·타지크어). 타지키스탄 야그노브 골짜기의 야그노브어가 소그드어 방언의 살아 있는 후손이다',
			script: 'The Pahlavi script; the Sogdian script, whose descendants write Mongolian and Manchu.',
			scriptKo: '팔라비 문자. 소그드 문자는 후손이 몽골·만주 문자가 된다.'
		}
	},
	{
		id: 'arabic',
		name: 'Arabic',
		korean: '아랍어',
		hanja: '大食語',
		title: 'The Daesik’s tongue',
		tagline: 'The Quran’s Arabic, spoken in the Hejaz. The Tang called the Arabs Dashi, Daesik in Korean.',
		kingdom: 'other',
		nature: 'The Arabs came out of the Hejaz within a generation of 632 and held Syria, Egypt and Persia by 651. In the same year they sent an embassy to the Tang.',
		natureKo: '아랍은 632년 뒤 한 세대 안에 히자즈에서 나와 651년에는 시리아와 이집트와 페르시아를 쥐었다. 같은 해 당에 사신을 보냈다.',
		aliases: ['Arabic', 'Quranic Arabic', 'Hejazi Arabic', 'Dashi', '아랍어', '대식어'],
		words: [
			{ name: 'salām', ko: '살람', note: 'Peace.' },
			{ name: 'Allāh', ko: '알라', note: 'God.' },
			{ name: 'khalīfa', ko: '칼리파', note: 'Successor: the head of the community after the Prophet.' },
			{ name: 'qalam', ko: '칼람', note: 'The pen.' },
			{ name: 'baḥr', ko: '바흐르', note: 'The sea.' }
		],
		spec: {
			shelf: 'far',
			family: 'Semitic',
			familyKo: '셈어 계통',
			evidence: 'attested',
			decision: 'proposed',
			real: 'The Quran’s Arabic is the language of 7th-century Mecca and Medina, and with the Umayyad caliphate (661–750) it spread over Syria, Egypt and Persia. The Tang called the Arabs Dashi, a word taken from Persian. Written in Arabic script, itself a descendant of the Nabataean.',
			realKo: '꾸란의 아랍어는 7세기 메카와 메디나의 말이며 우마이야 칼리파조(661~750)와 함께 시리아·이집트·페르시아로 퍼졌다. 당은 아랍을 페르시아어에서 따온 말로 다시(大食)라 불렀다. 나바테아 문자의 후손인 아랍 문자로 쓴다.',
			mouth: 'PROPOSED: Hejazi, the speech of Mecca and Medina, for talk; the formal Quranic Arabic for scripture and law.',
			mouthKo: '제안: 말에는 메카와 메디나의 히자즈 말, 경전과 법에는 격식 있는 꾸란 아랍어.',
			modern: 'Modern Standard Arabic (written); Hejazi Arabic (Mecca, Medina, Jeddah)',
			modernKo: '현대 표준 아랍어(글말), 히자즈 아랍어(메카·메디나·제다)',
			script: 'The Arabic script.',
			scriptKo: '아랍 문자.'
		}
	},
	{
		id: 'greek',
		name: 'Greek',
		korean: '그리스어',
		hanja: '拂菻語',
		title: 'Bulim’s tongue',
		tagline: 'Greek in the east of Rome, where Latin had given way. The learned tongue of Heewon’s analogy.',
		kingdom: 'other',
		nature: 'The Tang called the Eastern Roman Empire Fulin, Bulim in Korean. It called itself Roman, and spoke Greek.',
		natureKo: '당은 동로마를 불름(拂菻)이라 했다. 스스로는 로마라 했고 말은 그리스어였다.',
		aliases: ['Greek', 'Byzantine Greek', 'Medieval Greek', 'Fulin', '그리스어', '불름어'],
		words: [
			{ name: 'basileús', ko: '바실레우스', note: 'King, emperor. Heraclius took it as his title in 629, in place of Latin augustus.' },
			{ name: 'Rhōmaîoi', ko: '로마이오이', note: 'The Romans: what the Byzantines called themselves.' },
			{ name: 'lógos', ko: '로고스', note: 'Word, reason.' },
			{ name: 'kýrios', ko: '키리오스', note: 'Lord.' }
		],
		spec: {
			shelf: 'far',
			family: 'Hellenic',
			familyKo: '그리스어 계통',
			evidence: 'attested',
			decision: 'proposed',
			real: 'In the Eastern Roman (Byzantine) Empire Greek took the place of Latin as the state’s language in the 7th century, under Heraclius (610–641). Chinese histories call the empire Fulin. This is Medieval Greek, the heir of the Koine.',
			realKo: '동로마(비잔티움) 제국에서 그리스어는 7세기 헤라클리우스(610~641) 때 라틴어를 대신해 나라의 말이 되었다. 중국 사서는 이 나라를 불름이라 했다. 코이네를 이은 중세 그리스어다.',
			mouth: 'PROPOSED: Greek for the imperial and learned register. In Heewon’s analogy, Greek in English stands where Sanskrit stands in Korean.',
			mouthKo: '제안: 황실과 학문의 말투에는 그리스어. Heewon의 비유에서 영어의 그리스어는 한국어의 산스크리트 자리에 선다.',
			modern: 'Modern Greek',
			modernKo: '현대 그리스어',
			script: 'The Greek script.',
			scriptKo: '그리스 문자.'
		}
	},
	{
		id: 'malay',
		name: 'Old Malay and the southern tongues',
		korean: '옛 말레이어',
		hanja: '南洋語',
		title: 'Namyang’s tongues',
		tagline: 'Srivijaya’s Old Malay, cut in stone in 683, beside Khmer and Cham.',
		kingdom: 'other',
		nature: 'The Southern Seas are the harbours of Srivijaya and the kingdoms of the Mekong and the Cham coast. Their tongues are the oldest of their families to be written down.',
		natureKo: '남해는 스리위자야의 항구와 메콩의 나라들과 참 해안이다. 이들의 말은 각자 집안에서 가장 일찍 글로 남았다.',
		aliases: ['Old Malay', 'Malay', 'Khmer', 'Cham', 'Srivijaya', '말레이어', '크메르어', '참어'],
		words: [
			{ name: 'dapunta hyang', ko: '다푼타 향', note: 'A sacred lord: the title of Srivijaya’s founder in the Kedukan Bukit stone.' },
			{ name: 'vanua', ko: '바누아', note: 'Land, country. Today’s benua, “continent”.' },
			{ name: 'siddhayatra', ko: '싯다야트라', note: 'A sacred journey: the stone’s own Sanskrit word for the king’s voyage.' }
		],
		spec: {
			shelf: 'far',
			family: 'Austronesian (Malayic, Chamic) and Austroasiatic (Khmer)',
			familyKo: '오스트로네시아어 계통(말레이·참), 오스트로아시아어 계통(크메르)',
			evidence: 'attested',
			decision: 'proposed',
			real: 'Old Malay is the language of Srivijaya’s inscriptions: the Kedukan Bukit stone (dated 605 Saka, 683 CE) near Palembang, in a Pallava script, and others such as Kota Kapur and Telaga Batu. Sources differ by a year on the date. Old Khmer is written from Chenla (an Angkor Borei inscription of 611), and Cham from Champa.',
			realKo: '옛 말레이어는 스리위자야 비문의 말이다. 팔렘방 가까운 케두칸 부킷 비(사카력 605, 서기 683)가 팔라바 문자로 적혔고 코타 카푸르와 텔라가 바투 같은 비도 있다. 연대는 자료에 따라 한 해 어긋난다. 옛 크메르어는 첸라에서(앙코르 보레이 비문 611년), 참어는 참파에서 적혔다.',
			mouth: 'PROPOSED: Malay for Srivijaya’s harbours, and Sanskrit for the temple.',
			mouthKo: '제안: 스리위자야의 항구에는 말레이어, 절에는 산스크리트.',
			modern: 'Malay and Indonesian; Palembang Malay in South Sumatra; Khmer in Cambodia; Cham in Vietnam and Cambodia',
			modernKo: '말레이어·인도네시아어, 남수마트라의 팔렘방 말레이어, 캄보디아의 크메르어, 베트남·캄보디아의 참어',
			script: 'Pallava-derived scripts.',
			scriptKo: '팔라바 계열 문자.'
		}
	}
];

export const LANGUAGE_PROFILES: Person[] = LANGUAGE_ENTRIES.map(lang);
