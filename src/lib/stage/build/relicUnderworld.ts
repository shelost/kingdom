import * as THREE from 'three';
import type { RelicMats } from './relicModels';

/**
 * Things of the Land of the Dead, at true size (metres).
 *
 * The Crimson Warrant of Kangrim (적패지, 赤牌旨). In the Chasa bonpuri of Jeju the death-messenger
 * carries a red warrant with the name of the one he is sent for. In the chronicle it is a tablet of
 * dark wood, and the name is not written on it by any hand: it rises in red ink, moves while he
 * walks, and is gone when the soul is. The hall's tablet does the same, one name after another.
 */

const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
	const m = new THREE.Mesh(geo, mat);
	m.position.set(x, y, z);
	m.castShadow = true;
	m.receiveShadow = true;
	return m;
};

/** The names the warrant shows in the hall: the chronicle's dead, each as the record writes it. */
const NAMES = ['朴堤上', '斯多含', '官昌', '階伯', '毗曇', '金庾信', '金春秋', '淵蓋蘇文'];

/** How long one name stays, and how long its ink takes to come and go, seconds. */
const HOLD = 4.2;
const RISE = 1.6;

/**
 * Red ink that moves: a canvas drawn as the time passes, the name bleeding in from the top stroke by
 * stroke, holding with a slow pulse, then draining away before the next. Null where there is no DOM.
 */
function livingInk(): { tex: THREE.CanvasTexture; draw: (t: number) => void } | null {
	if (typeof document === 'undefined') return null;
	const W = 128;
	const H = 512;
	const cv = document.createElement('canvas');
	cv.width = W;
	cv.height = H;
	const ctx = cv.getContext('2d');
	if (!ctx) return null;
	const tex = new THREE.CanvasTexture(cv);
	tex.colorSpace = THREE.SRGBColorSpace;
	let last = -1;
	const draw = (t: number) => {
		const step = Math.floor(t * 20);
		if (step === last) return;
		last = step;
		const cycle = HOLD + 2 * RISE;
		const i = Math.floor(t / cycle) % NAMES.length;
		const local = t % cycle;
		const name = NAMES[i];
		// 0..1 how far down the ink has run; then fading out
		const come = Math.min(1, local / RISE);
		const go = local > RISE + HOLD ? (local - RISE - HOLD) / RISE : 0;
		ctx.clearRect(0, 0, W, H);
		ctx.fillStyle = '#0d0907';
		ctx.fillRect(0, 0, W, H);
		const chars = [...name];
		const size = Math.min(96, (H - 60) / chars.length);
		ctx.font = `${size}px "Noto Serif CJK KR", "Noto Serif KR", "Nanum Myeongjo", serif`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const top = (H - size * chars.length) / 2 + size / 2;
		const pulse = 0.82 + 0.18 * Math.sin(t * 2.3);
		chars.forEach((c, k) => {
			// each character comes in after the one above it, and leaves first from the bottom
			const inK = THREE.MathUtils.clamp(come * (chars.length + 1) - k, 0, 1);
			const outK = THREE.MathUtils.clamp(go * (chars.length + 1) - (chars.length - 1 - k), 0, 1);
			const a = inK * (1 - outK) * pulse;
			if (a <= 0) return;
			ctx.globalAlpha = a;
			ctx.shadowColor = '#ff2a12';
			ctx.shadowBlur = 14;
			ctx.fillStyle = '#d0170f';
			const wob = Math.sin(t * 3 + k * 1.7) * 1.5 * (1 - inK + outK);
			ctx.fillText(c, W / 2 + wob, top + k * size + (1 - inK) * -10);
		});
		ctx.globalAlpha = 1;
		ctx.shadowBlur = 0;
		tex.needsUpdate = true;
	};
	draw(0);
	return { tex, draw };
}

/** Characters cut into the wood, as a transparent texture: red, set one over the other. */
function carved(text: string): THREE.CanvasTexture | null {
	if (typeof document === 'undefined') return null;
	const cv = document.createElement('canvas');
	cv.width = 64;
	cv.height = 128;
	const ctx = cv.getContext('2d');
	if (!ctx) return null;
	ctx.fillStyle = '#b01a10';
	ctx.font = '52px "Noto Serif CJK KR", "Noto Serif KR", serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	[...text].forEach((c, k) => ctx.fillText(c, 32, 34 + k * 60));
	const tex = new THREE.CanvasTexture(cv);
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}

/**
 * The Crimson Warrant: a tablet of black-stained wood about 34 cm tall, rounded at the head, with a
 * cord hole and a red cord; across the head the two characters 赤牌 cut and filled with cinnabar, and
 * below them a sunk panel where the name of the next soul stands in moving red ink. Upright, face +z.
 */
export function crimsonWarrant(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-crimson-warrant';
	const W = 0.09;
	const H = 0.34;
	const T = 0.016;
	const wood = new THREE.MeshStandardMaterial({ color: '#2a1d16', roughness: 0.55, metalness: 0 });
	wood.userData.owned = true;
	// the board, its head rounded
	const shape = new THREE.Shape();
	shape.moveTo(-W / 2, 0);
	shape.lineTo(W / 2, 0);
	shape.lineTo(W / 2, H - W / 2);
	shape.absarc(0, H - W / 2, W / 2, 0, Math.PI, false);
	shape.lineTo(-W / 2, 0);
	const hole = new THREE.Path();
	hole.absarc(0, H - W / 2 + 0.012, 0.0075, 0, Math.PI * 2, true);
	shape.holes.push(hole);
	const board = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 24 });
	board.translate(0, 0, -T / 2);
	g.add(mesh(board, wood));

	// the panel where the name stands: a little sunk, black, with the living ink on it
	const PW = W * 0.62;
	const PH = H * 0.55;
	const PY = 0.035 + PH / 2;
	const ink = livingInk();
	const panelMat = ink
		? new THREE.MeshStandardMaterial({ map: ink.tex, emissiveMap: ink.tex, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.7 })
		: new THREE.MeshStandardMaterial({ color: '#3a0805', emissive: '#7a0f08', emissiveIntensity: 0.6 });
	panelMat.userData.owned = true;
	const panel = mesh(new THREE.PlaneGeometry(PW, PH), panelMat, 0, PY, T / 2 + 0.0026);
	panel.castShadow = false;
	if (ink) {
		const t0 = performance.now();
		panel.onBeforeRender = () => ink.draw((performance.now() - t0) / 1000);
	}
	g.add(panel);
	// a raised frame round the panel
	for (const [w, h, x, y] of [
		[PW + 0.008, 0.004, 0, PY + PH / 2 + 0.002],
		[PW + 0.008, 0.004, 0, PY - PH / 2 - 0.002],
		[0.004, PH, PW / 2 + 0.002, PY],
		[0.004, PH, -PW / 2 - 0.002, PY]
	] as const) {
		g.add(mesh(new THREE.BoxGeometry(w, h, 0.003), wood, x, y, T / 2 + 0.003));
	}
	// 赤牌 down the head, cut into the wood and filled with cinnabar
	const cinnabar = new THREE.MeshStandardMaterial({ color: '#a3170e', roughness: 0.6, emissive: '#3a0402', emissiveIntensity: 0.4 });
	cinnabar.userData.owned = true;
	const seal = carved('赤牌');
	if (seal) {
		const sm = new THREE.MeshStandardMaterial({ map: seal, transparent: true, roughness: 0.6, emissive: '#5a0603', emissiveIntensity: 0.5, emissiveMap: seal });
		sm.userData.owned = true;
		const s2 = mesh(new THREE.PlaneGeometry(0.03, 0.06), sm, 0, H - W / 2 - 0.035, T / 2 + 0.0024);
		s2.castShadow = false;
		g.add(s2);
	} else {
		for (const y of [H - W / 2 - 0.02, H - W / 2 - 0.045]) g.add(mesh(new THREE.BoxGeometry(0.02, 0.018, 0.0015), cinnabar, 0, y, T / 2 + 0.002));
	}
	// the red cord through the hole, knotted, its two tails hanging
	const cord = mats.crimsonSilk;
	const loop = mesh(new THREE.TorusGeometry(0.014, 0.0022, 8, 24), cord, 0, H - W / 2 + 0.024, 0);
	loop.rotation.y = Math.PI / 2;
	g.add(loop);
	g.add(mesh(new THREE.SphereGeometry(0.005, 10, 8), cord, 0, H - W / 2 + 0.04, 0));
	for (const s of [-1, 1]) {
		const tail = mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.07, 6), cord, s * 0.006, H - W / 2 + 0.075, 0);
		tail.rotation.z = s * 0.35;
		g.add(tail);
	}
	return g;
}
