/**
 * Faint inner divisions of the three kingdoms in the story's years, painted as soft gradient spots
 * inside each kingdom's land: Goguryeo's five commanderies (five bu) dividing the kingdom into five
 * rough fifths, small spots on the home seats of Baekje's great clans with the king's provinces in
 * the south, and Silla's ju. No drawn borders: the divisions read as light and shadow in the nation's
 * colour, not as frontiers.
 *
 * Sources: Baekje clan seats after the Namu Wiki article 대성팔족 (the 673 계유명 stele at Yeongi for
 * the Jin, Mokji-guk at Jiksan for the Mok, Sabi for the Sa, Daedu/Tangjeong for the Yeon, Ungjin
 * for the Baek). Silla's ju after the Samguk Sagi (Sangju, Aryang-ju 642, Hansan-ju, Usu-ju 637,
 * Haseo-ju 639). Goguryeo's five bu are record as lineages and, after the court moved south in 427, as
 * the five quarters of Pyongyang where their nobles lived. Spreading them over the country as five
 * commanderies is the chronicle's shorthand. Each is seated on a great fortress city of its quarter of
 * the kingdom (a reading, not a record: the record names provinces under fortress governors, 褥薩, but
 * does not tie them to the bu): the Inner bu on Pyongyang itself, the North on the old capital Gungnae,
 * the West on Yodong, the South on Goguryeo's own Hanseong (Jaeryeong), the East on Chaekseong.
 */
import { fishEye } from '$lib/cosmos';
import { BORDER_SITES, project, STORY_SPAN, type Holding, type PolityId } from '$lib/borders';

export type DistrictSure = 'record' | 'approx' | 'invention';

export interface District {
	id: string;
	polity: Extract<PolityId, 'goguryeo' | 'baekje' | 'silla'>;
	ko: string;
	en: string;
	hanja: string;
	lon: number;
	lat: number;
	/** the spot's reach, in km */
	km: number;
	/** last year the division stands (the kingdom's fall, or the end of the story) */
	until: number;
	sure: DistrictSure;
	note: string;
	/** a great clan's home: a small spot, and the clan's name in its own characters, written down */
	clan?: string;
}

export const DISTRICTS: District[] = [
	// Goguryeo: five commanderies, one for each of the five bu (五部) and the old lineage that held it. Late Goguryeo:
	// Pyongyang is the capital from 427, and Gungnae and Hanseong are its second capitals (the Three Capitals, Book of Sui).
	{ id: 'gg-nae', polity: 'goguryeo', ko: '내부 · 계루부', en: 'Inner Commandery', hanja: '內部', lon: 125.9, lat: 39.35, km: 150, until: 668, sure: 'approx', note: 'The royal Gyeru lineage’s bu, also called the Yellow or Central bu. After Jangsu moved the court to Pyongyang in 427 (record), it is the capital’s own ground: the palace quarter and the Daedong basin round Pyongyang.' },
	{ id: 'gg-buk', polity: 'goguryeo', ko: '북부 · 절노부', en: 'Northern Commandery', hanja: '北部', lon: 126.3, lat: 42.2, km: 260, until: 668, sure: 'approx', note: 'The queens’ lineage. Placed on the old Yalu heartland: Gungnae, the capital until 427 and after it a second capital, with Hwando behind it, up toward the Buyeo fortress.' },
	{ id: 'gg-seo', polity: 'goguryeo', ko: '서부 · 소노부', en: 'Western Commandery', hanja: '西部', lon: 123.3, lat: 41.4, km: 230, until: 668, sure: 'approx', note: 'The old royal line before the Gyeru. Placed on the Liao frontier: Yodong and Ansi, the fortresses that face China.' },
	{ id: 'gg-dong', polity: 'goguryeo', ko: '동부 · 순노부', en: 'Eastern Commandery', hanja: '東部', lon: 129.5, lat: 41.9, km: 240, until: 668, sure: 'approx', note: 'The Old Book of Tang makes Yeon Gesomun’s house great men of the Eastern Bu. Placed on Chaekseong (柵城, by Hunchun) and the old Okjeo coast: the East Sea and the Malgal frontier.' },
	{ id: 'gg-nam', polity: 'goguryeo', ko: '남부 · 관노부', en: 'Southern Commandery', hanja: '南部', lon: 126.05, lat: 38.3, km: 170, until: 668, sure: 'approx', note: 'Placed on Goguryeo’s own Hanseong (漢城, Jaeryeong in Hwanghae, not Baekje’s Hanseong at Seoul), the third of the Three Capitals. It held the Han basin until Silla took it in 553, then the march behind the Yesong and the Imjin, the shield in front of Pyongyang.' },

	// Baekje: the great clans’ home seats (small), and the king’s governors over the south (wide)
	{ id: 'bj-sa', polity: 'baekje', ko: '사택', en: 'Satek', hanja: '沙宅', lon: 126.9, lat: 36.27, km: 22, until: 660, sure: 'record', note: 'House Satek held the ground round the capital itself after the move to Sabi in 538. A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-satek' },
	{ id: 'bj-baek', polity: 'baekje', ko: '백', en: 'Bek', hanja: '苩', lon: 127.12, lat: 36.46, km: 22, until: 660, sure: 'record', note: 'House Bek rose at Ungjin (Gongju) after the move south in 475; Baek Ga held Garim Fortress and rose there in 501 (record). A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-baek' },
	{ id: 'bj-jin', polity: 'baekje', ko: '진모', en: 'Jinmo', hanja: '眞牟', lon: 127.29, lat: 36.6, km: 20, until: 660, sure: 'record', note: 'The 673 stele of Yeongi (계유명 불비상) carries the Jin name; their seat is placed here (Sejong today). A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-jinmo' },
	{ id: 'bj-mok', polity: 'baekje', ko: '목리', en: 'Mokli', hanja: '木刕', lon: 127.16, lat: 36.88, km: 22, until: 660, sure: 'approx', note: 'Of old Mokji-guk, the Mahan headship; placed at Jiksan (Cheonan). A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-mokli' },
	{ id: 'bj-yeon', polity: 'baekje', ko: '연비', en: 'Yunbi', hanja: '燕比', lon: 126.93, lat: 36.77, km: 20, until: 660, sure: 'approx', note: 'Placed at Daedu fortress (Tangjeong, Asan), where the Yeon once commanded. A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-yunbi' },
	{ id: 'bj-ahn', polity: 'baekje', ko: '안', en: 'Ahn', hanja: '安', lon: 127.43, lat: 36.35, km: 22, until: 660, sure: 'invention', note: 'The chronicle’s Ahn seat at Usul, the big field of Hanbat (Daejeon). Invention. A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-ahn' },
	{ id: 'bj-hae', polity: 'baekje', ko: '해', en: 'Hae', hanja: '解', lon: 126.84, lat: 36.68, km: 20, until: 660, sure: 'invention', note: 'One of the eight great clans (record), the queens’ house of the Hanseong years; Hae Gu rose against the throne in 478. Their seat after the move south is not recorded: placed at Yesan. A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-hae' },
	{ id: 'bj-guk', polity: 'baekje', ko: '국', en: 'Guk', hanja: '國', lon: 126.66, lat: 36.6, km: 18, until: 660, sure: 'invention', note: 'One of the eight great clans (record; Guk Jimo went to Wa in 642). Their seat is not recorded: placed at Hongseong. A great house of the court: its men lived and held office in the capital, and commanded forts as the king’s appointees; this is its old ground, not a fief (Tongdian names the eight).', clan: 'clan-guk' },
	// Baekje's south: the old Mahan lords on the Yeongsan and the coast, under the king but their own
	{ id: 'bj-bannam', polity: 'baekje', ko: '반남', en: 'Bannam', hanja: '潘南', lon: 126.63, lat: 34.91, km: 20, until: 660, sure: 'approx', note: 'The great jar-coffin mounds of Bannam (Naju): the Yeongsan River lords, the last Mahan power, folded into Baekje in the 6th century (archaeology).', clan: 'clan-bannam' },
	{ id: 'bj-sinmi', polity: 'baekje', ko: '신미', en: 'Sinmi', hanja: '新彌', lon: 126.6, lat: 34.57, km: 18, until: 660, sure: 'approx', note: 'The Jin Shu names Sinmi and twenty Mahan states sending envoys in 282 (record); placed at Haenam, at the peninsula’s tip.', clan: 'clan-sinmi' },
	{ id: 'bj-gil', polity: 'baekje', ko: '길두리', en: 'Gilduri', hanja: '吉', lon: 127.27, lat: 34.6, km: 16, until: 600, sure: 'approx', note: 'The Andong tomb at Gilduri, Goheung: a coast lord buried in iron armour and a gilt-bronze cap, with goods from Wa and Baekje both (archaeology). Their name is ours.', clan: 'clan-gilduri' },
	{ id: 'bj-jung', polity: 'baekje', ko: '중방 · 고사성', en: 'Middle Province', hanja: '中方', lon: 126.85, lat: 35.7, km: 70, until: 660, sure: 'record', note: 'One of the five provinces (方) under a royal governor (방령), at Gosa fortress (Gobu, Jeongeup). The south was the king’s, not the clans’.' },
	{ id: 'bj-nam', polity: 'baekje', ko: '남방 · 구지하성', en: 'Southern Province', hanja: '南方', lon: 126.85, lat: 34.95, km: 75, until: 660, sure: 'approx', note: 'The southern province (方); the seat of Gujiha fortress is disputed, placed toward Naju and the Yeongsan.' },

	// Silla and Goguryeo: the great houses away from the capitals
	{ id: 'sl-geumgwan', polity: 'silla', ko: '금관 김씨', en: 'Geumgwan Kim', hanja: '金官', lon: 128.88, lat: 35.23, km: 18, until: 676, sure: 'record', note: 'Gaya’s royal house, made true-bone when Geumgwan gave itself to Silla in 532 (record): Kim Yushin’s family, its old seat at Gimhae.', clan: 'clan-geumgwan' },
	{ id: 'gg-yeon', polity: 'goguryeo', ko: '연', en: 'Yeon', hanja: '淵', lon: 125.86, lat: 39.07, km: 16, until: 668, sure: 'approx', note: 'Yeon Gesomun’s house, great men of the Eastern Bu (Old Book of Tang); placed in Pyongyang’s eastern quarter.', clan: 'clan-yeon' },

	// Silla: the provinces (州) under their military governors (군주)
	{ id: 'sl-wang', polity: 'silla', ko: '왕경', en: 'The Royal City', hanja: '王京', lon: 129.21, lat: 35.84, km: 45, until: 676, sure: 'record', note: 'Surabol and its six districts, the true-bone houses’ home.' },
	{ id: 'sl-sang', polity: 'silla', ko: '상주', en: 'Sang-ju', hanja: '上州', lon: 128.16, lat: 36.41, km: 80, until: 676, sure: 'record', note: 'The upper province, on the road to the Sobaek passes.' },
	{ id: 'sl-ha', polity: 'silla', ko: '압량주', en: 'Aryang-ju', hanja: '押梁州', lon: 128.6, lat: 35.55, km: 70, until: 676, sure: 'record', note: 'The lower province moved to Aryang (Gyeongsan) in 642, with Kim Yushin as its governor.' },
	{ id: 'sl-han', polity: 'silla', ko: '한산주', en: 'Hansan-ju', hanja: '漢山州', lon: 127.2, lat: 37.4, km: 75, until: 676, sure: 'record', note: 'The Han basin, taken in 553: Silla’s window on the Yellow Sea and the road to Tang.' },
	{ id: 'sl-usu', polity: 'silla', ko: '우수주', en: 'Usu-ju', hanja: '牛首州', lon: 127.85, lat: 37.85, km: 65, until: 676, sure: 'record', note: 'Set up at Chuncheon in 637.' },
	{ id: 'sl-haseo', polity: 'silla', ko: '하서주', en: 'Haseo-ju', hanja: '河西州', lon: 128.85, lat: 37.6, km: 65, until: 676, sure: 'record', note: 'The east coast at Gangneung, set up in 639.' }
];

/** Sheet units per km near the peninsula (one degree of latitude is 111 km). */
const KM = (() => {
	const [, a] = project(127.5, 36);
	const [, b] = project(127.5, 37);
	return Math.abs(a - b) / 111;
})();

const seeds = DISTRICTS.map((d) => {
	const [x, y] = project(d.lon, d.lat);
	return { d, x, y, r: d.km * KM };
});

const live = (year: number) => year >= STORY_SPAN.from - 10 && year <= STORY_SPAN.to;

/** The divisions standing in `year`, only in the story's years. */
/** The colours of the five directions, one for each bu of Goguryeo (the Inner yellow, North black, East blue, West white, South red). */
const BU_COLOR: Record<string, string> = { 'gg-nae': '#d9b53a', 'gg-buk': '#34363f', 'gg-dong': '#3a78b8', 'gg-seo': '#ece6d6', 'gg-nam': '#c0453a' };

/** Grounds Silla grew into, tinted inside Silla: the Gaya lands from 532, the Han basin from 553. A reading. */
const SILLA_ZONES: { id: string; from: number; color: string; ring: [number, number][] }[] = [
	{ id: 'gaya', from: 532, color: '#b8742c', ring: [[128.0, 35.0], [128.55, 34.9], [129.1, 35.1], [129.1, 35.5], [128.85, 35.8], [128.4, 36.05], [127.95, 36.0], [127.7, 35.6]] },
	{ id: 'han', from: 553, color: '#3a8fc0', ring: [[126.6, 37.0], [127.5, 36.9], [128.05, 37.3], [127.9, 37.95], [127.3, 38.05], [126.7, 37.8]] }
];

export function districtsAt(year: number): (District & { x: number; y: number })[] {
	if (!live(year)) return [];
	return seeds.filter(({ d }) => year <= d.until).map(({ d, x, y }) => ({ ...d, x, y }));
}

/**
 * Paint the spots on a context already set to sheet units, each clipped to its own kingdom's land this
 * year. Big divisions alternate a light and a dark wash so neighbours part; a clan seat is a small warm
 * light. `path` turns a site's SVG path into a Path2D (the caller's cache).
 */
/** A closed ring in flat border units → a Path2D under the live fish-eye, edges cut short so they bend with the lens like the land does. */
function warpedRing(pts: [number, number][]): Path2D {
	const out = new Path2D();
	let first = true;
	pts.forEach((a, k) => {
		const b = pts[(k + 1) % pts.length];
		const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 30));
		for (let i = 0; i < steps; i++) {
			const [x, y] = fishEye(a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps);
			if (first) out.moveTo(x, y);
			else out.lineTo(x, y);
			first = false;
		}
	});
	out.closePath();
	return out;
}

export function paintDistrictSpots(ctx: CanvasRenderingContext2D, holdings: Holding[], year: number, path: (d: string) => Path2D, light: boolean): void {
	if (!live(year)) return;
	const land = new Map<string, Path2D>();
	BORDER_SITES.forEach((site, i) => {
		const p = holdings[i]?.polity;
		if (!site.d || (p !== 'goguryeo' && p !== 'baekje' && p !== 'silla')) return;
		let all = land.get(p);
		if (!all) land.set(p, (all = new Path2D()));
		all.addPath(path(site.d));
	});
	/*
	 * Goguryeo's five bu as real zones (Heewon, 2026-12-10: "the actual jurisdictions of the five
	 * commanderies"): the land split into the cells nearest each bu's seat, each tinted in its bu's colour
	 * of the five directions (the Inner yellow, the North black, the East blue, the West white, the South
	 * red) and edged with a thin line. The cells are a reading: the record names the five bu and their
	 * lineages, not their borders.
	 */
	const bu = seeds.filter(({ d }) => d.polity === 'goguryeo' && !d.clan && year <= d.until);
	const goguryeoLand = land.get('goguryeo');
	if (goguryeoLand && bu.length > 1) {
		/* the cells run out to a frame round the peninsula (not to infinity), so the lens can bend them */
		const BIG = 900;
		bu.forEach((me, i) => {
			let poly: [number, number][] = [[me.x - BIG, me.y - BIG], [me.x + BIG, me.y - BIG], [me.x + BIG, me.y + BIG], [me.x - BIG, me.y + BIG]];
			for (const other of bu) {
				if (other === me) continue;
				/* the half-plane nearer to me than to the other seat */
				const mx = (me.x + other.x) / 2;
				const my = (me.y + other.y) / 2;
				const nx = other.x - me.x;
				const ny = other.y - me.y;
				const side = (p: [number, number]) => (p[0] - mx) * nx + (p[1] - my) * ny;
				const out: [number, number][] = [];
				poly.forEach((a, k) => {
					const b = poly[(k + 1) % poly.length];
					const sa = side(a);
					const sb = side(b);
					if (sa <= 0) out.push(a);
					if (sa <= 0 !== sb <= 0) {
						const t = sa / (sa - sb);
						out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
					}
				});
				poly = out;
				if (!poly.length) break;
			}
			if (poly.length < 3) return;
			const cell = warpedRing(poly);
			ctx.save();
			ctx.clip(goguryeoLand);
			ctx.globalAlpha = light ? 0.62 : 0.55;
			ctx.fillStyle = BU_COLOR[me.d.id] ?? '#c9a24a';
			ctx.fill(cell);
			ctx.globalAlpha = light ? 0.8 : 0.85;
			ctx.strokeStyle = light ? '#3a2410' : '#f1e3c4';
			ctx.lineWidth = Math.max(2.4, 5 * KM);
			ctx.setLineDash([16 * KM, 9 * KM]);
			ctx.stroke(cell);
			ctx.restore();
		});
	}
	/*
	 * Silla's two grown grounds, shown as tinted sections inside Silla with no label (Heewon, 2026-12-10):
	 * the old Gaya lands Silla took in 532-562 (the Nakdong's west bank and the Gimhae coast), and the Han
	 * river basin Jinheung won in 553. Both are still Silla; the sections only part them from its old core.
	 * Outlines are a reading, not a survey.
	 */
	const sillaLand = land.get('silla');
	if (sillaLand) {
		for (const z of SILLA_ZONES) {
			if (year < z.from) continue;
			const ring = warpedRing(z.ring.map(([lo, la]) => project(lo, la)));
			ctx.save();
			ctx.clip(sillaLand);
			ctx.globalAlpha = light ? 0.55 : 0.5;
			ctx.fillStyle = z.color;
			ctx.fill(ring);
			ctx.globalAlpha = light ? 0.85 : 0.9;
			ctx.strokeStyle = z.color;
			ctx.lineWidth = Math.max(2.4, 5 * KM);
			ctx.setLineDash([14 * KM, 8 * KM]);
			ctx.stroke(ring);
			ctx.restore();
		}
	}
	const turn = new Map<string, number>();
	for (const { d, x, y, r } of seeds) {
		if (d.polity === 'goguryeo' && !d.clan && bu.length > 1) continue;
		if (year > d.until) continue;
		const clip = land.get(d.polity);
		if (!clip) continue;
		const n = turn.get(d.polity) ?? 0;
		if (!d.clan) turn.set(d.polity, n + 1);
		const [wx, wy] = fishEye(x, y);
		const [ex, ey] = fishEye(x + r, y);
		const wr = Math.hypot(ex - wx, ey - wy) || r;
		const g = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr);
		if (d.clan) {
			g.addColorStop(0, `rgba(255, 246, 222, ${light ? 0.5 : 0.36})`);
			g.addColorStop(0.45, `rgba(255, 246, 222, ${light ? 0.22 : 0.16})`);
			g.addColorStop(1, 'rgba(255, 246, 222, 0)');
		} else {
			const lighten = n % 2 === 0;
			const a = lighten ? (light ? 0.26 : 0.18) : light ? 0.16 : 0.24;
			const c = lighten ? '255, 255, 255' : '20, 12, 8';
			g.addColorStop(0, `rgba(${c}, ${a})`);
			g.addColorStop(0.55, `rgba(${c}, ${a * 0.65})`);
			g.addColorStop(1, `rgba(${c}, 0)`);
		}
		ctx.save();
		ctx.clip(clip);
		ctx.globalAlpha = 1;
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.arc(wx, wy, wr, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}
}
