/**
 * Collision for the walk mode. The world is a height field plus upright solids: boxes turned about
 * the vertical, and cylinders. That covers a palace (platforms, steps, walls, columns, furniture) and
 * keeps every test exact and cheap, so a body never tunnels and never jitters on a triangle seam.
 */

export type Solid = {
	kind: 'box' | 'cyl';
	x: number;
	z: number;
	/** Half extents along the solid's own axes (box), or radius in `hx` (cylinder). */
	hx: number;
	hz: number;
	cos: number;
	sin: number;
	y0: number;
	y1: number;
	/** Off while a door stands open. */
	on: boolean;
	/** Never stood on or stepped over (a door leaf, a thin screen). */
	thin?: boolean;
};

export type Height = (x: number, z: number) => number;

const CELL = 6;

export class World {
	private grid = new Map<number, Solid[]>();
	readonly solids: Solid[] = [];
	constructor(
		readonly ground: Height,
		/** Water surface at a point, or -Infinity on dry land. */
		readonly water: Height
	) {}

	private key(i: number, j: number): number {
		return (i + 4096) * 8192 + (j + 4096);
	}

	private insert(s: Solid): Solid {
		const r = s.kind === 'cyl' ? s.hx : Math.hypot(s.hx, s.hz);
		const i0 = Math.floor((s.x - r) / CELL);
		const i1 = Math.floor((s.x + r) / CELL);
		const j0 = Math.floor((s.z - r) / CELL);
		const j1 = Math.floor((s.z + r) / CELL);
		for (let i = i0; i <= i1; i++) {
			for (let j = j0; j <= j1; j++) {
				const k = this.key(i, j);
				let cell = this.grid.get(k);
				if (!cell) this.grid.set(k, (cell = []));
				cell.push(s);
			}
		}
		this.solids.push(s);
		return s;
	}

	box(x: number, z: number, w: number, d: number, y0: number, y1: number, yaw = 0, thin = false): Solid {
		return this.insert({ kind: 'box', x, z, hx: w / 2, hz: d / 2, cos: Math.cos(yaw), sin: Math.sin(yaw), y0, y1, on: true, thin });
	}

	cyl(x: number, z: number, r: number, y0: number, y1: number): Solid {
		return this.insert({ kind: 'cyl', x, z, hx: r, hz: r, cos: 1, sin: 0, y0, y1, on: true });
	}

	private seen = new Set<Solid>();

	/** Every solid whose cell a circle touches. */
	near(x: number, z: number, r: number, out: Solid[]): Solid[] {
		out.length = 0;
		this.seen.clear();
		const i0 = Math.floor((x - r) / CELL);
		const i1 = Math.floor((x + r) / CELL);
		const j0 = Math.floor((z - r) / CELL);
		const j1 = Math.floor((z + r) / CELL);
		for (let i = i0; i <= i1; i++) {
			for (let j = j0; j <= j1; j++) {
				const cell = this.grid.get(this.key(i, j));
				if (!cell) continue;
				for (const s of cell) {
					if (!s.on || this.seen.has(s)) continue;
					this.seen.add(s);
					out.push(s);
				}
			}
		}
		return out;
	}

	/** True when a point lies inside any solid (the camera asks). */
	blocked(x: number, y: number, z: number, pad: number): boolean {
		for (const s of this.near(x, z, pad, this.tmp)) {
			if (y < s.y0 - pad || y > s.y1 + pad) continue;
			if (pushOut(s, x, z, pad, this.hit)) return true;
		}
		return y < this.ground(x, z) + pad * 0.5;
	}

	private tmp: Solid[] = [];
	private hit = { nx: 0, nz: 0, depth: 0 };
}

type Hit = { nx: number; nz: number; depth: number };

/** Circle against a solid in plan. Fills the push direction and depth and returns true when they overlap. */
export function pushOut(s: Solid, x: number, z: number, r: number, out: Hit): boolean {
	const dx = x - s.x;
	const dz = z - s.z;
	if (s.kind === 'cyl') {
		const d = Math.hypot(dx, dz);
		const pen = s.hx + r - d;
		if (pen <= 0) return false;
		out.nx = d > 1e-6 ? dx / d : 1;
		out.nz = d > 1e-6 ? dz / d : 0;
		out.depth = pen;
		return true;
	}
	// into the box's own frame (yaw about +y turns +x toward -z)
	const lx = dx * s.cos - dz * s.sin;
	const lz = dx * s.sin + dz * s.cos;
	const cx = Math.max(-s.hx, Math.min(s.hx, lx));
	const cz = Math.max(-s.hz, Math.min(s.hz, lz));
	let nx = lx - cx;
	let nz = lz - cz;
	let d = Math.hypot(nx, nz);
	let pen: number;
	if (d > 1e-6) {
		pen = r - d;
		if (pen <= 0) return false;
		nx /= d;
		nz /= d;
	} else {
		// centre inside: leave by the nearest face
		const px = s.hx - Math.abs(lx);
		const pz = s.hz - Math.abs(lz);
		if (px < pz) {
			nx = lx >= 0 ? 1 : -1;
			nz = 0;
			pen = px + r;
		} else {
			nx = 0;
			nz = lz >= 0 ? 1 : -1;
			pen = pz + r;
		}
		d = 0;
	}
	out.nx = nx * s.cos + nz * s.sin;
	out.nz = -nx * s.sin + nz * s.cos;
	out.depth = pen;
	return true;
}

/** True when a point's plan position is over a solid's footprint, grown by `pad`. */
export function over(s: Solid, x: number, z: number, pad: number): boolean {
	const dx = x - s.x;
	const dz = z - s.z;
	if (s.kind === 'cyl') return dx * dx + dz * dz <= (s.hx + pad) * (s.hx + pad);
	const lx = dx * s.cos - dz * s.sin;
	const lz = dx * s.sin + dz * s.cos;
	return Math.abs(lx) <= s.hx + pad && Math.abs(lz) <= s.hz + pad;
}

/* ------------------------------------------------------------------ the walker */

export const WALK = { radius: 0.3, height: 1.74, step: 0.38, gravity: 24, jump: 7.4, walk: 3.4, run: 8.6, sprint: 12.8, swimDepth: 1.15 };

export type Body = {
	x: number;
	y: number;
	z: number;
	vx: number;
	vy: number;
	vz: number;
	grounded: boolean;
	/** Seconds since the feet last touched, for a forgiving jump. */
	air: number;
	/** How deep the feet are under water, 0 on land. */
	wet: number;
	swimming: boolean;
	/** Downward speed at the last landing, for the squash. */
	landed: number;
};

export function makeBody(x: number, y: number, z: number): Body {
	return { x, y, z, vx: 0, vy: 0, vz: 0, grounded: false, air: 0, wet: 0, swimming: false, landed: 0 };
}

const list: Solid[] = [];
const hit: Hit = { nx: 0, nz: 0, depth: 0 };

/** The surface a body at this point and foot height stands on: the land, or the top of a solid within a step. */
function floorUnder(w: World, x: number, z: number, feet: number, r: number): number {
	let y = w.ground(x, z);
	for (const s of w.near(x, z, r, list)) {
		if (s.thin || s.y1 > feet + WALK.step || s.y1 <= y) continue;
		if (over(s, x, z, r * 0.45)) y = s.y1;
	}
	return y;
}

/**
 * Advance a body by `dt` toward a wanted plan velocity. Call with a small fixed step.
 * `jump` is consumed when it fires.
 */
export function stepBody(w: World, b: Body, wantX: number, wantZ: number, jump: boolean, dt: number): boolean {
	const r = WALK.radius;
	const accel = b.grounded ? 16 : 4.5;
	const k = Math.min(1, accel * dt);
	b.vx += (wantX - b.vx) * k;
	b.vz += (wantZ - b.vz) * k;

	let jumped = false;
	if (jump && (b.grounded || b.air < 0.12 || b.swimming)) {
		b.vy = b.swimming ? WALK.jump * 0.55 : WALK.jump;
		b.grounded = false;
		b.air = 1;
		jumped = true;
	}

	b.x += b.vx * dt;
	b.z += b.vz * dt;

	// walls: anything taller than a step above the feet pushes back
	for (let pass = 0; pass < 2; pass++) {
		for (const s of w.near(b.x, b.z, r + 0.05, list)) {
			if (s.y1 <= b.y + (s.thin ? 0.02 : WALK.step) || s.y0 >= b.y + WALK.height) continue;
			if (!pushOut(s, b.x, b.z, r, hit)) continue;
			b.x += hit.nx * hit.depth;
			b.z += hit.nz * hit.depth;
			const vn = b.vx * hit.nx + b.vz * hit.nz;
			if (vn < 0) {
				b.vx -= hit.nx * vn;
				b.vz -= hit.nz * vn;
			}
		}
	}
	// banks too steep to climb push back the same way
	const here = w.ground(b.x, b.z);
	if (b.grounded && here > b.y + WALK.step * 1.6) {
		b.x -= b.vx * dt;
		b.z -= b.vz * dt;
		b.vx = b.vz = 0;
	}

	// a lintel or a beam overhead stops a jump
	if (b.vy > 0) {
		for (const s of w.near(b.x, b.z, r, list)) {
			if (s.y0 > b.y + WALK.height - 0.1 && s.y0 < b.y + WALK.height + b.vy * dt + 0.05 && over(s, b.x, b.z, r * 0.8)) b.vy = 0;
		}
	}

	const floor = floorUnder(w, b.x, b.z, b.y, r);
	const water = w.water(b.x, b.z);
	b.wet = Math.max(0, water - Math.max(floor, b.y));
	const afloat = water - WALK.swimDepth;
	b.swimming = water > -1e6 && floor < afloat && b.y <= afloat + 0.12;

	if (b.swimming) {
		// buoyancy holds the shoulders at the surface
		b.vy += (afloat - b.y) * 30 * dt - b.vy * 6 * dt;
		b.y += b.vy * dt;
		if (b.y < floor) b.y = floor;
		b.grounded = false;
		b.air = 0;
		return jumped;
	}

	b.vy -= WALK.gravity * dt;
	b.y += b.vy * dt;
	if (b.y <= floor) {
		if (!b.grounded && b.vy < -3) b.landed = -b.vy;
		b.y = floor;
		b.vy = 0;
		b.grounded = true;
		b.air = 0;
	} else if (b.grounded && b.vy <= 0 && b.y - floor < WALK.step) {
		// walking down steps and slopes keeps the feet on the ground
		b.y = floor;
		b.vy = 0;
	} else {
		b.grounded = false;
		b.air += dt;
	}
	return jumped;
}

/* ------------------------------------------------------------------ the ball */

export type Ball = { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; spin: number; rest: boolean };

/** A stuffed leather ball: it bounces, rolls, slows on grass, and floats. Returns the speed of any bounce, for the sound. */
export function stepBall(w: World, b: Ball, dt: number): number {
	if (b.rest) return 0;
	let knock = 0;
	b.vy -= WALK.gravity * dt;
	b.x += b.vx * dt;
	b.y += b.vy * dt;
	b.z += b.vz * dt;

	for (const s of w.near(b.x, b.z, b.r + 0.05, list)) {
		if (b.y - b.r >= s.y1 - 0.06 || b.y + b.r <= s.y0) continue;
		if (!pushOut(s, b.x, b.z, b.r, hit)) continue;
		b.x += hit.nx * hit.depth;
		b.z += hit.nz * hit.depth;
		const vn = b.vx * hit.nx + b.vz * hit.nz;
		if (vn < 0) {
			b.vx -= hit.nx * vn * 1.55;
			b.vz -= hit.nz * vn * 1.55;
			knock = Math.max(knock, -vn);
		}
	}

	let floor = w.ground(b.x, b.z);
	for (const s of w.near(b.x, b.z, b.r, list)) {
		if (s.thin || s.y1 > b.y + 0.05 || s.y1 <= floor) continue;
		if (over(s, b.x, b.z, 0)) floor = s.y1;
	}
	const water = w.water(b.x, b.z);
	if (water > floor + b.r && b.y < water) {
		// it floats: lift toward the surface, heavy drag
		b.vy += (water - b.y) * 40 * dt + WALK.gravity * dt;
		const drag = Math.exp(-3 * dt);
		b.vx *= drag;
		b.vy *= drag;
		b.vz *= drag;
		return knock;
	}
	if (b.y - b.r < floor) {
		b.y = floor + b.r;
		// slope pushes the ball downhill
		const e = 0.25;
		const gx = (w.ground(b.x + e, b.z) - w.ground(b.x - e, b.z)) / (2 * e);
		const gz = (w.ground(b.x, b.z + e) - w.ground(b.x, b.z - e)) / (2 * e);
		if (b.vy < -1.2) {
			knock = Math.max(knock, -b.vy);
			b.vy = -b.vy * 0.52;
		} else b.vy = 0;
		b.vx -= gx * 9 * dt;
		b.vz -= gz * 9 * dt;
		const roll = Math.exp(-0.9 * dt);
		b.vx *= roll;
		b.vz *= roll;
		if (Math.hypot(b.vx, b.vz) < 0.05 && Math.hypot(gx, gz) < 0.08 && b.vy === 0) {
			b.vx = b.vz = 0;
			b.rest = true;
		}
	}
	b.spin += Math.hypot(b.vx, b.vz) * dt / b.r;
	return knock;
}

/* ------------------------------------------------------------------ cloth */

/**
 * A banner as a grid of points on distance constraints, pinned down one edge. Position-based: stable at
 * any frame rate, and it never stretches more than the few relaxations allow.
 */
export class Cloth {
	readonly pos: Float32Array;
	private prev: Float32Array;
	readonly nx: number;
	readonly ny: number;
	private rest: number;
	private restY: number;

	constructor(
		readonly origin: [number, number, number],
		readonly w: number,
		readonly h: number,
		nx = 7,
		ny = 14
	) {
		this.nx = nx;
		this.ny = ny;
		this.pos = new Float32Array(nx * ny * 3);
		this.prev = new Float32Array(nx * ny * 3);
		this.rest = w / (nx - 1);
		this.restY = h / (ny - 1);
		for (let j = 0; j < ny; j++) {
			for (let i = 0; i < nx; i++) {
				const k = (j * nx + i) * 3;
				this.pos[k] = origin[0] + i * this.rest;
				this.pos[k + 1] = origin[1] - j * this.restY;
				this.pos[k + 2] = origin[2];
			}
		}
		this.prev.set(this.pos);
	}

	/** `wind` is a plan vector in m/s; `t` drives the gusts. */
	step(dt: number, t: number, windX: number, windZ: number): void {
		const { pos, prev, nx, ny } = this;
		const h = Math.min(dt, 1 / 30);
		for (let j = 0; j < ny; j++) {
			for (let i = 1; i < nx; i++) {
				const k = (j * nx + i) * 3;
				const gust = 0.6 + 0.4 * Math.sin(t * 1.7 + j * 0.5 + i * 0.9) + 0.3 * Math.sin(t * 4.3 + i * 1.3);
				const ax = windX * gust * 3;
				const az = windZ * gust * 3 + Math.sin(t * 3.1 + j * 0.8) * 1.2;
				for (let c = 0; c < 3; c++) {
					const p = pos[k + c];
					const a = c === 0 ? ax : c === 1 ? -9.8 * 0.35 : az;
					pos[k + c] = p + (p - prev[k + c]) * 0.985 + a * h * h;
					prev[k + c] = p;
				}
			}
		}
		for (let it = 0; it < 4; it++) {
			for (let j = 0; j < ny; j++) {
				for (let i = 0; i < nx; i++) {
					if (i + 1 < nx) this.link(j * nx + i, j * nx + i + 1, this.rest, i === 0);
					if (j + 1 < ny) this.link(j * nx + i, (j + 1) * nx + i, this.restY, i === 0);
				}
			}
		}
	}

	private link(a: number, b: number, rest: number, aPinned: boolean): void {
		const p = this.pos;
		const ia = a * 3;
		const ib = b * 3;
		const dx = p[ib] - p[ia];
		const dy = p[ib + 1] - p[ia + 1];
		const dz = p[ib + 2] - p[ia + 2];
		const d = Math.hypot(dx, dy, dz) || 1e-6;
		const k = (d - rest) / d;
		const bPinned = b % this.nx === 0;
		const wa = aPinned ? 0 : bPinned ? 1 : 0.5;
		const wb = bPinned ? 0 : aPinned ? 1 : 0.5;
		p[ia] += dx * k * wa;
		p[ia + 1] += dy * k * wa;
		p[ia + 2] += dz * k * wa;
		p[ib] -= dx * k * wb;
		p[ib + 1] -= dy * k * wb;
		p[ib + 2] -= dz * k * wb;
	}
}
