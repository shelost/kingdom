/**
 * What the map's Military and Economic layers draw, and where the places of the chronicle really are.
 *
 * Coordinates are lon/lat (WGS84), so the 3D map sets them through `cosmosProject` on the same
 * ground as its elevation bakes, not on the hand-drawn sheet's points. Each entry says how sure
 * it is: `record` for a surveyed site (a standing wall, an excavated palace), `approx` where the
 * scholars disagree and the point is the leading reading, `story` where the place is the
 * chronicle's own.
 */

export type Sure = 'record' | 'approx' | 'story';
export type LonLat = [number, number];

/** Exact places for the map's sites and sub-sites, by place id. */
export const PLACE_GEO: Record<string, { at: LonLat; sure: Sure; note?: string }> = {
	/* —— the far north —— */
	amur: { at: [129.6, 49.45], sure: 'record', note: 'The Amur between the Bureya and the Sungari, the Black River of the Malgal.' },
	/* —— Sabi (Buyeo) —— */
	sabi: { at: [126.9131, 36.2797], sure: 'record', note: 'The royal quarter at Gwanbuk-ri, under Busosan.' },
	virtuous_flowers: { at: [126.9129, 36.2913], sure: 'record', note: 'Nakhwaam, the river cliff on the north-west face of Busosan.' },
	gudeurae: { at: [126.9058, 36.2842], sure: 'record', note: 'The riverbank below Busosan that still bears the name.' },
	hwarang_yard: { at: [129.2385, 35.8118], sure: 'approx', note: 'Placed: the flat at Namsan’s east foot where the Hwarang Educational Institute stands, beside Seochulji. No hwarang ground is known.' },
	hwarang_gate: { at: [129.2398, 35.8118], sure: 'approx', note: 'The yard’s gate, on its east side toward the town.' },
	east_market: { at: [129.2292, 35.833], sure: 'approx', note: 'Placed: one ward east of Wolseong, south-east of Wolji and south-west of the Hwangnyongsa site. The East Market is in the annals (509); its site is not known.' },
	iksan: { at: [127.0541, 36.0126], sure: 'record', note: 'Wanggung-ri, King Mu’s walled palace, Iksan.' },
	gongbang: { at: [127.0526, 36.0128], sure: 'record', note: 'The workshop area by the west wall of the Wanggung-ri palace (excavated). That they are the six Royal Guilds is the chronicle’s.' },
	gibeolpo: { at: [126.705, 36.035], sure: 'approx', note: 'Somewhere on the Geum estuary; the old guesses run from Seocheon to Janghang.' },
	hwangsan: { at: [127.214, 36.205], sure: 'approx', note: 'The Yeonsan plain at Nonsan, the leading reading of Hwangsanbeol.' },
	usul: { at: [127.429, 36.366], sure: 'approx', note: 'Hoedeok, Daedeok-gu, Daejeon: the usual seat given for Usul County (雨述郡).' },
	gyejoksan: { at: [127.4466, 36.3923], sure: 'record', note: 'The stone fortress on Gyejoksan, Daedeok-gu, Daejeon.' },
	yuseong: { at: [127.343, 36.354], sure: 'record', note: 'The Yuseong hot springs, Daejeon.' },
	geumsansa: { at: [127.0453, 35.7226], sure: 'record', note: 'Geumsansa under Moaksan, Gimje.' },
	/* —— Surabol (Gyeongju) —— */
	surabol: { at: [129.2247, 35.8338], sure: 'record', note: 'The palace and tomb quarter of Gyeongju.' },
	moon_palace: { at: [129.2236, 35.8297], sure: 'record', note: 'Wolseong, the crescent palace mound on the Namcheon.' },
	radiance: { at: [129.2618, 35.8396], sure: 'record', note: 'Myeonghwal Sanseong, on the hill east of the city.' },
	cheomseongdae: { at: [129.219, 35.8347], sure: 'record', note: 'The star tower, standing.' },
	wolji: { at: [129.2266, 35.8346], sure: 'record', note: 'Wolji pond and the East Palace.' },
	alyoung_well: { at: [129.213, 35.824], sure: 'record', note: 'Aryeongjeong, by the Five Tombs.' },
	jade_gate_valley: { at: [129.087, 35.8705], sure: 'approx', note: 'Yeogeun-gok under Obongsan, Geoncheon, the valley the record names.' },
	ghost_bridge: { at: [129.2187, 35.8292], sure: 'story', note: 'The legend gives no place; set by the Woljeong bridge site, west of the Moon Palace.' },
	/* —— Ungjin, Gongju —— */
	ungjin: { at: [127.1255, 36.4645], sure: 'record', note: 'Gongsanseong on the Geum.' },
	/* —— fortresses —— */
	yodong: { at: [123.17, 41.27], sure: 'approx', note: 'Under modern Liaoyang.' },
	sinseong: { at: [123.92, 41.88], sure: 'approx', note: 'Gaoerlin hill fort, Fushun, the usual reading.' },
	gaemo: { at: [123.62, 41.72], sure: 'approx', note: 'Taken near Shenyang; the site is argued.' },
	baegam: { at: [123.39, 41.4], sure: 'record', note: 'Yanzhou hill fort at Dengta, its stone wall standing.' },
	ansi: { at: [122.86, 40.75], sure: 'approx', note: 'Yingchengzi at Haicheng, the leading reading.' },
	geonan: { at: [122.43, 40.38], sure: 'approx', note: 'Qingshishan fort at Gaizhou.' },
	bisa: { at: [121.98, 39.1], sure: 'approx', note: 'Dahei Shan fort over Jinzhou Bay, Dalian.' },
	buyeo_fort: { at: [124.82, 43.48], sure: 'approx', note: 'The northern anchor of the wall; placed from Changtu to Nong’an by different scholars.' },
	gungnae: { at: [126.183, 41.13], sure: 'record', note: 'Ji’an, its stone circuit standing in the town.' },
	hwando: { at: [126.163, 41.16], sure: 'record', note: 'Wandu Shancheng, the mountain fort above Ji’an.' },
	chek_fort: { at: [130.36, 42.87], sure: 'approx', note: 'Near Hunchun.' },
	pyongyang: { at: [125.745, 39.025], sure: 'record', note: 'Jangan-seong, the walled city on the Taedong.' },
	maeso: { at: [127.05, 38.03], sure: 'approx', note: 'Daejeon-ri fort at Yeoncheon, the usual reading.' },
	daeya: { at: [128.166, 35.568], sure: 'record', note: 'The fort over the Hwang river at Hapcheon.' },
	amak: { at: [127.515, 35.473], sure: 'approx', note: 'Ageumseong at Unbong, Namwon.' },
	juryu: { at: [126.67, 35.75], sure: 'approx', note: 'Ugeumsan at Buan is one reading of several.' },
	imjon: { at: [126.84, 36.66], sure: 'record', note: 'Bonggusan fort, Yesan.' },
	gwansan: { at: [127.572, 36.307], sure: 'approx', note: 'Okcheon; the battlefield lies round the hill forts there.' },
	nangbi: { at: [127.48, 36.65], sure: 'approx', note: 'Cheongju is one reading; Pocheon another.' },
	danghang: { at: [126.733, 37.189], sure: 'record', note: 'Danghangseong at Hwaseong, over the bay Silla sailed from.' },
	/* —— ports and their sea —— */
	ajinpo: { at: [129.47, 35.665], sure: 'approx', note: 'The east-coast landing of the Talhae legend, south of Gampo.' },
	deokmul: { at: [126.14, 37.23], sure: 'record', note: 'Deokjeok Island, where the Tang fleet came in to the Silla prince in 660.' },
	dengzhou: { at: [120.75, 37.81], sure: 'record', note: 'Penglai, Tang’s harbour for the sea road east.' },
	laizhou: { at: [119.94, 37.18], sure: 'record' },
	chengshan: { at: [122.69, 37.39], sure: 'record', note: 'The Shandong headland, the shortest crossing to the peninsula.' },
	tsukushi: { at: [130.4, 33.6], sure: 'record', note: 'Na no Tsu at Hakata, Yamato’s gate to the west.' },
	geumgwan: { at: [128.875, 35.232], sure: 'record', note: 'Gimhae, the Golden Gaya harbour on the old Nakdong mouth.' }
};

/** Place ids drawn as fortresses (a castle mark) and shown by the Military layer. */
export const FORT_IDS = new Set([
	'yodong', 'buyeo_fort', 'chek_fort', 'sinseong', 'gaemo', 'baegam', 'geonan', 'bisa', 'hwando', 'ansi', 'gungnae',
	'radiance', 'nangbi', 'maeso', 'daeya', 'amak', 'ungjin', 'juryu', 'imjon', 'gwansan', 'danghang'
]);

/**
 * How much each fortress weighs in the wars, so the map can show it: 1, a fortress a war turned on
 * (its name on a plaque, its 3D model largest); 2, one the record names in a campaign; 3, the rest.
 * `note` is why, from the record (Samguk Sagi unless said), shown on hover.
 */
export const FORT_RANK: Record<string, { rank: 1 | 2 | 3; note?: string }> = {
	yodong: { rank: 1, note: 'Liaodong Fortress, the heart of Goguryeo’s west. It held against Sui in 612 and fell to Taizong in 645.' },
	ansi: { rank: 1, note: 'Held against Taizong through the summer of 645. When it would not fall, the Tang army turned for home.' },
	sinseong: { rank: 1, note: 'The New Fortress, the north-west gate on the road to Pyongyang. Its fall in 667 opened the road.' },
	daeya: { rank: 1, note: 'Silla’s western bastion. It fell to Baekje in 642 and Chunchu’s daughter died in it; from that grief came his road to Pyongyang and to Tang.' },
	gwansan: { rank: 1, note: 'Where King Seong of Baekje was taken and beheaded in 554. Baekje and Silla were enemies from that day.' },
	juryu: { rank: 1, note: 'The seat of the Baekje restoration, 661–663. Its fall after the White River ended Baekje.' },
	maeso: { rank: 1, note: 'Where Silla broke Li Jinxing’s army in 675 and took 30,380 horses: the war with Tang turned here.' },
	baegam: { rank: 2, note: 'Baegam, Liaodong’s white-rock fortress; surrendered to Taizong in 645.' },
	gaemo: { rank: 2, note: 'Gaemo, the first fortress Taizong’s army took in 645.' },
	bisa: { rank: 2, note: 'Bisa on its sea cliff at the tip of Liaodong; taken from the sea by Zhang Liang’s fleet in 645.' },
	geonan: { rank: 2, note: 'Geonan, the southern fortress of Liaodong that held in 645.' },
	hwando: { rank: 2, note: 'The mountain fortress over the old capital; sacked by Wei in 244 and by Former Yan in 342.' },
	gungnae: { rank: 2, note: 'Goguryeo’s walled capital from AD 3 until the move to Pyongyang in 427.' },
	ungjin: { rank: 2, note: 'Baekje’s capital 475–538, after Hanseong fell; Tang’s commandery seat after 660.' },
	imjon: { rank: 2, note: 'Where Heukchi Sangji held for the Baekje restoration, 660–663.' },
	nangbi: { rank: 2, note: 'Taken in 629, when the young Yushin rode alone into the Goguryeo line three times.' },
	danghang: { rank: 2, note: 'Silla’s harbour fortress on the west sea, its one door to Tang; Goguryeo and Baekje struck at it in 643.' },
	amak: { rank: 2, note: 'Where Baekje’s attack failed in 602, and the hwarang Gwisan and Chuhang died keeping the lesson of the five commandments.' },
	buyeo_fort: { rank: 2, note: 'Buyeo Fortress, the north end of the Western Wall.' },
	chek_fort: { rank: 3 },
	radiance: { rank: 3 }
};

/** Sub-sites that wait for a close view on the map, though their parent city shows from afar. */
export const SUB_SITE_IDS = new Set([
	'virtuous_flowers', 'gudeurae', 'gibeolpo', 'geumsansa', 'hwangsan',
	'moon_palace', 'radiance', 'cheomseongdae', 'wolji', 'alyoung_well', 'jade_gate_valley', 'ghost_bridge', 'east_market'
]);

/**
 * A strategic place, as the Military layer marks it: the narrow ground a war turns on, the way the
 * goat path at Thermopylae decided that pass. A pass over a range, a ford on a river, a valley made for
 * an ambush, a shore where a fleet must land. `warned` keeps who saw it coming, in the record's words
 * (Samguk Sagi, Baekje Annals: Seongchung from prison in 656, Heungsu from exile in 660, both naming
 * the same two gates, the Charcoal Pass by land and the White River's shore by water).
 */
export type StrategicKind = 'pass' | 'ford' | 'gorge' | 'shore';
export type Pass = {
	id: string;
	en: string;
	ko: string;
	at: LonLat;
	sure: Sure;
	kind: StrategicKind;
	note: string;
	/** Who warned that it must be held, and when. */
	warned?: string;
	wiki?: string;
	/** Years it matters, for the timeline; open-ended without. */
	from?: number;
	to?: number;
	/** The road through it (a pass or a valley), drawn on the ground as a dark cut. Approx, along the modern road. */
	corridor?: LonLat[];
	/** Ground it covers, tinted: a battlefield, a marsh, a ford's shallows, a landing shore. `km` is its radius. */
	area?: { km: number; tint: 'battle' | 'marsh' | 'ford' | 'shore' };
};
const SEONGCHUNG = 'Seongchung, from prison, 656: “By land, let them not pass Chimhyeon; by water, let their ships not reach the shore at Gibeolpo.” Heungsu, from exile, 660: “Hold the White River and the Charcoal Pass.”';
export const PASSES: Pass[] = [
	{
		id: 'tanhyeon',
		en: 'Charcoal Pass',
		ko: '탄현',
		at: [127.43, 36.3],
		sure: 'approx',
		kind: 'pass',
		corridor: [[127.31, 36.33], [127.38, 36.315], [127.43, 36.3], [127.5, 36.3], [127.58, 36.305]],
		note: 'Baekje’s eastern door. The record glosses Heungsu’s Charcoal Pass (炭峴) as Seongchung’s Chimhyeon (沈峴): one pass, two names. In 660 Silla’s army walks through it unopposed. Where it was is argued; the Daejeon–Okcheon road is the leading reading.',
		warned: SEONGCHUNG,
		wiki: 'tanhyeon'
	},
	{
		id: 'baekgang_shore',
		en: 'White River shore',
		ko: '백강 기벌포',
		at: [126.66, 36.02],
		sure: 'approx',
		kind: 'shore',
		area: { km: 7, tint: 'shore' },
		note: 'The Geum’s mouth, where a fleet must come in to reach Sabi. The record glosses the White River as Gibeolpo. In 660 Su Dingfang lands here on the mudflats and wins in a day; in 676 Silla’s last sea fight with Tang is fought on the same water.',
		warned: SEONGCHUNG,
		wiki: 'baekgang'
	},
	{
		id: 'jade_gate_gorge',
		en: 'Jade Gate Valley',
		ko: '여근곡',
		at: [129.087, 35.8705],
		sure: 'approx',
		kind: 'gorge',
		corridor: [[129.045, 35.878], [129.087, 35.8705], [129.125, 35.862]],
		note: 'Yeogeun-gok (女根谷) under Obongsan, the western door of the capital’s ring. The Jade Gate (玉門) is the queen’s own word for it: a woman’s root. In 636 Queen Seondeok hears frogs croaking at the Jade Gate Pond in winter and sends two thousand men straight here, where five hundred Baekje soldiers lie hidden (Samguk Yusa).',
		warned: 'Queen Seondeok, 636: white frogs, angry at the Jade Gate in winter.',
		wiki: 'jade_gate_valley'
	},
	{
		id: 'gyerip',
		en: 'Gyerip Pass',
		ko: '계립령',
		at: [128.095, 36.785],
		sure: 'record',
		kind: 'pass',
		corridor: [[128.2, 36.72], [128.14, 36.76], [128.095, 36.785], [128.06, 36.83], [128.02, 36.87]],
		note: 'Haneuljae, the first road Silla cut over the Sobaek range (Samguk Sagi, 156). Whoever held it held the way from the Han basin down into Silla.'
	},
	{
		id: 'jungnyeong',
		en: 'Bamboo Pass',
		ko: '죽령',
		at: [128.43, 36.865],
		sure: 'record',
		kind: 'pass',
		corridor: [[128.36, 36.97], [128.4, 36.91], [128.43, 36.865], [128.48, 36.855], [128.54, 36.86]],
		note: 'Jungnyeong, opened two years after Gyerip (Samguk Sagi, 158); the road Silla took north to the Han. Goguryeo wanted it back: Ondal swore in 590 not to come home until the land west of it was Goguryeo’s again.'
	},
	{
		id: 'chupungnyeong',
		en: 'Autumn Wind Pass',
		ko: '추풍령',
		at: [127.997, 36.217],
		sure: 'approx',
		kind: 'pass',
		corridor: [[128.11, 36.14], [128.05, 36.19], [127.997, 36.217], [127.93, 36.2], [127.84, 36.18]],
		note: 'The low gap between Baekje’s east and Silla’s west, the way armies took to Gwansan.'
	},
	{
		id: 'salsu_ford',
		en: 'Salsu crossing',
		ko: '살수',
		at: [125.66, 39.6],
		sure: 'approx',
		kind: 'ford',
		area: { km: 8, tint: 'ford' },
		note: 'The Cheongcheon at Anju, the usual reading of the Salsu. In 612 Eulji Mundeok lets the Sui army cross, then catches it half over on the way back; of 305,000, 2,700 reach the Liao (Samguk Sagi).',
		wiki: 'salsu',
		to: 700
	},
	{
		id: 'tongding_ford',
		en: 'Tongding ford',
		ko: '통정진',
		at: [122.83, 41.98],
		sure: 'approx',
		kind: 'ford',
		area: { km: 7, tint: 'ford' },
		note: 'A ford on the upper Liao near Xinmin. In 645 Li Shiji feints at Huaiyuan and crosses here in the night, behind Goguryeo’s watch.',
		wiki: 'tongding',
		from: 600,
		to: 700
	},
	{
		id: 'liao_marsh',
		en: 'Liao marsh',
		ko: '요택',
		at: [122.55, 41.45],
		sure: 'approx',
		kind: 'ford',
		area: { km: 30, tint: 'marsh' },
		note: 'Two hundred li of reed and mud on the lower Liao, Goguryeo’s moat. Taizong’s army bridges it with earth in 645 and has to bridge it again on the way home in the snow.',
		wiki: 'huaiyuan',
		from: 590,
		to: 700
	},
	{
		id: 'jupil_field',
		en: 'Jupil Mountain',
		ko: '주필산',
		at: [122.93, 40.82],
		sure: 'approx',
		kind: 'gorge',
		area: { km: 9, tint: 'battle' },
		note: 'The hills outside Ansi. In 645 the relief army of 150,000 under Go Yeonsu is drawn onto the plain here and broken; Taizong renames the mountain for the day he halted his carriage.',
		wiki: 'jupil',
		from: 600,
		to: 700
	},
	{
		id: 'hwangsan_field',
		en: 'Hwangsan Plain',
		ko: '황산벌',
		at: [127.214, 36.205],
		sure: 'approx',
		kind: 'gorge',
		area: { km: 6, tint: 'battle' },
		note: 'The plain past the Charcoal Pass where Gyebaek’s five thousand made their stand in 660, four fights won and the fifth lost, once Silla was already through the door Seongchung warned of.',
		wiki: 'hwangsan',
		from: 600,
		to: 700
	}
];

/** Ids of places that the strategic list marks, so the plain place mark does not stand on top of it. */
export const STRATEGIC_PLACE_IDS = new Set(PASSES.map((q) => q.wiki).filter((w): w is string => !!w));

/**
 * The Western Wall (천리장성): RECORD, Samguk Sagi: begun in 631 on Yeongnyu’s order, sixteen years in
 * the building, “from Buyeo Fortress in the north-east to the sea in the south-west”, a thousand li.
 * Modern readings make it a chain of hill forts and earthworks, not one rampart; the line here runs
 * fort to fort along that reading (approx).
 */
export const WESTERN_WALL: { id: string; en: string; ko: string; wiki: string; line: LonLat[] } = {
	id: 'western_wall',
	en: 'The Western Wall',
	ko: '천리장성',
	wiki: 'western_wall',
	line: [
		[124.82, 43.48],
		[124.35, 42.95],
		[124.02, 42.45],
		[123.92, 41.88],
		[123.62, 41.72],
		[123.39, 41.4],
		[123.17, 41.27],
		[122.86, 40.75],
		[122.43, 40.38],
		[122.18, 39.82],
		[121.98, 39.1]
	]
};

/** A sea or river road the Economic layer draws. */
export type TradeRoute = {
	id: string;
	en: string;
	ko: string;
	/** whose ships keep it */
	side: 'baekje' | 'silla' | 'gaya' | 'goguryeo' | 'wa';
	from: number;
	to: number;
	line: LonLat[];
	sure: Sure;
	note: string;
	/** what the road carried, in a line each way: the Economic layer's label shows it up close */
	goods?: { en: string; ko: string };
	/** where along the road its name stands (0–1); roads that share a sea keep their names apart */
	at?: number;
	/** a river road, not a sea road: drawn a little thinner */
	river?: boolean;
};
export const TRADE_ROUTES: TradeRoute[] = [
	{
		id: 'baekje_yamato',
		en: 'Baekje–Yamato sea road',
		ko: '백제–왜 바닷길',
		side: 'baekje',
		from: 370,
		to: 663,
		line: [
			[126.9058, 36.2842],
			[126.78, 36.14],
			[126.62, 36.0],
			[126.35, 35.6],
			[126.2, 35.0],
			[126.3, 34.55],
			[126.9, 34.4],
			[127.75, 34.55],
			[128.55, 34.7],
			[129.2, 34.55],
			[129.55, 34.0],
			[130.4, 33.62]
		],
		goods: { en: 'scholars, monks, craftsmen, iron; back came troops and horses', ko: '학자, 승려, 장인, 철 · 군사와 말' },
		at: 0.5,
		sure: 'record',
		note: 'Down the Baengma from Gudeurae, round the south-west, along the south coast to Tsushima and Tsukushi: the road of Baekje’s envoys, monks and builders (Nihon Shoki). The coastal track is approximate.'
	},
	{
		id: 'baekje_west',
		en: 'Baekje’s road to the West',
		ko: '백제의 서쪽 바닷길',
		side: 'baekje',
		from: 372,
		to: 660,
		line: [
			[126.62, 36.0],
			[126.2, 36.3],
			[125.3, 36.9],
			[123.8, 37.3],
			[122.69, 37.39]
		],
		goods: { en: 'envoys and tribute; back came titles, celadon, books', ko: '사신과 공물 · 관작, 청자, 서책' },
		at: 0.7,
		sure: 'approx',
		note: 'Across the Yellow Sea to the Shandong headland and the courts beyond (Baekje’s embassies to the Southern Dynasties are RECORD; the line is a reading).'
	},
	{
		id: 'silla_tang',
		en: 'Silla’s road to Tang',
		ko: '신라–당 바닷길',
		side: 'silla',
		from: 553,
		to: 900,
		line: [
			[126.733, 37.189],
			[126.45, 37.22],
			[126.14, 37.23],
			[125.2, 37.45],
			[123.6, 37.7],
			[122.2, 37.75],
			[120.75, 37.81]
		],
		goods: { en: 'envoys, students, gold, ginseng; back came silk, law, Buddhism', ko: '사신, 유학생, 금, 인삼 · 비단, 율령, 불교' },
		at: 0.32,
		sure: 'record',
		note: 'From Danghang by Deokmul Island to Dengzhou: Silla’s one door to the West once it held the Han (553), and the way Chunchu sailed in 648.'
	},
	{
		id: 'gaya_iron',
		en: 'The iron road',
		ko: '쇠의 바닷길',
		side: 'gaya',
		from: 42,
		to: 562,
		line: [
			[128.875, 35.2],
			[128.95, 34.95],
			[129.2, 34.55],
			[129.55, 34.0],
			[130.4, 33.62]
		],
		goods: { en: 'iron ingots and armour', ko: '철정과 갑옷' },
		at: 0.6,
		sure: 'record',
		note: 'Gimhae’s iron by Tsushima to Wa: “the country makes iron; Han, Ye and Wa all come to take it” (Records of the Three Kingdoms, Wei book).'
	},
	{
		id: 'silla_yamato',
		en: 'Silla’s road to Yamato',
		ko: '신라–왜 바닷길',
		side: 'silla',
		from: 400,
		to: 900,
		line: [
			[129.39, 35.49],
			[129.5, 35.2],
			[129.55, 34.75],
			[129.45, 34.35],
			[129.9, 33.95],
			[130.4, 33.62]
		],
		goods: { en: 'envoys, hostages, gold and silk', ko: '사신, 볼모, 금과 비단' },
		at: 0.25,
		sure: 'approx',
		note: 'From the harbour at Ulsan, a day from Surabol, past Tsushima to Tsukushi: the road of Silla’s envoys, hostages and raiders (Samguk Sagi and Nihon Shoki both keep the traffic; the line is a reading).'
	},
	{
		id: 'goguryeo_sea',
		en: 'Goguryeo’s sea road south',
		ko: '고구려 바닷길',
		side: 'goguryeo',
		from: 427,
		to: 668,
		line: [
			[125.745, 39.025],
			[125.3, 38.75],
			[124.7, 38.6],
			[123.6, 38.3],
			[122.4, 37.9],
			[120.75, 37.81]
		],
		goods: { en: 'envoys, furs, horses', ko: '사신, 모피, 말' },
		at: 0.42,
		sure: 'approx',
		note: 'Down the Taedong and across to Shandong, the way Goguryeo’s envoys reached the Southern courts (embassies RECORD; the line a reading).'
	},
	{
		id: 'baekje_north_coast',
		en: 'Baekje’s northern coast road',
		ko: '백제의 북쪽 연안길',
		side: 'baekje',
		from: 372,
		to: 660,
		line: [
			[122.69, 37.39],
			[122.5, 37.75],
			[121.8, 38.0],
			[121.2, 38.45],
			[121.0, 38.9],
			[120.9, 39.3],
			[120.6, 39.8],
			[119.9, 39.5],
			[119.4, 39.35],
			[118.8, 38.85],
			[117.9, 38.85]
		],
		sure: 'approx',
		at: 0.62,
		goods: { en: 'envoys, furs, jade, horses for the Northern courts', ko: '사신, 모피, 옥, 말' },
		note: 'From the Shandong cape round the Liaodong tip and up the Bohai’s shores to Liaoxi and the Tianjin coast: the road to the Northern courts. Baekje’s embassy to the Northern Wei went by sea in 472, with Goguryeo’s coast in the way (RECORD); the Chinese histories also say Baekje held ground in Liaoxi in the 4th–5th centuries (disputed). The coast-hugging line is a reading.'
	},
	{
		id: 'baekje_south_coast',
		en: 'Baekje’s southern coast road',
		ko: '백제의 남쪽 연안길',
		side: 'baekje',
		from: 400,
		to: 660,
		line: [
			[122.69, 37.39],
			[122.9, 36.9],
			[121.5, 36.0],
			[120.6, 35.5],
			[120.1, 35.0],
			[120.7, 34.4],
			[121.5, 33.5],
			[122.0, 32.5],
			[122.5, 31.5],
			[122.7, 30.7],
			[122.2, 30.1],
			[121.55, 29.87]
		],
		sure: 'approx',
		at: 0.45,
		goods: { en: 'celadon, silk, books, bronze mirrors, sutras', ko: '청자, 비단, 서책, 동경, 불경' },
		note: 'From the Shandong cape down the Yellow Sea’s west shore, past the Lianyungang salt coast and the shoals of Jiangsu to the Yangtze’s mouth and the Ningbo coast. Chinese celadon and Yue ware fill the tombs of Hanseong and Gongju (RECORD, dug); the way it came, coasting or across, is a reading.'
	},
	{
		id: 'baekje_jiankang',
		en: 'Baekje’s road to the Southern Courts',
		ko: '백제의 남조 바닷길',
		side: 'baekje',
		from: 372,
		to: 589,
		line: [
			[126.705, 36.035],
			[125.0, 35.5],
			[124.0, 34.7],
			[123.0, 33.8],
			[122.5, 32.9],
			[122.3, 32.2],
			[121.7, 31.95],
			[120.9, 31.9],
			[120.3, 31.98],
			[119.45, 32.25],
			[118.78, 32.08]
		],
		sure: 'record',
		at: 0.42,
		goods: { en: 'titles and seals, scholars, sutras, craftsmen', ko: '관작, 학자, 불경, 장인' },
		note: 'Straight across the Yellow Sea from the Geum to the Yangtze and up it to Jiankang. Baekje’s kings sent envoys to the Eastern Jin, Song, Qi, Liang and Chen for titles (the Songshu and Liangshu keep them, RECORD); in 541 King Seong asked Liang for Mahayana scholars, the Book of Odes’ masters and craftsmen. The line is a reading.'
	},
	{
		id: 'baekje_jeju_wa',
		en: 'Baekje’s southern road to Wa',
		ko: '백제–왜 남쪽 바닷길',
		side: 'baekje',
		from: 400,
		to: 663,
		line: [
			[126.705, 36.035],
			[126.2, 35.5],
			[126.0, 34.8],
			[126.3, 34.1],
			[126.55, 33.6],
			[127.3, 33.1],
			[128.0, 32.9],
			[128.85, 32.7],
			[129.3, 33.55],
			[129.85, 33.8],
			[130.25, 33.72],
			[130.4, 33.6]
		],
		sure: 'approx',
		at: 0.28,
		goods: { en: 'monks, scribes, bronze, Tamna tribute', ko: '승려, 서기, 청동, 탐라의 공물' },
		note: 'The open road, out of sight of the south coast: down to Tamna, on past the Goto Islands and up Kyushu’s west shore to Hakata. Tamna sent tribute to Baekje in 476 and was struck by it in 498 (Samguk Sagi). Ships may have used this road in good weather and the coastal one in bad; the line is a reading.'
	},
	{
		id: 'baekje_seto',
		en: 'The Inland Sea road to Naniwa',
		ko: '세토 내해 길 (나니와)',
		side: 'baekje',
		from: 369,
		to: 663,
		line: [
			[130.4, 33.6],
			[130.5, 33.95],
			[130.93, 33.96],
			[131.6, 33.85],
			[132.3, 34.0],
			[133.0, 34.25],
			[133.5, 34.35],
			[133.8, 34.38],
			[134.4, 34.5],
			[135.0, 34.58],
			[135.4, 34.65]
		],
		sure: 'record',
		at: 0.5,
		goods: { en: 'Buddha images, sutras, scholars, temple builders, the Seven-Branched Sword (369); Chinese silk, books and celadon passed on', ko: '불상, 경전, 학자, 사찰 장인, 칠지도' },
		note: 'On from Hakata through the Kanmon narrows and the Inland Sea to Naniwa on Osaka Bay: the way Baekje’s gifts reached Yamato. The Seven-Branched Sword (369), the Buddha image (538 or 552), the Confucian scholars and the temple builders of 588 all came by it (Nihon Shoki, RECORD). The line follows the strait, not a surveyed track.'
	},
	{
		id: 'baekje_gaya',
		en: 'The Seomjin road to Gaya',
		ko: '섬진강 가야길',
		side: 'baekje',
		from: 512,
		to: 562,
		line: [
			[127.75, 34.55],
			[127.68, 34.7],
			[127.72, 34.85],
			[127.78, 34.97]
		],
		sure: 'approx',
		at: 0.6,
		goods: { en: 'rice, iron, troops', ko: '쌀, 철, 군사' },
		note: 'From the south-coast road into Gwangyang Bay and up the Seomjin to Daesa, the way Baekje reached the western Gaya states after taking Gimun and Daesa in 512–513 (Nihon Shoki).'
	},
	{
		id: 'baekje_geum',
		en: 'The Geum river road',
		ko: '금강 물길',
		side: 'baekje',
		from: 475,
		to: 660,
		line: [
			[126.9058, 36.2842],
			[127.0, 36.34],
			[127.08, 36.42],
			[127.12, 36.47]
		],
		sure: 'approx',
		at: 0.5,
		river: true,
		goods: { en: 'grain, tile, iron by barge between Sabi and Ungjin', ko: '곡식, 기와, 철' },
		note: 'The river that joined Baekje’s two capitals, Ungjin (Gongju) and Sabi, and carried the plains’ grain and the kilns’ tile down to the sea.'
	},
	{
		id: 'baekje_han',
		en: 'Hanseong’s road to Shandong',
		ko: '한성 서해길',
		side: 'baekje',
		from: 371,
		to: 475,
		line: [
			[127.12, 37.53],
			[126.85, 37.58],
			[126.7, 37.7],
			[126.3, 37.62],
			[125.5, 37.45],
			[124.0, 37.3],
			[122.69, 37.39]
		],
		sure: 'approx',
		at: 0.55,
		goods: { en: 'envoys, furs, ginseng', ko: '사신, 모피, 인삼' },
		note: 'Down the Han and out past Ganghwa to the Shandong cape: the first road of Baekje’s embassies, while its capital stood on the Han (371–475). The Han mouth and the open sea past it are plain; the line across is a reading.'
	},
	{
		id: 'goguryeo_koshi',
		en: 'Goguryeo’s East Sea road to Koshi',
		ko: '고구려 동해길',
		side: 'goguryeo',
		from: 570,
		to: 668,
		line: [
			[127.45, 39.16],
			[128.3, 38.75],
			[129.6, 38.2],
			[131.6, 37.7],
			[133.8, 37.35],
			[135.6, 37.0],
			[136.65, 36.75]
		],
		sure: 'approx',
		at: 0.5,
		goods: { en: 'envoys, monks, and its plea for allies against Silla', ko: '사신과 승려 · 신라에 맞설 동맹' },
		note: 'Goguryeo’s envoys first reached Yamato across the East Sea, cast ashore at Koshi in 570 (Nihon Shoki, RECORD); Goguryeo’s monks Hyeja and Damjing went to Yamato in these years. The crossing from the Wonsan coast is a reading.'
	},
	{
		id: 'wa_west',
		en: 'Yamato’s road to Sui and Tang',
		ko: '왜의 견수사·견당사 길',
		side: 'wa',
		/* the chronicle's choice (Heewon, 2026-12-09): until Baekje falls, Yamato's China trade runs through Baekje; the road opens in 661 */
		from: 661,
		to: 669,
		line: [
			[135.43, 34.68],
			[133.0, 34.3],
			[130.9, 33.95],
			[130.4, 33.62],
			[129.7, 33.8],
			[129.3, 34.45],
			[128.6, 34.72],
			[127.4, 34.35],
			[126.2, 34.55],
			[126.0, 35.4],
			[126.15, 36.3],
			[125.75, 37.05],
			[124.6, 37.55],
			[122.9, 37.75],
			[120.75, 37.81]
		],
		sure: 'record',
		at: 0.62,
		goods: { en: 'envoys, students and monks; back came books, law and Buddhist rites', ko: '사신, 유학생, 승려 · 서책, 율령, 불교 의례' },
		note: 'Drawn only from 661: in the chronicle Baekje is Yamato’s go-between with the Chinese courts until it falls (a story choice; the record has Yamato’s own embassies to Sui from 600 and to Tang from 630). The northern road of Yamato’s embassies: from Naniwa through the Inland Sea to Tsukushi, by Iki and Tsushima, up the Baekje coast and across to Shandong, sailing under the peninsula’s kingdoms’ leave. After the war of 663 it closed; the line along the coast is a reading.'
	}
];

/**
 * How busy each road was, as ships on it at once, and whose ships sailed it besides its keeper's.
 * A reading, not a count: no source numbers the ships. What the record does show (Samguk Sagi, Nihon
 * Shoki, the Song, Liang and Sui histories): Baekje was the sea kingdom of the three, with embassies to
 * every Southern court from 372, a standing road of monks, scholars, craftsmen and troops to Yamato, and
 * the coast roads between; Silla came to the sea late, through Danghang after 553, and its road grew
 * with the Tang alliance (648); Goguryeo looked west by land, to the Northern courts, and sent fewer
 * ships. So Baekje's roads carry most of the ships on the map.
 */
export const ROUTE_TRAFFIC: Record<string, { ships: number; crews?: ('baekje' | 'silla' | 'gaya' | 'goguryeo' | 'wa' | 'china')[] }> = {
	baekje_yamato: { ships: 6, crews: ['baekje', 'baekje', 'wa'] },
	baekje_west: { ships: 3 },
	baekje_jiankang: { ships: 4, crews: ['baekje', 'baekje', 'china'] },
	baekje_north_coast: { ships: 2 },
	baekje_south_coast: { ships: 3 },
	baekje_jeju_wa: { ships: 2, crews: ['baekje', 'wa'] },
	baekje_seto: { ships: 3, crews: ['baekje', 'wa'] },
	baekje_gaya: { ships: 1 },
	baekje_geum: { ships: 2 },
	baekje_han: { ships: 2 },
	silla_tang: { ships: 2, crews: ['silla', 'silla', 'china'] },
	silla_yamato: { ships: 1 },
	gaya_iron: { ships: 3, crews: ['gaya', 'gaya', 'wa'] },
	goguryeo_sea: { ships: 1 },
	goguryeo_koshi: { ships: 1 },
	wa_west: { ships: 1 }
};

/** The sails' colours: each kingdom's own, and the Chinese courts' and Yamato's for their ships on the roads. */
export const SHIP_SAIL: Record<string, string> = {
	baekje: '#f2c14e',
	silla: '#6fa8ff',
	gaya: '#c58cff',
	goguryeo: '#ff7a6a',
	wa: '#ff8fc4',
	china: '#e0874a'
};

/** Ports the Economic layer marks: the harbour places, and Danghang, Gimhae and Ungjin’s landings. */
export const PORT_IDS = new Set(['gudeurae', 'gibeolpo', 'danghang', 'ajinpo', 'deokmul', 'dengzhou', 'laizhou', 'chengshan', 'tsukushi', 'eastern_harbor', 'geumgwan']);

/** Each trade route's colour: its kingdom's, a shade lighter so it reads on the sea. */
export const ROUTE_TINT: Record<TradeRoute['side'], string> = {
	baekje: '#f2c14e',
	silla: '#6fa8ff',
	gaya: '#c58cff',
	goguryeo: '#ff7a6a',
	wa: '#ff8fc4'
};
