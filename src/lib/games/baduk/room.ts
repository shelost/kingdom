import * as THREE from 'three';
import { painted } from '../world/kit';

/**
 * A corner of the Tang court in Chang'an: white plaster between vermilion pillars, a painted beam,
 * a six-fold screen of blue-green mountains on gold behind the emperor, a felt carpet with a great
 * flower medallion under the table, bronze lamps, and a lattice window letting in the afternoon.
 * Everything is drawn here from boxes, planes and painted canvases.
 *
 * The emperor sits at −z with his back to the screen; the player sits at +z.
 */

export type Room = {
	group: THREE.Group;
	tick(t: number): void;
	dispose(): void;
};

const hash = (i: number) => {
	const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

export function makeRoom(o: { lamps?: boolean } = {}): Room {
	const group = new THREE.Group();
	group.name = 'tang-room';
	const own: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T): T => {
		own.push(x);
		return x;
	};
	const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, shadow = false) => {
		const m = new THREE.Mesh(keep(geo), mat);
		m.receiveShadow = true;
		m.castShadow = shadow;
		group.add(m);
		return m;
	};

	const W = 3.1; // half the room's width
	const BACK = -2.7;
	const FRONT = 3.6;
	const HIGH = 3.6;

	/* ---------------------------------------------------------- materials */

	const vermilion = keep(new THREE.MeshStandardMaterial({ color: '#b5301d', roughness: 0.55 }));
	const stoneWhite = keep(new THREE.MeshStandardMaterial({ color: '#dcd6c8', roughness: 0.7 }));
	const gold = keep(new THREE.MeshStandardMaterial({ color: '#c9973f', roughness: 0.3, metalness: 0.9 }));
	const bronze = keep(new THREE.MeshStandardMaterial({ color: '#6b5031', roughness: 0.4, metalness: 0.8 }));
	const lacquer = keep(new THREE.MeshStandardMaterial({ color: '#2a0f0b', roughness: 0.35 }));

	const floorTex = keep(
		painted(512, (g, s) => {
			// dark polished stone in large squares
			g.fillStyle = '#3c3a35';
			g.fillRect(0, 0, s, s);
			const n = 4;
			for (let i = 0; i < n; i++)
				for (let j = 0; j < n; j++) {
					const v = 50 + Math.floor(hash(i * 7 + j * 13) * 14);
					g.fillStyle = `rgb(${v}, ${v - 2}, ${v - 6})`;
					g.fillRect((i * s) / n + 2, (j * s) / n + 2, s / n - 4, s / n - 4);
				}
			for (let k = 0; k < 900; k++) {
				g.fillStyle = hash(k) > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
				g.fillRect(hash(k * 3) * s, hash(k * 5) * s, 2, 2);
			}
		}, [5, 5])
	);
	const floor = mesh(new THREE.PlaneGeometry(2 * W, FRONT - BACK).rotateX(-Math.PI / 2), keep(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42, metalness: 0.05 })));
	floor.position.set(0, 0, (FRONT + BACK) / 2);

	/* ---------------------------------------------------------- the carpet */

	const rugTex = keep(
		painted(1024, (g, s) => {
			// a felt carpet of the Tang court: a madder border with a gold vine, a buff field, a great flower in the middle
			g.fillStyle = '#7d2318';
			g.fillRect(0, 0, s, s);
			const b = s * 0.085;
			g.fillStyle = '#d8c194';
			g.fillRect(b, b, s - 2 * b, s - 2 * b);
			g.strokeStyle = '#d9a843';
			g.lineWidth = 6;
			g.strokeRect(b * 0.45, b * 0.45, s - b * 0.9, s - b * 0.9);
			g.lineWidth = 4;
			g.beginPath();
			for (let i = 0; i <= 64; i++) {
				const t = i / 64;
				const x = b * 0.45 + t * (s - b * 0.9);
				const y = b * 0.72 + Math.sin(t * Math.PI * 16) * b * 0.16;
				if (i === 0) g.moveTo(x, y);
				else g.lineTo(x, y);
			}
			g.stroke();
			const rosette = (cx: number, cy: number, r: number) => {
				const rings: [number, number, string][] = [
					[1, 8, '#2f6f63'],
					[0.78, 8, '#b33a24'],
					[0.56, 8, '#2c5590'],
					[0.36, 6, '#e0b24e'],
					[0.18, 6, '#8c2a1e']
				];
				for (const [k, petals, colour] of rings) {
					g.fillStyle = colour;
					g.beginPath();
					for (let i = 0; i <= petals * 16; i++) {
						const a = (i / (petals * 16)) * Math.PI * 2;
						const rr = r * k * (0.78 + 0.22 * Math.abs(Math.cos((a * petals) / 2)));
						const x = cx + Math.cos(a) * rr;
						const y = cy + Math.sin(a) * rr;
						if (i === 0) g.moveTo(x, y);
						else g.lineTo(x, y);
					}
					g.fill();
				}
			};
			rosette(s / 2, s / 2, s * 0.25);
			for (const [x, y] of [
				[0.22, 0.22],
				[0.78, 0.22],
				[0.22, 0.78],
				[0.78, 0.78]
			])
				rosette(x * s, y * s, s * 0.08);
			// the felt's nap
			for (let k = 0; k < 4000; k++) {
				g.fillStyle = hash(k * 1.3) > 0.5 ? 'rgba(255,240,210,0.05)' : 'rgba(60,20,10,0.05)';
				g.fillRect(hash(k * 2.1) * s, hash(k * 3.7) * s, 3, 3);
			}
		})
	);
	rugTex.wrapS = rugTex.wrapT = THREE.ClampToEdgeWrapping;
	const rug = mesh(new THREE.PlaneGeometry(3.0, 2.6).rotateX(-Math.PI / 2), keep(new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 })));
	rug.position.y = 0.004;

	/* ---------------------------------------------------------- the walls */

	const wallTex = keep(
		painted(512, (g, s) => {
			// white plaster, with a red-ochre dado and a thin vermilion line along it
			g.fillStyle = '#ece3d2';
			g.fillRect(0, 0, s, s);
			for (let k = 0; k < 1400; k++) {
				g.fillStyle = hash(k * 0.7) > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(120,100,70,0.05)';
				g.fillRect(hash(k * 1.9) * s, hash(k * 2.3) * s, 4, 4);
			}
			g.fillStyle = '#8e3b22';
			g.fillRect(0, s * 0.82, s, s * 0.18);
			g.fillStyle = '#b5301d';
			g.fillRect(0, s * 0.8, s, s * 0.012);
		}, [3, 1])
	);
	const wallMat = keep(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 }));
	const back = mesh(new THREE.PlaneGeometry(2 * W, HIGH), wallMat);
	back.position.set(0, HIGH / 2, BACK);
	const front = mesh(new THREE.PlaneGeometry(2 * W, HIGH), wallMat);
	front.position.set(0, HIGH / 2, FRONT);
	front.rotation.y = Math.PI;
	for (const sx of [-1, 1]) {
		const wall = mesh(new THREE.PlaneGeometry(FRONT - BACK, HIGH), wallMat);
		wall.position.set(sx * W, HIGH / 2, (FRONT + BACK) / 2);
		wall.rotation.y = -sx * (Math.PI / 2);
	}

	const ceilTex = keep(
		painted(256, (g, s) => {
			// coffers: green fields in vermilion frames, a gold flower in each
			g.fillStyle = '#7a2416';
			g.fillRect(0, 0, s, s);
			g.fillStyle = '#245a4c';
			g.fillRect(s * 0.08, s * 0.08, s * 0.84, s * 0.84);
			g.fillStyle = '#2c5590';
			g.beginPath();
			g.arc(s / 2, s / 2, s * 0.3, 0, Math.PI * 2);
			g.fill();
			g.fillStyle = '#d9a843';
			for (let i = 0; i < 8; i++) {
				const a = (i / 8) * Math.PI * 2;
				g.beginPath();
				g.arc(s / 2 + Math.cos(a) * s * 0.17, s / 2 + Math.sin(a) * s * 0.17, s * 0.07, 0, Math.PI * 2);
				g.fill();
			}
		}, [8, 8])
	);
	const ceiling = mesh(new THREE.PlaneGeometry(2 * W, FRONT - BACK).rotateX(Math.PI / 2), keep(new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.8 })));
	ceiling.position.set(0, HIGH, (FRONT + BACK) / 2);

	/* ---------------------------------------------------------- pillars and the beam */

	const shaftGeo = keep(new THREE.CylinderGeometry(0.16, 0.17, HIGH - 0.5, 20));
	const baseGeo = keep(new THREE.CylinderGeometry(0.27, 0.31, 0.2, 20));
	const capGeo = keep(new THREE.BoxGeometry(0.42, 0.24, 0.42));
	const pillar = (x: number, z: number) => {
		const s = new THREE.Mesh(shaftGeo, vermilion);
		s.position.set(x, 0.2 + (HIGH - 0.5) / 2, z);
		const b = new THREE.Mesh(baseGeo, stoneWhite);
		b.position.set(x, 0.1, z);
		const c = new THREE.Mesh(capGeo, gold);
		c.position.set(x, HIGH - 0.42, z);
		for (const m of [s, b, c]) {
			m.castShadow = true;
			m.receiveShadow = true;
			group.add(m);
		}
	};
	for (const sx of [-1, 1]) {
		pillar(sx * 1.75, BACK + 0.35);
		pillar(sx * 2.7, 0.6);
		pillar(sx * 1.75, FRONT - 0.35);
	}
	const bandTex = keep(
		painted(512, (g, s) => {
			// a painted beam: blue and green bands with a gold line between, the way Tang timbers were dressed
			const h = s;
			g.fillStyle = '#b5301d';
			g.fillRect(0, 0, s, h);
			g.fillStyle = '#2c5590';
			g.fillRect(0, h * 0.18, s, h * 0.24);
			g.fillStyle = '#2f7d63';
			g.fillRect(0, h * 0.58, s, h * 0.24);
			g.fillStyle = '#d9a843';
			g.fillRect(0, h * 0.47, s, h * 0.06);
			for (let x = 0; x < s; x += 64) {
				g.beginPath();
				g.arc(x + 32, h * 0.3, h * 0.08, 0, Math.PI * 2);
				g.arc(x + 32, h * 0.7, h * 0.08, 0, Math.PI * 2);
				g.fill();
			}
		}, [6, 1])
	);
	const beam = mesh(new THREE.BoxGeometry(2 * W, 0.42, 0.3), keep(new THREE.MeshStandardMaterial({ map: bandTex, roughness: 0.7 })));
	beam.position.set(0, HIGH - 0.55, BACK + 0.35);

	/* ---------------------------------------------------------- the screen behind the emperor */

	const screenTex = keep(
		painted(1024, (g, s) => {
			// mountains in blue and green on gold-flecked silk, the way the Tang court painted them
			g.fillStyle = '#e6d3a4';
			g.fillRect(0, 0, s, s);
			for (let k = 0; k < 500; k++) {
				g.fillStyle = `rgba(214, 168, 70, ${0.15 + hash(k) * 0.3})`;
				g.fillRect(hash(k * 2.7) * s, hash(k * 4.1) * s * 0.5, 3, 3);
			}
			// far range, pale
			const range = (base: number, amp: number, colour: string, seed: number, outline: string | null) => {
				g.fillStyle = colour;
				g.beginPath();
				g.moveTo(0, s);
				for (let x = 0; x <= s; x += 8) {
					const y = base - Math.abs(Math.sin(x * 0.011 + seed)) * amp - Math.abs(Math.sin(x * 0.029 + seed * 2)) * amp * 0.45;
					g.lineTo(x, y);
				}
				g.lineTo(s, s);
				g.closePath();
				g.fill();
				if (outline) {
					g.strokeStyle = outline;
					g.lineWidth = 3;
					g.stroke();
				}
			};
			range(s * 0.52, s * 0.2, '#9bb8a6', 1.3, null);
			range(s * 0.68, s * 0.28, '#3f8f6b', 2.1, '#c99a45');
			range(s * 0.8, s * 0.22, '#2c5f93', 0.4, '#d6a84c');
			// a river of gold leaf, and clouds
			g.fillStyle = '#e6c066';
			g.beginPath();
			g.moveTo(0, s * 0.9);
			g.bezierCurveTo(s * 0.3, s * 0.84, s * 0.55, s * 0.98, s, s * 0.88);
			g.lineTo(s, s);
			g.lineTo(0, s);
			g.closePath();
			g.fill();
			g.fillStyle = 'rgba(255, 252, 240, 0.85)';
			for (const [x, y, r] of [
				[0.18, 0.22, 0.05],
				[0.24, 0.21, 0.04],
				[0.62, 0.15, 0.055],
				[0.69, 0.16, 0.04],
				[0.86, 0.3, 0.045]
			]) {
				g.beginPath();
				g.ellipse(x * s, y * s, r * s * 1.8, r * s * 0.7, 0, 0, Math.PI * 2);
				g.fill();
			}
			// pines on the near slopes
			for (let k = 0; k < 18; k++) {
				const x = hash(k * 9.1) * s;
				const y = s * 0.7 + hash(k * 3.3) * s * 0.15;
				g.fillStyle = '#1d4a3a';
				for (let t = 0; t < 3; t++) {
					g.beginPath();
					g.ellipse(x, y - t * 9, 16 - t * 4, 5, 0, 0, Math.PI * 2);
					g.fill();
				}
			}
		})
	);
	screenTex.wrapS = screenTex.wrapT = THREE.ClampToEdgeWrapping;
	const panels = 6;
	const pw = 0.46;
	const ph = 1.6;
	const fold = 0.38;
	const silk = keep(new THREE.MeshStandardMaterial({ map: screenTex, roughness: 0.75 }));
	const frameGeo = keep(new THREE.BoxGeometry(pw + 0.03, ph + 0.06, 0.03));
	const footGeo = keep(new THREE.BoxGeometry(0.1, 0.06, 0.14));
	let lx = -(panels * pw * Math.cos(fold)) / 2;
	let lz = -1.45;
	for (let k = 0; k < panels; k++) {
		const theta = k % 2 === 0 ? fold : -fold;
		const ex = pw * Math.cos(theta);
		const ez = -pw * Math.sin(theta);
		const cx = lx + ex / 2;
		const cz = lz + ez / 2;
		const geo = new THREE.PlaneGeometry(pw, ph);
		const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
		for (let i = 0; i < uv.count; i++) uv.setX(i, (k + uv.getX(i)) / panels);
		const panel = mesh(geo, silk);
		panel.position.set(cx, 0.1 + ph / 2 + 0.03, cz);
		panel.rotation.y = theta;
		const frame = new THREE.Mesh(frameGeo, lacquer);
		frame.position.copy(panel.position);
		frame.rotation.y = theta;
		frame.translateZ(-0.018);
		frame.castShadow = true;
		group.add(frame);
		const foot = new THREE.Mesh(footGeo, gold);
		foot.position.set(cx, 0.03, cz);
		foot.rotation.y = theta;
		group.add(foot);
		lx += ex;
		lz += ez;
	}

	/* ---------------------------------------------------------- the window, and the lamps */

	const latticeTex = keep(
		painted(512, (g, s) => {
			// warm paper lit from outside, behind a vermilion lattice
			const grad = g.createLinearGradient(0, 0, 0, s);
			grad.addColorStop(0, '#fff3d6');
			grad.addColorStop(1, '#f3d49a');
			g.fillStyle = grad;
			g.fillRect(0, 0, s, s);
			g.strokeStyle = '#a82c1b';
			g.lineWidth = 10;
			const n = 8;
			for (let i = 0; i <= n; i++) {
				const p = (i / n) * s;
				g.beginPath();
				g.moveTo(p, 0);
				g.lineTo(p, s);
				g.stroke();
				g.beginPath();
				g.moveTo(0, p);
				g.lineTo(s, p);
				g.stroke();
			}
			g.lineWidth = 24;
			g.strokeRect(0, 0, s, s);
		})
	);
	const windowMat = keep(new THREE.MeshBasicMaterial({ map: latticeTex, toneMapped: false, color: '#d8c4a0' }));
	for (const z of [-1.4, 0.4, 2.2]) {
		const win = mesh(new THREE.PlaneGeometry(1.2, 1.5), windowMat);
		win.position.set(-W + 0.01, 1.75, z);
		win.rotation.y = Math.PI / 2;
	}

	const flames: THREE.Mesh[] = [];
	const lights: THREE.PointLight[] = [];
	const flameMat = keep(new THREE.MeshBasicMaterial({ color: '#ffd38a', toneMapped: false }));
	const stemGeo = keep(new THREE.CylinderGeometry(0.018, 0.026, 1.1, 10));
	const footLampGeo = keep(new THREE.CylinderGeometry(0.06, 0.16, 0.08, 16));
	const dishGeo = keep(new THREE.CylinderGeometry(0.11, 0.05, 0.05, 16));
	const flameGeo = keep(new THREE.SphereGeometry(0.03, 10, 8));
	for (const sx of [-1, 1]) {
		const x = sx * 1.2;
		const z = -0.95;
		const stem = new THREE.Mesh(stemGeo, bronze);
		stem.position.set(x, 0.59, z);
		const footM = new THREE.Mesh(footLampGeo, bronze);
		footM.position.set(x, 0.04, z);
		const dish = new THREE.Mesh(dishGeo, bronze);
		dish.position.set(x, 1.16, z);
		const flame = new THREE.Mesh(flameGeo, flameMat);
		flame.position.set(x, 1.22, z);
		flame.scale.set(1, 1.6, 1);
		for (const m of [stem, footM, dish]) {
			m.castShadow = true;
			group.add(m);
		}
		group.add(flame);
		flames.push(flame);
		if (o.lamps !== false) {
			const light = new THREE.PointLight('#ffb867', 1.6, 4.5, 2);
			light.position.set(x, 1.3, z);
			group.add(light);
			lights.push(light);
		}
	}

	return {
		group,
		tick(t) {
			flames.forEach((f, i) => {
				const k = 1 + Math.sin(t * 9 + i * 2) * 0.06 + Math.sin(t * 23 + i) * 0.04;
				f.scale.set(1, 1.6 * k, 1);
				if (lights[i]) lights[i].intensity = 1.6 * k;
			});
		},
		dispose() {
			for (const x of own) x.dispose();
			for (const l of lights) l.dispose();
			group.removeFromParent();
		}
	};
}
