import type { Text } from '../core/types';

/**
 * The sky this game is flown in, as numbers: the isles of the stage's Sky Palace, the bridges
 * between them, the places to find, the rings of the Sun's Round and the thunderheads that drift
 * across it. There is no three.js here, so the rules can be tested without a canvas.
 *
 * The isles and the bridges repeat numbers that are private to `src/lib/stage/build/realms.ts`
 * (`ISLES`, `RING`, `isleY`, `skyBridge`). If the stage moves an isle, move it here.
 *
 * North is -z and east is +x, as on the stage's plans. A heading (`yaw`) of 0 looks along +z, and
 * a larger yaw turns toward +x.
 */

/* ------------------------------------------------------------------ the frame of the sky */

/** The top of the cloud sea. */
export const CLOUD = 150;
/** Above this the dragons will not climb. */
export const CEIL = 780;
/** The middle of the archipelago, and how far from it the chariot may stray before it is turned home. */
export const CENTRE = { x: 0, z: -40 };
export const EDGE = 1700;

/* ------------------------------------------------------------------ isles */

export type IsleId = 'star' | 'samsin' | 'ibiga' | 'tower' | 'high' | 'haemosu';

export type Isle = {
	id: IsleId;
	x: number;
	z: number;
	/** The stage's radius for the rock. The level top is a little over half of it. */
	r: number;
	/** Height of the level top. */
	top: number;
	/** The court that stands on it: half its width and depth, its centre, and how high its roofs reach. */
	court: { x: number; z: number; hw: number; hd: number; roof: number };
	/** The tile colour of its palace, for the chart. */
	tile: string;
};

const DECK = 240.4;
const isle = (id: IsleId, x: number, z: number, r: number, w: number, d: number, roof: number, tile: string, lift = 0): Isle => ({
	id,
	x,
	z,
	r,
	top: DECK + lift,
	court: id === 'tower' ? { x, z, hw: w / 2, hd: d / 2, roof: DECK + lift + roof } : { x, z: z - (id === 'star' ? 0 : 12), hw: w / 2, hd: d / 2, roof: DECK + lift + roof },
	tile
});

export const ISLES: Record<IsleId, Isle> = {
	star: isle('star', 0, 0, 330, 210, 180, 28, '#7fb5a0'),
	samsin: isle('samsin', 60, -820, 190, 116, 96, 20, '#f0a9bd'),
	ibiga: isle('ibiga', 670, -360, 195, 116, 96, 20, '#3d4f9a'),
	tower: isle('tower', 620, 520, 150, 22, 22, 29, '#7fb5a0'),
	high: isle('high', -300, 730, 215, 140, 116, 27, '#f2ead6', 50),
	haemosu: isle('haemosu', -760, -60, 200, 116, 96, 20, '#d9a326')
};

export const ISLE_LIST: Isle[] = Object.values(ISLES);

/** How far the level top reaches, as a share of an isle's radius: wider east to west than north to south. */
export const TOP_X = 0.57;
export const TOP_Z = 0.5;

/** The rock of one isle at a point, without what is built on it: a low dome on top, then a steep fall into the cloud. */
export function isleHeight(s: Isle, x: number, z: number): number {
	const dx = (x - s.x) / (s.r * TOP_X);
	const dz = (z - s.z) / (s.r * TOP_Z);
	const d = Math.hypot(dx, dz);
	if (d <= 1) return s.top + 7 * (1 - d * d);
	const out = (d - 1) * s.r * 0.535;
	return s.top - out * 1.9 - out * out * 0.012;
}

/** The isles as plain shapes: close to the stage's ground, and good enough to test a course against. */
export function roughGround(x: number, z: number): number {
	let y = 0;
	for (const s of ISLE_LIST) {
		if (Math.abs(x - s.x) > s.r || Math.abs(z - s.z) > s.r) continue;
		const h = isleHeight(s, x, z);
		if (h > y) y = h;
	}
	return y;
}

/** The same with every court as one block as high as its roofs. */
export function roughSolid(x: number, z: number): number {
	let y = roughGround(x, z);
	for (const s of ISLE_LIST) {
		const c = s.court;
		if (Math.abs(x - c.x) <= c.hw && Math.abs(z - c.z) <= c.hd && c.roof > y) y = c.roof;
	}
	return y;
}

/** The isle a point is over, if any. */
export function isleUnder(x: number, z: number): Isle | null {
	for (const s of ISLE_LIST) {
		if (Math.hypot((x - s.x) / (s.r * TOP_X), (z - s.z) / (s.r * TOP_Z)) <= 1.25) return s;
	}
	return null;
}

/* ------------------------------------------------------------------ bridges */

export type Bridge = {
	from: IsleId;
	to: IsleId;
	ax: number;
	az: number;
	ay: number;
	cx: number;
	cz: number;
	cy: number;
	/** Unit direction on the plan, from a to c. */
	ux: number;
	uz: number;
	len: number;
	/** How high the arch stands over the straight line at its middle. */
	rise: number;
};

/** A deck's width, and how far a deck with its rails reaches above and below its own line. */
export const DECK_W = 5;
const DECK_UP = 1.3;
const DECK_DOWN = 0.5;

function span(from: IsleId, to: IsleId): Bridge {
	const A = ISLES[from];
	const B = ISLES[to];
	const d = Math.hypot(B.x - A.x, B.z - A.z);
	const ux = (B.x - A.x) / d;
	const uz = (B.z - A.z) / d;
	const len = d - A.r * 0.48 - B.r * 0.48;
	return { from, to, ax: A.x + ux * A.r * 0.48, az: A.z + uz * A.r * 0.48, ay: A.top + 0.2, cx: B.x - ux * B.r * 0.48, cz: B.z - uz * B.r * 0.48, cy: B.top + 0.2, ux, uz, len, rise: Math.min(18, len * 0.05) };
}

/** The gods' isles in a ring, as the stage joins them, and a spoke from Little Star's isle to each. */
const RING: IsleId[] = ['samsin', 'ibiga', 'tower', 'high', 'haemosu'];
export const BRIDGES: Bridge[] = [...RING.map((id, k) => span(id, RING[(k + 1) % RING.length])), ...RING.map((id) => span('star', id))];

export const bridgeBetween = (a: IsleId, b: IsleId): Bridge => BRIDGES.find((s) => (s.from === a && s.to === b) || (s.from === b && s.to === a))!;

/** Height of a deck's line, `t` of the way along it. */
export const deckY = (b: Bridge, t: number): number => b.ay + (b.cy - b.ay) * t + Math.sin(Math.PI * t) * b.rise;

/** A point on a deck's line: `t` along it, `side` metres to the right of the way from a to c. */
export function deckPoint(b: Bridge, t: number, side = 0): { x: number; y: number; z: number } {
	return { x: b.ax + b.ux * b.len * t - b.uz * side, y: deckY(b, t), z: b.az + b.uz * b.len * t + b.ux * side };
}

export type DeckHit = { y: number; dir: 1 | -1 };
const hit: DeckHit = { y: 0, dir: 1 };

/**
 * A ball of radius `r` against the decks. Null when it is clear; otherwise the height of the deck
 * there and the way to give: up if the ball is above the deck's line, down if it is under.
 * The answer is one shared object: read it before asking again.
 */
export function bridgeHit(x: number, y: number, z: number, r: number): DeckHit | null {
	for (const b of BRIDGES) {
		const px = x - b.ax;
		const pz = z - b.az;
		const along = px * b.ux + pz * b.uz;
		if (along < -r || along > b.len + r) continue;
		const side = Math.abs(px * b.uz - pz * b.ux);
		if (side > DECK_W / 2 + r) continue;
		const dy = y - deckY(b, Math.max(0, Math.min(1, along / b.len)));
		if (dy > DECK_UP + r || dy < -DECK_DOWN - r) continue;
		hit.y = y - dy;
		hit.dir = dy >= 0 ? 1 : -1;
		return hit;
	}
	return null;
}

/** Where a ball of radius `r` must sit to clear a deck it has struck. */
export const clearOfDeck = (h: DeckHit, r: number): number => (h.dir > 0 ? h.y + DECK_UP + r : h.y - DECK_DOWN - r);

/* ------------------------------------------------------------------ hoops */

/** A ring of light standing upright in the air. `nx, nz` is the level way through it; either way counts. */
export type Hoop = { x: number; y: number; z: number; nx: number; nz: number; r: number };

/** Where a move from a to b crosses a hoop's plane: how far from the hoop's middle, or -1 if the move does not cross it. */
export function crossing(h: Hoop, ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
	const da = (ax - h.x) * h.nx + (az - h.z) * h.nz;
	const db = (bx - h.x) * h.nx + (bz - h.z) * h.nz;
	if (da === db || da * db > 0) return -1;
	const t = da / (da - db);
	return Math.hypot(ax + (bx - ax) * t - h.x, ay + (by - ay) * t - h.y, az + (bz - az) * t - h.z);
}

/** Did a move from a to b pass through the hoop? `pad` widens the hoop by that many metres. */
export function through(h: Hoop, ax: number, ay: number, az: number, bx: number, by: number, bz: number, pad = 0): boolean {
	const d = crossing(h, ax, ay, az, bx, by, bz);
	return d >= 0 && d <= h.r + pad;
}

/** Where the line from a point along a direction meets a hoop's plane: how far ahead, and how far from its middle. Null if it runs beside the plane or the plane is behind. */
export function aimAt(h: Hoop, x: number, y: number, z: number, fx: number, fy: number, fz: number, out: { d: number; off: number; x: number; y: number; z: number }): typeof out | null {
	const along = fx * h.nx + fz * h.nz;
	if (Math.abs(along) < 1e-4) return null;
	const d = ((h.x - x) * h.nx + (h.z - z) * h.nz) / along;
	if (d <= 0) return null;
	out.d = d;
	out.x = x + fx * d;
	out.y = y + fy * d;
	out.z = z + fz * d;
	out.off = Math.hypot(out.x - h.x, out.y - h.y, out.z - h.z);
	return out;
}

const hoop = (x: number, y: number, z: number, yaw: number, r: number): Hoop => ({ x, y, z, nx: Math.sin(yaw), nz: Math.cos(yaw), r });

/* ------------------------------------------------------------------ places */

export type PlaceId = 'gate' | 'star' | 'samsin' | 'ibiga' | 'tower' | 'high' | 'bridge' | 'sea';

export type Place = {
	id: PlaceId;
	name: Text;
	/** One line said when the place is found. */
	note: Text;
	/** The ring of light to fly through to find it. The gate has none: it is home, and known from the start. */
	hoop: Hoop | null;
	/** Where the chart sets its pin. */
	x: number;
	z: number;
	/** Where a jump sets the chariot down, and which way it faces. */
	arrive: { x: number; y: number; z: number; yaw: number };
	tint: string;
};

const PLACE_R = 26;
const HM = ISLES.haemosu;
/** The open ground before Haemosu's gate, where the chariot is kept. */
export const YARD = { x: HM.x, y: HM.top, z: HM.z + 66 };

/** The spoke from Little Star's isle to Haemosu's: the hoop for the bridges hangs under its middle. */
const SPOKE = bridgeBetween('star', 'haemosu');
const underSpoke = deckPoint(SPOKE, 0.5);

const place = (id: PlaceId, name: Text, note: Text, h: Hoop | null, pin: [number, number], back: number, tint: string, arrive?: Place['arrive']): Place => ({
	id,
	name,
	note,
	hoop: h,
	x: pin[0],
	z: pin[1],
	// a jump sets the chariot down a little way off, flying at the place
	arrive: arrive ?? { x: h!.x - h!.nx * back, y: h!.y, z: h!.z - h!.nz * back, yaw: Math.atan2(h!.nx, h!.nz) },
	tint
});

export const PLACES: Place[] = [
	place(
		'gate',
		{ en: 'Haemosu’s gate', ko: '해모수궁 앞' },
		{ en: 'Gold tile on crimson. The chariot of five dragons is kept in the yard before the gate, between the two sun-crows.', ko: '붉은 기둥에 금빛 기와. 문 앞마당, 두 삼족오 사이에 오룡거를 둡니다.' },
		null,
		[YARD.x, YARD.z],
		0,
		'#d9a326',
		// a jump home sets the chariot down south of the gate, a glide from the gold ring
		{ x: YARD.x - 30, y: YARD.y + 40, z: YARD.z + 260, yaw: Math.PI - 0.115 }
	),
	place(
		'star',
		{ en: 'Little Star’s palace', ko: '소별왕궁' },
		{ en: 'Celadon tile over vermilion, on the largest isle: the house in the middle of the sky, a bridge from every other.', ko: '붉은 기둥 위 청자빛 기와. 하늘 한가운데 가장 큰 섬의 궁으로, 어느 섬에서든 다리 하나면 닿습니다.' },
		// on the open ground before the palace gate, flown east or west
		hoop(0, 270, 134, Math.PI / 2, PLACE_R),
		[0, -10],
		250,
		'#7fb5a0'
	),
	place(
		'samsin',
		{ en: 'Samsin’s palace', ko: '삼신궁' },
		{ en: 'Peach-pink tile inside a ring of birth flowers. Every child on earth begins as a flower in this garden.', ko: '탄생꽃이 둘러싼 복숭아빛 기와. 세상의 아이는 모두 이 꽃밭의 꽃으로 시작합니다.' },
		hoop(ISLES.samsin.x, 272, ISLES.samsin.z + 66, -Math.PI / 2, PLACE_R),
		[ISLES.samsin.x, ISLES.samsin.z],
		240,
		'#f0a9bd'
	),
	place(
		'ibiga',
		{ en: 'Ibiga’s palace', ko: '이비가궁' },
		{ en: 'Indigo tile and cloud-white walls. The loom of the weather stands in the court, and a few clouds are kept close.', ko: '쪽빛 기와에 구름처럼 흰 벽. 마당에는 날씨를 짜는 베틀이 서 있고, 구름 몇 점이 곁을 맴돕니다.' },
		hoop(ISLES.ibiga.x, 294, ISLES.ibiga.z - 34, 0, PLACE_R),
		[ISLES.ibiga.x, ISLES.ibiga.z],
		250,
		'#3d4f9a'
	),
	place(
		'tower',
		{ en: 'Star tower', ko: '별 누각' },
		{ en: 'Three storeys on an isle of its own, open at the top to every side, for watching the stars turn.', ko: '외딴 섬에 선 삼층 누각. 맨 위층은 사방이 트여 별이 도는 것을 봅니다.' },
		hoop(ISLES.tower.x + 46, 268, ISLES.tower.z, 0, 22),
		[ISLES.tower.x, ISLES.tower.z],
		230,
		'#5fa58c'
	),
	place(
		'high',
		{ en: 'The highest isle', ko: '가장 높은 섬' },
		{ en: 'White glaze and gilt, above all the others. The dragons must climb to reach it.', ko: '흰 유약에 금을 입힌 궁이 다른 섬들 위에 있습니다. 용들도 올라가야 닿습니다.' },
		hoop(ISLES.high.x, 326, ISLES.high.z + 80, -Math.PI / 2, PLACE_R),
		[ISLES.high.x, ISLES.high.z],
		250,
		'#c9b98a'
	),
	place(
		'bridge',
		{ en: 'Sky bridges', ko: '하늘다리' },
		{ en: 'Vermilion rails from rock to rock: every isle is a bridge from every other. The sun goes under.', ko: '바위에서 바위로 붉은 난간이 이어집니다. 섬과 섬은 모두 다리 하나 사이이고, 해는 그 아래로 지납니다.' },
		hoop(underSpoke.x, underSpoke.y - 8 - 22, underSpoke.z, 0.08, 22),
		[underSpoke.x, underSpoke.z],
		230,
		'#b3402e'
	),
	place(
		'sea',
		{ en: 'The cloud sea', ko: '구름 바다' },
		{ en: 'Under the isles the cloud lies like a floor, and the rock goes down into it. The living world is below.', ko: '섬들 아래로 구름이 바닥처럼 깔리고 바위는 그 속으로 내려갑니다. 그 밑이 이승입니다.' },
		hoop(170, CLOUD + 30, 640, Math.PI / 2, PLACE_R),
		[170, 640],
		240,
		'#8fa6c4'
	)
];

export const placeById = (id: string): Place | undefined => PLACES.find((p) => p.id === id);

/* ------------------------------------------------------------------ the Sun's Round */

export const RING_R = 20;

/**
 * The round, clockwise from the west as the sun goes: out over Haemosu's own roofs, north and east
 * round Little Star's isle, under and over the bridges, up to the highest isle, and a long glide
 * home along the last bridge. Each row is a ring's middle; the way through it is worked out from
 * its neighbours. The first ring is the gold one at the gate, and the last is the same ring again.
 */
const LINE: [number, number, number][] = [
	[YARD.x, 272, YARD.z + 2],
	[-742, 290, -178],
	[-640, 272, -296],
	[-447.6, 226, -349.6],
	[-290, 234, -402],
	[-125, 262, -434],
	[32, 287, -439],
	[205, 262, -385],
	[378.8, 228, -203.5],
	[452, 246, -22],
	[420, 264, 156],
	[329.5, 287, 276.3],
	[188, 262, 400],
	[22, 252, 476],
	[-95, 286, 566],
	[-205, 334, 664 - 28],
	[-392, 330, 598],
	[-436, 314, 436],
	[-592, 300, 300],
	[-704, 284, 188]
];

function courseRings(): Hoop[] {
	const n = LINE.length;
	const rings = LINE.map(([x, y, z], i) => {
		// the gate ring is flown north, out and home; the others face along the line through them
		if (i === 0) return hoop(x, y, z, Math.PI, RING_R + 4);
		const a = LINE[i - 1];
		const b = LINE[(i + 1) % n];
		const ix = x - a[0];
		const iz = z - a[2];
		const ox = b[0] - x;
		const oz = b[2] - z;
		const il = Math.hypot(ix, iz);
		const ol = Math.hypot(ox, oz);
		return hoop(x, y, z, Math.atan2(ix / il + ox / ol, iz / il + oz / ol), RING_R);
	});
	return [...rings, rings[0]];
}

export type Course = {
	rings: Hoop[];
	/** Seconds each ring puts on the clock; the first is what the round starts with. */
	bonus: number[];
};

/** Seconds on the clock at the gate, and how generous each ring is: its share of the flight to it at an easy pace. */
export const START_TIME = 18;
const PACE = 54;
const GRACE = 1;

export const COURSE: Course = (() => {
	const rings = courseRings();
	const bonus = rings.map((r, i) => {
		if (i === 0) return START_TIME;
		const p = rings[i - 1];
		return Math.round(((Math.hypot(r.x - p.x, r.y - p.y, r.z - p.z) / PACE) * GRACE + 0.4) * 2) / 2;
	});
	return { rings, bonus };
})();

/** Rings hung under a deck: the course goes below the bridge there. For the chart, and for the tests. */
export const UNDER = [3, 8];
/** Rings set over a deck. */
export const OVER = [6, 11];

/* ------------------------------------------------------------------ thunderheads */

export type Storm = {
	/** The middle of its drift. */
	x: number;
	y: number;
	z: number;
	/** The dark body, and how far its lightning reaches. */
	r: number;
	reach: number;
	/** The drift: this far each way, there and back in `period` seconds. */
	ax: number;
	az: number;
	period: number;
	phase: number;
	/** Half the storm strikes on the beat and half between beats. */
	off: number;
};

/** The storm's beat: seconds from one strike to the next, how long the charge shows before it, and how long the strike lasts. */
export const BEAT = 3.6;
export const CHARGE = 1.2;
export const STRIKE = 0.35;

const storm = (x: number, y: number, z: number, ax: number, az: number, period: number, phase: number, off: number): Storm => ({ x, y, z, r: 40, reach: 78, ax, az, period, phase, off: off * (BEAT / 2) });

/** Six thunderheads, each drifting across one stretch of the round. None has a name. */
export const STORMS: Storm[] = [
	storm(-210, 246, -420, 26, 92, 15, 0.0, 0),
	storm(292, 246, -296, 70, -66, 13, 0.35, 1),
	storm(440, 254, 66, 96, 8, 16, 0.6, 0),
	storm(262, 270, 340, 64, 70, 14, 0.15, 1),
	storm(-42, 270, 530, 82, -54, 15, 0.8, 0),
	storm(-512, 306, 368, 78, -46, 13, 0.5, 1)
];

/** Where a thunderhead is at time `t`. */
export function stormAt(s: Storm, t: number, out: { x: number; y: number; z: number }): typeof out {
	const k = Math.sin((t / s.period + s.phase) * Math.PI * 2);
	out.x = s.x + s.ax * k;
	out.y = s.y + Math.sin((t / s.period + s.phase) * Math.PI * 4) * 6;
	out.z = s.z + s.az * k;
	return out;
}

/** Where a thunderhead is in its beat: `charge` climbs from 0 to 1 over the second before it strikes, and `id` counts its strikes. */
export function stormBeat(s: Storm, t: number, out: { charge: number; strike: boolean; id: number }): typeof out {
	const u = t + s.off;
	const id = Math.floor(u / BEAT);
	const at = u - id * BEAT;
	out.id = id;
	out.strike = at < STRIKE;
	out.charge = at > BEAT - CHARGE ? (at - (BEAT - CHARGE)) / CHARGE : 0;
	return out;
}
