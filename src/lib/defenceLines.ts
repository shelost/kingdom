/**
 * The kingdoms' lines of defence, drawn by the map's Military layer: as China's planners now speak of a
 * first and a second island chain, each kingdom here held rings of forts that an invader had to break
 * one after another before he reached the capital. A line is a front of forts; a ring is the last
 * perimeter round a capital.
 *
 * What is record and what is drawn:
 * - Goguryeo. The Liao River forts (Sinseong, Gaemo, Yodong, Baegam, Ansi, Geonan, Bisa) and the
 *   Cheolli Jangseong, the Thousand-li Wall built 631–647 "from Buyeo Fortress to the sea", are
 *   Samguk Sagi; Tang's armies of 645 and 667 took them in that order. The Amnok line (Ogol,
 *   Bakjak, Gungnae) is record as forts; calling it the second line is ours. The Salsu (Cheongcheon)
 *   is where Eulji Mundeok broke Sui in 612 (record); as a third line, ours. Pyongyang's walls are
 *   record (the Jangan Fortress, built 552–586).
 * - Silla. Daeya (Hapcheon) was the western gate until Baekje took it in 642 (record); Kim Chunchu's
 *   daughter died there. Silla fell back on Apryang (Gyeongsan), Yushin its governor (record). The
 *   ring of mountain forts round Gyeongju (Myeonghwal, Namsan, Seohyeong) is record; the ring drawn
 *   is ours.
 * - Baekje. Seongchung, from prison in 656, told Uija to hold Tanhyeon (the pass) against Silla and
 *   Baekgang (the river mouth) against Tang (record). Hwangsanbeol, where Gyebaek's five thousand
 *   stood in 660 (record), is drawn as the second line. Sabi's Naseong, its outer wall, is record.
 * The exact courses between the named forts are the chronicle's placement.
 *
 * A line is not one wall. Where it runs along a mountain range the range is the wall, and nothing is
 * built (a point marked 'r' begins such a stretch). Where a road crosses it, a pass is the gate the
 * line exists to hold: the wall breaks there, and the pass's own mark stands in the gap.
 */
export type DefenceLine = {
	id: string;
	side: 'goguryeo' | 'silla' | 'baekje';
	/** 1: the outer line; higher: further in. A ring is the last perimeter. */
	depth: 1 | 2 | 3 | 4;
	kind: 'line' | 'ring';
	en: string;
	ko: string;
	from: number;
	to: number;
	/** lon/lat; a point with 'r' begins a stretch where a mountain range is the wall. A ring's is its centre and radius in degrees */
	line?: ([number, number] | [number, number, 'r'])[];
	/** Passes and fords the line is there to hold: the wall breaks round each. */
	gates?: { en: string; ko: string; at: [number, number] }[];
	ring?: { at: [number, number]; r: number };
	note: string;
};

export const DEFENCE_COLOR: Record<DefenceLine['side'], string> = {
	goguryeo: '#ff5a4e',
	silla: '#4f9bff',
	baekje: '#ffd23a'
};

export const DEFENCE_LINES: DefenceLine[] = [
	{
		id: 'gog-liao',
		side: 'goguryeo',
		depth: 1,
		kind: 'line',
		en: 'First line · the Liao forts',
		ko: '제1선 · 요하의 성들',
		from: 404,
		to: 668,
		line: [
			[125.18, 44.43],
			[124.4, 43.3],
			[123.9, 41.9],
			[123.6, 41.75],
			[123.17, 41.27],
			[122.78, 40.9, 'r'],
			[122.36, 40.4, 'r'],
			[121.95, 39.6, 'r'],
			[121.9, 39.25]
		],
		gates: [{ en: 'Yodong crossing', ko: '요동 나루', at: [123.0, 41.15] }],
		note: 'Buyeo Fortress to Bisa (south of Ansi the Qianshan range is the wall): the forts Tang had to take one by one in 645 (record).'
	},
	{
		id: 'gog-amnok',
		side: 'goguryeo',
		depth: 2,
		kind: 'line',
		en: 'Second line · the Amnok',
		ko: '제2선 · 압록',
		from: 404,
		to: 668,
		line: [
			[126.6, 41.5],
			[126.19, 41.12],
			[125.4, 40.75],
			[124.9, 40.5],
			[124.5, 40.2],
			[124.2, 39.85]
		],
		gates: [{ en: 'Amnok crossing', ko: '압록 나루', at: [124.45, 40.15] }],
		note: 'Gungnae, Ogol and Bakjak, the forts on the Amnok road (record as forts; the line is ours).'
	},
	{
		id: 'gog-salsu',
		side: 'goguryeo',
		depth: 3,
		kind: 'line',
		en: 'Third line · the Salsu',
		ko: '제3선 · 살수',
		from: 404,
		to: 668,
		line: [
			[125.2, 39.55],
			[125.6, 39.62],
			[126.1, 39.75],
			[126.7, 39.95, 'r'],
			[127.2, 40.2]
		],
		gates: [{ en: 'Salsu crossing', ko: '살수 나루', at: [125.7, 39.65] }],
		note: 'The Cheongcheon, running east into the Myohyang range, where Eulji Mundeok destroyed Sui’s army in 612 (record).'
	},
	{
		id: 'gog-pyongyang',
		side: 'goguryeo',
		depth: 4,
		kind: 'ring',
		en: 'Pyongyang’s walls',
		ko: '평양성',
		from: 427,
		to: 668,
		ring: { at: [125.75, 39.03], r: 0.2 },
		note: 'The Jangan Fortress, inner, middle and outer walls (record).'
	},
	{
		id: 'silla-daeya',
		side: 'silla',
		depth: 1,
		kind: 'line',
		en: 'First line · Daeya',
		ko: '제1선 · 대야',
		from: 562,
		to: 642,
		line: [
			[128.05, 36.45, 'r'],
			[127.95, 36.05],
			[128.17, 35.57],
			[128.15, 35.2]
		],
		gates: [{ en: 'Daeya gate', ko: '대야 관문', at: [128.12, 35.62] }],
		note: 'The Sobaek range, then Daeya: Silla’s western gate against Baekje until it fell in 642 (record).'
	},
	{
		id: 'silla-apryang',
		side: 'silla',
		depth: 2,
		kind: 'line',
		en: 'Second line · Apryang',
		ko: '제2선 · 압량',
		from: 562,
		to: 668,
		line: [
			[128.55, 36.25],
			[128.6, 35.95],
			[128.74, 35.83],
			[128.7, 35.5]
		],
		note: 'Gyeongsan and the Nakdong behind it; Kim Yushin governed Apryang after Daeya fell (record).'
	},
	{
		id: 'silla-gyeongju',
		side: 'silla',
		depth: 4,
		kind: 'ring',
		en: 'Gyeongju’s mountain forts',
		ko: '경주의 산성들',
		from: 400,
		to: 935,
		ring: { at: [129.22, 35.83], r: 0.11 },
		note: 'Myeonghwal, Namsan and Seohyeong forts round the capital (record).'
	},
	{
		id: 'baekje-gates',
		side: 'baekje',
		depth: 1,
		kind: 'line',
		en: 'First line · Tanhyeon and Baekgang',
		ko: '제1선 · 탄현과 백강',
		from: 538,
		to: 660,
		line: [
			[127.6, 36.65, 'r'],
			[127.48, 36.3],
			[127.42, 36.0],
			[127.1, 35.85],
			[126.7, 36.0]
		],
		gates: [
			{ en: 'Tanhyeon', ko: '탄현', at: [127.46, 36.2] },
			{ en: 'Baekgang', ko: '백강', at: [126.75, 36.0] }
		],
		note: 'Seongchung’s two gates: the pass against Silla, the river mouth against Tang (record, 656).'
	},
	{
		id: 'baekje-hwangsan',
		side: 'baekje',
		depth: 2,
		kind: 'line',
		en: 'Second line · Hwangsanbeol',
		ko: '제2선 · 황산벌',
		from: 538,
		to: 660,
		line: [
			[127.25, 36.4],
			[127.2, 36.2],
			[127.1, 36.08]
		],
		note: 'The plain where Gyebaek’s five thousand stood in 660 (record).'
	},
	{
		id: 'baekje-sabi',
		side: 'baekje',
		depth: 4,
		kind: 'ring',
		en: 'Sabi’s outer wall',
		ko: '사비 나성',
		from: 538,
		to: 660,
		ring: { at: [126.91, 36.28], r: 0.06 },
		note: 'The Naseong round Sabi, with Busosan Fortress at its heart (record).'
	}
];

/** A ring as a closed lon/lat line. */
export function ringLine(at: [number, number], r: number, n = 40): [number, number][] {
	const k = 1 / Math.cos((at[1] * Math.PI) / 180);
	return Array.from({ length: n + 1 }, (_, i) => {
		const t = (i / n) * Math.PI * 2;
		return [at[0] + Math.cos(t) * r * k, at[1] + Math.sin(t) * r] as [number, number];
	});
}
