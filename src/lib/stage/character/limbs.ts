import { cone, creases, ellipsoid, sculpt, smax, smin, sphere, type Field, type Sculpt, type V3 } from './field';
import { DRESS } from './robe';

/**
 * The feet as soft volumes: the padded sock (beoseon) with its upturned toe, and the straw shoe
 * (jipsin) over it. The arms and hands are not sculpted here: they are the fitted body's own
 * (rig.ts), with every finger jointed.
 */

export type LimbMesh = Sculpt & { shade: Float32Array };

/* ------------------------------------------------------------------ feet */

/** A foot's own space: x to its outer side, y up from the floor, z toward the toes. */
function footSpace(i: number): (x: number, y: number, z: number, out: V3) => V3 {
	const f = DRESS.feet[i];
	const c = Math.cos(f.turn);
	const s = Math.sin(f.turn);
	return (x, y, z, out) => {
		const px = x - f.x;
		const pz = z - f.z;
		out[0] = px * c - pz * s;
		out[1] = y;
		out[2] = px * s + pz * c;
		return out;
	};
}

/** The foot in its sock: a soft wedge with the padded sock's upturned toe. */
function sock(x: number, y: number, z: number): number {
	let d = sphere(x, y, z, 0, 0.047, -0.046, 0.034);
	d = smin(d, ellipsoid(x, y, z, 0, 0.047, 0.03, 0.039, 0.034, 0.088), 0.03);
	d = smin(d, ellipsoid(x, y, z, 0.003, 0.036, 0.112, 0.042, 0.023, 0.052), 0.03);
	d = smin(d, sphere(x, y, z, 0.002, 0.047, 0.166, 0.0105), 0.02);
	d = smin(d, cone(x, y, z, 0, 0.07, -0.03, 0, 0.22, -0.034, 0.036, 0.042), 0.03);
	return d;
}

/** The straw shoe: a woven sole, a low rim, a cap over the toes and a counter behind the heel. */
function shoe(x: number, y: number, z: number): number {
	const sole = ellipsoid(x, y, z, 0.001, 0.009, 0.05, 0.05, 0.0105, 0.134);
	const rim = 0.03 + 0.034 * step(0.07, 0.13, z) + 0.024 * step(-0.03, -0.065, z);
	const upper = smax(sock(x, y, z) - 0.0048, y - rim, 0.005);
	return Math.max(smin(sole, upper, 0.006), -y);
}

const step = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

export function sculptSock(i: number, cell = 0.003): LimbMesh {
	const to = footSpace(i);
	const q: V3 = [0, 0, 0];
	const f: Field = (x, y, z) => {
		to(x, y, z, q);
		return Math.max(sock(q[0], q[1], q[2]), q[1] - 0.2, 0.012 - q[1]);
	};
	const p = DRESS.feet[i];
	const s = sculpt(f, { min: [p.x - 0.2, 0, p.z - 0.2], max: [p.x + 0.2, 0.22, p.z + 0.24], cell });
	return { ...s, shade: creases(s, f, 0.01) };
}

export function sculptShoe(i: number, cell = 0.003): LimbMesh {
	const to = footSpace(i);
	const q: V3 = [0, 0, 0];
	const f: Field = (x, y, z) => {
		to(x, y, z, q);
		return shoe(q[0], q[1], q[2]);
	};
	// the weave: cords across the sole and the cap
	const weave: Field = (x, y, z) => {
		to(x, y, z, q);
		return shoe(q[0], q[1], q[2]) - 0.0007 * Math.sin(q[2] * 520) * Math.cos(q[0] * 240 + q[1] * 300);
	};
	const p = DRESS.feet[i];
	const s = sculpt(f, { min: [p.x - 0.2, -0.004, p.z - 0.2], max: [p.x + 0.2, 0.1, p.z + 0.24], cell, normals: weave });
	return { ...s, shade: creases(s, f, 0.008) };
}
