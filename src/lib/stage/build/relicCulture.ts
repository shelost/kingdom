import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { halo } from './bladeKit';
import { silkMaterial } from './relicSurface';

/**
 * The things of the wiki's Culture shelf that had no piece in the halls, at true size (metres) unless a
 * piece says it is a model: the instruments of the four courts and Tang, the bands and hats of the
 * relics, the sacred pole, the gilt shoes of the dead, the house and the yard, the tombs and the
 * pagoda as small models, the boards of baduk and janggi, the polo stick and the shaman's drum.
 * Every piece stands with its foot at y = 0 and its face to +z.
 */

const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
	const m = new THREE.Mesh(geo, mat);
	m.position.set(x, y, z);
	m.castShadow = true;
	m.receiveShadow = true;
	return m;
};

const owned = <M extends THREE.Material>(m: M): M => {
	m.userData.owned = true;
	return m;
};

const std = (color: string, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => {
	const m = owned(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }));
	// every matt thing has a tooth to it (clay, straw, bark, plaster): a faint grain in the light, never a flat fill
	if (roughness >= 0.6 && !m.map && !m.transparent && typeof document !== 'undefined') {
		m.bumpMap = grainTex();
		m.bumpScale = 0.35;
	}
	return m;
};

const phys = (o: THREE.MeshPhysicalMaterialParameters) => owned(new THREE.MeshPhysicalMaterial(o));

/** A canvas texture drawn once. */
function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]): THREE.CanvasTexture {
	const cv = document.createElement('canvas');
	cv.width = w;
	cv.height = h;
	const c = cv.getContext('2d')!;
	draw(c, w, h);
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	if (repeat) {
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(repeat[0], repeat[1]);
	}
	return t;
}

/** Wood with its grain running along u. */
function woodTex(base: string, line: string, seed = 1): THREE.CanvasTexture {
	return painted(512, 128, (c, w, h) => {
		c.fillStyle = base;
		c.fillRect(0, 0, w, h);
		let s = seed;
		const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
		for (let i = 0; i < 60; i++) {
			c.strokeStyle = line;
			c.globalAlpha = 0.08 + r() * 0.18;
			c.lineWidth = 0.6 + r() * 1.8;
			const y = r() * h;
			c.beginPath();
			c.moveTo(0, y);
			for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x * 0.012 + i) * (2 + r() * 4));
			c.stroke();
		}
		c.globalAlpha = 1;
	});
}

const woodMat = (base: string, line: string, roughness = 0.55, seed = 1) => {
	const m = std(base, roughness);
	m.color.set('#ffffff');
	m.map = woodTex(base, line, seed);
	return m;
};

/** A tube through points, thick `r`. */
const tube = (pts: THREE.Vector3[], r: number, mat: THREE.Material, seg = 48, radial = 10) =>
	mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, radial, false), mat);

/** A straight string from a to b. */
function stringBetween(a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material): THREE.Mesh {
	const len = a.distanceTo(b);
	const m = mesh(new THREE.CylinderGeometry(r, r, len, 5), mat);
	m.position.copy(a).add(b).multiplyScalar(0.5);
	m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
	m.castShadow = false;
	return m;
}

const silkString = () => std('#efe2bf', 0.45, 0, { emissive: '#2a2418', emissiveIntensity: 0.15 });

/* ------------------------------------------------------------------ the zithers */

/**
 * A long zither on its low stand: a hollow board, its top arched across, strings on bridges.
 * `kind` gayageum: twelve strings on movable bridges, a ram's-horn tail at the foot.
 * `kind` geomungo: six strings over sixteen high frets and three bridges, a darker wood.
 */
function zither(mats: RelicMats, kind: 'gayageum' | 'geomungo'): THREE.Group {
	const g = new THREE.Group();
	g.name = `culture-${kind}`;
	const L = kind === 'gayageum' ? 1.6 : 1.62;
	const W = kind === 'gayageum' ? 0.28 : 0.22;
	const H = 0.09;
	const wood = kind === 'gayageum' ? woodMat('#b0773e', '#5d3412', 0.5, 3) : woodMat('#5b3a22', '#24130a', 0.45, 7);
	const rim = std(kind === 'gayageum' ? '#3a2414' : '#1b0f08', 0.5);
	// the board: an arched top over flat sides, lying along x
	const shape = new THREE.Shape();
	shape.moveTo(-W / 2, 0);
	shape.lineTo(W / 2, 0);
	shape.lineTo(W / 2, H * 0.62);
	shape.quadraticCurveTo(0, H * 1.18, -W / 2, H * 0.62);
	shape.closePath();
	const body = mesh(new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 18 }), wood);
	body.rotation.y = Math.PI / 2;
	body.position.set(-L / 2, 0.08, 0);
	g.add(body);
	// the low stand under each end
	for (const x of [-L * 0.36, L * 0.36]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.08, W * 0.8), rim, x, 0.04, 0));
	const top = 0.08 + H * 0.88;
	const strings = kind === 'gayageum' ? 12 : 6;
	const head = -L / 2 + 0.1;
	const foot = L / 2 - (kind === 'gayageum' ? 0.18 : 0.08);
	// the head-end saddle the strings cross
	g.add(mesh(new THREE.BoxGeometry(0.03, 0.016, W * 0.86), rim, head, top + 0.008, 0));
	const silk = silkString();
	const bridge = std(kind === 'gayageum' ? '#efe6d2' : '#d8c8a8', 0.4);
	for (let i = 0; i < strings; i++) {
		const z = (i / (strings - 1) - 0.5) * W * 0.78;
		// the bridges climb across the board in a diagonal, as they stand when it is tuned
		const bx = kind === 'gayageum' ? L * 0.1 + (i / (strings - 1)) * L * 0.24 : L * 0.18;
		const bh = kind === 'gayageum' ? 0.05 : 0.022;
		const by = top + bh;
		g.add(stringBetween(new THREE.Vector3(head, top + 0.018, z), new THREE.Vector3(bx, by, z), 0.0011, silk));
		g.add(stringBetween(new THREE.Vector3(bx, by, z), new THREE.Vector3(foot, top + 0.012, z), 0.0011, silk));
		// a gayageum bridge (안족) is a little inverted V, one per string
		const legs = new THREE.Shape();
		legs.moveTo(-0.013, 0);
		legs.lineTo(-0.004, bh);
		legs.lineTo(0.004, bh);
		legs.lineTo(0.013, 0);
		legs.lineTo(0.007, 0);
		legs.lineTo(0, bh * 0.6);
		legs.lineTo(-0.007, 0);
		legs.closePath();
		if (kind === 'gayageum' || i < 3) {
			const b = mesh(new THREE.ExtrudeGeometry(legs, { depth: 0.006, bevelEnabled: false }), bridge);
			b.rotation.y = Math.PI / 2;
			b.position.set(kind === 'gayageum' ? bx : L * 0.18, top, kind === 'gayageum' ? z - 0.003 : (i - 1) * W * 0.3 - 0.003);
			if (kind === 'gayageum') g.add(b);
		}
	}
	if (kind === 'geomungo') {
		// three movable bridges under the outer strings, and sixteen high frets under the inner three
		for (const z of [-0.39, 0.3, 0.39]) g.add(mesh(new THREE.BoxGeometry(0.02, 0.022, 0.016), bridge, L * 0.18, top + 0.011, z * W));
		for (let k = 0; k < 16; k++) {
			const x = -L * 0.3 + k * L * 0.032;
			const fh = 0.028 - k * 0.0011;
			g.add(mesh(new THREE.BoxGeometry(0.008, fh, W * 0.5), bridge, x, top + fh / 2, -W * 0.06));
		}
		// the bamboo pick (술대) lies on the board
		const pick = mesh(new THREE.CylinderGeometry(0.003, 0.0045, 0.2, 8), std('#c9a25a', 0.5), L * 0.32, top + 0.03, W * 0.48);
		pick.rotation.z = Math.PI / 2;
		pick.rotation.y = 0.4;
		g.add(pick);
	} else {
		// the ram's-horn tail (양이두): two horns curl back off the foot, the strings tied off below them
		for (const s of [1, -1]) {
			const pts = [
				new THREE.Vector3(L / 2 - 0.02, top - 0.02, s * W * 0.18),
				new THREE.Vector3(L / 2 + 0.05, top + 0.02, s * W * 0.3),
				new THREE.Vector3(L / 2 + 0.1, top - 0.03, s * W * 0.36),
				new THREE.Vector3(L / 2 + 0.07, top - 0.08, s * W * 0.3),
				new THREE.Vector3(L / 2 + 0.03, top - 0.05, s * W * 0.24)
			];
			g.add(tube(pts, 0.016, rim, 40, 10));
		}
		// the coiled ends of the strings hang under the tail
		for (let i = 0; i < 12; i++) {
			const z = (i / 11 - 0.5) * W * 0.6;
			g.add(stringBetween(new THREE.Vector3(foot, top + 0.012, z), new THREE.Vector3(L / 2 + 0.02, 0.04, z * 0.8), 0.0013, silk));
		}
	}
	return g;
}

/** Gayageum (가야금): the twelve-string zither of King Gasil of Gaya. */
export const gayageum = (mats: RelicMats) => zither(mats, 'gayageum');
/** Geomungo (거문고): Goguryeo's six-string black zither, struck with a pick. */
export const geomungo = (mats: RelicMats) => zither(mats, 'geomungo');

/* ------------------------------------------------------------------ the lutes and the fiddle */

/** A pegbox with its pegs, at the top of a neck: `n` pegs to a side across x. */
function pegs(g: THREE.Group, y: number, n: number, mat: THREE.Material, spread = 0.03) {
	for (let i = 0; i < n; i++) {
		const s = i % 2 ? 1 : -1;
		const p = mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.06, 8), mat, s * spread, y + Math.floor(i / 2) * 0.03, 0.01);
		p.rotation.z = Math.PI / 2;
		g.add(p);
	}
}

/** Wolgeum (월금): a round flat soundbox like a full moon on a long fretted neck, four strings. */
export function wolgeum(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-wolgeum';
	const wood = woodMat('#8a4f24', '#3b1e0a', 0.42, 11);
	const dark = std('#2a160a', 0.45);
	const R = 0.19;
	const box = mesh(new THREE.CylinderGeometry(R, R, 0.055, 48), wood, 0, R + 0.02, 0);
	box.rotation.x = Math.PI / 2;
	g.add(box);
	// the soundboard's rosette and the tailpiece
	g.add(mesh(new THREE.TorusGeometry(R * 0.9, 0.004, 6, 48), dark, 0, R + 0.02, 0.028));
	g.add(mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012), dark, 0, R * 0.45, 0.033));
	const neckL = 0.5;
	g.add(mesh(new THREE.BoxGeometry(0.04, neckL, 0.025), wood, 0, 2 * R + neckL / 2, 0.004));
	for (let k = 0; k < 12; k++) g.add(mesh(new THREE.BoxGeometry(0.044, 0.006, 0.01), std('#e6d6b0', 0.4), 0, 2 * R + 0.03 + k * 0.034, 0.02));
	const headY = 2 * R + neckL;
	g.add(mesh(new THREE.BoxGeometry(0.05, 0.1, 0.03), dark, 0, headY + 0.05, 0));
	pegs(g, headY + 0.03, 4, dark, 0.035);
	const silk = silkString();
	for (let i = 0; i < 4; i++) {
		const x = (i - 1.5) * 0.008;
		g.add(stringBetween(new THREE.Vector3(x, R * 0.45, 0.04), new THREE.Vector3(x, headY, 0.022), 0.0008, silk));
	}
	return g;
}

/** Bipa (비파): the pear-shaped lute of Chang'an, its pegbox bent back. */
export function bipa(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-bipa';
	const wood = woodMat('#7a3e1c', '#2e1406', 0.38, 13);
	const dark = std('#24120a', 0.45);
	// the pear: a lathe outline, flattened front to back
	const prof: THREE.Vector2[] = [];
	for (let i = 0; i <= 24; i++) {
		const t = i / 24;
		const r = 0.165 * Math.sin(Math.PI * Math.pow(t, 0.75)) * (1 - 0.35 * t);
		prof.push(new THREE.Vector2(Math.max(0.001, r), t * 0.52));
	}
	const body = mesh(new THREE.LatheGeometry(prof, 48), wood, 0, 0.02, 0);
	body.scale.z = 0.32;
	g.add(body);
	// four frets on the neck and the bent-back head
	const neckY = 0.5;
	g.add(mesh(new THREE.BoxGeometry(0.04, 0.24, 0.03), wood, 0, neckY + 0.12, 0.02));
	for (let k = 0; k < 4; k++) g.add(mesh(new THREE.BoxGeometry(0.05, 0.012, 0.03), std('#e9dcb8', 0.4), 0, neckY + 0.03 + k * 0.05, 0.035));
	const head = mesh(new THREE.BoxGeometry(0.045, 0.14, 0.028), dark, 0, neckY + 0.3, -0.03);
	head.rotation.x = -0.8;
	g.add(head);
	pegs(g, neckY + 0.25, 4, dark, 0.034);
	g.add(mesh(new THREE.BoxGeometry(0.08, 0.012, 0.014), dark, 0, 0.12, 0.055));
	const silk = silkString();
	for (let i = 0; i < 4; i++) {
		const x = (i - 1.5) * 0.009;
		g.add(stringBetween(new THREE.Vector3(x, 0.12, 0.058), new THREE.Vector3(x, neckY + 0.24, 0.04), 0.0009, silk));
	}
	// a plectrum guard of painted leather across the belly
	const guard = mesh(new THREE.CircleGeometry(0.06, 24), std('#9b2a24', 0.6), 0, 0.22, 0.054);
	guard.scale.x = 1.6;
	g.add(guard);
	return g;
}

/** Haegeum (해금): a small bamboo soundbox on a tall neck, two silk strings, a bow threaded between them. */
export function haegeum(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-haegeum';
	const bamboo = std('#c8a35a', 0.5);
	const dark = std('#3a2414', 0.5);
	const box = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 24, 1, true), bamboo, 0, 0.09, 0);
	box.rotation.x = Math.PI / 2;
	g.add(box);
	const face = mesh(new THREE.CircleGeometry(0.055, 24), std('#d9c9a2', 0.6), 0, 0.09, 0.06);
	g.add(face);
	// the neck rises from the back of the box
	g.add(mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.68, 10), dark, 0, 0.09 + 0.34, -0.03));
	for (const y of [0.62, 0.7]) {
		const p = mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.08, 8), dark, 0.02, y, -0.03);
		p.rotation.z = Math.PI / 2;
		g.add(p);
	}
	const silk = silkString();
	for (const x of [-0.006, 0.006]) g.add(stringBetween(new THREE.Vector3(x, 0.1, 0.06), new THREE.Vector3(x, 0.7, -0.02), 0.0009, silk));
	// the bow: a bent stick, its hair strung between the two strings
	const bowPts = [new THREE.Vector3(-0.32, 0.16, 0.08), new THREE.Vector3(-0.1, 0.22, 0.1), new THREE.Vector3(0.14, 0.2, 0.09)];
	g.add(tube(bowPts, 0.004, dark, 24, 6));
	g.add(stringBetween(new THREE.Vector3(-0.31, 0.15, 0.075), new THREE.Vector3(0.13, 0.19, 0.085), 0.0016, std('#f3efe4', 0.6)));
	return g;
}

/** Gonghu (공후): the tall harp come east from the west, a carved dragon head on its post. */
export function gonghu(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-gonghu';
	const wood = woodMat('#6b2f18', '#2a0e04', 0.4, 17);
	const lac = phys({ color: '#7a1612', roughness: 0.3, clearcoat: 0.8 });
	// the foot: a bar on two feet, the soundbox standing up out of its back end
	g.add(mesh(new THREE.BoxGeometry(0.5, 0.05, 0.12), lac, 0.05, 0.05, 0));
	for (const x of [-0.15, 0.25]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.05, 0.16), wood, x, 0.025, 0));
	const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.18, 0.08, 0), new THREE.Vector3(-0.22, 0.5, 0), new THREE.Vector3(-0.12, 0.95, 0), new THREE.Vector3(0.05, 1.18, 0)]);
	g.add(mesh(new THREE.TubeGeometry(curve, 48, 0.045, 14, false), wood));
	// the arm from the post's head down toward the foot's far end
	const arm = new THREE.CatmullRomCurve3([new THREE.Vector3(0.05, 1.18, 0), new THREE.Vector3(0.22, 1.0, 0), new THREE.Vector3(0.3, 0.72, 0)]);
	g.add(mesh(new THREE.TubeGeometry(arm, 24, 0.022, 10, false), lac));
	// the dragon head on the post: a snout, a jaw and gold eyes
	const head = new THREE.Group();
	head.position.set(0.06, 1.2, 0);
	head.add(mesh(new THREE.SphereGeometry(0.06, 16, 12), wood));
	const snout = mesh(new THREE.ConeGeometry(0.035, 0.12, 12), wood, 0.08, 0.0, 0);
	snout.rotation.z = -Math.PI / 2;
	head.add(snout);
	for (const z of [-0.035, 0.035]) head.add(mesh(new THREE.SphereGeometry(0.012, 8, 6), mats.gold, 0.03, 0.025, z));
	const horn = mesh(new THREE.ConeGeometry(0.012, 0.09, 8), mats.gold, -0.03, 0.07, 0);
	horn.rotation.z = 0.6;
	head.add(horn);
	g.add(head);
	// twenty-one strings from the arm to the soundbox
	const silk = silkString();
	for (let i = 0; i < 21; i++) {
		const t = i / 20;
		const top = arm.getPoint(t);
		const bot = curve.getPoint(0.15 + t * 0.7);
		g.add(stringBetween(new THREE.Vector3(top.x, top.y - 0.02, 0), new THREE.Vector3(bot.x + 0.04, bot.y, 0), 0.0009, silk));
	}
	return g;
}

/* ------------------------------------------------------------------ the shaman's drum */

/** Janggu (장구): the hourglass drum of the gut, two heads laced across a lacquered waist. */
export function janggu(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-janggu';
	const lac = phys({ color: '#8a1a14', roughness: 0.28, clearcoat: 0.9 });
	const skin = std('#efe3c6', 0.7);
	const rope = std('#c8352a', 0.7);
	const prof: THREE.Vector2[] = [];
	for (let i = 0; i <= 30; i++) {
		const t = i / 30;
		const x = (t - 0.5) * 0.56;
		const r = 0.045 + 0.13 * Math.pow(Math.abs(t - 0.5) * 2, 2.2);
		prof.push(new THREE.Vector2(r, x));
	}
	const body = mesh(new THREE.LatheGeometry(prof, 40), lac, 0, 0.22, 0);
	body.rotation.z = Math.PI / 2;
	g.add(body);
	for (const s of [1, -1]) {
		const head = mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 40), skin, s * 0.29, 0.22, 0);
		head.rotation.z = Math.PI / 2;
		g.add(head);
		const hoop = mesh(new THREE.TorusGeometry(0.21, 0.008, 8, 40), std('#2a1a10', 0.5), s * 0.3, 0.22, 0);
		hoop.rotation.y = Math.PI / 2;
		g.add(hoop);
	}
	// the red cords lace one head to the other, in a zigzag round the waist
	for (let k = 0; k < 12; k++) {
		const a = (k / 12) * Math.PI * 2;
		const b = ((k + 0.5) / 12) * Math.PI * 2;
		g.add(stringBetween(new THREE.Vector3(-0.29, 0.22 + Math.cos(a) * 0.2, Math.sin(a) * 0.2), new THREE.Vector3(0.29, 0.22 + Math.cos(b) * 0.2, Math.sin(b) * 0.2), 0.004, rope));
	}
	// it lies in a low cradle, the stick across it
	for (const x of [-0.18, 0.18]) g.add(mesh(new THREE.BoxGeometry(0.04, 0.03, 0.3), std('#4a2e18', 0.6), x, 0.015, 0));
	const stick = mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.42, 8), std('#c9a25a', 0.5), 0.05, 0.45, 0.06);
	stick.rotation.z = Math.PI / 2 - 0.2;
	g.add(stick);
	return g;
}

/* ------------------------------------------------------------------ bands, hats and the red skein */

/** Woven silk of one colour that moves in the hall's wind wherever its cloth hangs free. */
const silkOf = (mats: RelicMats, color: string, sheen: string) => owned(silkMaterial(mats.kit, color, sheen, { damask: false, roughness: 0.5 }));

/** A band of silk round a head of `r`, knotted behind with two tails. */
function band(g: THREE.Group, silk: THREE.Material, r = 0.095, h = 0.03, tails = 0.36) {
	const b = mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), silk, 0, 0.12, 0);
	(silk as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
	g.add(b);
	// the knot at the back and the two tails falling from it
	g.add(mesh(new THREE.SphereGeometry(0.018, 12, 10), silk, 0, 0.12, -r - 0.008));
	for (const s of [1, -1]) {
		const pts = [new THREE.Vector3(s * 0.01, 0.12, -r - 0.01), new THREE.Vector3(s * 0.04, 0.05, -r - 0.05), new THREE.Vector3(s * 0.03, 0.12 - tails * 0.6, -r - 0.07), new THREE.Vector3(s * 0.05, 0.12 - tails, -r - 0.04)];
		const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.012, 8, false);
		// a tail is flat ribbon, not rope, and it swings more the farther it hangs from the knot
		const uvs = geo.getAttribute('uv');
		const sway = new Float32Array(uvs.count * 3);
		for (let i = 0; i < uvs.count; i++) {
			const t = uvs.getX(i);
			sway.set([0.03 * t * t, 0, 0.022 * t * t], i * 3);
		}
		geo.setAttribute('sway', new THREE.BufferAttribute(sway, 3));
		const tail = mesh(geo, silk);
		tail.scale.set(1.9, 1, 0.35);
		tail.position.z = (-r - 0.03) * 0.65;
		g.add(tail);
	}
}

/** A plain head form for a band to sit on: a dark velvet dome. */
function headForm(g: THREE.Group) {
	const form = mesh(new THREE.SphereGeometry(0.092, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), std('#1a1714', 0.9), 0, 0.105, 0);
	form.scale.y = 1.15;
	g.add(form);
	g.add(mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.105, 32), std('#1a1714', 0.9), 0, 0.0525, 0));
}

/** The hwarang's crescent headband: silk across the brow, a gold crescent at the centre, long tails behind. */
export function crescentHeadband(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-crescent-band';
	headForm(g);
	band(g, silkOf(mats, '#255cc2', '#80b4ff'), 0.096, 0.03, 0.4);
	const moon = new THREE.Shape();
	moon.absarc(0, 0, 0.026, -Math.PI / 2 - 1.1, Math.PI / 2 + 1.1, true);
	moon.absarc(0.012, 0.004, 0.02, Math.PI / 2 + 1.3, -Math.PI / 2 - 1.3, false);
	const m = mesh(new THREE.ExtrudeGeometry(moon, { depth: 0.003, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001 }), mats.gold, 0, 0.13, 0.097);
	m.rotation.z = Math.PI / 2;
	g.add(m);
	return g;
}

/** Seohyun's sky-blue band: silk tied across the brow, its tails trailing. */
export function blueHeadband(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-blue-band';
	headForm(g);
	band(g, silkOf(mats, '#3e8ef0', '#bfe0ff'), 0.096, 0.034, 0.46);
	return g;
}

/** The salt-seller's paeraengi: a low wide hat of split bamboo, a red cloth tail off the crown. */
export function paeraengi(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-paeraengi';
	const weave = painted(256, 256, (c, w, h) => {
		c.fillStyle = '#c9a868';
		c.fillRect(0, 0, w, h);
		for (let i = 0; i < 32; i++)
			for (let j = 0; j < 32; j++) {
				c.fillStyle = (i + j) % 2 ? '#a9864a' : '#dcc088';
				c.fillRect(i * 8 + ((j % 2) * 4), j * 8, 6, 7);
			}
		// grit of salt in the weave
		c.fillStyle = 'rgba(255,255,255,0.35)';
		for (let k = 0; k < 400; k++) c.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
	}, [6, 2]);
	const straw = std('#ffffff', 0.85);
	straw.map = weave;
	straw.side = THREE.DoubleSide;
	const prof = [new THREE.Vector2(0.3, 0.0), new THREE.Vector2(0.22, 0.03), new THREE.Vector2(0.12, 0.07), new THREE.Vector2(0.085, 0.11), new THREE.Vector2(0.075, 0.15), new THREE.Vector2(0.001, 0.16)];
	g.add(mesh(new THREE.LatheGeometry(prof, 64), straw, 0, 0.02, 0));
	g.add(mesh(new THREE.TorusGeometry(0.3, 0.005, 6, 64), std('#7a5a2a', 0.8), 0, 0.02, 0).rotateX(Math.PI / 2));
	// the red tail hangs off the back of the crown
	const red = std('#b0302a', 0.8, 0, { side: THREE.DoubleSide });
	const tail = mesh(new THREE.PlaneGeometry(0.05, 0.22, 1, 6), red, 0, 0.06, -0.1);
	tail.rotation.x = 0.5;
	g.add(tail);
	return g;
}

/** Kangrim's red skein: a coil of red silk, one length already knotted off, one end loose. */
export function redSkein(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-red-skein';
	const red = phys({ color: '#9b2335', roughness: 0.42, sheen: 0.8, sheenColor: new THREE.Color('#ff8a8a') });
	// the skein: many loose turns of one thread, laid on a low lacquer tray
	g.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.012, 40), phys({ color: '#141010', roughness: 0.25, clearcoat: 0.9 }), 0, 0.006, 0));
	for (let k = 0; k < 14; k++) {
		const t = mesh(new THREE.TorusGeometry(0.07 + Math.sin(k * 1.7) * 0.006, 0.0035, 6, 60), red, Math.sin(k) * 0.004, 0.02 + k * 0.0035, Math.cos(k * 2) * 0.004);
		t.rotation.x = Math.PI / 2 + Math.sin(k * 3.1) * 0.12;
		t.scale.y = 0.8 + Math.sin(k * 0.9) * 0.08;
		g.add(t);
	}
	// the knotted length, and the end that stays open
	const pts = [new THREE.Vector3(0.07, 0.06, 0), new THREE.Vector3(0.1, 0.08, 0.04), new THREE.Vector3(0.09, 0.05, 0.08), new THREE.Vector3(0.05, 0.07, 0.1), new THREE.Vector3(0.0, 0.03, 0.12), new THREE.Vector3(-0.06, 0.02, 0.15)];
	g.add(tube(pts, 0.0035, red, 40, 6));
	g.add(mesh(new THREE.SphereGeometry(0.009, 10, 8), red, 0.09, 0.06, 0.07));
	return g;
}

/** The fire of Wood Island: a stake wrapped in reed and pitch, and the column of blue fire that took Park Jesang. */
export function blueFire(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-blue-fire';
	const charred = std('#1d1714', 0.9);
	const reed = std('#6b5a3a', 0.95);
	g.add(mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.6, 10), charred, 0, 0.8, 0));
	g.add(mesh(new THREE.BoxGeometry(0.7, 0.06, 0.06), charred, 0, 1.25, 0));
	// reed bound round the foot of the stake
	for (let k = 0; k < 40; k++) {
		const a = (k / 40) * Math.PI * 2;
		const r = 0.12 + (k % 3) * 0.03;
		const s = mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.5 + (k % 5) * 0.06, 5), reed, Math.cos(a) * r, 0.25, Math.sin(a) * r);
		s.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
		g.add(s);
	}
	// the blue fire: soft tongues of light, pale at the heart and deep blue at the skirt, each fading into the air
	for (const [w, h, y, color, op, dx] of [
		[0.95, 1.7, 0.95, '#1a3cff', 0.5, 0],
		[0.6, 1.5, 0.95, '#3f7bff', 0.6, 0.03],
		[0.42, 1.15, 0.8, '#7fb0ff', 0.6, -0.05],
		[0.36, 1.0, 0.95, '#7fb0ff', 0.5, 0.08],
		[0.2, 0.85, 0.72, '#dcefff', 0.85, 0]
	] as const) {
		const tongue = halo(w, h, color, op);
		tongue.position.set(dx, y, 0);
		g.add(tongue);
	}
	const light = new THREE.PointLight('#5a8cff', 2.5, 3, 2);
	light.position.set(0, 0.9, 0.2);
	g.add(light);
	return g;
}

/* ------------------------------------------------------------------ stone */

/** A noise of position, the same for the same point. */
function noise(x: number, y: number, z: number, seed: number): number {
	return Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 - seed * 0.7) * 0.5 + Math.sin(y * 4.3 + z * 1.9 + seed * 1.3) * 0.3 + Math.sin(x * 9.7 + y * 7.1 + z * 8.3 + seed * 2.1) * 0.2;
}

const TEX = new Map<string, THREE.CanvasTexture>();
const texOnce = (key: string, make: () => THREE.CanvasTexture): THREE.CanvasTexture => {
	let t = TEX.get(key);
	if (!t) TEX.set(key, (t = make()));
	return t;
};
/** Grey grain for stone: flecks of dark and light mineral and a few glints, used as colour and as relief. */
const grainTex = () =>
	texOnce('grain', () =>
		painted(
			256,
			256,
			(c, w) => {
				c.fillStyle = '#c9c6c0';
				c.fillRect(0, 0, w, w);
				let s = 7;
				const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
				for (let i = 0; i < 5200; i++) {
					const v = r();
					c.fillStyle = v < 0.5 ? `rgba(40,38,36,${0.1 + r() * 0.3})` : v < 0.93 ? `rgba(255,252,245,${0.1 + r() * 0.3})` : `rgba(120,90,70,${0.2 + r() * 0.3})`;
					const d = 0.6 + r() * 2.2;
					c.fillRect(r() * w, r() * w, d, d * (0.6 + r()));
				}
				// soft stains, so no two faces are the same grey
				for (let i = 0; i < 26; i++) {
					c.fillStyle = r() < 0.5 ? `rgba(60,58,50,${0.04 + r() * 0.06})` : `rgba(255,255,250,${0.04 + r() * 0.05})`;
					c.beginPath();
					c.arc(r() * w, r() * w, 10 + r() * 50, 0, Math.PI * 2);
					c.fill();
				}
			},
			[1, 1]
		)
	);
/** Stone: matt, grained and a little rough to the light, never a flat white. */
export const stoneMat = (color: string): THREE.MeshStandardMaterial => {
	const m = std(color, 0.94);
	m.color.multiplyScalar(0.66);
	m.map = grainTex();
	m.bumpMap = grainTex();
	m.bumpScale = 0.6;
	return m;
};
/** Dressed stone laid in courses: `rows` courses with staggered joints `cols` blocks long, cut into the grain. */
const ashlarMat = (color: string, cols: number, rows: number): THREE.MeshStandardMaterial => {
	const tex = texOnce(`ashlar:${cols}:${rows}`, () =>
		painted(512, 256, (c, w, h) => {
			c.drawImage(grainTex().image as HTMLCanvasElement, 0, 0, w, h);
			let s = cols * 31 + rows;
			const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
			for (let j = 0; j < rows; j++) {
				const y0 = (j / rows) * h;
				for (let i = 0; i < cols; i++) {
					// each block a shade of its own
					c.fillStyle = r() < 0.5 ? `rgba(30,28,24,${r() * 0.12})` : `rgba(255,255,250,${r() * 0.1})`;
					c.fillRect(((i + (j % 2) * 0.5) / cols) * w, y0, w / cols, h / rows);
				}
				c.strokeStyle = 'rgba(28,25,22,0.75)';
				c.lineWidth = 2.2;
				c.beginPath();
				c.moveTo(0, y0);
				c.lineTo(w, y0);
				for (let i = 0; i <= cols; i++) {
					const x = ((i + (j % 2) * 0.5) / cols) * w + (r() - 0.5) * 4;
					c.moveTo(x, y0);
					c.lineTo(x, y0 + h / rows);
				}
				c.stroke();
			}
		})
	);
	const m = std(color, 0.93);
	m.color.multiplyScalar(0.68);
	m.map = tex;
	m.bumpMap = tex;
	m.bumpScale = 1.1;
	return m;
};

/** The Yearning Stone of Chisul: a standing rock the height of a woman, grass at its foot, facing the sea. */
export function yearningStone(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-yearning-stone';
	const geo = new THREE.SphereGeometry(1, 48, 36);
	const p = geo.attributes.position;
	const v = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i);
		const n = noise(v.x * 1.4, v.y * 1.4, v.z * 1.4, 4.2);
		// a woman's height: a tall rock, narrower at the head, leaning a little toward the sea
		const y = v.y;
		const w = 0.26 * (1 - 0.35 * Math.max(0, y)) * (1 + n * 0.22);
		p.setXYZ(i, v.x * w + y * 0.06, (y + 1) * 0.78, v.z * w * 0.75);
	}
	geo.computeVertexNormals();
	g.add(mesh(geo, stoneMat('#8d949a')));
	const grass = std('#5c7a3a', 0.9, 0, { side: THREE.DoubleSide });
	for (let k = 0; k < 60; k++) {
		const a = (k / 60) * Math.PI * 2;
		const r = 0.26 + (k % 4) * 0.03;
		const b = mesh(new THREE.ConeGeometry(0.008, 0.12 + (k % 5) * 0.03, 3), grass, Math.cos(a) * r, 0.06, Math.sin(a) * r * 0.8);
		b.rotation.z = Math.sin(k) * 0.3;
		g.add(b);
	}
	return g;
}

/* ------------------------------------------------------------------ the bird pole */

/** A carved wooden bird for the top of a pole: a duck's body, neck and bill. */
function woodBird(mat: THREE.Material): THREE.Group {
	const b = new THREE.Group();
	const body = mesh(new THREE.SphereGeometry(0.06, 16, 12), mat);
	body.scale.set(1.8, 0.8, 0.9);
	b.add(body);
	b.add(mesh(new THREE.SphereGeometry(0.03, 12, 10), mat, 0.1, 0.06, 0));
	const bill = mesh(new THREE.ConeGeometry(0.012, 0.05, 8), mat, 0.14, 0.055, 0);
	bill.rotation.z = -Math.PI / 2;
	b.add(bill);
	const tail = mesh(new THREE.ConeGeometry(0.03, 0.06, 4), mat, -0.12, 0.02, 0);
	tail.rotation.z = Math.PI / 2 + 0.4;
	b.add(tail);
	return b;
}

/** The sotdae (솟대): a tall pole with a wooden bird on it, at the village's edge, carrying prayers up. */
export function sotdae(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-sotdae';
	const wood = woodMat('#8b7355', '#3a2a1a', 0.85, 21);
	const birdWood = woodMat('#a98a62', '#4a3420', 0.8, 23);
	const H = 2.6;
	const pole = mesh(new THREE.CylinderGeometry(0.035, 0.06, H, 10), wood, 0, H / 2, 0);
	g.add(pole);
	// three forks at the top, a bird on each, all facing the same way
	const forks: [number, number][] = [[0, 0], [-0.22, -0.35], [0.2, 0.4]];
	for (const [x, tilt] of forks) {
		if (x) {
			const f = mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.35, 8), wood, x / 2, H - 0.08, 0);
			f.rotation.z = tilt;
			g.add(f);
		}
		const bird = woodBird(birdWood);
		bird.position.set(x, H + (x ? 0.06 : 0.04), 0);
		bird.rotation.y = -0.3;
		g.add(bird);
	}
	// a rope of straw and white paper strips round the pole
	g.add(mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 24), std('#c9b27a', 0.9), 0, 1.4, 0).rotateX(Math.PI / 2));
	for (let k = 0; k < 6; k++) {
		const a = (k / 6) * Math.PI * 2;
		g.add(mesh(new THREE.PlaneGeometry(0.03, 0.14), std('#f4f0e6', 0.8, 0, { side: THREE.DoubleSide }), Math.cos(a) * 0.055, 1.33, Math.sin(a) * 0.055).rotateY(-a));
	}
	return g;
}

/* ------------------------------------------------------------------ the gilt shoes */

/** Gilt-bronze shoes of the dead (금동신발): a boat of pierced sheet, the toe turned up, spikes under the sole. */
export function giltShoes(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-gilt-shoes';
	// openwork: a lattice of hexagons (거북등) cut through the sheet, a small flower left standing in each, solid at foot and rim
	const alpha = painted(1024, 256, (c, w, h) => {
		c.fillStyle = '#000';
		c.fillRect(0, 0, w, h);
		c.strokeStyle = '#fff';
		c.fillStyle = '#fff';
		c.lineWidth = 7;
		const R = 30;
		const dx = Math.sqrt(3) * R;
		for (let row = -1; row * R * 1.5 < h + R; row++)
			for (let col = -1; col * dx < w + dx; col++) {
				const x = col * dx + (row % 2 ? dx / 2 : 0);
				const y = row * R * 1.5;
				c.beginPath();
				for (let k = 0; k <= 6; k++) {
					const a2 = Math.PI / 6 + (k * Math.PI) / 3;
					if (k) c.lineTo(x + Math.cos(a2) * R, y + Math.sin(a2) * R);
					else c.moveTo(x + Math.cos(a2) * R, y + Math.sin(a2) * R);
				}
				c.stroke();
				for (let k = 0; k < 4; k++) {
					c.beginPath();
					c.ellipse(x + Math.cos((k * Math.PI) / 2) * 8, y + Math.sin((k * Math.PI) / 2) * 8, 7, 4, (k * Math.PI) / 2, 0, Math.PI * 2);
					c.fill();
				}
			}
		c.fillRect(0, 0, w, 26);
		c.fillRect(0, h - 26, w, 26);
	});
	alpha.wrapS = THREE.RepeatWrapping;
	const gilt = mats.giltBronze;
	const sheet = owned(mats.giltBronze.clone());
	sheet.onBeforeCompile = mats.giltBronze.onBeforeCompile;
	sheet.customProgramCacheKey = mats.giltBronze.customProgramCacheKey;
	sheet.alphaMap = alpha;
	sheet.alphaTest = 0.5;
	sheet.side = THREE.DoubleSide;
	const L = 0.3;
	/** The sole's edge at `t` round it (0 at the heel, 0.5 at the toe): narrow heel, broad ball, a point at the toe. */
	const edge = (t: number): [number, number] => {
		const a2 = t * Math.PI * 2;
		const z = -Math.cos(a2) * (L / 2);
		const along = (z + L / 2) / L;
		const half = 0.047 * Math.pow(Math.sin(Math.PI * Math.pow(along, 0.8)), 0.55) * (0.78 + 0.3 * along) * (along > 0.86 ? 1 - Math.pow((along - 0.86) / 0.14, 1.6) * 0.9 : 1);
		return [Math.sin(a2) >= 0 ? half : -half, z];
	};
	/** The toe turns up like a boat's prow. */
	const liftAt = (z: number) => Math.pow(Math.max(0, z / (L / 2)), 3) * 0.035;
	const wallH = (z: number) => 0.062 + 0.02 * Math.pow(Math.abs(z) / (L / 2), 2);
	for (const s of [-1, 1]) {
		const shoe = new THREE.Group();
		shoe.position.x = s * 0.07;
		shoe.rotation.y = s * 0.1;
		// the two side plates as one wall round the sole, leaning in a little toward the mouth
		const N = 96;
		const pos: number[] = [];
		const uv: number[] = [];
		const idx: number[] = [];
		const rim: THREE.Vector3[] = [];
		for (let i = 0; i <= N; i++) {
			const [x, z] = edge(i / N);
			const y0 = 0.012 + liftAt(z);
			const hgt = wallH(z);
			pos.push(x, y0, z, x * 0.86, y0 + hgt, z * 0.97);
			uv.push((i / N) * 3, 0, (i / N) * 3, 1);
			if (i < N) rim.push(new THREE.Vector3(x * 0.86, y0 + hgt, z * 0.97));
			if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
		}
		const wallGeo = new THREE.BufferGeometry();
		wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		wallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
		wallGeo.setIndex(idx);
		wallGeo.computeVertexNormals();
		shoe.add(mesh(wallGeo, sheet));
		// the rolled rim of the mouth
		shoe.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 120, 0.0016, 6, true), gilt));
		// the sole plate, turned up with the toe, and its spikes
		const soleShape = new THREE.Shape();
		for (let i = 0; i <= N; i++) {
			const [x, z] = edge(i / N);
			if (i) soleShape.lineTo(x, z);
			else soleShape.moveTo(x, z);
		}
		const soleGeo = new THREE.ShapeGeometry(soleShape, 4);
		const sp = soleGeo.getAttribute('position');
		for (let i = 0; i < sp.count; i++) {
			const z = sp.getY(i);
			sp.setXYZ(i, sp.getX(i), 0.012 + liftAt(z), z);
		}
		soleGeo.computeVertexNormals();
		const sole = mesh(soleGeo, gilt);
		(sole.material as THREE.Material).side = THREE.DoubleSide;
		shoe.add(sole);
		for (let i = 0; i < 12; i++) {
			const z = -L / 2 + 0.03 + Math.floor(i / 2) * 0.042;
			const spike = mesh(new THREE.ConeGeometry(0.0035, 0.012, 8), gilt, (i % 2 ? 1 : -1) * 0.018, 0.006 + liftAt(z), z);
			spike.rotation.x = Math.PI;
			shoe.add(spike);
		}
		// the seams at toe and heel: a riveted strap where the two plates meet
		for (const [z, lean] of [[L / 2 - 0.002, -0.45], [-L / 2 + 0.001, 0.05]] as const) {
			const strap = mesh(new THREE.BoxGeometry(0.008, wallH(z) + 0.004, 0.0016), gilt, 0, 0.012 + liftAt(z) + wallH(z) / 2, z * 0.985);
			strap.rotation.x = lean * 0.2;
			shoe.add(strap);
			for (let k = 0; k < 5; k++) shoe.add(mesh(new THREE.SphereGeometry(0.0016, 8, 6), gilt, 0, 0.02 + liftAt(z) + k * 0.014, z * 0.985 + Math.sign(z) * 0.0015));
		}
		// spangles wired along the sides
		for (let k = 0; k < 14; k++) {
			const [x, z] = edge(0.08 + (k / 14) * 0.34);
			for (const sx of [1, -1]) {
				const sp2 = mesh(new THREE.CircleGeometry(0.0045, 12), gilt, sx * (Math.abs(x) * 0.93 + 0.002), 0.012 + liftAt(z) + wallH(z) * 0.55, z);
				sp2.rotation.y = (sx * Math.PI) / 2;
				shoe.add(sp2);
			}
		}
		g.add(shoe);
	}
	return g;
}

/* ------------------------------------------------------------------ the yard and the storehouse */

/** Three crocks of the jang yard (장독): brown onggi, lids on, one larger than the others. */
export function jangCrocks(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-jang-crocks';
	const glaze = phys({ color: '#4a2a16', roughness: 0.32, clearcoat: 0.55, clearcoatRoughness: 0.4 });
	const crock = (h: number, x: number, z: number) => {
		const prof: THREE.Vector2[] = [];
		for (let i = 0; i <= 20; i++) {
			const t = i / 20;
			const r = h * (0.28 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.1)) - (t > 0.9 ? (t - 0.9) * 1.2 : 0));
			prof.push(new THREE.Vector2(Math.max(0.01, r), t * h));
		}
		const c = mesh(new THREE.LatheGeometry(prof, 40), glaze, x, 0, z);
		g.add(c);
		// the lid, a shallow dome with a knob
		const lid = mesh(new THREE.SphereGeometry(h * 0.3, 24, 10, 0, Math.PI * 2, 0, Math.PI / 3), glaze, x, h * 0.86, z);
		g.add(lid);
		g.add(mesh(new THREE.SphereGeometry(h * 0.04, 10, 8), glaze, x, h * 1.02, z));
		// a band of combed waves round the shoulder
		g.add(mesh(new THREE.TorusGeometry(h * 0.46, h * 0.006, 6, 48), std('#2a160a', 0.6), x, h * 0.62, z).rotateX(Math.PI / 2));
	};
	crock(0.7, 0, -0.1);
	crock(0.46, -0.48, 0.18);
	crock(0.36, 0.42, 0.22);
	// they stand on a stone terrace
	g.add(mesh(new THREE.BoxGeometry(1.3, 0.06, 0.8), stoneMat('#8a857c'), 0, -0.03, 0.04));
	g.children.forEach((c) => (c.position.y += 0.06));
	return g;
}

/** The bugyeong (부경): Goguryeo's little storehouse on legs, behind every house. A model at 1 : 4. */
export function bugyeong(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-bugyeong';
	const wood = woodMat('#8a6a48', '#3a2818', 0.85, 31);
	const dark = woodMat('#6a4e32', '#2a1a0e', 0.9, 33);
	const S = 0.25;
	// four posts on padstones, each with a rat guard under the floor: a flat board no mouse can pass
	for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
		g.add(mesh(new THREE.CylinderGeometry(0.06 * S, 0.075 * S, 1.2 * S, 10), dark, x * 0.9 * S, 0.6 * S, z * 0.7 * S));
		g.add(mesh(new THREE.CylinderGeometry(0.13 * S, 0.15 * S, 0.06 * S, 10), stoneMat('#8d867a'), x * 0.9 * S, 0.03 * S, z * 0.7 * S));
		g.add(mesh(new THREE.CylinderGeometry(0.2 * S, 0.2 * S, 0.035 * S, 16), wood, x * 0.9 * S, 1.15 * S, z * 0.7 * S));
	}
	// floor joists and the floor
	for (const z of [-0.7, 0, 0.7]) g.add(mesh(new THREE.BoxGeometry(2.2 * S, 0.09 * S, 0.1 * S), dark, 0, 1.22 * S, z * S));
	g.add(mesh(new THREE.BoxGeometry(2.1 * S, 0.05 * S, 1.7 * S), wood, 0, 1.29 * S, 0));
	// log walls: round logs laid in courses, crossing and standing proud at the corners (귀틀)
	const LW = 1.9 * S;
	const LD = 1.5 * S;
	const r = 0.075 * S;
	for (let k = 0; k < 8; k++) {
		const y = (1.38 + k * 0.15) * S;
		for (const z of [-1, 1]) {
			if (z === 1 && k >= 2 && k <= 6) {
				// the door's opening in the front wall: short logs to either side of it
				for (const [x0, len] of [[-0.56, 0.86], [0.8, 0.3]] as const) g.add(mesh(new THREE.CylinderGeometry(r, r, len * S, 8), wood, x0 * S, y, (z * LD) / 2).rotateZ(Math.PI / 2));
				continue;
			}
			g.add(mesh(new THREE.CylinderGeometry(r, r, LW + 0.24 * S, 8), wood, 0, y, (z * LD) / 2).rotateZ(Math.PI / 2));
		}
		for (const x of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(r, r, LD + 0.24 * S, 8), dark, (x * LW) / 2, y + r, 0).rotateX(Math.PI / 2));
	}
	// the gables: planks closing the triangle under the roof
	for (const x of [-1, 1]) {
		const tri = new THREE.Shape();
		tri.moveTo(-LD / 2, 0);
		tri.lineTo(LD / 2, 0);
		tri.lineTo(0, 0.52 * S);
		tri.closePath();
		const gm = mesh(new THREE.ShapeGeometry(tri), dark, (x * LW) / 2, 2.56 * S, 0);
		gm.rotation.y = Math.PI / 2;
		(gm.material as THREE.Material).side = THREE.DoubleSide;
		g.add(gm);
	}
	// the roof: thatch laid thick in overlapping courses, a ridge roll tied down with straw rope
	const thatchTex = texOnce('thatch', () =>
		painted(256, 256, (c, w) => {
			c.fillStyle = '#a58a52';
			c.fillRect(0, 0, w, w);
			let sd = 3;
			const rr = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
			for (let i = 0; i < 2600; i++) {
				const v = rr();
				c.strokeStyle = v < 0.45 ? `rgba(70,52,26,${0.25 + rr() * 0.4})` : `rgba(226,204,140,${0.2 + rr() * 0.4})`;
				c.lineWidth = 0.8 + rr();
				const x = rr() * w;
				const y = rr() * w;
				c.beginPath();
				c.moveTo(x, y);
				c.lineTo(x + (rr() - 0.5) * 5, y + 14 + rr() * 26);
				c.stroke();
			}
		})
	);
	const thatch = std('#ffffff', 0.98);
	thatch.map = thatchTex;
	thatch.bumpMap = thatchTex;
	thatch.bumpScale = 1.4;
	for (const s2 of [1, -1])
		for (let c2 = 0; c2 < 5; c2++) {
			// each course a little lower and farther out than the one above, its butt end thick
			const t = c2 / 4;
			const course = mesh(new THREE.BoxGeometry(2.55 * S, 0.075 * S, 0.34 * S), thatch, 0, (3.07 - t * 0.62) * S, s2 * (0.12 + t * 0.78) * S);
			course.rotation.x = s2 * 0.66;
			g.add(course);
		}
	const ridge = mesh(new THREE.CylinderGeometry(0.1 * S, 0.1 * S, 2.6 * S, 12), thatch, 0, 3.16 * S, 0);
	ridge.rotation.z = Math.PI / 2;
	g.add(ridge);
	const rope = std('#c9b073', 0.95);
	for (let k = -2; k <= 2; k++) g.add(mesh(new THREE.TorusGeometry(0.105 * S, 0.012 * S, 6, 16), rope, k * 0.52 * S, 3.16 * S, 0).rotateY(Math.PI / 2));
	// the door, a plank leaf on a wooden bar, and the ladder up to it: a notched log, as the old storehouses had
	g.add(mesh(new THREE.BoxGeometry(0.5 * S, 0.72 * S, 0.03 * S), dark, 0.3 * S, 1.98 * S, 0.78 * S));
	g.add(mesh(new THREE.BoxGeometry(0.62 * S, 0.05 * S, 0.04 * S), wood, 0.3 * S, 1.98 * S, 0.8 * S));
	const lad = new THREE.Group();
	lad.add(mesh(new THREE.CylinderGeometry(0.07 * S, 0.08 * S, 1.75 * S, 10), wood, 0, 0.87 * S, 0));
	for (let k = 0; k < 6; k++) lad.add(mesh(new THREE.BoxGeometry(0.13 * S, 0.05 * S, 0.07 * S), dark, 0, (0.22 + k * 0.26) * S, 0.05 * S));
	lad.position.set(0.3 * S, 0, 1.36 * S);
	lad.rotation.x = -0.36;
	g.add(lad);
	// what it keeps: sacks of grain seen through the gap, and a string of dried fish under the eave
	const sack = std('#b79d6e', 0.95);
	for (const [x, y] of [[-0.3, 1.5], [-0.05, 1.5], [-0.18, 1.72]] as const) {
		const sk = mesh(new THREE.SphereGeometry(0.16 * S, 12, 10), sack, x * S, y * S, 0.2 * S);
		sk.scale.set(1, 0.75, 0.9);
		g.add(sk);
	}
	const fish = std('#8f8468', 0.8);
	for (let k = 0; k < 5; k++) {
		const f = mesh(new THREE.SphereGeometry(0.03 * S, 8, 6), fish, (-0.85 + k * 0.1) * S, 2.3 * S, 0.9 * S);
		f.scale.set(0.5, 2.6, 0.3);
		g.add(f);
	}
	return g;
}

/* ------------------------------------------------------------------ tombs and the pagoda, as models */

/** A model's board: a slab of wood under a scale model. */
function board(g: THREE.Group, w: number, d: number) {
	g.add(mesh(new THREE.BoxGeometry(w, 0.03, d), woodMat('#4a3220', '#1f120a', 0.6, 41), 0, 0.015, 0));
}

/** Mown turf: short grass in many greens, with a nap the light catches. */
const turf = (): THREE.MeshStandardMaterial => {
	const tex = texOnce('turf', () =>
		painted(
			256,
			256,
			(c, w) => {
				c.fillStyle = '#4c6534';
				c.fillRect(0, 0, w, w);
				let s = 19;
				const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
				for (let i = 0; i < 7000; i++) {
					const v = r();
					c.strokeStyle = v < 0.4 ? `rgba(38,60,26,${0.25 + r() * 0.35})` : v < 0.85 ? `rgba(120,150,70,${0.2 + r() * 0.3})` : `rgba(170,160,90,${0.15 + r() * 0.25})`;
					c.lineWidth = 0.7;
					const x = r() * w;
					const y = r() * w;
					c.beginPath();
					c.moveTo(x, y);
					c.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 4);
					c.stroke();
				}
			},
			[1, 1]
		)
	);
	const m = std('#b9c2a4', 0.97);
	m.map = tex;
	m.bumpMap = tex;
	m.bumpScale = 0.25;
	return m;
};
/** The ground a model stands in: turf or gravel laid over the board, a hair inside its edge. */
function ground(g: THREE.Group, w: number, d: number, mat: THREE.Material) {
	const p = mesh(new THREE.BoxGeometry(w - 0.02, 0.006, d - 0.02), mat, 0, 0.033, 0);
	p.castShadow = false;
	g.add(p);
}

/** The keyhole mound (前方後円墳) of Yamato, as a model at 1 : 1000: a round mound and a square fore-mound in a moat. */
export function kofunModel(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-kofun';
	board(g, 0.7, 0.5);
	ground(g, 0.7, 0.5, turf());
	const water = phys({ color: '#24424c', roughness: 0.06, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
	const outline = new THREE.Shape();
	outline.absarc(-0.08, 0, 0.17, Math.PI * 0.3, -Math.PI * 0.3, false);
	outline.lineTo(0.26, -0.15);
	outline.lineTo(0.26, 0.15);
	outline.closePath();
	const moat = mesh(new THREE.ShapeGeometry(outline, 48), water, 0, 0.0368, 0);
	moat.rotation.x = -Math.PI / 2;
	moat.scale.setScalar(1.17);
	moat.castShadow = false;
	g.add(moat);
	// three terraces, each a little smaller; their slopes are faced with river stones (葺石), their flats are turf
	const pebble = stoneMat('#b7b0a2');
	const clay = std('#a5593a', 0.85);
	const edge = outline.getPoints(40);
	for (let k = 0; k < 3; k++) {
		const sc = 1 - k * 0.22;
		const t = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.009, bevelSegments: 3, curveSegments: 48 }), [turf(), pebble]);
		t.position.set(0, 0.036 + k * 0.03, 0);
		t.castShadow = t.receiveShadow = true;
		t.rotation.x = -Math.PI / 2;
		t.scale.set(sc * 0.9, sc * 0.9, 1);
		t.position.x = (1 - sc) * 0.03;
		g.add(t);
		// haniwa: a row of clay cylinders standing shoulder to shoulder round the edge of each terrace
		const n = edge.length;
		const pots = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0021, 0.0024, 0.007, 6), clay, n * 3);
		const m4 = new THREE.Matrix4();
		let c = 0;
		for (let i = 0; i < n; i++) {
			const a2 = edge[i];
			const b2 = edge[(i + 1) % n];
			for (let j = 0; j < 3; j++) {
				const u = j / 3;
				const x = (a2.x + (b2.x - a2.x) * u) * sc * 0.9 * 0.97 + (1 - sc) * 0.03;
				const z = -(a2.y + (b2.y - a2.y) * u) * sc * 0.9 * 0.97;
				m4.makeTranslation(x, 0.036 + k * 0.03 + 0.031, z);
				pots.setMatrixAt(c++, m4);
			}
		}
		pots.castShadow = true;
		g.add(pots);
	}
	const top = mesh(new THREE.SphereGeometry(0.08, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), turf(), -0.06, 0.122, 0);
	top.scale.y = 0.42;
	g.add(top);
	// the fore-mound's own low rise, and the bridge of earth across the moat
	const fore = mesh(new THREE.BoxGeometry(0.07, 0.012, 0.12), turf(), 0.13, 0.128, 0);
	g.add(fore);
	g.add(mesh(new THREE.BoxGeometry(0.05, 0.004, 0.03), turf(), 0.315, 0.038, 0));
	return g;
}

/** Silla's stone-mound tombs (적석목곽분) at Gyeongju, as a model at 1 : 500: the twin mound of Hwangnam Daechong, a quarter of one cut away. */
export function stoneMoundModel(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-stone-mound';
	board(g, 0.72, 0.46);
	ground(g, 0.72, 0.46, turf());
	const grass = turf();
	grass.side = THREE.DoubleSide;
	const R = 0.17;
	const K = 0.55;
	// the south mound, whole
	const whole = mesh(new THREE.SphereGeometry(0.16, 56, 24, 0, Math.PI * 2, 0, Math.PI / 2), grass, 0.13, 0.034, 0);
	whole.scale.y = K;
	g.add(whole);
	// the north mound with its front quarter lifted off: the turf and clay are only a skin over a hill of river stones
	const cutM = mesh(new THREE.SphereGeometry(R, 56, 24, Math.PI / 2, Math.PI * 1.5, 0, Math.PI / 2), grass, -0.12, 0.034, 0);
	cutM.scale.y = K;
	g.add(cutM);
	// the section, painted once: turf, a seal of clay, the heap of stones, and the wooden chamber on the ground
	const section = painted(512, 512, (c, w, h) => {
		c.clearRect(0, 0, w, h);
		const arc = (r: number, fill: string) => {
			c.fillStyle = fill;
			c.beginPath();
			c.moveTo(0, h);
			c.ellipse(0, h, r * w, r * h, 0, -Math.PI / 2, 0);
			c.closePath();
			c.fill();
		};
		arc(1, '#4e6a36');
		arc(0.965, '#8a5a3a');
		arc(0.9, '#8d877c');
		let s2 = 5;
		const r = () => ((s2 = (s2 * 9301 + 49297) % 233280) / 233280);
		for (let i = 0; i < 1500; i++) {
			const a = r() * Math.PI * 0.5;
			const d = Math.sqrt(r()) * 0.88;
			const x = Math.cos(a) * d * w;
			const y = h - Math.sin(a) * d * h;
			const v = 110 + r() * 90;
			c.fillStyle = `rgb(${v},${v - 6},${v - 16})`;
			c.strokeStyle = 'rgba(30,26,22,0.6)';
			c.beginPath();
			c.ellipse(x, y, 5 + r() * 6, 4 + r() * 4, r() * 3, 0, Math.PI * 2);
			c.fill();
			c.stroke();
		}
		// the chamber: an outer and an inner box of timber, the coffin and the chest of grave goods inside
		c.fillStyle = '#5a3c20';
		c.fillRect(0, h * 0.72, w * 0.36, h * 0.28);
		c.fillStyle = '#1c1410';
		c.fillRect(0, h * 0.76, w * 0.32, h * 0.24);
		c.fillStyle = '#7a5630';
		c.fillRect(0, h * 0.86, w * 0.2, h * 0.14);
		c.fillStyle = '#c9a43c';
		c.fillRect(w * 0.03, h * 0.9, w * 0.06, h * 0.03);
	});
	const secMat = owned(new THREE.MeshStandardMaterial({ map: section, roughness: 0.9, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
	for (const turn of [0, Math.PI / 2]) {
		const face = mesh(new THREE.PlaneGeometry(R, R * K), secMat, 0, 0, 0);
		face.geometry.translate(R / 2, (R * K) / 2, 0);
		const holder = new THREE.Group();
		holder.position.set(-0.12, 0.034, 0);
		holder.rotation.y = -turn;
		if (turn) face.scale.x = 1;
		holder.add(face);
		g.add(holder);
	}
	// the floor of the opened quarter: the stones spilling, the chamber's lid
	const cobble = stoneMat('#a39a8c');
	for (let k = 0; k < 90; k++) {
		const a = (Math.abs(Math.sin(k * 12.9898)) * Math.PI) / 2;
		const d = 0.03 + Math.abs(Math.sin(k * 78.233)) * 0.12;
		const st = mesh(new THREE.IcosahedronGeometry(0.004 + (k % 4) * 0.0012, 0), cobble, -0.12 + Math.cos(a) * d, 0.038, Math.sin(a) * d);
		st.scale.y = 0.6;
		g.add(st);
	}
	g.add(mesh(new THREE.BoxGeometry(0.06, 0.012, 0.05), woodMat('#6a4a2a', '#2a180a', 0.8, 43), -0.088, 0.041, 0.027));
	// the kerb of stones round the foot of both mounds (호석)
	for (const [cx, r2, from, to] of [
		[-0.12, R + 0.004, Math.PI / 2, Math.PI * 2],
		[0.13, 0.164, 0, Math.PI * 2]
	] as const)
		for (let a = from; a < to; a += 0.09) {
			const x = cx + Math.cos(a) * r2;
			const z = -Math.sin(a) * r2;
			if (Math.hypot(x - (cx < 0 ? 0.13 : -0.12), z) < (cx < 0 ? 0.16 : R)) continue;
			const st = mesh(new THREE.BoxGeometry(0.012, 0.007, 0.007), cobble, x, 0.039, z);
			st.rotation.y = a + Math.PI / 2;
			g.add(st);
		}
	return g;
}

/** Goguryeo's stepped stone tomb (Janggunchong, 장군총), as a model at 1 : 50: seven tiers of dressed granite, great stones leaning on every side. */
export function steppedTombModel(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-stepped-tomb';
	board(g, 0.8, 0.8);
	const gravel = stoneMat('#8c8579');
	(gravel.map = gravel.map!.clone()).repeat.set(6, 6);
	gravel.map.wrapS = gravel.map.wrapT = THREE.RepeatWrapping;
	gravel.map.needsUpdate = true;
	ground(g, 0.8, 0.8, gravel);
	const side = 31.6 / 50;
	let y = 0.036;
	// a footing course wider than the first tier
	g.add(mesh(new THREE.BoxGeometry(side + 0.03, 0.008, side + 0.03), ashlarMat('#a39c90', 14, 1), 0, y + 0.004, 0));
	y += 0.008;
	let doorY = 0;
	for (let k = 0; k < 7; k++) {
		const w = side * (1 - k * 0.092);
		const h = (k ? 1.65 : 2.3) / 50;
		// each tier is three or four courses of long blocks, every course set back a finger from the one below
		const courses = k ? 3 : 4;
		for (let c2 = 0; c2 < courses; c2++) {
			const cw = w - c2 * 0.004;
			g.add(mesh(new THREE.BoxGeometry(cw, h / courses, cw), ashlarMat('#a8a196', Math.max(4, Math.round(12 - k * 1.2)) + (c2 % 2), 1), 0, y + (c2 + 0.5) * (h / courses), 0));
		}
		if (k === 4) doorY = y + h * 0.5;
		y += h;
	}
	// the top: a low cap of earth and pebbles, and the sockets of a lost railing along its edge
	const topW = side * (1 - 6 * 0.092);
	const cap = mesh(new THREE.SphereGeometry(topW * 0.52, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), gravel, 0, y, 0);
	cap.scale.y = 0.16;
	g.add(cap);
	const hole = std('#14110f', 1);
	for (let s = 0; s < 4; s++)
		for (let i = -3; i <= 3; i++) {
			const a = (s * Math.PI) / 2;
			const r = topW / 2 - 0.008;
			const hm = mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.002, 8), hole, Math.cos(a) * r - Math.sin(a) * i * (topW / 8), y + 0.0006, Math.sin(a) * r + Math.cos(a) * i * (topW / 8));
			hm.castShadow = false;
			g.add(hm);
		}
	// the great stones leaning on each side, three to a side, each a rough slab taller than a man
	const boulder = stoneMat('#9a9488');
	for (let s = 0; s < 4; s++)
		for (let i = -1; i <= 1; i++) {
			const a = (s * Math.PI) / 2;
			const r = side / 2 + 0.03;
			const geo = new THREE.DodecahedronGeometry(1, 1);
			const pos = geo.getAttribute('position');
			for (let v = 0; v < pos.count; v++) {
				const n2 = 1 + noise(pos.getX(v) * 2, pos.getY(v) * 2, pos.getZ(v) * 2, s * 3 + i) * 0.16;
				pos.setXYZ(v, pos.getX(v) * n2, pos.getY(v) * n2, pos.getZ(v) * n2);
			}
			geo.computeVertexNormals();
			const st = mesh(geo, boulder, Math.cos(a) * r - Math.sin(a) * i * 0.19, 0.036 + 0.05, Math.sin(a) * r + Math.cos(a) * i * 0.19);
			st.scale.set(0.036 + (i ? 0 : 0.006), 0.062 + ((s + i + 4) % 3) * 0.006, 0.02);
			st.rotation.order = 'YXZ';
			st.rotation.y = -a + Math.PI / 2;
			st.rotation.x = -0.24;
			g.add(st);
		}
	// the burial chamber's door, high on the fifth tier: jambs, a lintel, and the dark of the passage
	const frame = ashlarMat('#b0a99d', 1, 1);
	g.add(mesh(new THREE.BoxGeometry(0.052, 0.03, 0.012), std('#0d0b0a', 1), 0, doorY, (side * (1 - 4 * 0.092)) / 2 - 0.004));
	for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.008, 0.032, 0.008), frame, sx * 0.03, doorY, (side * (1 - 4 * 0.092)) / 2 + 0.002));
	g.add(mesh(new THREE.BoxGeometry(0.076, 0.007, 0.01), frame, 0, doorY + 0.019, (side * (1 - 4 * 0.092)) / 2 + 0.002));
	// a companion tomb at the corner (배총): a small dolmen-like box of slabs
	const small = stoneMat('#a09a8e');
	const bx = side / 2 + 0.02;
	g.add(mesh(new THREE.BoxGeometry(0.07, 0.008, 0.06), small, bx - 0.02, 0.07, -bx + 0.02));
	for (const [dx, dz, w2, d2] of [[-0.028, 0, 0.008, 0.05], [0.028, 0, 0.008, 0.05], [0, -0.022, 0.05, 0.008]] as const) g.add(mesh(new THREE.BoxGeometry(w2, 0.03, d2), small, bx - 0.02 + dx, 0.051, -bx + 0.02 + dz));
	return g;
}

/** A roof stone of a Baekje pagoda: thin and wide, its underside sloped, its four corners lifted lightly. */
function roofStone(w: number, t: number, lift: number): THREE.BufferGeometry {
	const geo = new THREE.BoxGeometry(w, t, w, 16, 1, 16);
	const pos = geo.getAttribute('position');
	for (let i = 0; i < pos.count; i++) {
		const x = pos.getX(i) / (w / 2);
		const z = pos.getZ(i) / (w / 2);
		const corner = Math.pow(Math.abs(x) * Math.abs(z), 2.2);
		const out = Math.max(Math.abs(x), Math.abs(z));
		// the underside rises toward the eaves, so the slab thins to an edge; the corners turn up
		const under = pos.getY(i) < 0 ? out * out * t * 0.55 : 0;
		pos.setY(i, pos.getY(i) + under + corner * lift);
	}
	geo.computeVertexNormals();
	return geo;
}

/** The five-storey stone pagoda of Jeongnimsa (정림사지 오층석탑), Buyeo, as a model at 1 : 10: thin wide roof stones over posts. */
export function stonePagodaModel(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-stone-pagoda';
	const granite = stoneMat('#aca598');
	const panel = stoneMat('#a29b8e');
	// the ground stone and the low base: a foot slab, face stones between corner and middle posts, a cover slab
	g.add(mesh(new THREE.BoxGeometry(0.4, 0.014, 0.4), ashlarMat('#a49d90', 6, 1), 0, 0.007, 0));
	g.add(mesh(new THREE.BoxGeometry(0.33, 0.012, 0.33), granite, 0, 0.02, 0));
	g.add(mesh(new THREE.BoxGeometry(0.29, 0.05, 0.29), panel, 0, 0.051, 0));
	for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) g.add(mesh(new THREE.BoxGeometry(0.02, 0.05, 0.02), granite, x * 0.14, 0.051, z * 0.14));
	g.add(mesh(new THREE.BoxGeometry(0.34, 0.012, 0.34), granite, 0, 0.082, 0));
	let y = 0.088;
	for (let k = 0; k < 5; k++) {
		const s = 1 - k * 0.095;
		const body = (k ? 0.05 : 0.12) * (k ? s : 1);
		const w = 0.19 * s;
		// the body: face stones set back between corner posts that swell a little toward the foot
		g.add(mesh(new THREE.BoxGeometry(w - 0.006, body, w - 0.006), panel, 0, y + body / 2, 0));
		for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
			const post = mesh(new THREE.BoxGeometry(0.016 * s, body, 0.016 * s, 1, 6, 1), granite, (x * (w - 0.012 * s)) / 2, y + body / 2, (z * (w - 0.012 * s)) / 2);
			const pp = post.geometry.getAttribute('position');
			for (let i = 0; i < pp.count; i++) {
				const t = pp.getY(i) / body + 0.5;
				const k2 = 1 + 0.16 * (1 - t);
				pp.setX(i, pp.getX(i) * k2);
				pp.setZ(i, pp.getZ(i) * k2);
			}
			post.geometry.computeVertexNormals();
			g.add(post);
		}
		// the first storey's face carries a faint cut panel where the inscription is
		if (k === 0) g.add(mesh(new THREE.BoxGeometry(w * 0.5, body * 0.6, 0.002), stoneMat('#958e82'), 0, y + body / 2, w / 2 - 0.002));
		y += body;
		// under the roof: a bearing stone and two courses stepping out, the stone memory of wooden brackets
		g.add(mesh(new THREE.BoxGeometry(w + 0.012, 0.007, w + 0.012), granite, 0, y + 0.0035, 0));
		g.add(mesh(new THREE.BoxGeometry(w + 0.04 * s, 0.007, w + 0.04 * s), granite, 0, y + 0.0105, 0));
		y += 0.014;
		const rw = 0.37 * s;
		g.add(mesh(roofStone(rw, 0.016, 0.012 * s), granite, 0, y + 0.008, 0));
		// and above it the seat for the next storey
		g.add(mesh(new THREE.BoxGeometry(w * 1.12, 0.007, w * 1.12), granite, 0, y + 0.0195, 0));
		y += 0.023;
	}
	// the finial: the dew basin (노반), the upturned bowl, and the stump of the mast
	g.add(mesh(new THREE.BoxGeometry(0.056, 0.022, 0.056), granite, 0, y + 0.011, 0));
	g.add(mesh(new THREE.BoxGeometry(0.068, 0.006, 0.068), granite, 0, y + 0.025, 0));
	const bowl = mesh(new THREE.SphereGeometry(0.024, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), granite, 0, y + 0.028, 0);
	g.add(bowl);
	g.add(mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.05, 10), granite, 0, y + 0.07, 0));
	return g;
}

/* ------------------------------------------------------------------ games */

/** A board with its grid drawn on, `n` by `m` lines, and its stones or pieces added by `dress`. */
function gameBoard(name: string, w: number, d: number, h: number, lines: [number, number], extra?: (c: CanvasRenderingContext2D, W: number, H: number, cell: [number, number]) => void): THREE.Group {
	const g = new THREE.Group();
	g.name = name;
	const face = painted(1024, Math.round((1024 * d) / w), (c, W, H) => {
		c.fillStyle = '#d9a95e';
		c.fillRect(0, 0, W, H);
		c.globalAlpha = 0.12;
		for (let i = 0; i < 80; i++) {
			c.fillStyle = i % 2 ? '#8a5a20' : '#f0c880';
			c.fillRect(0, Math.random() * H, W, 1 + Math.random() * 3);
		}
		c.globalAlpha = 1;
		c.strokeStyle = '#2a1a0a';
		c.lineWidth = 3;
		const mx = W * 0.06;
		const my = H * 0.06;
		const cx = (W - 2 * mx) / (lines[0] - 1);
		const cy = (H - 2 * my) / (lines[1] - 1);
		for (let i = 0; i < lines[0]; i++) {
			c.beginPath();
			c.moveTo(mx + i * cx, my);
			c.lineTo(mx + i * cx, H - my);
			c.stroke();
		}
		for (let j = 0; j < lines[1]; j++) {
			c.beginPath();
			c.moveTo(mx, my + j * cy);
			c.lineTo(W - mx, my + j * cy);
			c.stroke();
		}
		extra?.(c, W, H, [cx, cy]);
	});
	const top = std('#ffffff', 0.5);
	top.map = face;
	const side = woodMat('#b98440', '#5a3410', 0.55, 51);
	const box = mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, side, side, side] as unknown as THREE.Material, 0, h / 2, 0);
	g.add(box);
	return g;
}

/** Baduk (바둑): a thick board of nineteen lines, black and white stones in play, the two bowls beside it. */
export function badukBoard(_mats: RelicMats): THREE.Group {
	const W = 0.45;
	const g = gameBoard('culture-baduk', W, 0.48, 0.1, [19, 19], (c, w, h) => {
		c.fillStyle = '#2a1a0a';
		const mx = w * 0.06;
		const cx = (w - 2 * mx) / 18;
		for (const i of [3, 9, 15]) for (const j of [3, 9, 15]) {
			c.beginPath();
			c.arc(mx + i * cx, h * 0.06 + j * ((h - 2 * h * 0.06) / 18), 7, 0, Math.PI * 2);
			c.fill();
		}
	});
	const black = phys({ color: '#141414', roughness: 0.2, clearcoat: 0.6 });
	const white = phys({ color: '#f1efe8', roughness: 0.25, clearcoat: 0.5 });
	const cell = (W * 0.88) / 18;
	const at = (i: number, j: number): [number, number] => [-W * 0.44 + i * cell, -0.48 * 0.44 + j * cell * (0.48 / W)];
	const moves: [number, number, boolean][] = [[3, 3, true], [15, 15, false], [15, 3, true], [3, 15, false], [9, 9, true], [5, 2, false], [2, 5, true], [16, 13, false], [13, 16, true], [10, 9, false], [9, 10, true], [4, 4, false]];
	for (const [i, j, b] of moves) {
		const [x, z] = at(i, j);
		const s = mesh(new THREE.SphereGeometry(cell * 0.46, 20, 10), b ? black : white, x, 0.1 + cell * 0.12, z);
		s.scale.y = 0.35;
		g.add(s);
	}
	// the two bowls, lids off
	for (const [x, mat] of [[-0.34, black], [0.34, white]] as const) {
		const bowl = mesh(new THREE.SphereGeometry(0.065, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), woodMat('#6a3e1a', '#2a1406', 0.4, 53), x, 0.065, 0.1);
		(bowl.material as THREE.Material).side = THREE.DoubleSide;
		g.add(bowl);
		for (let k = 0; k < 6; k++) {
			const s = mesh(new THREE.SphereGeometry(0.011, 12, 8), mat, x + Math.sin(k * 2) * 0.03, 0.045 + (k % 2) * 0.006, 0.1 + Math.cos(k * 2) * 0.03);
			s.scale.y = 0.4;
			g.add(s);
		}
	}
	return g;
}

/** Janggi (장기): nine lines by ten, the palaces crossed, the red and blue pieces octagonal and lettered. */
export function janggiBoard(_mats: RelicMats): THREE.Group {
	const W = 0.4;
	const D = 0.44;
	const g = gameBoard('culture-janggi', W, D, 0.05, [9, 10], (c, w, h, [cx, cy]) => {
		const mx = w * 0.06;
		const my = h * 0.06;
		c.lineWidth = 3;
		for (const j0 of [0, 7]) {
			c.beginPath();
			c.moveTo(mx + 3 * cx, my + j0 * cy);
			c.lineTo(mx + 5 * cx, my + (j0 + 2) * cy);
			c.moveTo(mx + 5 * cx, my + j0 * cy);
			c.lineTo(mx + 3 * cx, my + (j0 + 2) * cy);
			c.stroke();
		}
	});
	const cell: [number, number] = [(W * 0.88) / 8, (D * 0.88) / 9];
	const piece = (i: number, j: number, ch: string, red: boolean, big = false) => {
		const tex = painted(128, 128, (c, w, h) => {
			c.fillStyle = '#f2e6c8';
			c.fillRect(0, 0, w, h);
			c.fillStyle = red ? '#b0201a' : '#1a3a8a';
			c.font = 'bold 74px serif';
			c.textAlign = 'center';
			c.textBaseline = 'middle';
			c.fillText(ch, w / 2, h / 2 + 4);
		});
		const top = std('#ffffff', 0.5);
		top.map = tex;
		const side = std('#e6d6ae', 0.5);
		const r = big ? 0.024 : 0.018;
		const p = mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.014, 8), [side, top, side] as unknown as THREE.Material, -W * 0.44 + i * cell[0], 0.05 + 0.007, -D * 0.44 + j * cell[1]);
		p.rotation.y = Math.PI / 8;
		g.add(p);
	};
	const back = ['車', '馬', '象', '士', '', '士', '象', '馬', '車'];
	back.forEach((ch, i) => ch && (piece(i, 0, ch, false), piece(i, 9, ch, true)));
	piece(4, 1, '楚', false, true);
	piece(4, 8, '漢', true, true);
	for (const i of [1, 7]) (piece(i, 2, '包', false), piece(i, 7, '包', true));
	for (const i of [0, 2, 4, 6, 8]) (piece(i, 3, '卒', false), piece(i, 6, '兵', true));
	return g;
}

/** The polo stick and ball (격구): a long cane with a crescent head, the ball painted red. */
export function poloStick(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-polo';
	const cane = std('#b28a4a', 0.55);
	const lac = phys({ color: '#8a1a14', roughness: 0.3, clearcoat: 0.8 });
	for (const [x, lean] of [[-0.05, 0.08], [0.06, -0.06]] as const) {
		const stick = new THREE.Group();
		stick.add(mesh(new THREE.CylinderGeometry(0.007, 0.009, 1.1, 8), cane, 0, 0.6, 0));
		// the head: a crescent of lacquered wood, open to the front
		const head = mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 24, Math.PI * 1.2), lac, 0.02, 0.06, 0);
		head.rotation.z = -Math.PI * 0.1;
		stick.add(head);
		// the grip bound in red cord, and its wrist loop
		stick.add(mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 8), std('#c8352a', 0.7), 0, 1.1, 0));
		stick.add(mesh(new THREE.TorusGeometry(0.03, 0.003, 6, 18), std('#c8352a', 0.7), 0, 1.2, 0));
		stick.position.x = x;
		stick.rotation.z = lean;
		g.add(stick);
	}
	const ball = mesh(new THREE.SphereGeometry(0.04, 24, 16), std('#c23b22', 0.5), 0.14, 0.04, 0.08);
	g.add(ball);
	return g;
}

/* ------------------------------------------------------------------ rites and customs */

/** A low stand of black lacquer, w × d, h tall, its top at y = h. */
function lacquerStand(g: THREE.Group, w: number, d: number, h: number) {
	const lac = phys({ color: '#15100d', roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.2 });
	g.add(mesh(new THREE.BoxGeometry(w, 0.02, d), lac, 0, h - 0.01, 0));
	for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.03, h - 0.02, d * 0.9), lac, sx * (w / 2 - 0.04), (h - 0.02) / 2, 0));
}

/** Kugatachi (盟神探湯): an iron cauldron boiling over three stones, a sakaki sprig laid by it. */
export function kugatachiCauldron(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-kugatachi';
	const iron = phys({ color: '#2b2826', roughness: 0.7, metalness: 0.6 });
	const prof: THREE.Vector2[] = [];
	for (let i = 0; i <= 16; i++) {
		const t = i / 16;
		prof.push(new THREE.Vector2(0.05 + 0.24 * Math.sin((Math.PI / 2) * Math.min(1, t * 1.25)) - (t > 0.85 ? (t - 0.85) * 0.3 : 0), t * 0.36));
	}
	const pot = mesh(new THREE.LatheGeometry(prof, 40), iron, 0, 0.2, 0);
	(pot.material as THREE.Material).side = THREE.DoubleSide;
	g.add(pot);
	g.add(mesh(new THREE.TorusGeometry(0.26, 0.014, 8, 40), iron, 0, 0.56, 0).rotateX(Math.PI / 2));
	// the water, at the boil
	const water = mesh(new THREE.CircleGeometry(0.255, 40), phys({ color: '#b9c9c4', roughness: 0.05, transmission: 0.3, emissive: '#30403c', emissiveIntensity: 0.3 }), 0, 0.52, 0);
	water.rotation.x = -Math.PI / 2;
	g.add(water);
	const bubble = std('#e8f0ec', 0.2, 0, { transparent: true, opacity: 0.7 });
	for (let i = 0; i < 14; i++) {
		const a = i * 2.4;
		const r = 0.04 + (i % 5) * 0.04;
		g.add(mesh(new THREE.SphereGeometry(0.008 + (i % 3) * 0.006, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), bubble, Math.cos(a) * r, 0.52, Math.sin(a) * r));
	}
	// three stones, and the fire between them
	for (let i = 0; i < 3; i++) {
		const a = (i / 3) * Math.PI * 2 + 0.3;
		const s = mesh(new THREE.DodecahedronGeometry(0.11, 1), stoneMat('#6d665c'), Math.cos(a) * 0.24, 0.1, Math.sin(a) * 0.24);
		s.scale.set(1, 0.95, 0.8);
		g.add(s);
	}
	const wood = std('#3a2716', 0.9);
	for (let i = 0; i < 4; i++) {
		const log = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 8), wood, 0, 0.04, 0);
		log.rotation.set(Math.PI / 2, 0, (i / 4) * Math.PI);
		g.add(log);
	}
	for (const [w, h, color, op] of [
		[0.5, 0.34, '#ff5a10', 0.55],
		[0.3, 0.3, '#ffa040', 0.7],
		[0.14, 0.22, '#ffe2a0', 0.8]
	] as const) {
		const f = halo(w, h, color, op);
		f.position.set(0, 0.13, 0);
		g.add(f);
	}
	const light = new THREE.PointLight('#ff8a3a', 0.6, 1.2);
	light.position.set(0, 0.12, 0);
	g.add(light);
	// a sprig of sakaki, the gods' tree, laid on the ground before it
	const leaf = std('#2f4a24', 0.6);
	const sprig = new THREE.Group();
	sprig.add(mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.34, 6), std('#4a3420', 0.8)).rotateZ(Math.PI / 2));
	for (let i = 0; i < 8; i++) {
		const l = mesh(new THREE.SphereGeometry(0.03, 10, 6), leaf, -0.14 + i * 0.04, 0, (i % 2 ? 1 : -1) * 0.02);
		l.scale.set(1, 0.18, 0.5);
		sprig.add(l);
	}
	sprig.position.set(0.05, 0.01, 0.42);
	g.add(sprig);
	return g;
}

/** The ox's hoof read before a war (殺牛觀蹄): a foreleg on the stone of the rite, its cleft hoof turned up. */
export function oxHoof(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-ox-hoof';
	g.add(mesh(new THREE.BoxGeometry(0.62, 0.08, 0.42), stoneMat('#7c776d'), 0, 0.04, 0));
	const hide = std('#6b4a2c', 0.9);
	const pale = std('#cdbb9a', 0.9);
	const horn = phys({ color: '#1f1a17', roughness: 0.32, clearcoat: 0.5 });
	const leg = new THREE.Group();
	// from the knee down: the cannon bone, the swell of the fetlock with its two dewclaws, the pastern, the cleft hoof
	const prof = [
		[0.34, 0.036],
		[0.3, 0.03],
		[0.2, 0.024],
		[0.12, 0.026],
		[0.085, 0.036],
		[0.06, 0.034],
		[0.035, 0.03],
		[0.02, 0.034]
	].map(([y, r]) => new THREE.Vector2(r, y));
	leg.add(mesh(new THREE.LatheGeometry(prof.reverse(), 20), hide));
	leg.add(mesh(new THREE.SphereGeometry(0.036, 14, 10), hide, 0, 0.34, 0));
	// a pale sock above the hoof, as on a yellow ox
	leg.add(mesh(new THREE.CylinderGeometry(0.0345, 0.031, 0.02, 20, 1, true), pale, 0, 0.03, 0));
	for (const s of [-1, 1]) {
		// each toe a half-cone of horn, flat where it meets its twin, the cleft open between them
		const toe = mesh(new THREE.SphereGeometry(0.03, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), horn, s * 0.019, -0.022, 0.006);
		toe.scale.set(0.62, 1.5, 1.05);
		toe.rotation.set(Math.PI, 0, s * -0.1);
		toe.position.y = 0.022;
		leg.add(toe);
		const dew = mesh(new THREE.ConeGeometry(0.008, 0.018, 8), horn, s * 0.016, 0.07, -0.03);
		dew.rotation.x = -2.4;
		leg.add(dew);
	}
	// laid on its side with the hoof toward the seer, sole up
	leg.rotation.set(0, 0, Math.PI / 2 - 0.08);
	leg.position.set(0.2, 0.118, 0.02);
	g.add(leg);
	// the bronze knife of the rite laid beside it
	const knife = mesh(new THREE.BoxGeometry(0.26, 0.004, 0.03), mats.bronze, -0.12, 0.084, 0.14);
	knife.rotation.y = 0.3;
	g.add(knife);
	return g;
}

/** The three regalia of the Descent (三種の神器): the mirror, the curved jewel and the sword, on a lacquer stand. */
export function threeRegalia(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-three-regalia';
	lacquerStand(g, 0.9, 0.42, 0.24);
	const top = 0.24;
	// the mirror, upright on its own stand, its back to the room so its pattern shows
	const back = painted(256, 256, (c, w) => {
		c.fillStyle = '#6f6a4c';
		c.fillRect(0, 0, w, w);
		c.strokeStyle = '#3e4a34';
		c.lineWidth = 6;
		for (const r of [120, 96, 60, 24]) {
			c.beginPath();
			c.arc(w / 2, w / 2, r, 0, Math.PI * 2);
			c.stroke();
		}
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * Math.PI * 2;
			c.beginPath();
			c.arc(w / 2 + Math.cos(a) * 78, w / 2 + Math.sin(a) * 78, 9, 0, Math.PI * 2);
			c.stroke();
		}
	});
	const disc = new THREE.Group();
	const face = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.008, 48), phys({ color: '#d8d2c0', metalness: 1, roughness: 0.12 }));
	face.rotation.x = Math.PI / 2;
	disc.add(face);
	const bk = mesh(new THREE.CircleGeometry(0.108, 48), std('#ffffff', 0.6, 0.5, { map: back }), 0, 0, -0.0045);
	bk.rotation.y = Math.PI;
	disc.add(bk);
	disc.add(mesh(new THREE.SphereGeometry(0.014, 12, 8), mats.bronze, 0, 0, -0.008));
	disc.position.set(-0.28, top + 0.16, -0.02);
	disc.rotation.y = 0.15;
	g.add(disc);
	const stand = mats.giltBronze;
	g.add(mesh(new THREE.BoxGeometry(0.16, 0.02, 0.08), stand, -0.28, top + 0.01, -0.02));
	g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 8), stand, -0.28, top + 0.04, -0.02));
	// the curved jewel (magatama) on a red cushion
	g.add(mesh(new THREE.BoxGeometry(0.14, 0.03, 0.12), mats.crimsonSilk, 0, top + 0.015, 0.02));
	const jewel = new THREE.Group();
	const tail = mesh(new THREE.TorusGeometry(0.028, 0.016, 14, 30, Math.PI * 0.95), mats.jadeGreen);
	tail.rotation.z = Math.PI * 0.55;
	jewel.add(tail);
	jewel.add(mesh(new THREE.SphereGeometry(0.024, 18, 14), mats.jadeGreen, 0.006, 0.026, 0));
	jewel.rotation.x = -Math.PI / 2;
	jewel.position.set(0, top + 0.05, 0.02);
	g.add(jewel);
	// the sword, a straight iron blade in its black scabbard, on a rack
	const sword = new THREE.Group();
	sword.add(mesh(new THREE.BoxGeometry(0.5, 0.012, 0.03), std('#14110f', 0.35), 0.06, 0, 0));
	sword.add(mesh(new THREE.BoxGeometry(0.14, 0.022, 0.026), std('#3a2a1c', 0.8), -0.26, 0, 0));
	sword.add(mesh(new THREE.TorusGeometry(0.02, 0.005, 8, 20), mats.giltBronze, -0.345, 0, 0).rotateX(Math.PI / 2));
	sword.add(mesh(new THREE.BoxGeometry(0.012, 0.03, 0.05), mats.giltBronze, -0.19, 0, 0));
	sword.position.set(0.18, top + 0.08, -0.08);
	sword.rotation.y = -0.15;
	g.add(sword);
	for (const x of [0.0, 0.36]) g.add(mesh(new THREE.BoxGeometry(0.02, 0.07, 0.05), std('#15100d', 0.3), x, top + 0.035, -0.09 + (x ? -0.05 : 0)));
	return g;
}

/** The ōnusa (大麻), the wand of harae: a sakaki staff hung with zigzag paper and hemp, in its stand. */
export function onusa(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-onusa';
	const wood = woodMat('#d8c49a', '#a48a5a', 0.6, 4);
	g.add(mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 24), wood, 0, 0.025, 0));
	g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 10), wood, 0, 0.47, 0));
	const paper = std('#f7f4ec', 0.8, 0, { side: THREE.DoubleSide });
	const hemp = std('#e2d6b2', 0.95);
	// the shide: strips of paper cut and folded in a zigzag, hung all round the head
	for (let k = 0; k < 10; k++) {
		const strip = new THREE.Group();
		let y = 0;
		for (let i = 0; i < 4; i++) {
			const p = mesh(new THREE.PlaneGeometry(0.035, 0.07), paper, (i % 2 ? 0.012 : -0.012), -y - 0.035, 0);
			strip.add(p);
			y += 0.07;
		}
		const a = (k / 10) * Math.PI * 2;
		strip.position.set(Math.cos(a) * 0.03, 0.9, Math.sin(a) * 0.03);
		strip.rotation.y = -a + Math.PI / 2;
		strip.rotation.z = 0.12 * Math.cos(a);
		g.add(strip);
	}
	// and the hemp fibres among them, longer and loose
	for (let k = 0; k < 14; k++) {
		const a = (k / 14) * Math.PI * 2 + 0.2;
		g.add(tube([new THREE.Vector3(0, 0.92, 0), new THREE.Vector3(Math.cos(a) * 0.04, 0.8, Math.sin(a) * 0.04), new THREE.Vector3(Math.cos(a) * 0.05, 0.6, Math.sin(a) * 0.05)], 0.0025, hemp, 12, 4));
	}
	g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 10), paper, 0, 0.92, 0));
	return g;
}

/** Gabae (嘉俳): the hemp of the weaving contest: a basket of skeins, a spindle with its stone whorl, and a finished bolt. */
export function gabaeHemp(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-gabae';
	const weave = painted(256, 256, (c, w) => {
		c.fillStyle = '#e4d8b8';
		c.fillRect(0, 0, w, w);
		c.globalAlpha = 0.25;
		c.strokeStyle = '#8a7a58';
		for (let i = 0; i < w; i += 3) {
			c.beginPath();
			c.moveTo(i, 0);
			c.lineTo(i, w);
			c.stroke();
			c.beginPath();
			c.moveTo(0, i + 1);
			c.lineTo(w, i + 1);
			c.stroke();
		}
	}, [3, 3]);
	const cloth = std('#ffffff', 0.9, 0, { map: weave });
	// the bolt of hemp cloth, lying, its end unrolled
	const bolt = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 32), cloth, 0.12, 0.07, -0.05);
	bolt.rotation.z = Math.PI / 2;
	g.add(bolt);
	const tongue = mesh(new THREE.PlaneGeometry(0.38, 0.3), cloth, 0.12, 0.002, 0.13);
	tongue.rotation.x = -Math.PI / 2;
	g.add(tongue);
	// a shallow basket of skeins
	const basketMat = std('#9a7a44', 0.9);
	const bp: THREE.Vector2[] = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.12, 0), new THREE.Vector2(0.15, 0.08), new THREE.Vector2(0.155, 0.085)];
	const basket = mesh(new THREE.LatheGeometry(bp, 32), basketMat, -0.25, 0, 0.02);
	(basket.material as THREE.Material).side = THREE.DoubleSide;
	g.add(basket);
	const skein = std('#d9cba4', 0.95);
	for (const [x, z, r] of [[-0.29, -0.02, 0.3], [-0.21, 0.06, 1.4], [-0.25, 0.04, 2.2]] as const) {
		const s = mesh(new THREE.TorusGeometry(0.05, 0.018, 10, 24), skein, x, 0.06, z);
		s.rotation.set(Math.PI / 2 - 0.3, r, 0);
		g.add(s);
	}
	// the drop spindle, its stone whorl, thread wound on its shaft
	const spindle = new THREE.Group();
	spindle.add(mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.28, 8), std('#7a5a34', 0.7)));
	spindle.add(mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.014, 20), stoneMat('#5f5a52'), 0, -0.08, 0));
	spindle.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 12), skein, 0, 0.01, 0));
	spindle.rotation.z = Math.PI / 2 - 0.2;
	spindle.position.set(0.02, 0.035, 0.22);
	spindle.rotation.y = 0.5;
	g.add(spindle);
	return g;
}

/** The pressing stone of the Jinhan (以石厭其頭): a baby's cradle board, its cloth pad, the flat stone at its head. */
export function pressingStone(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-pressing-stone';
	const wood = woodMat('#8a6a42', '#5a4026', 0.7, 6);
	g.add(mesh(new THREE.BoxGeometry(0.34, 0.025, 0.7), wood, 0, 0.0125, 0));
	for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.02, 0.06, 0.7), wood, sx * 0.16, 0.055, 0));
	// the pad, and the hollow where the head lies
	const pad = std('#e9e2d0', 0.95);
	g.add(mesh(new THREE.BoxGeometry(0.28, 0.03, 0.5), pad, 0, 0.04, 0.08));
	const pillow = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 16), pad, 0, 0.07, -0.2);
	pillow.rotation.z = Math.PI / 2;
	g.add(pillow);
	// the stone: flat, smooth from the river, laid where the brow would be
	const stone = mesh(new THREE.SphereGeometry(0.075, 24, 14), stoneMat('#706b63'), 0, 0.1, -0.1);
	stone.scale.set(1.1, 0.32, 0.85);
	g.add(stone);
	// the swaddling bands, untied
	const band = std('#c8b48a', 0.9);
	for (const z of [0.05, 0.2]) g.add(mesh(new THREE.BoxGeometry(0.42, 0.006, 0.04), band, 0, 0.058, z));
	return g;
}

/** What the Rope Youths carried (鑿脊皮 以大繩貫之 又以丈許木鍤之): a straw rope and the ten-foot pole hung on it. */
export function ropeYouthsPole(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-rope-youths';
	const straw = std('#b9a064', 0.95);
	const pole = mesh(new THREE.CylinderGeometry(0.045, 0.055, 3, 14), woodMat('#6e5434', '#3e2c18', 0.8, 9), 0, 0.3, 0);
	pole.rotation.z = Math.PI / 2;
	g.add(pole);
	// on two trestles, as it would rest at the day's end
	const trestle = std('#4a3826', 0.85);
	for (const x of [-1.1, 1.1])
		for (const s of [-1, 1]) {
			const leg = mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.36, 8), trestle, x, 0.16, s * 0.08);
			leg.rotation.x = s * 0.45;
			g.add(leg);
		}
	// the great rope, twisted, knotted round the middle of the pole and rising to an empty loop
	const pts: THREE.Vector3[] = [];
	for (let i = 0; i <= 40; i++) {
		const t = i / 40;
		pts.push(new THREE.Vector3(Math.sin(t * Math.PI * 2) * 0.08, 0.3 + Math.sin(t * Math.PI) * 0.75, Math.cos(t * Math.PI * 2) * 0.06 - 0.06));
	}
	g.add(tube(pts, 0.022, straw, 80, 10));
	g.add(mesh(new THREE.TorusGeometry(0.07, 0.025, 10, 20), straw, 0, 0.3, 0).rotateY(Math.PI / 2));
	return g;
}

/** A hyangga written out (鄕歌): Seodong's song in hyangchal on a paper scroll, unrolled on a low desk, the brush by it. */
export function hyanggaScroll(_mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'culture-hyangga';
	lacquerStand(g, 0.7, 0.52, 0.2);
	const top = 0.2;
	// Seodong's song (薯童謠), the hyangchal as the Samguk Yusa keeps it, in columns from the right
	const cols = ['善化公主主隱', '他密只嫁良置古', '薯童房乙', '夜矣卯乙抱遣去如'];
	const text = painted(1024, 512, (c, w, h) => {
		c.fillStyle = '#efe6cf';
		c.fillRect(0, 0, w, h);
		c.fillStyle = '#1c1712';
		c.font = '52px serif';
		c.textAlign = 'center';
		cols.forEach((col, i) => {
			const x = w - 220 - i * 120;
			[...col].forEach((ch, j) => c.fillText(ch, x, 80 + j * 56));
		});
		c.font = '30px serif';
		c.fillText('薯童謠', w - 110, 80);
	});
	const sheet = mesh(new THREE.PlaneGeometry(0.56, 0.28), std('#ffffff', 0.85, 0, { map: text }), 0, top + 0.003, 0);
	sheet.rotation.x = -Math.PI / 2;
	g.add(sheet);
	const roller = std('#5a3a20', 0.5);
	for (const x of [-0.29, 0.29]) {
		const r = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.31, 12), std('#e8dfc6', 0.85), x, top + 0.014, 0);
		r.rotation.x = Math.PI / 2;
		g.add(r);
		for (const z of [-0.16, 0.16]) g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 10), roller, x, top + 0.014, z).rotateX(Math.PI / 2));
	}
	// the brush and the inkstone
	const brush = new THREE.Group();
	brush.add(mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.2, 8), std('#3a2a18', 0.5)));
	brush.add(mesh(new THREE.ConeGeometry(0.007, 0.03, 8), std('#111', 0.9), 0, -0.115, 0).rotateX(Math.PI));
	brush.rotation.z = Math.PI / 2;
	brush.position.set(0.05, top + 0.008, 0.2);
	g.add(brush);
	g.add(mesh(new THREE.BoxGeometry(0.08, 0.018, 0.11), stoneMat('#26241f'), -0.22, top + 0.009, 0.24));
	return g;
}
