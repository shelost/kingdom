#!/usr/bin/env node
/**
 * static/map-cosmos.json: the known world around Samhan for the 3D map's widest
 * view, in flat sheet units (`cosmosBase` in src/lib/cosmos.ts). The fish-eye is
 * applied to these vertices at paint time, so the bake never depends on it.
 *
 * - Polities: Cliopatria (Seshat Global History Databank; Chalstrey, Bennett & Mutch,
 *   CC BY 4.0), read from the marble repo's simplified copy. Kept: every year the map's
 *   timeline covers (400 BCE – 943 CE), states of 40,000 km² and up, sorted into the
 *   regions Samhan named (the Western Court, Wa, the Northern Plains, India, Persia,
 *   Rome, the Southern Sea). Korean polities stay with the sheet's own dated sites.
 * - Land: Natural Earth 1:10m (public domain) via world-atlas, and over the Samhan
 *   sheet the 2D map's own coast (static/map-land.svg), so the peninsula keeps its
 *   ragged west and south coasts and the islands of the Dadohae, the Yellow Sea and the
 *   Korea Strait. The land path is filled even-odd (see below).
 *
 * Outlines thin with distance from the peninsula (Douglas–Peucker), and paths are
 * relative integer moves, so the file stays small.
 *
 * Near the peninsula points keep a tenth of a sheet unit (about 230 m); elsewhere whole units.
 *
 *   node scripts/build-cosmos-layer.mjs [path/to/marble]
 *   node scripts/build-cosmos-layer.mjs --land   (rebuild only the land, keeping the polities)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import './world-modules.mjs';

const { cosmosBase } = await import('../src/lib/cosmos.ts');

const LAND_ONLY = process.argv.includes('--land');
const MARBLE = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '../marble';
const DATA = `${MARBLE}/static/data`;
const OUT = 'static/map-cosmos.json';
/** The map timeline's whole span (YEAR_MIN…YEAR_MAX in src/lib/borders.ts). */
const SPANS = [[-400, 943]];
const MIN_AREA = 40000;
/** Lon/lat clamp: west of the Atlantic is the mythic land (cosmos.ts WEST_LANDS); the Arctic coast is kept. */
const LON = [-40, 182];
const LAT = [-48, 82];
/** The peninsula, in sheet units: outlines are finest here. */
const HOME = [300, 500];
/** Sheet units around HOME drawn at full detail: the peninsula, Tamla, the Korea Strait, Liaodong. */
const NEAR = 330;

const KOREAN = new Set([
	'Gojoseon', 'Korean Jin', 'Byeonhan', 'Dongye', 'Jinhan', 'Mahan', 'Goguryeo', 'Dong-okjeo', 'Tamna',
	'Baekje', 'Silla', 'Unified Silla', 'Balhae', 'Hubaekje', 'Taebong', 'Goryeo', 'Buyeo'
]);
const AFRICA = /Axum|Kush|Makuria|Nobatia|Alodia|Vandal|Ptolemaic|Kharij/;
const STEPPE = /^Scythia$|Xiongnu|Xianbei|Rouran|Göktürk|Türgesh|Turks$|Uyghur|Khaganate|Kyrgyz|Wusun|Yuezhi|Huns|Hunnic|Xionites|Kidarites|Hephthal|Khazar|Bulgaria|Tuyuhun|Great Yuan/;
const SEA = /Funan|Chenla|Ch[aá]mpa|Srivijaya|Tarumanagara|Pyu|Lavo|Haripu|Sunda|Galuh|Lý|Dvaravati/;
const ROME = /Roman|Byzantine|Judea|Ghassanid|Pontus|Cappadocia|Galatia|Thracian|Greek City|Bosporus|Nabataean/;
const PERSIA = /Achaemenid|Seleucid|Samanid|Saffarid|Buyid|Ziyarid|Sajid|Hamdanid|Vaspurakan|Sasanian|Parthian|Rashidun|Umayyad|Dabuyid|Balasagan|Lakhmid|Armenia|Iberia|Albania|Lazica|Georgia|Adiabene|Gordyene|Osroene|Sophene|Commagene|Himyar|Hadhramaut|Saba|Minae/;

/** The cosmological region a polity belongs to; null drops it. */
function regionOf(name, [lon, lat]) {
	if (KOREAN.has(name) || AFRICA.test(name)) return null;
	if (/Japan|Yamato/.test(name)) return 'wa';
	if (/^Tibet/.test(name)) return 'tibet';
	if (/Nanzhao/.test(name)) return 'other';
	if (STEPPE.test(name)) return 'nomads';
	if (name === 'Protectorate of the Western Regions') return 'hwa';
	if (SEA.test(name) || (lat < 22 && lon >= 92 && lon <= 135)) return 'sea';
	if (ROME.test(name)) return 'rome';
	if (PERSIA.test(name)) return 'persia';
	if (lon >= 97 && lon <= 135) return 'hwa';
	if (lon >= 60 && lon < 97 && lat < 37) return 'india';
	if (lon >= 35 && lon < 66 && lat >= 12) return 'persia';
	if (lon >= 19 && lon < 35 && lat >= 30 && lat < 46) return 'rome';
	return null;
}

/**
 * Names Samhan used, by source name: [en, ko, hanja?, tag?]. A tag puts the polity's own
 * label on the map (src/lib/cosmos.ts COSMOS_LABELS); the rest name the dynasty under a
 * court's label, where a court's label shows one.
 */
const TURKS = ['The Turks', '돌궐', '突厥', 'turks'];
const NAMES = {
	'Han Dynasty': ['Han', '한'], 'Xin Dynasty': ['Xin', '신'], 'Northern Wei': ['Northern Wei', '북위'],
	'Liu Song Dynasty': ['Song', '송'], 'Southern Qi': ['Qi', '제'], 'Liang Dynasty': ['Liang', '양'],
	'Eastern Wei': ['Eastern Wei', '동위'], 'Western Wei': ['Western Wei', '서위'], 'Northern Qi': ['Northern Qi', '북제'],
	'Northern Zhou': ['Northern Zhou', '북주'], 'Chen Dynasty': ['Chen', '진'], 'Sui Dynasty': ['Sui', '수'], 'Tang Dynasty': ['Tang', '당'],
	'Asuka Japan': ['Yamato', '야마토'], 'Nara Japan': ['Yamato', '야마토'], 'Heian Japan': ['Japan', '일본'],
	Xiongnu: ['Xiongnu', '흉노'], 'Rouran Khaganate': ['Rouran', '유연'], 'Göktürk Khaganate': TURKS, Göktürks: TURKS, Turks: TURKS,
	'Eastern Göktürks': ['The Eastern Turks', '동돌궐', '東突厥', 'turks'], 'Western Göktürks': ['The Western Turks', '서돌궐', '西突厥', 'turks'],
	'Türgesh': ['Türgesh', '돌기시', '突騎施', 'turks'], Tibet: ['Tibet', '토번', '吐蕃', 'tibet'],
	'Gupta Empire': ['Gupta', '굽타'], "Harsha's Empire": ['Harsha', '하르샤'], 'Chalukya Dynasty': ['Chalukya', '찰루키아'],
	'Satavahana Dynasty': ['Satavahana', '사타바하나'],
	'Parthian Empire': ['Parthia', '파르티아'], 'Sasanian Empire': ['Sasanian', '사산'],
	'Rashidun Caliphate': ['the Caliphate', '칼리파국'], 'Umayyad Caliphate': ['the Caliphate', '칼리파국'],
	'Abbasid Caliphate': ['the Caliphate', '칼리파국'],
	'Roman Empire': ['Rome', '로마'], 'Eastern Roman Empire': ['Eastern Rome', '동로마'], 'Byzantine Empire': ['Eastern Rome', '동로마'],
	'Western Roman Empire': ['Western Rome', '서로마'],
	Funan: ['Funan', '부남'], Chenla: ['Chenla', '진랍'], Srivijaya: ['Srivijaya', '스리비자야'], 'Tibetan Empire': ['Tibet', '토번', '吐蕃', 'tibet'],
	/* The full timeline's names, where the source's Korean is wrong, generic or missing. */
	Qin: ['Qin', '진'], 'Qin Dynasty': ['Qin', '진'], Zhao: ['Zhao', '조'], Yan: ['Yan', '연'], 'Yan Kingdom': ['Yan', '연'],
	'Qi Kingdom': ['Qi', '제'], Yue: ['Yue', '월'], Min: ['Min', '민'], 'Former Jin': ['Jin', '진'],
	'Later Jin': ['Later Jin', '후진'], 'Later Jin Dynasty': ['Later Jin', '후진'], 'Cao Cao': ['Wei of Cao Cao', '조조의 위'],
	'Western Chu': ['Western Chu', '서초'], Zhai: ['Zhai', '적'], Dai: ['Dai', '대'], Henan: ['Henan', '하남'], Hán: ['Hán', '한'],
	Jiaodong: ['Jiaodong', '교동'], Jibei: ['Jibei', '제북'], Jiujiang: ['Jiujiang', '구강'], Liaodong: ['Liaodong', '요동'],
	Linjiang: ['Linjiang', '임강'], Yong: ['Yong', '옹'], 'Southern Wu': ['Southern Wu', '남오'], 'Ganzhou Kingdom': ['Ganzhou Uyghurs', '감주 위구르'],
	Kalinga: ['Kalinga', '칼링가'], Georgia: ['Georgia', '조지아'], 'Buyid Dynasty': ['Buyid', '부와이 왕조'],
	'Hamdanid Emirates': ['Hamdanid', '함단 왕조'], 'Illyrian Kingdom': ['Illyria', '일리리아'], 'Kingdom of Vaspurakan': ['Vaspurakan', '바스푸라칸'],
	'Sajid Dynasty': ['Sajid', '사지 왕조'], 'Sind-Habbari Dynasty': ['Habbari Sind', '하바리 신드'], 'Zaydi Alid dynasties': ['Zaydi Alids', '자이드 알리 왕조'],
	'Ziyadid dynasty': ['Ziyadid', '지야드 왕조'], 'Ziyarid dynasty': ['Ziyarid', '지야르 왕조'],
	Han: ['Han', '한'], 'Thracian Kingdom': ['Thrace', '트라키아'], 'Lakhmid Kingdom': ['Lakhmid', '라흠 왕조'], Gothia: ['the Goths', '고트족'],
	'Turk Shahis': ['Turk Shahis', '투르크 샤히'], Tarumanagara: ['Tarumanagara', '타루마나가라'], Balasagan: ['Balasagan', '발라사간'],
	Dabuyid: ['Dabuyid', '다부이 왕조'], Haripuñjaya: ['Haripuñjaya', '하리푼차이'], Minaeans: ['Minaeans', '마인 왕국']
};

/**
 * The source names the Second Turkic Khaganate's Mongolian heartland (682–744) "Türgesh",
 * the western tribes' name; on the Orkhon it is the Turks again.
 */
const sourceName = (name, [lon]) => (name === 'Türgesh' && lon > 90 ? 'Turks' : name);

const clampLL = ([lon, lat]) => [Math.min(Math.max(lon, LON[0]), LON[1]), Math.min(Math.max(lat, LAT[0]), LAT[1])];
/** Chukotka's tip past the antimeridian: clamped to the west edge it slices a band across the whole north. */
const ofThisSide = ([lon]) => lon > -100;
const inReach = ([lon, lat]) => lon >= LON[0] - 8 && lon <= LON[1] && lat >= LAT[0] - 8 && lat <= LAT[1] + 8;

/** Tolerance in sheet units: fine by the peninsula, coarse at the world's edge. */
const homeDist = ([x, y]) => Math.hypot(x - HOME[0], y - HOME[1]);
/**
 * Taiwan and the Penghu isles, far from home but seen up close on the Ecumene: kept at the peninsula's
 * own detail, so the Central Range's long east coast, the western plain's lagoons and the Penghu
 * scatter read, not a whole-unit lozenge.
 */
const FINE_BOXES = [[[119.2, 21.8], [122.2, 25.4]]].map(([a, b]) => {
	const p = cosmosBase(a[0], b[1]);
	const q = cosmosBase(b[0], a[1]);
	return [Math.min(p[0], q[0]) - 4, Math.min(p[1], q[1]) - 4, Math.max(p[0], q[0]) + 4, Math.max(p[1], q[1]) + 4];
});
const fine = ([x, y]) => FINE_BOXES.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
const tolAt = (p) => {
	if (fine(p)) return 0.25;
	const d = homeDist(p);
	return d < NEAR ? 0.3 + d * 0.006 : 0.9 + d * 0.0042;
};
/** Tenths near the peninsula (and in the fine boxes), whole units beyond. */
const snap = ([x, y]) => (homeDist([x, y]) < NEAR || fine([x, y]) ? [Math.round(x * 10) / 10, Math.round(y * 10) / 10] : [Math.round(x), Math.round(y)]);
const num = (v) => String(Math.round(v * 10) / 10);

/** Douglas–Peucker on a closed ring: split at the point farthest from the start, so the chord is never zero. */
function simplify(pts, tol = tolAt) {
	if (pts.length < 4) return pts;
	const keep = new Uint8Array(pts.length);
	let split = 0;
	let reach = -1;
	pts.forEach(([x, y], i) => {
		const d = Math.hypot(x - pts[0][0], y - pts[0][1]);
		if (d > reach) {
			reach = d;
			split = i;
		}
	});
	keep[0] = keep[split] = keep[pts.length - 1] = 1;
	const stack = [
		[0, split],
		[split, pts.length - 1]
	];
	while (stack.length) {
		const [a, b] = stack.pop();
		const [ax, ay] = pts[a];
		const [bx, by] = pts[b];
		const len = Math.hypot(bx - ax, by - ay) || 1e-9;
		let far = -1;
		let best = 0;
		for (let i = a + 1; i < b; i++) {
			const [px, py] = pts[i];
			const d = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len;
			const excess = d - tol(pts[i]);
			if (excess > best) {
				best = excess;
				far = i;
			}
		}
		if (far > 0) {
			keep[far] = 1;
			stack.push([a, far], [far, b]);
		}
	}
	return pts.filter((_, i) => keep[i]);
}

/** A lon/lat ring in sheet units, thinned; null when it is out of reach or thins to nothing. */
function ringPts(ring) {
	if (!ring.some(inReach)) return null;
	const pts = simplify(ring.filter(ofThisSide).map((p) => snap(cosmosBase(...clampLL(p)))));
	return pts.length < 3 ? null : pts;
}

/** One lon/lat ring as relative moves ("M x,y l dx,dy …z"); empty when it thins to nothing. */
const ringPath = (ring) => toPath(ringPts(ring));

/** Sheet points as relative moves; empty when fewer than three distinct points are left. */
function toPath(pts) {
	if (!pts || pts.length < 3) return '';
	const out = [];
	let [px, py] = pts[0];
	for (let i = 1; i < pts.length; i++) {
		const [x, y] = pts[i];
		if (x === px && y === py) continue;
		out.push(`${num(x - px)},${num(y - py)}`);
		[px, py] = [x, y];
	}
	if (out.length < 2) return '';
	return `M${pts[0][0]},${pts[0][1]}l${out.join(' ')}z`;
}

const polygons = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []);
const overlaps = (f, t) => SPANS.some(([a, b]) => t >= a && f <= b);

/* —————————— polities —————————— */
const kept = LAND_ONLY ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
if (!kept && !existsSync(`${DATA}/index.json`)) throw new Error(`marble data not found at ${DATA}`);
const index = kept ? { chunks: [] } : JSON.parse(readFileSync(`${DATA}/index.json`, 'utf8'));
const names = kept?.names ?? [];
const nameIndex = new Map();
const shapes = kept?.shapes ?? [];
const shapeIndex = new Map();
const rows = kept?.rows ?? [];
for (const chunk of index.chunks) {
	if (!SPANS.some(([a, b]) => chunk.to >= a && chunk.from <= b)) continue;
	const topo = JSON.parse(readFileSync(`${DATA}/${chunk.file}`, 'utf8'));
	for (const f of feature(topo, topo.objects.rows).features) {
		const { p, f: from, t: to, a, l } = f.properties;
		const pol = index.polities[p];
		if (!pol || !l || (a ?? 0) < MIN_AREA || !overlaps(from, to)) continue;
		const name = sourceName(pol.name, l);
		const region = regionOf(name, l);
		if (!region) continue;
		const d = polygons(f.geometry)
			.flatMap((rings) => rings.map(ringPath))
			.join('');
		if (!d) continue;
		if (!nameIndex.has(name)) {
			/* The source's Korean is a wiki title: drop its disambiguation, "전진 (오호 십육국)" → "전진". */
			const [en, ko, h, g] = NAMES[name] ?? [name.replace(/ Dynasty$/, ''), (pol.ko ?? name).replace(/\s*\([^)]*\)$/, '')];
			nameIndex.set(name, names.length);
			names.push({ en, ko, r: region, ...(h && { h }), ...(g && { g }) });
		}
		if (!shapeIndex.has(d)) {
			shapeIndex.set(d, shapes.length);
			shapes.push(d);
		}
		rows.push([nameIndex.get(name), from, to, Math.round(a / 1000), shapeIndex.get(d)]);
	}
}

/* —————————— land —————————— */
/**
 * Natural Earth everywhere, except over the Samhan sheet (static/map-land.svg, the
 * 2D map's own coast, far finer: the Dadohae, the west-coast tidal islands, the
 * Korea Strait), which stands in for it inside SHEET. Near the peninsula the cosmos
 * projection is the sheet's, so the two meet without a step.
 *
 * No polygon clipping: the path is filled even-odd, and inside SHEET the Natural Earth
 * rings cancel against their own copies clipped to SHEET, while SHEET itself minus the
 * sheet's sea (clipped to SHEET) leaves the sheet's land.
 */
const SHEET = { x: 0, y: 0, w: 595, h: 842 };
/**
 * The part of the sheet whose coast replaces Natural Earth: the peninsula and its islands, east of
 * about 124.1° E. The sheet was drawn for the peninsula; west of that its Liaodong, Bohai and
 * Shandong shores are rough art that miss the real coast the relief rises on, so Natural Earth
 * draws them. The seam crosses land in the north and open sea in the Yellow Sea.
 */
const PEN = { x: 184, y: 0, w: SHEET.w - 184, h: SHEET.h };

/** Sutherland–Hodgman: a closed ring cut to the sheet's peninsula box. */
function clipToSheet(pts, B = PEN) {
	if (!pts) return null;
	const edges = [
		[(p) => p[0] >= B.x, (a, b) => cut(a, b, 0, B.x)],
		[(p) => p[0] <= B.x + B.w, (a, b) => cut(a, b, 0, B.x + B.w)],
		[(p) => p[1] >= B.y, (a, b) => cut(a, b, 1, B.y)],
		[(p) => p[1] <= B.y + B.h, (a, b) => cut(a, b, 1, B.y + B.h)]
	];
	function cut(a, b, k, v) {
		const t = (v - a[k]) / (b[k] - a[k]);
		return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
	}
	let out = pts;
	for (const [inside, at] of edges) {
		const src = out;
		out = [];
		for (let i = 0; i < src.length; i++) {
			const a = src[(i + src.length - 1) % src.length];
			const b = src[i];
			if (inside(b)) {
				if (!inside(a)) out.push(at(a, b));
				out.push(b);
			} else if (inside(a)) out.push(at(a, b));
		}
		if (!out.length) return null;
	}
	return out.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
}

/** The sheet's sea as rings of absolute points (its path uses M, L, H, V, Z). */
function sheetSea() {
	const svg = readFileSync('static/map-land.svg', 'utf8');
	const d = svg.match(/<path[^>]* d="([^"]+)"/)[1];
	const rings = [];
	let ring = [];
	let x = 0;
	let y = 0;
	for (const [, op, args] of d.matchAll(/([MLHVZ])([^MLHVZ]*)/g)) {
		const n = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
		if (op === 'M' || op === 'Z') {
			if (ring.length > 2) rings.push(ring);
			ring = [];
		}
		if (op === 'M' || op === 'L') for (let i = 0; i + 1 < n.length; i += 2) ring.push([(x = n[i]), (y = n[i + 1])]);
		else if (op === 'H') for (const v of n) ring.push([(x = v), y]);
		else if (op === 'V') for (const v of n) ring.push([x, (y = v)]);
	}
	if (ring.length > 2) rings.push(ring);
	return rings;
}

const landTopo = JSON.parse(readFileSync('node_modules/world-atlas/land-10m.json', 'utf8'));
const worldRings = feature(landTopo, landTopo.objects.land)
	.features.flatMap((f) => polygons(f.geometry))
	.flatMap((rings) => rings.map(ringPts))
	.filter(Boolean);
/** About 280 m: the sheet's coves and skerries stay. */
const sheetTol = () => 0.12;
const land = [
	...worldRings.map(toPath),
	...worldRings.map((r) => toPath(clipToSheet(r))),
	`M${PEN.x},${PEN.y}l${PEN.w},0 0,${PEN.h} ${-PEN.w},0z`,
	...sheetSea().map((r) => toPath(simplify(clipToSheet(r) ?? [], sheetTol)))
].join('');

const out = JSON.stringify({
	source: 'Cliopatria v0.2.1 (Seshat Global History Databank, CC BY 4.0) · Natural Earth 1:10m land (public domain) · the Samhan sheet coast (static/map-land.svg)',
	names,
	shapes,
	rows,
	land
});
writeFileSync(OUT, out);
console.log(
	`${OUT}: ${names.length} polities, ${rows.length} rows, ${shapes.length} shapes, land ${(land.length / 1024).toFixed(0)} KB, total ${(out.length / 1024).toFixed(0)} KB`
);
