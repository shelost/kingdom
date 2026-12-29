import raw from '$lib/data/concept.json';

/**
 * Concept art made in Midjourney: the images Heewon starred there, shown on the Concept tab of `/images`.
 * The list is `src/lib/data/concept.json`; the files are in the R2 bucket `kingforall-concept`, one object per `file`.
 * These are studies, not canon stills: nothing here feeds the chronicle or the wiki.
 */
export type ConceptKind = 'character' | 'scene';

export type ConceptArt = {
	/** Slug, unique: lower-case, hyphens, subject first (`yushin-oath-01`). */
	id: string;
	title: string;
	ko?: string;
	kind: ConceptKind;
	/** Who or what it shows, in words: "Kim Yushin", "Sabi at night". */
	subject: string;
	/** For a character: the id in `src/lib/people.ts`, when there is one. */
	person?: string;
	/** The story year the picture shows (negative for BC). Left out when it is not known. */
	year?: number;
	/** The age it hangs in (an id in `CONCEPT_ERAS`), when the year alone does not say: myths, folk gods, undated scenes. */
	era?: string;
	/** The sub-era inside that age, by id. */
	sub?: string;
	/** Hidden tags, never printed on a tile: what the picture is about (ids in `CONCEPT_THEMES`). */
	themes?: string[];
	/** Hidden tags: the nations in it (ids in `CONCEPT_NATIONS`). */
	nations?: string[];
	/** Hidden tags: every named character in it, by cast id; `person` is the main one and comes first. */
	people?: string[];
	/** The look it was painted in, when it was made in one on purpose (ids in `CONCEPT_STYLES`). */
	styles?: string[];
	/** The chronicle episode it belongs to, by its English title in story.json: "Hwangsan Field". */
	episode?: string;
	/** Object name in the concept bucket, once the image is saved there: `yushin-oath-01.jpg`. */
	file?: string;
	/** A path on the site (`static/concept/…`) for a picture not in the bucket yet. Drop it once `file` is set. */
	local?: string;
	/** The public image URL it came from. Shown as it is until `file` is set, then kept as the source. */
	url?: string;
	/** The model that made it, read off the prompt by `scripts/concept-prompts.mjs`: "Midjourney V8.2". */
	model?: string;
	/** `width / height`, so the grid holds the tile's shape before the image loads. */
	ratio?: number;
	/** Heewon's grade, 1 (weak) to 5 (the look to aim for). Set on the page by right-click; agents read it here. */
	grade?: 1 | 2 | 3 | 4 | 5;
	/** Removed from the page by Heewon. The entry and its file are kept, so the choice can be undone. */
	hidden?: boolean;
	/**
	 * A liked clip animated from this still (Midjourney Animate or Kling), as an object in the concept
	 * bucket: `video/<id>.mp4`. The wall plays it while the pointer rests on the still. Set by
	 * `scripts/concept-video.mjs`, which matches a clip to its still by its first frame.
	 */
	video?: string;
};

export const CONCEPT_KINDS: { id: ConceptKind; en: string; ko: string }[] = [
	{ id: 'character', en: 'Characters', ko: '인물' },
	{ id: 'scene', en: 'Scenes', ko: '장면' }
];

export const CONCEPT_ART = raw as ConceptArt[];

/** The concept bucket's public host (R2 `kingforall-concept`, made 2026-12-17). The pictures are not in the repo. */
export const CONCEPT_BUCKET = 'https://pub-7cb5f7ec7ba043729413fd996830c04a.r2.dev';
/**
 * In a build the pictures come through our own origin (`/r2c/…`, proxied to the bucket in `vercel.json`),
 * because some networks sink `r2.dev` in DNS. In dev they come straight from the bucket.
 */
const CONCEPT_BASE = import.meta.env?.DEV ? CONCEPT_BUCKET : '/r2c';

/** Where an entry's image is served from: the bucket if it is saved there, else the site itself, else its public URL. */
export function conceptSrc(a: ConceptArt): string | null {
	if (a.file) return `${CONCEPT_BASE}/${a.file}`;
	return a.local ?? a.url ?? null;
}

/**
 * The clips live in a bucket of their own (R2 `kingforall-video`, made 2026-12-20), apart from the pictures;
 * in a build they come through `/r2v/…` (proxied in `vercel.json`), in dev straight from the bucket.
 */
export const VIDEO_BUCKET = 'https://pub-ec047d81e4c449a1958b30aaa0cdda63.r2.dev';
const VIDEO_BASE = import.meta.env?.DEV ? VIDEO_BUCKET : '/r2v';

/** Where an entry's clip is served from, when it has one (`video` is its file name in the video bucket). */
export function conceptVideo(a: ConceptArt): string | null {
	return a.video ? `${VIDEO_BASE}/${a.video}` : null;
}

/**
 * The full-size files to save, always through our own origin (proxied in `vercel.json`, and in dev
 * by `vite.config.ts`): the video bucket sends no CORS headers, so a cross-origin fetch of it fails.
 */
export function conceptFileHref(a: ConceptArt): string | null {
	return a.file ? `/r2c/${a.file}` : (a.local ?? a.url ?? null);
}
export function conceptVideoHref(a: ConceptArt): string | null {
	return a.video ? `/r2v/${a.video}` : null;
}

/** The Midjourney job and image index an entry came from, read off its `url`. */
export function conceptJob(a: ConceptArt): { job: string; index: number } | null {
	const m = a.url?.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/\d+_(\d+)/i);
	return m ? { job: m[1], index: Number(m[2]) } : null;
}

/** The picture's own page on midjourney.com (opens only for the account that made it). */
export function conceptJobLink(a: ConceptArt): string | null {
	const j = conceptJob(a);
	return j ? `https://www.midjourney.com/jobs/${j.job}?index=${j.index}` : null;
}

/**
 * The full Midjourney prompt behind each picture, by entry id (`concept-prompts.json`, read out of
 * the PNGs by `scripts/concept-prompts.mjs`). Loaded only when someone asks, since it is large.
 */
let prompts: Promise<Record<string, string>> | null = null;
export async function conceptPrompt(a: ConceptArt): Promise<string | null> {
	prompts ??= import('$lib/data/concept-prompts.json').then((m) => m.default as Record<string, string>);
	return (await prompts)[a.id] ?? null;
}

/** What Midjourney says of a picture's job (`concept-mj.json`, read from the logged-in archive). */
export type ConceptMj = {
	/** `<job id>/<image index>`. */
	job: string;
	/** The day the job ran. */
	made: string;
	/** Set when the job was not a plain generation: `edit`, `inpaint`, `outpaint`, `upscale`, `retexture`. */
	kind?: string;
	/** The prompt of the Midjourney video job behind the hung clip, when the clip came from Midjourney. */
	clip?: string;
	clipJob?: string;
	clipNote?: string;
};
/** A reference image copied into the concept bucket as `refs/<code>.jpg`; `job` when it is itself a Midjourney picture. */
export type ConceptRef = { w: number; h: number; job?: string };

let mjMeta: Promise<Record<string, ConceptMj>> | null = null;
let mjRefs: Promise<Record<string, ConceptRef>> | null = null;
export async function conceptMj(a: ConceptArt): Promise<ConceptMj | null> {
	mjMeta ??= import('$lib/data/concept-mj.json').then((m) => m.default as Record<string, ConceptMj>);
	return (await mjMeta)[a.id] ?? null;
}
export async function conceptRefs(): Promise<Record<string, ConceptRef>> {
	mjRefs ??= import('$lib/data/concept-refs.json').then((m) => m.default as Record<string, ConceptRef>);
	return mjRefs;
}
/** Where a reference image (by its `s.mj.run` code) is served from. */
export const conceptRefSrc = (code: string) => `${CONCEPT_BASE}/refs/${code}.jpg`;

/** One image named in a command: its `s.mj.run` code (or a full URL when it is not a short link) and its `::` weight. */
export type MjImage = { code: string | null; url: string; weight?: string };
/** A Midjourney command taken apart. */
export type MjCommand = {
	/** Images placed before the words (image prompts). */
	images: MjImage[];
	text: string;
	/** Every `--name value`, in order; image-taking ones also carry their images. */
	params: { name: string; value: string; images: MjImage[] }[];
};
const MJ_IMAGE = /^(https?:\/\/\S+?)(?:::([\d.]+))?$/;
function mjImages(words: string[]): { images: MjImage[]; rest: string[] } {
	const images: MjImage[] = [];
	const rest: string[] = [];
	for (let i = 0; i < words.length; i++) {
		const m = words[i].match(MJ_IMAGE);
		if (m) {
			let weight = m[2];
			if (!weight && /^::[\d.]+$/.test(words[i + 1] ?? '')) weight = words[++i].slice(2);
			const code = m[1].match(/s\.mj\.run\/([A-Za-z0-9_-]+)/)?.[1] ?? null;
			images.push({ code, url: m[1], weight });
		} else rest.push(words[i]);
	}
	return { images, rest };
}
export function parseMjCommand(cmd: string): MjCommand {
	const [head, ...parts] = cmd.trim().split(/\s--(?=[a-z])/);
	const words = head.trim().split(/\s+/);
	let lead = 0;
	while (lead < words.length && (MJ_IMAGE.test(words[lead]) || /^::[\d.]+$/.test(words[lead]))) lead++;
	const { images } = mjImages(words.slice(0, lead));
	const params = parts.map((p) => {
		const [name, ...v] = p.trim().split(/\s+/);
		const { images, rest } = mjImages(v);
		return { name, value: rest.join(' '), images };
	});
	return { images, text: words.slice(lead).join(' '), params };
}

/**
 * The ages the gallery's story order walks through. The twelve ages are Heewon's (2026-12-16); each
 * names the era of the Bonpuri Cycle it belongs to (`docs/brain/world/the-seven-eras.md`), and may be
 * cut into sub-eras. A picture is placed by its `era` and `sub` when it has them, else by its year.
 */
export type ConceptSub = { id: string; en: string; ko: string; from?: number; to?: number };
export type ConceptEra = {
	id: string;
	en: string;
	ko: string;
	/** The years it covers, as the page prints them. */
	span: string;
	/** Which of the Bonpuri Cycle's seven eras it sits in. */
	cycle: string;
	cycleKo: string;
	line: string;
	lineKo: string;
	/** Years that fall here when an entry names no era. Mythic ages have none: they are named outright. */
	from?: number;
	to?: number;
	subs?: ConceptSub[];
};

export const CONCEPT_ERAS: ConceptEra[] = [
	{
		id: 'primordial',
		en: 'Primordial Age',
		ko: '태초',
		span: 'Before the count of years',
		cycle: 'Bonpuri Cycle 1–2 · Creation and the primordial chaos',
		cycleKo: '본풀이 1–2 · 천지개벽과 혼돈',
		line: 'Heaven and earth come apart. Two houses of gods come down to draw the lines.',
		lineKo: '하늘과 땅이 갈라지고, 두 무리의 신이 내려와 금을 긋는다.',
		subs: [
			{ id: 'opening', en: 'The opening of heaven and earth', ko: '천지개벽' },
			{ id: 'greatwar', en: 'The Great War: the Heaven–Earth King comes down', ko: '큰 싸움: 천지왕이 내려오다' },
			{ id: 'hwanung', en: 'Hwanung on Mount Taebaek', ko: '태백산의 환웅' }
		]
	},
	{
		id: 'folk',
		en: 'Folk Tales',
		ko: '옛이야기',
		span: 'In any age',
		cycle: 'Bonpuri Cycle 3 · The folk gods',
		cycleKo: '본풀이 3 · 무속의 신들',
		line: 'Not a stretch of time but a shelf: the gods and rites that belong to every age.',
		lineKo: '한 시대가 아니라 선반이다. 어느 때에나 있는 신과 굿.',
		subs: [
			{ id: 'dead', en: 'The Land of the Dead', ko: '저승' },
			{ id: 'garden', en: 'The Western Flower Field', ko: '서천꽃밭' },
			{ id: 'sky', en: 'Sky and sea', ko: '하늘과 바다' },
			{ id: 'rites', en: 'Rites and seasons', ko: '굿과 명절' }
		]
	},
	{
		id: 'firstkingdom',
		en: 'First Kingdom',
		ko: '첫 나라',
		span: '2333 – 108 BC',
		cycle: 'Bonpuri Cycle 4 · The early human era',
		cycleKo: '본풀이 4 · 사람의 첫 시대',
		line: 'Dangun sets a throne at Asadal and becomes the Wanggeom, the king for all.',
		lineKo: '단군이 아사달에 나라를 열고 왕검이 된다.',
		from: -3000,
		to: -108
	},
	{
		id: 'descent',
		en: 'Descent of the Gods',
		ko: '신들의 강림',
		span: '69 BC – AD 48',
		cycle: 'Bonpuri Cycle 5 · The proto-kingdoms',
		cycleKo: '본풀이 5 · 여러 나라의 시작',
		line: 'A chariot of five dragons, an egg in a stable, a white horse at a well, a red sail from the sea.',
		lineKo: '다섯 용의 수레, 마구간의 알, 우물가의 흰 말, 바다에서 온 붉은 돛.',
		subs: [
			{ id: 'north', en: 'Buyeo and Goguryeo: Haemosu, Yuhwa, Jumong', ko: '부여와 고구려: 해모수, 유화, 주몽' },
			{ id: 'silla', en: 'Silla: the egg at Najeong', ko: '신라: 나정의 알' },
			{ id: 'gaya', en: 'Gaya: Suro and the princess from the sea', ko: '가야: 수로와 바다에서 온 공주' }
		]
	},
	{
		id: 'tribes',
		en: 'Early Tribes',
		ko: '여러 부족',
		span: '18 BC – AD 100',
		cycle: 'Bonpuri Cycle 5 · The proto-kingdoms',
		cycleKo: '본풀이 5 · 여러 나라의 시작',
		line: 'Baekje by its river, Nakrang and its drum, three gods out of the ground on Tamla, the wolf’s children on the steppe.',
		lineKo: '강가의 백제, 낙랑과 북, 탐라의 땅에서 솟은 세 신, 초원의 이리 자손.'
	},
	{
		id: 'kings',
		en: 'Great Kings',
		ko: '큰 임금들',
		span: '100 – 539',
		cycle: 'Bonpuri Cycle 6 · The Three Kingdoms',
		cycleKo: '본풀이 6 · 삼국',
		line: 'Three kingdoms hold all of Samhan. Gwanggeto rides the frozen north.',
		lineKo: '세 나라가 삼한을 나누어 쥔다. 광개토가 얼어붙은 북쪽을 달린다.',
		from: 100,
		to: 539
	},
	{
		id: 'hwarang',
		en: 'The First Hwarang',
		ko: '첫 화랑',
		span: '540 – 631',
		cycle: 'Bonpuri Cycle 6 · The Three Kingdoms',
		cycleKo: '본풀이 6 · 삼국',
		line: 'Sadaham fasts by a grave. Two lovers run. A boy is born under seven stars and prays in a cave for a sword.',
		lineKo: '사다함은 무덤 곁에서 곡기를 끊고, 두 연인은 달아나고, 일곱 별 아래 태어난 아이는 굴에서 칼을 빈다.',
		from: 540,
		to: 631,
		subs: [
			{ id: 'first', en: 'Sadaham, Mishil and the old court', ko: '사다함, 미실, 옛 조정', from: 540, to: 594 },
			{ id: 'yushin', en: 'The boy and the stars', ko: '소년과 별', from: 595, to: 631 },
			{ id: 'abroad', en: 'Meanwhile, in Baekje and Goguryeo', ko: '그 무렵 백제와 고구려' }
		]
	},
	{
		id: 'queen',
		en: 'The Woman King',
		ko: '여왕',
		span: '632 – 647',
		cycle: 'Bonpuri Cycle 7 · The Unification Wars',
		cycleKo: '본풀이 7 · 삼한일통',
		line: 'Sunduk takes the crown; Gesomun takes the north; Euija takes forty forts.',
		lineKo: '선덕이 왕관을 쓰고, 개소문이 북쪽을 쥐고, 의자가 마흔 성을 빼앗는다.',
		from: 632,
		to: 647,
		subs: [
			{ id: 'court', en: 'The queen’s court', ko: '여왕의 조정', from: 632, to: 641 },
			{ id: 'storm', en: 'Daeya, the coup in the north, Ansi', ko: '대야성, 북쪽의 정변, 안시', from: 642, to: 646 },
			{ id: 'bidam', en: 'Bidam’s revolt', ko: '비담의 난', from: 647, to: 647 }
		]
	},
	{
		id: 'kingfall',
		en: 'Kingfall',
		ko: '왕들의 몰락',
		span: '648 – 668',
		cycle: 'Bonpuri Cycle 7 · The Unification Wars',
		cycleKo: '본풀이 7 · 삼한일통',
		line: 'The armada crosses. Five thousand stand at Hwangsan. The ships burn on the White River. Pyongyang opens its gates.',
		lineKo: '바다 건너 군함이 온다. 황산벌에 오천이 선다. 백강에서 배들이 탄다. 평양이 문을 연다.',
		from: 648,
		to: 668,
		subs: [
			{ id: 'eve', en: 'Before the armada', ko: '군함이 오기 전', from: 648, to: 659 },
			{ id: 'west', en: 'The court and the generals of the West', ko: '서쪽 나라의 조정과 장수들' },
			{ id: 'baekje', en: 'The fall of Baekje', ko: '백제가 무너지다', from: 660, to: 660 },
			{ id: 'river', en: 'The White River', ko: '백강', from: 661, to: 663 },
			{ id: 'goguryeo', en: 'The fall of Goguryeo', ko: '고구려가 무너지다', from: 664, to: 668 }
		]
	},
	{
		id: 'finalwar',
		en: 'The Final War',
		ko: '마지막 싸움',
		span: '669 – 676',
		cycle: 'Bonpuri Cycle 7 · The Unification Wars',
		cycleKo: '본풀이 7 · 삼한일통',
		line: 'Silla turns on the West: the riders at Maeso, the ships at Gibeolpo.',
		lineKo: '신라가 서쪽 나라와 맞선다. 매소의 기병, 기벌포의 배.',
		from: 669,
		to: 676
	},
	{
		id: 'northsouth',
		en: 'North & South',
		ko: '남과 북',
		span: '677 – 895',
		cycle: 'After the Cycle',
		cycleKo: '본풀이 뒤',
		line: 'A king is buried in the sea. In a northern cave, something begins again.',
		lineKo: '한 임금이 바다에 묻힌다. 북쪽 굴에서는 무언가 다시 시작된다.',
		from: 677,
		to: 895
	},
	{
		id: 'godking',
		en: 'The God King',
		ko: '신왕',
		span: '896 – 918',
		cycle: 'After the Cycle',
		cycleKo: '본풀이 뒤',
		line: 'A monk calls himself the Buddha to come, and his general takes the throne.',
		lineKo: '한 승려가 스스로 미륵이라 하고, 그의 장수가 왕위에 오른다.',
		from: 896,
		to: 918
	},
	{
		id: 'after',
		en: 'After the Kingdoms',
		ko: '그 뒤의 나라',
		span: '919 – 1989',
		cycle: 'After the Cycle',
		cycleKo: '본풀이 뒤',
		line: 'Goryeo, Joseon, the colony and the republic: the same land, still waiting for its king.',
		lineKo: '고려, 조선, 식민지와 공화국. 같은 땅이 아직 제 임금을 기다린다.',
		from: 919,
		to: 9999,
		subs: [
			{ id: 'goryeo', en: 'Goryeo', ko: '고려', from: 919, to: 1391 },
			{ id: 'joseon', en: 'Joseon', ko: '조선', from: 1392, to: 1896 },
			{ id: 'empire', en: 'The empire and the colony', ko: '대한제국과 식민지', from: 1897, to: 1945 },
			{ id: 'republic', en: 'The republic', ko: '공화국', from: 1946, to: 9999 }
		]
	}
];

/** Where a picture hangs in story order: its age and sub-era by position, or -1 when it is not placed. */
export function conceptPlace(a: ConceptArt): { era: number; sub: number } {
	let era = a.era ? CONCEPT_ERAS.findIndex((e) => e.id === a.era) : -1;
	if (era < 0 && a.year != null)
		era = CONCEPT_ERAS.findIndex((e) => e.from != null && a.year! >= e.from && a.year! <= (e.to ?? e.from));
	if (era < 0) return { era: -1, sub: -1 };
	const subs = CONCEPT_ERAS[era].subs ?? [];
	let sub = a.sub ? subs.findIndex((s) => s.id === a.sub) : -1;
	if (sub < 0 && a.year != null) sub = subs.findIndex((s) => s.from != null && a.year! >= s.from && a.year! <= (s.to ?? s.from));
	return { era, sub };
}

/** The hidden tags of a picture, as the page offers them for sorting and filtering. An agent's list (2026-12-17). */
export type ConceptTag = { id: string; en: string; ko: string };
export const CONCEPT_THEMES: ConceptTag[] = [
	{ id: 'gods', en: 'Gods and spirits', ko: '신과 넋' },
	{ id: 'war', en: 'War', ko: '싸움' },
	{ id: 'love', en: 'Love', ko: '사랑' },
	{ id: 'death', en: 'Death and grief', ko: '죽음과 슬픔' },
	{ id: 'court', en: 'Court and power', ko: '조정과 권력' },
	{ id: 'rite', en: 'Rites', ko: '굿과 제사' },
	{ id: 'founding', en: 'Foundings', ko: '나라를 세움' },
	{ id: 'training', en: 'Training and exile', ko: '수련과 유배' },
	{ id: 'omen', en: 'Omens', ko: '징조' },
	{ id: 'sea', en: 'The sea', ko: '바다' },
	{ id: 'foreign', en: 'Foreign lands', ko: '바깥 나라' },
	{ id: 'family', en: 'Home and family', ko: '집과 식구' },
	{ id: 'place', en: 'Places', ko: '곳' },
	{ id: 'freedom', en: 'Freedom and resistance', ko: '독립과 저항' }
];
/** Looks a set of pictures was painted in on purpose. The tag names the inspiration, never who made the picture. */
export const CONCEPT_STYLES: ConceptTag[] = [{ id: 'alex-ross', en: 'Alex Ross', ko: '알렉스 로스' }];
export const CONCEPT_NATIONS: ConceptTag[] = [
	{ id: 'joseon', en: 'Old Joseon', ko: '고조선' },
	{ id: 'buyeo', en: 'Buyeo', ko: '부여' },
	{ id: 'goguryeo', en: 'Goguryeo', ko: '고구려' },
	{ id: 'baekje', en: 'Baekje', ko: '백제' },
	{ id: 'silla', en: 'Silla', ko: '신라' },
	{ id: 'gaya', en: 'Gaya', ko: '가야' },
	{ id: 'nakrang', en: 'Nakrang', ko: '낙랑' },
	{ id: 'tamla', en: 'Tamla', ko: '탐라' },
	{ id: 'balhae', en: 'Balhae', ko: '발해' },
	{ id: 'taebong', en: 'Taebong', ko: '태봉' },
	{ id: 'laterbaekje', en: 'Later Baekje', ko: '후백제' },
	{ id: 'goryeo', en: 'Goryeo', ko: '고려' },
	{ id: 'joseon-dynasty', en: 'Joseon', ko: '조선' },
	{ id: 'korea', en: 'Modern Korea', ko: '근현대 한국' },
	{ id: 'sui', en: 'Sui', ko: '수' },
	{ id: 'tang', en: 'Tang', ko: '당' },
	{ id: 'yamato', en: 'Yamato', ko: '왜' },
	{ id: 'turks', en: 'The Turks', ko: '돌궐' }
];

/**
 * The historical period a picture belongs to, for its label and for the nation view's columns.
 * The cut follows the story's own eras (`era-proto`, `era-three`, `era-northsouth`) and the usual
 * Korean periods after them. An agent's cut (2026-12-17), open to change. A year places a picture
 * when it has one; myths and folk tales (the primordial and folk ages) are the Myth shelf whatever
 * their year; a picture with only an age falls back on `CONCEPT_ERA_PERIOD`.
 */
export type ConceptPeriod = { id: string; en: string; ko: string; span: string; from?: number; to?: number };
export const CONCEPT_PERIODS: ConceptPeriod[] = [
	{ id: 'myth', en: 'Myth', ko: '신화', span: 'Before the count of years' },
	{ id: 'oldjoseon', en: 'Old Joseon', ko: '고조선', span: '2333 – 108 BC', from: -9999, to: -108 },
	{ id: 'proto', en: 'Proto–Three Kingdoms', ko: '원삼국', span: '107 BC – AD 99', from: -107, to: 99 },
	{ id: 'three', en: 'Three Kingdoms', ko: '삼국 시대', span: '100 – 676', from: 100, to: 676 },
	{ id: 'northsouth', en: 'North–South States', ko: '남북국', span: '677 – 891', from: 677, to: 891 },
	{ id: 'latethree', en: 'Later Three Kingdoms', ko: '후삼국', span: '892 – 917', from: 892, to: 917 },
	{ id: 'goryeo', en: 'Goryeo', ko: '고려', span: '918 – 1391', from: 918, to: 1391 },
	{ id: 'joseon', en: 'Joseon', ko: '조선', span: '1392 – 1909', from: 1392, to: 1909 },
	{ id: 'modern', en: 'Modern Korea', ko: '근현대', span: '1910 – 1989', from: 1910, to: 9999 }
];

const CONCEPT_ERA_PERIOD: Record<string, string> = {
	primordial: 'myth',
	folk: 'myth',
	firstkingdom: 'oldjoseon',
	descent: 'proto',
	tribes: 'proto',
	kings: 'three',
	hwarang: 'three',
	queen: 'three',
	kingfall: 'three',
	finalwar: 'three',
	northsouth: 'northsouth',
	godking: 'latethree',
	after: 'goryeo'
};

/** The id of a picture's period, or null when neither its year nor its age places it. */
export function conceptPeriod(a: ConceptArt): string | null {
	if (a.era === 'primordial' || a.era === 'folk') return 'myth';
	if (a.year != null) {
		const p = CONCEPT_PERIODS.find((x) => x.from != null && a.year! >= x.from && a.year! <= x.to!);
		if (p) return p.id;
	}
	return (a.era && CONCEPT_ERA_PERIOD[a.era]) || null;
}

/**
 * The nation view's columns, which change with the period: three Korean kingdoms, the other Korean
 * lands and the foreign nations in the age of the Three Kingdoms; Silla and Balhae after the wars;
 * and so on. A period with no entry here (Myth) has no nations to sort.
 */
export type ConceptColumn = { id: string; en: string; ko: string; nations?: string[]; rest?: 'korean' | 'foreign' };
const OTHER_KOREAN: ConceptColumn = { id: 'korean', en: 'Other Korean lands', ko: '그 밖의 땅', rest: 'korean' };
const FOREIGN: ConceptColumn = { id: 'foreign', en: 'Foreign nations', ko: '바깥 나라', rest: 'foreign' };
export const CONCEPT_COLUMNS: Record<string, ConceptColumn[]> = {
	oldjoseon: [{ id: 'joseon', en: 'Old Joseon', ko: '고조선', nations: ['joseon'] }, OTHER_KOREAN, FOREIGN],
	proto: [
		{ id: 'goguryeo', en: 'Goguryeo', ko: '고구려', nations: ['goguryeo'] },
		{ id: 'south', en: 'The South', ko: '남쪽', nations: ['baekje', 'silla', 'gaya'] },
		OTHER_KOREAN,
		FOREIGN
	],
	three: [
		{ id: 'goguryeo', en: 'Goguryeo', ko: '고구려', nations: ['goguryeo'] },
		{ id: 'baekje', en: 'Baekje', ko: '백제', nations: ['baekje'] },
		{ id: 'silla', en: 'Silla', ko: '신라', nations: ['silla'] },
		OTHER_KOREAN,
		FOREIGN
	],
	northsouth: [
		{ id: 'silla', en: 'Silla', ko: '신라', nations: ['silla'] },
		{ id: 'balhae', en: 'Balhae', ko: '발해', nations: ['balhae'] },
		OTHER_KOREAN,
		FOREIGN
	],
	latethree: [
		{ id: 'silla', en: 'Silla', ko: '신라', nations: ['silla'] },
		{ id: 'laterbaekje', en: 'Later Baekje', ko: '후백제', nations: ['laterbaekje'] },
		{ id: 'taebong', en: 'Taebong', ko: '태봉', nations: ['taebong'] },
		OTHER_KOREAN,
		FOREIGN
	],
	goryeo: [{ id: 'goryeo', en: 'Goryeo', ko: '고려', nations: ['goryeo'] }, OTHER_KOREAN, FOREIGN],
	joseon: [{ id: 'joseon', en: 'Joseon', ko: '조선', nations: ['joseon-dynasty'] }, OTHER_KOREAN, FOREIGN],
	modern: [{ id: 'korea', en: 'Korea', ko: '한국', nations: ['korea'] }, OTHER_KOREAN, FOREIGN]
};

/** Which side of the border a nation tag stands on. */
const FOREIGN_NATIONS = new Set(['sui', 'tang', 'yamato', 'turks']);

/**
 * The column of a period a picture stands in: the first of its nations that has a column of its own
 * (Silla over Tang in a Silla scene), else the other Korean lands, else the foreign nations.
 * Null when it names no nation.
 */
export function conceptColumn(a: ConceptArt, periodId: string): string | null {
	const cols = CONCEPT_COLUMNS[periodId];
	const nations = a.nations ?? [];
	if (!cols || !nations.length) return null;
	for (const n of nations) {
		const own = cols.find((c) => c.nations?.includes(n));
		if (own) return own.id;
	}
	const rest = nations.some((n) => !FOREIGN_NATIONS.has(n)) ? 'korean' : 'foreign';
	return cols.find((c) => c.rest === rest)?.id ?? cols.find((c) => c.rest)?.id ?? null;
}
