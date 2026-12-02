import * as THREE from 'three';
import { rng } from './geo';
import {
	applyPose,
	bandMesh,
	beads,
	budShape,
	cubicPts,
	hang,
	leafShape,
	poly,
	quadPts,
	ribbon,
	sheet,
	type CrownMats,
	type OrientedPt,
	type Pt
} from './crownModels';
import { feather, featherMaterial, metalMaterial, silkMaterial, stripGeo, taperedTube, windify, type SurfaceKit } from './relicSurface';

/**
 * Museum-grade 3D noble hats & historical/chronicle relics at true scale (metres).
 * Reuses geometry primitives and gold/jade/silk materials from `crownModels.ts`.
 */

export type RelicMats = CrownMats & {
	/** Burnished silver sheet (Baekje cap ornaments). */
	silver: THREE.MeshPhysicalMaterial;
	/** Excavated iron: dark, pitted, rust-brown. */
	rustIron: THREE.MeshPhysicalMaterial;
	/** Red-lacquered wood (Tang polearm shafts). */
	vermilion: THREE.MeshPhysicalMaterial;
	featherCrow: THREE.MeshPhysicalMaterial;
	featherCrimson: THREE.MeshPhysicalMaterial;
	quill: THREE.MeshStandardMaterial;
	quillDark: THREE.MeshStandardMaterial;
	steel: THREE.MeshPhysicalMaterial;
	bluedSteel: THREE.MeshPhysicalMaterial;
	darkIron: THREE.MeshPhysicalMaterial;
	bronze: THREE.MeshPhysicalMaterial;
	verdigris: THREE.MeshPhysicalMaterial;
	lacquer: THREE.MeshPhysicalMaterial;
	wood: THREE.MeshStandardMaterial;
	crimsonLeather: THREE.MeshStandardMaterial;
	crimsonSilk: THREE.MeshPhysicalMaterial;
	gayaPlume: THREE.MeshPhysicalMaterial;
	sillaBlueSilk: THREE.MeshPhysicalMaterial;
	copperFeather: THREE.MeshPhysicalMaterial;
	yamatoPlum: THREE.MeshPhysicalMaterial;
	pheasantMat: THREE.MeshPhysicalMaterial;
	diamondGripMat: THREE.MeshStandardMaterial;
	paljuryeongMat: THREE.MeshPhysicalMaterial;
	quiverMat: THREE.MeshStandardMaterial;
};

/* ------------------------------------------------------------------ procedural textures */

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	return [c, c.getContext('2d') as CanvasRenderingContext2D];
}

function ownedTex(c: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.userData.owned = true;
	return t;
}

/** Black braided diamond-wrap over gold foil for Samhan 환두대도 sword hilts (`sw_bidam.png`). */
function diamondGripTexture(): THREE.CanvasTexture {
	const [c, g] = makeCanvas(128, 256);
	// Gleaming gold foil under-layer
	g.fillStyle = '#c89b3c';
	g.fillRect(0, 0, 128, 256);
	// Diagonal overlapping black silk cord wraps leaving gold diamonds down the sides
	g.strokeStyle = '#151418';
	g.lineWidth = 18;
	for (let y = -128; y < 384; y += 32) {
		g.beginPath();
		g.moveTo(-16, y);
		g.lineTo(144, y + 96);
		g.stroke();
		g.beginPath();
		g.moveTo(144, y);
		g.lineTo(-16, y + 96);
		g.stroke();
	}
	// Fine cord texture highlight
	g.strokeStyle = 'rgba(255,255,255,0.09)';
	g.lineWidth = 2;
	for (let y = -128; y < 384; y += 32) {
		g.beginPath();
		g.moveTo(-16, y - 5);
		g.lineTo(144, y + 91);
		g.stroke();
	}
	return ownedTex(c, true);
}

/**
 * The Seven-Branched Sword's two inscriptions as they are read today (Isonokami Shrine, 61 characters):
 * 34 on the front, 27 on the back. `△` marks a character lost to rust.
 */
export const CHILJIDO_FRONT = '泰△四年五月十六日丙午正陽造百練銕七支刀出辟百兵宜供供侯王△△△△作';
export const CHILJIDO_BACK = '先世以來未有此刀百濟王世子奇生聖音故爲倭王旨造傳示後世';

/** Sixteen centuries of rust over forged iron, laid across the whole sword: x ±0.1 m, y 0..0.75 m. */
function chiljidoIronTexture(): THREE.CanvasTexture {
	const [c, g] = makeCanvas(256, 1024);
	const rand = rng(369);
	g.fillStyle = '#2b2420';
	g.fillRect(0, 0, 256, 1024);
	for (let i = 0; i < 1400; i++) {
		const x = rand() * 256;
		const y = rand() * 1024;
		const r = 3 + rand() * rand() * 30;
		const k = rand();
		g.fillStyle =
			k < 0.42
				? `rgba(126, 66, 30, ${0.08 + rand() * 0.2})`
				: k < 0.7
					? `rgba(18, 14, 12, ${0.12 + rand() * 0.3})`
					: k < 0.9
						? `rgba(84, 78, 72, ${0.06 + rand() * 0.14})`
						: `rgba(168, 96, 44, ${0.08 + rand() * 0.16})`;
		g.beginPath();
		g.ellipse(x, y, r, r * (0.5 + rand()), rand() * Math.PI, 0, Math.PI * 2);
		g.fill();
	}
	// flaking scale
	for (let i = 0; i < 5000; i++) {
		g.fillStyle = rand() < 0.6 ? `rgba(10, 8, 7, ${0.3 + rand() * 0.4})` : `rgba(150, 84, 40, ${0.2 + rand() * 0.3})`;
		g.fillRect(rand() * 256, rand() * 1024, 1 + rand() * 2, 1 + rand() * 2);
	}
	// the old break across the lower third of the blade, mended
	const breakY = 1024 * (1 - 0.3 / 0.75);
	g.strokeStyle = 'rgba(8, 6, 5, 0.9)';
	g.lineWidth = 2.2;
	g.beginPath();
	g.moveTo(96, breakY + 5);
	for (let x = 100; x <= 160; x += 5) g.lineTo(x, breakY + (rand() - 0.5) * 9);
	g.stroke();
	return ownedTex(c);
}

/** One face's gold-wire inlay: a ruled border and the characters in a single column, worn by rust. */
function chiljidoInlayTexture(text: string, seed: number): THREE.CanvasTexture {
	const [c, g] = makeCanvas(112, 2048);
	const rand = rng(seed);
	g.strokeStyle = '#e9c66c';
	g.lineWidth = 3;
	g.strokeRect(18, 14, 76, 2020);
	g.fillStyle = '#f3d27c';
	g.font = '600 50px "Noto Serif KR", "Songti SC", "Apple SD Gothic Neo", serif';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	const pitch = 1990 / text.length;
	for (let i = 0; i < text.length; i++) {
		const y = 30 + pitch * (i + 0.5);
		if (text[i] === '△') {
			// a lost character: a few surviving flecks of wire
			for (let k = 0; k < 5; k++) g.fillRect(40 + rand() * 30, y - 16 + rand() * 32, 2 + rand() * 6, 2);
			continue;
		}
		g.fillText(text[i], 56, y);
	}
	// rust has eaten into the wire here and there
	g.globalCompositeOperation = 'destination-out';
	for (let i = 0; i < 900; i++) {
		g.beginPath();
		g.arc(rand() * 112, rand() * 2048, 0.6 + rand() * rand() * 5, 0, Math.PI * 2);
		g.fill();
	}
	g.globalCompositeOperation = 'source-over';
	return ownedTex(c);
}

/** Octagonal Bronze Bell (`팔주령`) mottled verdigris turquoise patina with incised concentric sunburst. */
function paljuryeongTexture(): THREE.CanvasTexture {
	const [c, g] = makeCanvas(512, 512);
	const rand = rng(88);
	// Deep verdigris bronze base
	const rad = g.createRadialGradient(256, 256, 24, 256, 256, 256);
	rad.addColorStop(0, '#2c7e74');
	rad.addColorStop(0.55, '#1d6962');
	rad.addColorStop(1, '#12423f');
	g.fillStyle = rad;
	g.fillRect(0, 0, 512, 512);

	// Organic mottled patina blotches
	for (let i = 0; i < 240; i++) {
		const x = rand() * 512;
		const y = rand() * 512;
		const r = 8 + rand() * 34;
		g.fillStyle = rand() > 0.45 ? 'rgba(66, 178, 158, 0.14)' : 'rgba(26, 48, 42, 0.22)';
		g.beginPath();
		g.arc(x, y, r, 0, Math.PI * 2);
		g.fill();
	}

	// Incised central sunburst & concentric geometric rings matching `obj_octogonal_bell.png`
	g.strokeStyle = 'rgba(176, 232, 214, 0.65)';
	g.lineWidth = 2.5;
	for (const r of [34, 48, 66, 84, 152, 168]) {
		g.beginPath();
		g.arc(256, 256, r, 0, Math.PI * 2);
		g.stroke();
	}
	// Sun-ray triangles around the inner sun ring
	const rays = 16;
	for (let i = 0; i < rays; i++) {
		const a0 = (i / rays) * Math.PI * 2;
		const a1 = ((i + 0.5) / rays) * Math.PI * 2;
		const a2 = ((i + 1) / rays) * Math.PI * 2;
		g.beginPath();
		g.moveTo(256 + Math.cos(a0) * 48, 256 + Math.sin(a0) * 48);
		g.lineTo(256 + Math.cos(a1) * 65, 256 + Math.sin(a1) * 65);
		g.lineTo(256 + Math.cos(a2) * 48, 256 + Math.sin(a2) * 48);
		g.stroke();
	}
	// 8 radial hatched spokes pointing toward the 8 bells
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * Math.PI * 2;
		g.beginPath();
		g.moveTo(256 + Math.cos(a) * 86, 256 + Math.sin(a) * 86);
		g.lineTo(256 + Math.cos(a) * 168, 256 + Math.sin(a) * 168);
		g.stroke();
	}
	return ownedTex(c);
}

/** Birch-bark & red-tooled cylindrical quiver texture (`obj_jumong_bow.png`). */
function quiverTexture(): THREE.CanvasTexture {
	const [c, g] = makeCanvas(256, 256);
	g.fillStyle = '#d7b589';
	g.fillRect(0, 0, 256, 256);
	// Birch bark horizontal lenticels
	g.fillStyle = 'rgba(130, 82, 46, 0.25)';
	for (let y = 8; y < 256; y += 12) {
		g.fillRect((y * 19) % 180, y, 42 + (y % 30), 2);
	}
	// Crimson carved Goguryeo cloud scrollwork
	g.strokeStyle = '#9e1f1c';
	g.lineWidth = 6;
	for (let row = 0; row < 4; row++) {
		const y = 36 + row * 56;
		g.beginPath();
		g.moveTo(0, y);
		g.bezierCurveTo(64, y - 22, 128, y + 24, 192, y - 18);
		g.bezierCurveTo(224, y - 28, 240, y + 12, 256, y);
		g.stroke();
	}
	return ownedTex(c, true);
}

export function relicMaterials(base: CrownMats, kit: SurfaceKit): RelicMats {
	const steel = new THREE.MeshPhysicalMaterial({
		color: '#c9ced6',
		metalness: 1,
		roughness: 0.26,
		envMapIntensity: 1,
		side: THREE.DoubleSide
	});
	const silver = metalMaterial(kit, { color: '#ecebe6', roughness: 0.3, bump: 0.12 });
	const rustIron = metalMaterial(kit, { color: '#4a3a31', roughness: 0.86, normal: 'forged', bump: 0.9, metalness: 0.5, env: 0.7 });
	const vermilion = new THREE.MeshPhysicalMaterial({
		color: '#86190f',
		metalness: 0,
		roughness: 0.34,
		clearcoat: 0.7,
		clearcoatRoughness: 0.22,
		roughnessMap: kit.wornR
	});
	// a crow is black: the blue is only a gloss where light skims the barbs, so the room is turned down in it
	const featherCrow = featherMaterial(kit.feather.crow, { sheen: '#2f4fd0', roughness: 0.46, iridescence: 0.3 });
	featherCrow.envMapIntensity = 0.42;
	const featherCrimson = featherMaterial(kit.feather.crimson, { sheen: '#ff9484', roughness: 0.62 });
	const quill = windify(new THREE.MeshStandardMaterial({ color: '#e9dcc2', roughness: 0.42, metalness: 0 }));
	const quillDark = windify(new THREE.MeshStandardMaterial({ color: '#2b2b33', roughness: 0.36, metalness: 0 }));
	const bluedSteel = new THREE.MeshPhysicalMaterial({
		color: '#34526b',
		metalness: 0.88,
		roughness: 0.2,
		clearcoat: 0.25,
		envMapIntensity: 1.35,
		side: THREE.DoubleSide
	});
	const darkIron = new THREE.MeshPhysicalMaterial({
		color: '#333a44',
		metalness: 0.82,
		roughness: 0.36,
		envMapIntensity: 1.05,
		side: THREE.DoubleSide
	});
	const bronze = new THREE.MeshPhysicalMaterial({
		color: '#b88c42',
		metalness: 0.88,
		roughness: 0.3,
		envMapIntensity: 1.1,
		side: THREE.DoubleSide
	});
	const verdigris = new THREE.MeshPhysicalMaterial({
		color: '#287a70',
		metalness: 0.48,
		roughness: 0.44,
		envMapIntensity: 0.9,
		side: THREE.DoubleSide
	});
	const lacquer = new THREE.MeshPhysicalMaterial({
		color: '#111917',
		metalness: 0.08,
		roughness: 0.22,
		clearcoat: 0.85,
		clearcoatRoughness: 0.16,
		side: THREE.DoubleSide
	});
	const wood = new THREE.MeshStandardMaterial({
		color: '#4e2715',
		roughness: 0.52,
		metalness: 0.04,
		side: THREE.DoubleSide
	});
	const crimsonLeather = new THREE.MeshStandardMaterial({
		color: '#8f171b',
		roughness: 0.56,
		metalness: 0.04,
		side: THREE.DoubleSide
	});
	const crimsonSilk = silkMaterial(kit, '#a81c22', '#ff7d72', { damask: false, roughness: 0.5 });
	const gayaPlume = silkMaterial(kit, '#6c3ade', '#cdb6ff', { damask: false, roughness: 0.46 });
	const sillaBlueSilk = new THREE.MeshPhysicalMaterial({
		color: '#255cc2',
		roughness: 0.62,
		metalness: 0,
		sheen: 0.82,
		sheenColor: new THREE.Color('#80b4ff'),
		sheenRoughness: 0.42,
		side: THREE.DoubleSide
	});
	const copperFeather = new THREE.MeshPhysicalMaterial({
		color: '#d47436',
		roughness: 0.52,
		metalness: 0.14,
		sheen: 0.72,
		sheenColor: new THREE.Color('#ffba78'),
		sheenRoughness: 0.4,
		side: THREE.DoubleSide
	});
	const yamatoPlum = new THREE.MeshPhysicalMaterial({
		color: '#2e1b2c',
		roughness: 0.76,
		metalness: 0,
		sheen: 0.75,
		sheenColor: new THREE.Color('#9c5686'),
		sheenRoughness: 0.48,
		side: THREE.DoubleSide
	});
	const pheasantMat = featherMaterial(kit.feather.pheasant, { sheen: '#ffe1ae', roughness: 0.58 });
	const diamondGripMat = new THREE.MeshStandardMaterial({
		map: diamondGripTexture(),
		roughness: 0.45,
		metalness: 0.32
	});
	const paljuryeongMat = new THREE.MeshPhysicalMaterial({
		map: paljuryeongTexture(),
		metalness: 0.46,
		roughness: 0.42,
		envMapIntensity: 0.92,
		side: THREE.DoubleSide
	});
	const quiverMat = new THREE.MeshStandardMaterial({
		map: quiverTexture(),
		roughness: 0.65,
		metalness: 0.04
	});

	// worked metal is never a flat factory finish: hammer marks, forge scale and uneven wear
	const worked: [THREE.MeshPhysicalMaterial, THREE.Texture, number][] = [
		[steel, kit.hammeredN, 0.05],
		[bluedSteel, kit.forgedN, 0.2],
		[darkIron, kit.forgedN, 0.5],
		[bronze, kit.hammeredN, 0.2],
		[verdigris, kit.forgedN, 0.7],
		[paljuryeongMat, kit.forgedN, 0.7]
	];
	for (const [m, normal, bump] of worked) {
		m.normalMap = normal;
		m.normalScale.set(bump, bump);
		m.roughnessMap = kit.wornR;
		m.clearcoat = 0;
	}
	for (const m of [sillaBlueSilk, yamatoPlum, crimsonLeather, wood]) {
		m.normalMap = m === wood || m === crimsonLeather ? kit.forgedN : kit.weaveN;
		m.normalScale.set(0.3, 0.3);
	}
	copperFeather.normalMap = kit.feather.pheasant.normal;
	copperFeather.normalScale.set(0.5, 0.5);

	for (const m of [
		steel,
		bluedSteel,
		darkIron,
		bronze,
		verdigris,
		lacquer,
		wood,
		crimsonLeather,
		sillaBlueSilk,
		copperFeather,
		yamatoPlum,
		diamondGripMat,
		paljuryeongMat,
		quiverMat,
		vermilion,
		quill,
		quillDark
	]) {
		m.userData.owned = true;
	}

	return {
		...base,
		silver,
		rustIron,
		vermilion,
		featherCrow,
		featherCrimson,
		quill,
		quillDark,
		steel,
		bluedSteel,
		darkIron,
		bronze,
		verdigris,
		lacquer,
		wood,
		crimsonLeather,
		crimsonSilk,
		gayaPlume,
		sillaBlueSilk,
		copperFeather,
		yamatoPlum,
		pheasantMat,
		diamondGripMat,
		paljuryeongMat,
		quiverMat
	};
}

/** A flat blade ground to an edge all round: `thick` through the flat, bevelled over `edge` at the rim. */
export function edgedPlate(shape: THREE.Shape, thick: number, edge: number, curveSegments = 14): THREE.BufferGeometry {
	const land = thick * 0.45;
	const geo = new THREE.ExtrudeGeometry(shape, {
		depth: land,
		bevelEnabled: true,
		bevelThickness: (thick - land) / 2,
		bevelSize: edge,
		bevelSegments: 2,
		curveSegments
	});
	geo.translate(0, 0, -land / 2);
	geo.computeVertexNormals();
	return geo;
}

/* ================================================================== NOBLE HATS (6 NATIONS) */

/**
 * 1. Silla Noble Gold Cap & Sweeping Bird-Wing Ornament
 *    Cheonmachong NT 189 (금제 관모, ~16 cm tall folded conical openwork gold cap) +
 *    NT 190 (조익형 금제 관식, ~45 cm wingspan sweeping bird-wing gold ornament with dense spangles).
 */
export function sillaNobleCap(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-silla-hat';

	// Folded conical inner gold cap (금제 관모): arched saddle dome with pierced lattice panels
	const capDome = new THREE.Group();
	const archH = 0.165;
	const archW = 0.092;
	const archD = 0.105;

	// Build two gently curved gold shell halves meeting along the peaked ridge (front-to-back)
	for (const side of [1, -1] as const) {
		const panel = new THREE.Shape();
		panel.moveTo(-archD, 0);
		panel.bezierCurveTo(-archD * 0.92, archH * 0.72, -archD * 0.35, archH, 0.015, archH);
		panel.bezierCurveTo(archD * 0.52, archH * 0.96, archD * 0.92, archH * 0.45, archD, 0);
		panel.lineTo(-archD, 0);

		// Pierce authentic T-fret / heart openwork holes in the upper dome
		for (let row = 0; row < 4; row++) {
			const y = 0.045 + row * 0.028;
			const cols = 5 - row;
			for (let col = 0; col < cols; col++) {
				const x = -((cols - 1) * 0.022) / 2 + col * 0.022;
				const hole = new THREE.Path();
				hole.absellipse(x, y, 0.0068, 0.0075, 0, Math.PI * 2, true, 0);
				panel.holes.push(hole);
			}
		}

		const geo = sheet(panel, 0.0011, 12);
		// Gently curve each side panel outward over the skull
		const pos = geo.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const px = pos.getX(i); // front-back (-archD..archD)
			const py = pos.getY(i); // height (0..archH)
			const pz = pos.getZ(i);
			const hFrac = Math.min(1, Math.max(0, py / archH));
			const flare = Math.cos(hFrac * Math.PI * 0.5) * archW * Math.sqrt(Math.max(0.08, 1 - (px / (archD * 1.12)) ** 2));
			pos.setXYZ(i, side * (flare + pz), py, px);
		}
		geo.computeVertexNormals();
		const m = new THREE.Mesh(geo, mats.gold);
		m.castShadow = true;
		capDome.add(m);
	}

	// Overlapping diagonal repoussé gold fold band across the lower cap (`silla-cheonmachong-gold-cap.jpg`)
	const lowerBand = bandMesh(archW - 0.002, archW + 0.003, 0.036, mats.gold);
	lowerBand.position.y = 0.018;
	lowerBand.scale.set(0.95, 1, 1.08);
	capDome.add(lowerBand);

	// Arching gold piping along the top ridge
	const ridgePts = cubicPts([-archD, 0.005], [-archD * 0.85, archH * 0.85], [archD * 0.55, archH * 1.05], [archD, 0.005], 20);
	const ridgeCurve = new THREE.CatmullRomCurve3(ridgePts.map(([z, y]) => new THREE.Vector3(0, y, z)));
	const ridgeTube = new THREE.Mesh(new THREE.TubeGeometry(ridgeCurve, 28, 0.0036, 8, false), mats.gold);
	capDome.add(ridgeTube);
	g.add(capDome);

	// Sweeping Bird-Wing Gold Ornament (조익형 관식, NT 190) mounted vertically at the front brow!
	const wingGrp = new THREE.Group();
	wingGrp.position.set(0, 0.072, archD + 0.005);
	wingGrp.rotation.x = -0.06;

	// Central tapered tang + broad openwork V-wings sweeping gracefully up and out
	const wingsShape = new THREE.Shape();
	wingsShape.moveTo(0, -0.068);
	wingsShape.quadraticCurveTo(0.014, -0.052, 0.019, -0.012);
	wingsShape.bezierCurveTo(0.082, 0.012, 0.145, 0.078, 0.185, 0.165);
	wingsShape.bezierCurveTo(0.156, 0.135, 0.098, 0.085, 0.024, 0.036);
	wingsShape.quadraticCurveTo(0, 0.044, -0.024, 0.036);
	wingsShape.bezierCurveTo(-0.098, 0.085, -0.156, 0.135, -0.185, 0.165);
	wingsShape.bezierCurveTo(-0.145, 0.078, -0.082, 0.012, -0.019, -0.012);
	wingsShape.quadraticCurveTo(-0.014, -0.052, 0, -0.068);

	// Pierce delicate openwork crescents along both wings
	for (const s of [1, -1]) {
		for (let k = 0; k < 6; k++) {
			const t = (k + 1) / 7;
			const wx = s * (0.03 + t * 0.125);
			const wy = 0.01 + t * t * 0.11;
			const hole = new THREE.Path();
			hole.absellipse(wx, wy, 0.0052 * (1 - t * 0.3), 0.0044 * (1 - t * 0.3), 0, Math.PI * 2, true, 0);
			wingsShape.holes.push(hole);
		}
	}

	const wingMesh = new THREE.Mesh(sheet(wingsShape, 0.0009, 18), mats.gold);
	wingMesh.castShadow = true;
	wingGrp.add(wingMesh);

	// Dense shimmering gold spangles across the bird wings (`silla-cheonmachong-gold-cap.jpg`)
	const discs: OrientedPt[] = [];
	const rand = rng(190);
	for (const s of [1, -1]) {
		for (let i = 0; i < 42; i++) {
			const t = rand();
			const wx = s * (0.008 + t * 0.165);
			const wy = 0.006 + t * t * 0.128 + (rand() - 0.5) * 0.022 * (1 - t * 0.5);
			discs.push({ at: new THREE.Vector3(wx, wy, 0.0032), s: 0.92 + rand() * 0.25 });
		}
	}
	for (let i = 0; i < 16; i++) {
		discs.push({ at: new THREE.Vector3((rand() - 0.5) * 0.036, (rand() - 0.1) * 0.04, 0.0032), s: 0.95 });
	}
	hang(wingGrp, discs, mats.gold, 0.0038, 190);
	g.add(wingGrp);
	return g;
}

/**
 * 2. Baekje Great-Clan Gilt-Bronze Hood (`백제 금동관모`, `crown_baekje_noble.jpeg`)
 *    Tall pointed openwork gilt-bronze hood worn by the Satek & eight great clans:
 *    pierced dragon-scroll side panels, arched ridge crest, twin slender rear stems with cup finials,
 *    front leaf plume, swept gold court wings, and trembling spangles.
 */
export function baekjeNobleCap(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-baekje-hat';

	const H = 0.21;
	const W = 0.088;
	const D = 0.115;

	// Two sweeping tall pointed side panels meeting along a sharp front/top keel
	for (const side of [1, -1] as const) {
		const shape = new THREE.Shape();
		shape.moveTo(-D * 0.86, 0);
		shape.lineTo(D * 1.05, 0);
		// Sweeping forward brow peak rising steeply up and back to the high crest
		shape.bezierCurveTo(D * 0.72, H * 0.42, D * 0.28, H * 0.94, -0.012, H);
		shape.bezierCurveTo(-D * 0.62, H * 0.98, -D * 0.88, H * 0.55, -D * 0.86, 0);

		// Rich openwork dragon-and-cloud scroll perforations
		for (let row = 0; row < 4; row++) {
			const y = 0.042 + row * 0.036;
			const cols = 4 - Math.floor(row / 2);
			for (let col = 0; col < cols; col++) {
				const x = -0.052 + col * 0.036 + row * 0.006;
				if (x > 0.052 - row * 0.012) continue;
				const hole = new THREE.Path();
				hole.absellipse(x, y, 0.011, 0.012, 0.25, Math.PI * 2, true, 0);
				shape.holes.push(hole);
			}
		}

		const geo = sheet(shape, 0.0012, 14);
		const pos = geo.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const px = pos.getX(i); // z along cap (front = +D)
			const py = pos.getY(i); // height
			const pz = pos.getZ(i);
			const hFrac = Math.min(1, Math.max(0, py / H));
			// Pointed mitre cross-section: wide around skull, pinching smoothly to a razor ridge at top & front
			const frontPinch = Math.max(0.06, 1 - Math.max(0, px / (D * 1.06)) ** 1.6);
			const flare = Math.cos(hFrac * Math.PI * 0.5) * W * frontPinch;
			pos.setXYZ(i, side * (flare + pz), py, px);
		}
		geo.computeVertexNormals();
		const panel = new THREE.Mesh(geo, mats.giltBronze);
		panel.castShadow = true;
		g.add(panel);
	}

	// Thick raised gilt-bronze lower geometric headband & arching spine keel
	const baseRim = bandMesh(W - 0.003, W + 0.003, 0.026, mats.giltBronze);
	baseRim.position.set(0, 0.013, 0.005);
	baseRim.scale.set(0.96, 1, 1.18);
	g.add(baseRim);

	const keelPts = cubicPts([-D * 0.85, 0.01], [-D * 0.86, H * 0.96], [D * 0.25, H * 1.04], [D * 1.04, 0.005], 24);
	const keelCurve = new THREE.CatmullRomCurve3(keelPts.map(([z, y]) => new THREE.Vector3(0, y, z)));
	const keel = new THREE.Mesh(new THREE.TubeGeometry(keelCurve, 32, 0.0042, 8, false), mats.gold);
	keel.castShadow = true;
	g.add(keel);

	// Iconic TWIN SLENDER STEMS TOPPED WITH LOTUS CUP FINIALS at the upper ridge (`crown_baekje_noble.jpeg`)
	for (const [zPos, stemH, tilt] of [
		[-0.024, 0.068, -0.08],
		[-0.066, 0.056, -0.22]
	] as const) {
		const cupGrp = new THREE.Group();
		cupGrp.position.set(0, H - 0.006, zPos);
		cupGrp.rotation.x = tilt;
		const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0026, stemH, 10), mats.gold);
		stem.position.y = stemH / 2;
		cupGrp.add(stem);
		// Flared scalloped lotus cup finial
		const cupPts = [
			new THREE.Vector2(0.003, 0),
			new THREE.Vector2(0.012, 0.008),
			new THREE.Vector2(0.018, 0.02),
			new THREE.Vector2(0.016, 0.023),
			new THREE.Vector2(0.009, 0.012),
			new THREE.Vector2(0.002, 0.006)
		];
		const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 24), mats.gold);
		cup.position.y = stemH - 0.002;
		cup.castShadow = true;
		cupGrp.add(cup);
		g.add(cupGrp);
	}

	// Front upright flame-leaf plume rising above the brow ridge (`crown_baekje_noble.jpeg`)
	const plumeGrp = new THREE.Group();
	plumeGrp.position.set(0, H * 0.88, 0.032);
	plumeGrp.rotation.x = 0.28;
	const plumeRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0032, 0.075, 10), mats.gold);
	plumeRod.position.y = 0.032;
	plumeGrp.add(plumeRod);
	const frontLeaf = new THREE.Mesh(sheet(budShape(0.018, 0.056), 0.0009), mats.gold);
	frontLeaf.position.set(0, 0.042, 0);
	frontLeaf.rotation.y = Math.PI * 0.5;
	plumeGrp.add(frontLeaf);
	g.add(plumeGrp);

	// Pair of swept gilt-bronze court wings fanning backward from the flanks (court-audience ornament)
	const wingGeo = sheet(leafShape(0.015, 0.118), 0.0008);
	for (const s of [1, -1]) {
		const w = new THREE.Mesh(wingGeo, mats.gold);
		w.position.set(s * 0.068, 0.118, -0.025);
		w.rotation.order = 'YXZ';
		w.rotation.y = s * (Math.PI * 0.5 - 0.25);
		w.rotation.z = -s * 0.92;
		w.castShadow = true;
		g.add(w);
	}

	// Dangling gold spangles along the front keel & perforated dragon scrolls
	const discs: OrientedPt[] = [];
	const rand = rng(295);
	for (let i = 0; i < 64; i++) {
		const t = rand();
		const s = i % 2 ? 1 : -1;
		const z = -0.075 + t * 0.175;
		const y = 0.03 + rand() * (H * 0.82) * (1 - Math.max(0, z) * 3.5);
		const x = s * (W * (1 - y / (H * 1.2)) * 0.92 + 0.006);
		discs.push({ at: new THREE.Vector3(x, Math.max(0.025, y), z), yaw: s * Math.PI * 0.5, s: 0.82 });
	}
	hang(g, discs, mats.gold, 0.003, 295);

	return g;
}

/**
 * 3. Goguryeo Noble Feather Cap (`조우관 / 절풍`, `hat_jougwan_types.png` & Afrasiyab/Muyongchong murals)
 *    Peaked black lacquered silk cap (`변형모`) with rectangular front brow window, gilt-bronze rim band,
 *    black silk chin cords, and two tall sweeping barred pheasant tail feathers.
 */
export function goguryeoNobleHat(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-goguryeo-hat';

	// Peaked black lacquered inner crown (절풍 / 원형 변형모)
	const crownPts = [
		new THREE.Vector2(0.072, 0),
		new THREE.Vector2(0.074, 0.026),
		new THREE.Vector2(0.066, 0.068),
		new THREE.Vector2(0.048, 0.108),
		new THREE.Vector2(0.024, 0.136),
		new THREE.Vector2(0, 0.145)
	];
	const dome = new THREE.Mesh(new THREE.LatheGeometry(crownPts, 48), mats.lacquer);
	dome.scale.set(0.86, 1, 1.12);
	dome.castShadow = true;
	g.add(dome);

	// Distinctive arched metal/lacquer hoop rising above the cap + rectangular front window (`hat_jougwan_types.png`)
	const hoopCurve = new THREE.CatmullRomCurve3([
		new THREE.Vector3(0, 0.018, -0.078),
		new THREE.Vector3(0, 0.12, -0.056),
		new THREE.Vector3(0, 0.156, 0),
		new THREE.Vector3(0, 0.132, 0.054),
		new THREE.Vector3(0, 0.02, 0.082)
	]);
	const hoop = new THREE.Mesh(new THREE.TubeGeometry(hoopCurve, 28, 0.0042, 8, false), mats.giltBronze);
	g.add(hoop);

	// Rectangular front frame window (앞장식 테두리)
	const win = new THREE.Group();
	win.position.set(0, 0.066, 0.078);
	win.rotation.x = -0.24;
	const barH = new THREE.BoxGeometry(0.046, 0.0045, 0.0045);
	const barV = new THREE.BoxGeometry(0.0045, 0.052, 0.0045);
	for (const sy of [-0.024, 0.024]) {
		const b = new THREE.Mesh(barH, mats.giltBronze);
		b.position.y = sy;
		win.add(b);
	}
	for (const sx of [-0.021, 0.021]) {
		const b = new THREE.Mesh(barV, mats.giltBronze);
		b.position.x = sx;
		win.add(b);
	}
	g.add(win);

	// Sculpted gilt-bronze lower headband with upturned side ear-tabs
	const band = bandMesh(0.073, 0.077, 0.028, mats.giltBronze);
	band.position.y = 0.014;
	band.scale.set(0.88, 1, 1.14);
	g.add(band);

	// Twin long sweeping BARRED PHEASANT TAIL FEATHERS rising gracefully up and back!
	// Real cock-pheasant tail feathers (~44 cm): barbed vanes on ivory quills, set in gilt sockets at the temples
	for (const s of [1, -1] as const) {
		const root = new THREE.Vector3(s * 0.04, 0.05, -0.006);
		g.add(
			feather({
				spine: [
					root,
					new THREE.Vector3(s * 0.052, 0.16, -0.016),
					new THREE.Vector3(s * 0.078, 0.29, -0.052),
					new THREE.Vector3(s * 0.112, 0.4, -0.112),
					new THREE.Vector3(s * 0.142, 0.47, -0.178)
				],
				width: 0.04,
				face: new THREE.Vector3(s * 0.25, 0.3, 1),
				vane: mats.pheasantMat,
				quill: mats.quill,
				twist: s * 0.35,
				sway: 0.022
			})
		);
		const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0052, 0.03, 12), mats.giltBronze);
		socket.position.copy(root).add(new THREE.Vector3(0, 0.008, 0));
		socket.rotation.z = -s * 0.1;
		g.add(socket);
	}

	// Trailing black silk chin cords (`끈`) draping cleanly down both sides
	for (const s of [1, -1]) {
		const cordCurve = new THREE.CatmullRomCurve3([
			new THREE.Vector3(s * 0.066, 0.012, 0.01),
			new THREE.Vector3(s * 0.072, -0.05, 0.025),
			new THREE.Vector3(s * 0.052, -0.125, 0.038),
			new THREE.Vector3(s * 0.036, -0.18, 0.044)
		]);
		const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 18, 0.0028, 6, false), mats.silk);
		g.add(cord);
	}

	return g;
}

/**
 * 4. Gaya Gilt-Bronze Hook-Leaf Crown (`가야 금동관`, `research/gaya-gilt-bronze-crown.jpg`)
 *    National Museum of Korea Gaya gallery piece: wide dotted gilt-bronze band, front pointed lotus-shield
 *    ornament, and curved outward-hooking leaf uprights hung with dangling leaf spangles.
 */
export function gayaNobleCrown(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-gaya-hat';
	const r = 0.095;
	const h = 0.034;

	g.add(bandMesh(r - 0.002, r, h, mats.giltBronze));

	// Dotted border beading along top & bottom edges of the gilt-bronze band
	const rimDots: THREE.Vector3[] = [];
	const discs: OrientedPt[] = [];
	for (let i = 0; i < 72; i++) {
		const a = (i / 72) * Math.PI * 2;
		rimDots.push(new THREE.Vector3(Math.sin(a) * (r + 0.0006), h * 0.42, Math.cos(a) * (r + 0.0006)));
		rimDots.push(new THREE.Vector3(Math.sin(a) * (r + 0.0006), -h * 0.42, Math.cos(a) * (r + 0.0006)));
		if (i % 5 === 0) {
			discs.push({
				at: new THREE.Vector3(Math.sin(a) * (r + 0.0032), -h * 0.44, Math.cos(a) * (r + 0.0032)),
				yaw: a,
				s: 1.05
			});
		}
	}

	// Front central lotus-shield crest (`research/gaya-gilt-bronze-crown.jpg`)
	const frontCrest = new THREE.Mesh(sheet(budShape(0.024, 0.068), 0.0009), mats.giltBronze);
	frontCrest.position.set(0, h / 2 - 0.003, r);
	frontCrest.castShadow = true;
	g.add(frontCrest);
	// Twin teardrop leaves hanging on either side of the front crest
	const dropGeo = sheet(leafShape(0.0065, 0.024), 0.0005);
	for (const s of [1, -1]) {
		const drop = new THREE.Mesh(dropGeo, mats.gold);
		drop.position.set(s * 0.017, h / 2 + 0.024, r + 0.005);
		drop.rotation.z = s * 0.12;
		g.add(drop);
	}

	// 4 curved outward-hooking sickle/bird-plume uprights at the sides & rear-sides (`gaya-gilt-bronze-crown.jpg`)
	const hookPts = (s: number) =>
		cubicPts([0, 0], [0, 0.075], [s * 0.005, 0.138], [s * 0.048, 0.115], 16);

	for (const [angle, curlSign, tall] of [
		[1.15, 1, 1.05],
		[-1.15, -1, 1.05],
		[2.05, -1, 0.96],
		[-2.05, 1, 0.96]
	] as const) {
		const pts = hookPts(curlSign);
		const hook = new THREE.Mesh(
			sheet(
				ribbon(pts, (t) => 0.011 - t * 0.0065),
				0.0009,
				10
			),
			mats.giltBronze
		);
		hook.scale.setScalar(tall);
		hook.castShadow = true;
		applyPose(hook, { angle, face: angle, flare: 0.06, y: h / 2 - 0.003, r: r - 0.0004 });
		g.add(hook);
		const M = hook.matrix;
		// Hang leaf drops from the hooked tip & stem
		const tip = pts[pts.length - 1];
		const drop = new THREE.Mesh(dropGeo, mats.gold);
		drop.position.copy(new THREE.Vector3(tip[0], tip[1] - 0.012, 0.003).applyMatrix4(M));
		drop.rotation.y = angle;
		g.add(drop);
		for (let k = 2; k < pts.length; k += 3) {
			discs.push({ at: new THREE.Vector3(pts[k][0], pts[k][1], 0.0035).applyMatrix4(M), yaw: angle, s: 0.95 });
		}
	}

	beads(g, rimDots, mats.giltBronze, 0.00075);
	hang(g, discs, mats.gold, 0.0044, 77);
	return g;
}

/**
 * 5. Tang Court Futou (`당 복두`, `ch_taizong.png`, `research/silla-hwangseong-dong-bokdu.jpg`)
 *    Stiffened black gauze court cap with sculpted twin-lobed top crown, crisp folded brow band,
 *    and two trailing weighted gauze ribbon tails sweeping smoothly back.
 */
export function tangFutou(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-tang-hat';

	// Fitted black gauze skull dome
	const basePts = [
		new THREE.Vector2(0.092, 0),
		new THREE.Vector2(0.095, 0.028),
		new THREE.Vector2(0.088, 0.072),
		new THREE.Vector2(0.068, 0.105),
		new THREE.Vector2(0, 0.118)
	];
	const base = new THREE.Mesh(new THREE.LatheGeometry(basePts, 56), mats.silk);
	base.scale.set(0.95, 1, 1.08);
	base.castShadow = true;
	g.add(base);

	// Folded horizontal brow wrap band (복두 앞단)
	const band = new THREE.Mesh(new THREE.CylinderGeometry(0.097, 0.098, 0.032, 56), mats.velvet);
	band.position.y = 0.016;
	band.scale.set(0.96, 1, 1.09);
	g.add(band);

	// Characteristic Tang double-lobed stiffened upper bun-box (`산형` twin-peak crown)
	for (const s of [1, -1]) {
		const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.044, 24, 18), mats.silk);
		lobe.scale.set(0.82, 1.15, 0.92);
		lobe.position.set(s * 0.025, 0.125, -0.012);
		lobe.rotation.z = -s * 0.12;
		lobe.castShadow = true;
		g.add(lobe);
	}
	// Subtle gold hair-pin clasp peeking at the center seam
	const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.065, 10), mats.gold);
	pin.rotation.z = Math.PI / 2;
	pin.position.set(0, 0.098, 0.036);
	g.add(pin);

	// Twin draped Tang gauze tails (`각`) curving gracefully down and back
	for (const s of [1, -1]) {
		const tailPts = cubicPts(
			[0, 0],
			[s * 0.032, -0.015],
			[s * 0.065, -0.052],
			[s * 0.082, -0.108],
			16
		);
		const geo = sheet(
			ribbon(tailPts, (t) => 0.013 + t * 0.006),
			0.0022,
			10
		);
		const tail = new THREE.Mesh(geo, mats.silk);
		tail.position.set(s * 0.018, 0.038, -0.102);
		tail.rotation.y = s * 0.25;
		tail.rotation.x = 0.32;
		tail.castShadow = true;
		g.add(tail);
	}

	return g;
}

/**
 * 6. Yamato Twelve-Rank Court Cap (`아스카 관위 십이계 관`, `research/abroad-shotoku-princes.jpg`)
 *    Asuka-period pleated plum-purple silk cap with gathered rounded crown, stitched brocade brow band,
 *    gilt-gold floral brow brooch (`우즈 / 髻華`), and sweeping rear silk tie-ribbons.
 */
export function yamatoCap(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-yamato-hat';

	// Gathered rounded Asuka court silk dome (`漆紗冠 / 絁冠`) with soft radial pleats
	const domePts = [
		new THREE.Vector2(0.092, 0),
		new THREE.Vector2(0.098, 0.036),
		new THREE.Vector2(0.094, 0.082),
		new THREE.Vector2(0.072, 0.122),
		new THREE.Vector2(0.042, 0.142),
		new THREE.Vector2(0, 0.148)
	];
	const domeGeo = new THREE.LatheGeometry(domePts, 64);
	// Softly flute the silk crown into radial pleats
	const pos = domeGeo.attributes.position;
	for (let i = 0; i < pos.count; i++) {
		const x = pos.getX(i);
		const y = pos.getY(i);
		const z = pos.getZ(i);
		const a = Math.atan2(x, z);
		const pleat = 1 + 0.035 * Math.sin(a * 16) * Math.sin(Math.min(1, y / 0.148) * Math.PI);
		pos.setXYZ(i, x * pleat * 0.94, y, z * pleat * 1.06);
	}
	domeGeo.computeVertexNormals();
	const dome = new THREE.Mesh(domeGeo, mats.yamatoPlum);
	dome.castShadow = true;
	g.add(dome);

	// Stitched brocade brow band with thin gold trim piping
	const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.097, 0.099, 0.032, 56), mats.silk);
	cuff.position.y = 0.016;
	cuff.scale.set(0.95, 1, 1.07);
	g.add(cuff);
	const trim = new THREE.Mesh(new THREE.TorusGeometry(0.097, 0.0022, 8, 56), mats.gold);
	trim.rotation.x = Math.PI / 2;
	trim.position.y = 0.032;
	trim.scale.set(0.95, 1.07, 1);
	g.add(trim);

	// Gilt-gold floral hairpin brooch (`우즈 / 髻華`) pinned to the front brow (`abroad-shotoku-princes.jpg`)
	const uzu = new THREE.Group();
	uzu.position.set(0, 0.068, 0.104);
	uzu.rotation.x = -0.18;
	const flower = new THREE.Mesh(sheet(budShape(0.016, 0.038), 0.0011), mats.gold);
	uzu.add(flower);
	for (const s of [1, -1]) {
		const leaf = new THREE.Mesh(sheet(leafShape(0.009, 0.034), 0.0008), mats.gold);
		leaf.position.set(s * 0.016, 0.016, -0.001);
		leaf.rotation.z = -s * 0.72;
		uzu.add(leaf);
	}
	const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 12, 10), mats.jadeGreen);
	jewel.position.set(0, 0.015, 0.003);
	uzu.add(jewel);
	g.add(uzu);

	// Sweeping looped silk ribbon at the rear (`abroad-shotoku-princes.jpg`)
	const loopCurve = new THREE.CatmullRomCurve3([
		new THREE.Vector3(0, 0.048, -0.098),
		new THREE.Vector3(0.025, 0.065, -0.148),
		new THREE.Vector3(0, 0.012, -0.165),
		new THREE.Vector3(-0.025, 0.065, -0.148),
		new THREE.Vector3(0, 0.048, -0.098)
	]);
	const loop = new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 28, 0.0065, 8, false), mats.yamatoPlum);
	loop.castShadow = true;
	g.add(loop);

	return g;
}

/* ================================================================== LEGENDARY RELICS & ARMS (8 PIECES) */

/**
 * 7. Gaya Cone Helmet of Muryuk (`가야 종장판 투구 · 하늘쇠갓`, `obj_muryuk_helmet.png` + `gaya-iron-helmet.jpg`)
 *    Tall bell/cone-shaped riveted vertical-strip iron helmet (`종장판 투구`), rows of domed bronze rivets,
 *    gilded M-shaped brow cutout, articulated cheek-and-chin guards, flared lamellar neck skirt,
 *    apex finial socket, and long cascading purple horsehair plume (`#8B5CF6`).
 */
export function gayaConeHelmet(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-muryuk-helm';

	// Bell/cone silhouette profile of the riveted bowl (true Gaya 종장판 투구 proportion ~29 cm tall bowl)
	const bowlRadiusAt = (y: number): number => {
		if (y < 0.08) return 0.104 - y * 0.11;
		if (y < 0.175) return 0.095 - (y - 0.08) * 0.34;
		if (y < 0.235) return 0.063 - (y - 0.175) * 0.18;
		const t = Math.min(1, (y - 0.235) / 0.048);
		return Math.max(0.006, 0.052 * Math.cos(t * Math.PI * 0.5));
	};

	// Inner solid dark-iron liner shell
	const linerPts: THREE.Vector2[] = [];
	for (let i = 0; i <= 18; i++) {
		const y = (i / 18) * 0.283;
		linerPts.push(new THREE.Vector2(bowlRadiusAt(y) * 0.97, y));
	}
	const liner = new THREE.Mesh(new THREE.LatheGeometry(linerPts, 48), mats.darkIron);
	liner.scale.set(0.94, 1, 1.06);
	liner.castShadow = true;
	g.add(liner);

	// A curved steel plate between two angles, following a radius profile from bottom to top. It carries
	// UVs in metres so the forge texture lies on it, and it is bent across its width like beaten sheet.
	const curvedPlate = (
		from: number,
		to: number,
		y0: number,
		y1: number,
		radius: (y: number) => number,
		sx: number,
		sz: number,
		steps: number
	): THREE.BufferGeometry => {
		const across = 4;
		const pos: number[] = [];
		const uv: number[] = [];
		const idx: number[] = [];
		for (let i = 0; i <= steps; i++) {
			const y = y0 + (i / steps) * (y1 - y0);
			const r = radius(y);
			for (let j = 0; j <= across; j++) {
				const a = from + (j / across) * (to - from);
				pos.push(Math.sin(a) * r * sx, y, Math.cos(a) * r * sz);
				uv.push(a * 0.1 * 9, y * 9);
			}
		}
		const row = across + 1;
		const flip = y1 < y0;
		for (let i = 0; i < steps; i++) {
			for (let j = 0; j < across; j++) {
				const b = i * row + j;
				if (flip) idx.push(b, b + row, b + 1, b + 1, b + row, b + row + 1);
				else idx.push(b, b + 1, b + row, b + 1, b + row + 1, b + row);
			}
		}
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
		geo.setIndex(idx);
		geo.computeVertexNormals();
		return geo;
	};

	// 24 narrow vertical plates (`종장판`), each lapping over its neighbour, riveted in two rows
	const rivets: THREE.Vector3[] = [];
	const strips = 24;
	for (let k = 0; k < strips; k++) {
		const a0 = ((k - 0.08) / strips) * Math.PI * 2;
		const a1 = ((k + 1.08) / strips) * Math.PI * 2;
		const lap = k % 2 ? 0.003 : 0.0008;
		const plate = new THREE.Mesh(curvedPlate(a0, a1, 0, 0.245, (y) => bowlRadiusAt(y) + lap, 0.94, 1.06, 14), mats.bluedSteel);
		plate.castShadow = true;
		plate.receiveShadow = true;
		g.add(plate);

		// Domed bronze rivets along the brow and the mid-crown seam (`obj_muryuk_helmet.png`)
		const aMid = (a0 + a1) * 0.5;
		for (const ry of [0.025, 0.118]) {
			const rr = bowlRadiusAt(ry) + 0.0046;
			rivets.push(new THREE.Vector3(Math.sin(aMid) * rr * 0.94, ry, Math.cos(aMid) * rr * 1.06));
		}
	}

	// Domed cap plate closing the top of the cone, under the plume socket
	const capPts: THREE.Vector2[] = [];
	for (let i = 0; i <= 12; i++) {
		const y = 0.24 + (i / 12) * 0.043;
		capPts.push(new THREE.Vector2(bowlRadiusAt(y) + 0.0034, y));
	}
	const capPlate = new THREE.Mesh(new THREE.LatheGeometry(capPts, 40), mats.bluedSteel);
	capPlate.scale.set(0.94, 1, 1.06);
	capPlate.castShadow = true;
	g.add(capPlate);

	// Twin horizontal bronze-gold binding rings around the upper cone collar
	for (const ry of [0.228, 0.244]) {
		const ring = new THREE.Mesh(new THREE.TorusGeometry(bowlRadiusAt(ry) + 0.002, 0.0032, 8, 48), mats.bronze);
		ring.rotation.x = Math.PI / 2;
		ring.scale.set(0.95, 1.06, 1);
		ring.position.y = ry;
		g.add(ring);
	}

	// Gilded M-shaped brow arch framing the face (`obj_muryuk_helmet.png`)
	const browCurve = new THREE.CatmullRomCurve3([
		new THREE.Vector3(-0.084, -0.01, 0.072),
		new THREE.Vector3(-0.058, 0.012, 0.098),
		new THREE.Vector3(-0.022, 0.014, 0.108),
		new THREE.Vector3(0, 0.002, 0.111),
		new THREE.Vector3(0.022, 0.014, 0.108),
		new THREE.Vector3(0.058, 0.012, 0.098),
		new THREE.Vector3(0.084, -0.01, 0.072)
	]);
	g.add(new THREE.Mesh(new THREE.TubeGeometry(browCurve, 28, 0.0044, 8, false), mats.bronze));

	// Articulated steel & bronze-edged cheek guards (`볼가리개`) hanging naturally down along left & right jawlines
	for (const s of [1, -1] as const) {
		const cheek = new THREE.Shape();
		cheek.moveTo(0, 0);
		cheek.lineTo(0.056, -0.004);
		cheek.quadraticCurveTo(0.064, -0.068, 0.038, -0.118);
		cheek.quadraticCurveTo(0.012, -0.128, -0.014, -0.104);
		cheek.quadraticCurveTo(-0.018, -0.052, 0, 0);
		const plate = new THREE.Mesh(sheet(cheek, 0.0042, 10), mats.darkIron);
		plate.position.set(s * 0.096, 0.006, 0.022);
		plate.rotation.order = 'YXZ';
		plate.rotation.y = s * (Math.PI * 0.5 - 0.34);
		plate.rotation.x = 0.1; // gently cups inward along the jawline
		plate.castShadow = true;
		g.add(plate);

		// Bronze border trim piping along the outer cheek plate edge
		const trimPts = cubicPts([0.056, -0.004], [0.064, -0.068], [0.038, -0.118], [-0.014, -0.104], 12);
		const trim = new THREE.Mesh(sheet(ribbon(trimPts, 0.0032), 0.0056, 8), mats.bronze);
		trim.position.copy(plate.position);
		trim.rotation.copy(plate.rotation);
		g.add(trim);
	}

	// Flared neck guard (`목가리개`): narrow plates lapped like the bowl, sweeping out and down over the nape.
	// It is open across the face, between the cheek plates.
	const neckRadiusAt = (y: number): number => 0.108 + 0.03 * Math.pow(Math.min(1, Math.max(0, (0.004 - y) / 0.106)), 1.5);
	const neckPlates = 26;
	const neckFrom = 0.62;
	const neckSpan = Math.PI * 2 - neckFrom * 2;
	for (let i = 0; i < neckPlates; i++) {
		const a0 = neckFrom + ((i - 0.1) / neckPlates) * neckSpan;
		const a1 = neckFrom + ((i + 1.1) / neckPlates) * neckSpan;
		const lap = i % 2 ? 0.003 : 0.0008;
		const strip = new THREE.Mesh(curvedPlate(a0, a1, 0.004, -0.102, (y) => neckRadiusAt(y) + lap, 0.96, 1.05, 8), mats.bluedSteel);
		strip.castShadow = true;
		strip.receiveShadow = true;
		g.add(strip);
		// Bronze rivet at the lower edge of each neck plate
		const am = (a0 + a1) * 0.5;
		const rr = neckRadiusAt(-0.09) + 0.0046;
		rivets.push(new THREE.Vector3(Math.sin(am) * rr * 0.96, -0.09, Math.cos(am) * rr * 1.05));
	}
	// Bronze band where the neck guard hangs from the bowl
	const neckBand = new THREE.Mesh(new THREE.TorusGeometry(0.1095, 0.0036, 8, 56, neckSpan), mats.bronze);
	neckBand.rotation.x = Math.PI / 2;
	neckBand.rotation.z = Math.PI / 2 - neckFrom - neckSpan;
	neckBand.position.y = 0.004;
	neckBand.scale.set(0.96, 1.05, 1);
	g.add(neckBand);
	// Bronze lower rim hoop edging the flared neck skirt (open at the front face)
	const skirtRim = new THREE.Mesh(new THREE.TorusGeometry(0.1395, 0.0038, 8, 64, neckSpan), mats.bronze);
	skirtRim.rotation.x = Math.PI / 2;
	skirtRim.rotation.z = Math.PI / 2 - neckFrom - neckSpan;
	skirtRim.position.y = -0.102;
	skirtRim.scale.set(0.96, 1.05, 1);
	g.add(skirtRim);

	beads(g, rivets, mats.bronze, 0.0024);

	// Tall steel apex finial socket (`복발`) + cascading lush PURPLE PLUME (`#8B5CF6`, `obj_muryuk_helmet.png`)
	const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.013, 0.088, 16), mats.darkIron);
	socket.position.y = 0.312;
	socket.castShadow = true;
	g.add(socket);
	const socketCap = new THREE.Mesh(new THREE.SphereGeometry(0.013, 14, 12), mats.bronze);
	socketCap.position.y = 0.356;
	g.add(socketCap);

	// Purple silk ribbons knotted under the finial ball, arching out and falling down the left flank;
	// each is a flat woven strip that lifts and settles in the wind
	const ribbons: [number, number, number, number, number][] = [
		[0, 0, 0.026, 0.46, 0.3],
		[-0.012, -0.02, 0.021, 0.5, -0.5],
		[0.01, -0.026, 0.018, 0.43, 0.7],
		[-0.022, 0.016, 0.022, 0.48, -0.25],
		[-0.006, -0.038, 0.016, 0.53, 0.55]
	];
	for (const [ox, oz, w, drop, twist] of ribbons) {
		const strip = new THREE.Mesh(
			stripGeo({
				spine: [
					new THREE.Vector3(ox * 0.3, 0.35, oz * 0.3),
					new THREE.Vector3(-0.05 + ox, 0.368, -0.02 + oz),
					new THREE.Vector3(-0.118 + ox, 0.25, -0.036 + oz),
					new THREE.Vector3(-0.146 + ox, 0.07, -0.042 + oz),
					new THREE.Vector3(-0.158 + ox + twist * 0.012, 0.362 - drop, -0.05 + oz)
				],
				width: (t) => w * (0.55 + 0.45 * Math.sin(Math.min(1, t * 6) * Math.PI * 0.5)),
				face: new THREE.Vector3(-1, 0.25, 0.4),
				camber: 0.1,
				twist,
				sway: 0.034,
				swayPow: 1.5,
				segU: 4,
				segV: 34,
				uv: 'metres'
			}),
			mats.gayaPlume
		);
		strip.castShadow = true;
		g.add(strip);
	}
	const knot = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0048, 8, 18), mats.gayaPlume);
	knot.rotation.x = Math.PI / 2;
	knot.position.y = 0.346;
	g.add(knot);

	return g;
}

/**
 * 8. Seven-Branched Sword of Geunchogo (`칠지도`, Baekje 369 CE, Isonokami Shrine — `obj_chiljido.png`)
 *    Modelled on the sword as it survives: 74.9 cm of forged iron, rusted dark, with no hilt and no
 *    fitting to hold one (it was made to be shown, not swung). A plain tang of about 9 cm carries a
 *    65.5 cm double-edged blade. Six horn-shaped branch blades leave it alternately, left then right,
 *    each jutting out and bending up to a point beside the blade. Both faces carry a single column of
 *    gold-wire characters inside a ruled gold border: 34 on the front, 27 on the back.
 */
export function sevenBranchedSword(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-chiljido';
	// Built along +Y: tang y = 0..0.094, blade to the point at y = 0.749.
	const TANG = 0.094;
	const TOP = 0.749;
	const EDGE = 0.0026;

	const iron = mats.rustIron.clone();
	iron.map = chiljidoIronTexture();
	iron.color.set('#b9a79a');
	iron.userData.owned = true;

	/** A 4 mm iron plate ground to an edge all round, in the sword's shared rust map. */
	const plate = (shape: THREE.Shape, edge: number): THREE.Mesh => {
		const geo = edgedPlate(shape, 0.004, edge);
		const pos = geo.attributes.position;
		const uv = new Float32Array(pos.count * 2);
		for (let i = 0; i < pos.count; i++) {
			uv[i * 2] = pos.getX(i) / 0.2 + 0.5;
			uv[i * 2 + 1] = pos.getY(i) / 0.75;
		}
		geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
		geo.computeVertexNormals();
		const mesh = new THREE.Mesh(geo, iron);
		mesh.castShadow = true;
		return mesh;
	};

	// Tang and blade in one outline: the tang is narrower, the shoulders slope, the point is a short leaf
	const hw = 0.0135 - EDGE;
	const body = new THREE.Shape();
	body.moveTo(-0.0052, EDGE);
	body.lineTo(0.0052, EDGE);
	body.lineTo(0.0074, TANG - 0.006);
	body.lineTo(hw, TANG + 0.008);
	body.lineTo(hw * 0.93, TOP - 0.062);
	body.quadraticCurveTo(hw * 0.86, TOP - 0.024, 0, TOP - EDGE);
	body.quadraticCurveTo(-hw * 0.86, TOP - 0.024, -hw * 0.93, TOP - 0.062);
	body.lineTo(-hw, TANG + 0.008);
	body.lineTo(-0.0074, TANG - 0.006);
	body.closePath();
	g.add(plate(body, EDGE));

	// Six branch blades, alternating from the left, 8.2 cm apart; the last tip stops short of the main point
	for (let i = 0; i < 6; i++) {
		const s = i % 2 === 0 ? -1 : 1;
		const y = TANG + 0.115 + i * 0.082;
		const reach = 0.053 - i * 0.0012;
		const rise = 0.108 - i * 0.002;
		const spine = cubicPts([s * 0.006, y - 0.004], [s * reach * 0.72, y + 0.006], [s * reach * 1.02, y + rise * 0.42], [s * reach * 0.94, y + rise], 18);
		const horn = ribbon(spine, (t) => Math.max(0.00025, 0.0062 * (1 - Math.pow(t, 2.1)) - 0.0011));
		g.add(plate(horn, 0.0011));
	}

	// The inscriptions: gold wire hammered into cut grooves, one column per face
	const inlayGeo = new THREE.PlaneGeometry((0.5 * 112) / 2048, 0.5);
	[CHILJIDO_FRONT, CHILJIDO_BACK].forEach((text, i) => {
		const wire = new THREE.MeshPhysicalMaterial({
			map: chiljidoInlayTexture(text, 61 + i),
			alphaTest: 0.5,
			metalness: 1,
			roughness: 0.36,
			polygonOffset: true,
			polygonOffsetFactor: -2,
			polygonOffsetUnits: -2
		});
		wire.userData.owned = true;
		const inlay = new THREE.Mesh(inlayGeo, wire);
		inlay.position.set(0, TANG + 0.035 + 0.25, (i ? -1 : 1) * 0.00212);
		if (i) inlay.rotation.y = Math.PI;
		g.add(inlay);
	});

	return g;
}

/**
 * 9. Dragon Sword of Haemosu (`용광검`, `obj_dragon_sword.png`)
 *    Straight double-edged blade of cool blued steel with bright edges, sculpted gold dragon-mouth /
 *    cloud-scroll guard, deep teal-black grip coiled in 3D gold dragon relief, snarling dragon-head pommel.
 */
export function dragonSword(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-dragon-sword';

	// Sculpted 3D snarling gold dragon-head pommel (`obj_dragon_sword.png`)
	const pomGrp = new THREE.Group();
	pomGrp.position.y = 0.022;
	const skull = new THREE.Mesh(new THREE.SphereGeometry(0.0175, 16, 14), mats.gold);
	skull.scale.set(1.15, 1.35, 0.92);
	pomGrp.add(skull);
	// Snout & lower jaw
	const snout = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.024, 10), mats.gold);
	snout.rotation.x = Math.PI;
	snout.position.set(0, -0.018, 0.005);
	pomGrp.add(snout);
	// Swept dragon horns & mane crest
	for (const s of [1, -1]) {
		const horn = new THREE.Mesh(new THREE.ConeGeometry(0.0038, 0.022, 8), mats.gold);
		horn.position.set(s * 0.013, 0.016, -0.006);
		horn.rotation.z = -s * 0.55;
		pomGrp.add(horn);
	}
	g.add(pomGrp);

	// Deep teal-black grip wrapped in coiled 3D gold dragon relief
	const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.014, 0.165, 18), mats.lacquer);
	grip.scale.set(1.18, 1, 0.78);
	grip.position.y = 0.12;
	grip.castShadow = true;
	g.add(grip);

	// 3D spiral gold dragon coils hugging the hilt
	const coilPts: THREE.Vector3[] = [];
	for (let i = 0; i <= 42; i++) {
		const t = i / 42;
		const ang = t * Math.PI * 5.2;
		coilPts.push(new THREE.Vector3(Math.cos(ang) * 0.0175, 0.048 + t * 0.145, Math.sin(ang) * 0.0125));
	}
	const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 64, 0.003, 7, false), mats.gold);
	g.add(coil);

	// Sculpted gold dragon-mouth / cloud-scroll guard (`obj_dragon_sword.png`)
	const guard = new THREE.Group();
	guard.position.y = 0.212;
	const collar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.022), mats.gold);
	guard.add(collar);
	// Twin flared cloud-scroll wing brackets arching around the blade shoulders
	for (const s of [1, -1]) {
		const wingPts = cubicPts(
			[s * 0.012, -0.008],
			[s * 0.046, -0.018],
			[s * 0.052, 0.016],
			[s * 0.016, 0.018],
			12
		);
		const wing = new THREE.Mesh(sheet(ribbon(wingPts, 0.0036), 0.0045, 10), mats.gold);
		guard.add(wing);
	}
	g.add(guard);

	// Long straight double-edged blade (66 cm): blued steel core + bright polished steel cutting edges
	const bladeLen = 0.66;
	const bladeY0 = 0.222;
	const core = new THREE.Mesh(new THREE.BoxGeometry(0.018, bladeLen - 0.06, 0.0068), mats.bluedSteel);
	core.position.y = bladeY0 + (bladeLen - 0.06) * 0.5;
	core.castShadow = true;
	g.add(core);

	// Gleaming silver-steel beveled cutting edges flanking the blued core + diamond point
	const edgeShape = new THREE.Shape();
	edgeShape.moveTo(-0.0195, 0);
	edgeShape.lineTo(0.0195, 0);
	edgeShape.lineTo(0.0155, bladeLen - 0.065);
	edgeShape.lineTo(0, bladeLen);
	edgeShape.lineTo(-0.0155, bladeLen - 0.065);
	edgeShape.closePath();
	const edgeMesh = new THREE.Mesh(sheet(edgeShape, 0.0034, 4), mats.steel);
	edgeMesh.position.y = bladeY0;
	edgeMesh.castShadow = true;
	g.add(edgeMesh);

	// Bright central steel spine ridge
	const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0005, 0.0022, bladeLen - 0.01, 4), mats.steel);
	ridge.position.y = bladeY0 + bladeLen * 0.5;
	g.add(ridge);

	return g;
}

/**
 * 10. Samhan Ring-Pommel Sword (`환두대도`, `sw_bidam.png` + `research/silla-ring-pommel-phoenix.jpg`)
 *     Strict chronicle canon 1 : 3 handle-to-blade ratio (0.21 m hilt : 0.63 m blade):
 *     hollow gold ring pommel with sculpted openwork phoenix/dragon inside -> gold ferrule ->
 *     black diamond-wrapped grip over gold foil -> thin gold collar (NO tsuba!) ->
 *     ruler-straight single-edged narrow steel blade with clipped tip.
 */
export function ringPommelSword(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-hwandudaedo';

	// 1. Hollow gold ring pommel (`환두`, butt at y = 0..0.056)
	const ringR = 0.026;
	const ringY = 0.028;
	const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.0052, 12, 32), mats.gold);
	ring.scale.set(1.06, 1, 0.72);
	ring.position.y = ringY;
	ring.castShadow = true;
	g.add(ring);

	// Openwork sculpted phoenix / dragon S-scroll inside the hollow ring (`sw_bidam.png`)
	const innerCurve = cubicPts([-0.011, -0.014], [0.015, -0.009], [-0.015, 0.009], [0.011, 0.014], 14);
	const motif = new THREE.Mesh(sheet(ribbon(innerCurve, 0.0032), 0.0034, 8), mats.gold);
	motif.position.y = ringY;
	g.add(motif);
	const crest = new THREE.Mesh(sheet(budShape(0.006, 0.014), 0.003), mats.gold);
	crest.position.set(0.004, ringY + 0.003, 0);
	crest.rotation.z = -0.6;
	g.add(crest);

	// 2. Fluted gold pommel collar
	const pomCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0165, 0.018, 20), mats.gold);
	pomCollar.scale.set(1.18, 1, 0.68);
	pomCollar.position.y = 0.064;
	g.add(pomCollar);

	// 3. Black silk diamond-wrapped grip over gold foil (13.2 cm)
	const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0138, 0.0145, 0.132, 20), mats.diamondGripMat);
	grip.scale.set(1.22, 1, 0.66);
	grip.position.y = 0.138;
	grip.castShadow = true;
	g.add(grip);

	// 4. Thin gold blade collar (NO round tsuba!)
	const bladeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0155, 0.016, 20), mats.gold);
	bladeCollar.scale.set(1.28, 1, 0.68);
	bladeCollar.position.y = 0.21;
	g.add(bladeCollar);

	// 5. Ruler-straight single-edged narrow steel blade (63 cm — exact 1 : 3 ratio!) with clipped dao point
	const bLen = 0.63;
	const bShape = new THREE.Shape();
	bShape.moveTo(-0.014, 0); // straight spine on -X
	bShape.lineTo(0.014, 0); // straight cutting edge on +X
	bShape.lineTo(0.013, bLen - 0.065);
	bShape.quadraticCurveTo(0.009, bLen - 0.018, -0.012, bLen); // clipped single-edged dao tip
	bShape.lineTo(-0.014, bLen - 0.008);
	bShape.closePath();
	const bladeGeo = sheet(bShape, 0.0046, 8);
	const blade = new THREE.Mesh(bladeGeo, mats.steel);
	blade.position.y = 0.218;
	blade.castShadow = true;
	g.add(blade);

	// Dark fuller groove along the straight spine
	const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.0042, bLen - 0.08, 0.0056), mats.darkIron);
	fuller.position.set(-0.0065, 0.218 + (bLen - 0.08) * 0.5, 0);
	g.add(fuller);

	return g;
}

/**
 * 11. Tiger Sword of Yushin (`사인검`, `obj_treasure_sword.png` + `research/silla-saingeom.png`)
 *     Straight dark-blued ceremonial steel blade inlaid with 7 gleaming gold constellation discs,
 *     sculpted gold guard, gilded tiger-relief hilt, hollow openwork beast-ring pommel, Silla-blue silk cord.
 */
export function tigerSword(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-saingeom';

	// Openwork gold tiger-ring pommel (`obj_treasure_sword.png`)
	const ring = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0055, 12, 32), mats.gold);
	ring.scale.set(1.05, 1, 0.72);
	ring.position.y = 0.028;
	g.add(ring);
	const beast = new THREE.Mesh(
		sheet(ribbon(cubicPts([-0.012, -0.012], [-0.008, 0.014], [0.012, 0.012], [0.006, -0.012], 14), 0.0038), 0.004),
		mats.gold
	);
	beast.position.y = 0.028;
	g.add(beast);

	// Dark hilt wrapped in ornate 3D sculpted gold tiger relief
	const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.0155, 0.16, 18), mats.lacquer);
	grip.scale.set(1.18, 1, 0.76);
	grip.position.y = 0.135;
	g.add(grip);
	for (let i = 0; i < 6; i++) {
		const band = new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0028, 8, 22), mats.gold);
		band.rotation.x = Math.PI / 2 + (i % 2 ? 0.22 : -0.22);
		band.scale.set(1.15, 0.78, 1);
		band.position.y = 0.072 + i * 0.024;
		g.add(band);
	}

	// Sculpted gold lotus/tiger disc guard
	const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.032, 0.014, 24), mats.gold);
	guard.scale.set(1.12, 1, 0.74);
	guard.position.y = 0.222;
	guard.castShadow = true;
	g.add(guard);

	// Draped Silla-blue silk cord tied at the guard collar (`obj_treasure_sword.png`)
	const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.022, 18), mats.sillaBlueSilk);
	wrap.scale.set(1.16, 1, 0.78);
	wrap.position.y = 0.24;
	g.add(wrap);
	for (const [dx, drop, swing] of [
		[0.018, 0.18, 0.06],
		[-0.014, 0.14, 0.08]
	] as const) {
		const ribbonCurve = new THREE.CatmullRomCurve3([
			new THREE.Vector3(dx, 0.236, 0.012),
			new THREE.Vector3(dx + swing, 0.236 - drop * 0.45, 0.028),
			new THREE.Vector3(dx + swing * 0.5, 0.236 - drop, 0.018)
		]);
		const tail = new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 18, 0.006, 6, false), mats.sillaBlueSilk);
		tail.scale.set(1.5, 1, 0.35);
		g.add(tail);
	}

	// Straight dark-blued blade (60 cm) with bright steel bevels
	const bLen = 0.6;
	const bY0 = 0.23;
	const bShape = new THREE.Shape();
	bShape.moveTo(-0.017, 0);
	bShape.lineTo(0.017, 0);
	bShape.lineTo(0.014, bLen - 0.055);
	bShape.lineTo(0, bLen);
	bShape.lineTo(-0.014, bLen - 0.055);
	bShape.closePath();
	const blade = new THREE.Mesh(sheet(bShape, 0.0044, 6), mats.bluedSteel);
	blade.position.y = bY0;
	blade.castShadow = true;
	g.add(blade);

	// SEVEN GLEAMING GOLD CONSTELLATION / SUN DISCS inlaid down BOTH faces of the blade (`obj_treasure_sword.png`)
	const discGeo = new THREE.CylinderGeometry(0.0092, 0.0092, 0.0054, 20);
	discGeo.rotateX(Math.PI / 2);
	for (let i = 0; i < 7; i++) {
		const disc = new THREE.Mesh(discGeo, mats.gold);
		disc.position.set(0, bY0 + 0.068 + i * 0.066, 0);
		g.add(disc);
	}

	return g;
}

/**
 * 12. Mulberry Bow of Jumong (`주몽의 각궁`, `obj_jumong_bow.png`)
 *     Authentic Korean composite reflex horn bow (`각궁`) in dark grained mulberry wood, crimson leather
 *     wrapped grip, taut red bowstring, flowing crimson silk ribbons at the upper nock, paired with its
 *     birch-bark & red-tooled cylindrical quiver holding fletched arrows.
 */
export function jumongBow(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-jumong-bow';

	// Strung and laid level, the way a bow is shown: the string runs along y = 0 and the stave arches
	// over it, 1.14 m ear to ear. The deck it is shown over lies at y = -JUMONG_BOW.seat.
	const limb = (s: 1 | -1) => [
		new THREE.Vector3(0, 0.156, 0), // grip (줌통)
		new THREE.Vector3(s * 0.1, 0.17, 0),
		new THREE.Vector3(s * 0.24, 0.158, 0), // working limb
		new THREE.Vector3(s * 0.38, 0.104, 0),
		new THREE.Vector3(s * 0.47, 0.04, 0),
		new THREE.Vector3(s * 0.5, 0.004, 0) // knee, where the string bridge sits (도고자)
	];
	const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) => {
		const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), mat);
		mesh.position.copy(a).lerp(b, 0.5);
		mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
		return mesh;
	};
	const face = new THREE.Vector3(0, 0, 1);
	for (const s of [1, -1] as const) {
		// a wide, thin limb of mulberry, horn and sinew, tapering from the grip to the knee
		const stave = new THREE.Mesh(taperedTube(limb(s), 0.0098, 0.0062, { face, segs: 40, radial: 12, flat: 1.6 }), mats.wood);
		stave.castShadow = true;
		g.add(stave);
		// the stiff ear (고자) of black horn kicks forward past the string
		const knee = new THREE.Vector3(s * 0.5, 0.004, 0);
		const nock = new THREE.Vector3(s * JUMONG_BOW.nockX, JUMONG_BOW.nockY, 0);
		const ear = new THREE.Mesh(taperedTube([knee, new THREE.Vector3(s * 0.54, 0.008, 0), nock], 0.0066, 0.0036, { face, segs: 10, radial: 10, flat: 1.25 }), mats.lacquer);
		ear.castShadow = true;
		g.add(ear);
		// red cord bindings where the horn is lashed on, and a leather string bridge at the knee
		for (const [bx, by] of [
			[0.3, 0.14],
			[0.44, 0.064]
		] as const) {
			const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.0105, 0.0026, 8, 18), mats.crimsonLeather);
			wrap.position.set(s * bx, by, 0);
			wrap.rotation.y = Math.PI / 2;
			wrap.rotation.x = -s * 0.5;
			wrap.scale.set(1.5, 1, 1);
			g.add(wrap);
		}
		const bridge = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), mats.crimsonLeather);
		bridge.position.set(s * 0.497, -0.002, 0);
		bridge.scale.set(1, 0.7, 1.4);
		g.add(bridge);
		// the string leaves the nock, bends over the bridge and runs level to the other side
		g.add(rod(nock, new THREE.Vector3(s * 0.497, -0.006, 0), 0.0016, mats.crimsonSilk));
	}
	g.add(rod(new THREE.Vector3(-0.497, -0.006, 0), new THREE.Vector3(0.497, -0.006, 0), 0.0016, mats.crimsonSilk));

	// Crimson leather grip, padded so the hand fills
	const grip = new THREE.Mesh(
		taperedTube([new THREE.Vector3(-0.06, 0.164, 0), new THREE.Vector3(0, 0.156, 0), new THREE.Vector3(0.06, 0.164, 0)], 0.0125, 0.0125, { face, segs: 14, radial: 14, flat: 1.25 }),
		mats.crimsonLeather
	);
	grip.castShadow = true;
	g.add(grip);

	// Two crimson silk ribbons tied at one nock hang free and stir in the wind (`obj_jumong_bow.png`)
	for (const [dz, drop, w, twist] of [
		[0.004, 0.118, 0.017, 0.5],
		[-0.004, 0.094, 0.014, -0.7]
	] as const) {
		const tail = new THREE.Mesh(
			stripGeo({
				spine: [
					new THREE.Vector3(JUMONG_BOW.nockX, JUMONG_BOW.nockY, dz),
					new THREE.Vector3(JUMONG_BOW.nockX + 0.012, JUMONG_BOW.nockY - drop * 0.35, dz * 2),
					new THREE.Vector3(JUMONG_BOW.nockX + 0.006, JUMONG_BOW.nockY - drop * 0.7, dz * 3),
					new THREE.Vector3(JUMONG_BOW.nockX + 0.014, JUMONG_BOW.nockY - drop, dz * 2)
				],
				width: w,
				face,
				camber: 0.12,
				twist,
				sway: 0.02,
				swayPow: 1.4,
				segU: 4,
				segV: 20,
				uv: 'metres'
			}),
			mats.crimsonSilk
		);
		tail.castShadow = true;
		g.add(tail);
	}

	// Companion birch-bark & crimson-tooled quiver (`전통`) lying on the deck in front, mouth to the right
	const quiver = new THREE.Group();
	quiver.position.set(-0.12, -JUMONG_BOW.seat + 0.056, 0.14);
	quiver.rotation.z = -Math.PI / 2;
	for (const cy of [-0.17, 0.17]) {
		const chock = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.07), mats.wood);
		chock.position.set(0.049, cy, 0);
		quiver.add(chock);
	}
	const qBody = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.54, 24), mats.quiverMat);
	qBody.castShadow = true;
	quiver.add(qBody);
	// Crimson leather end caps & tied sash bands
	for (const [qy, qh] of [
		[0.258, 0.026],
		[-0.258, 0.028],
		[-0.14, 0.036]
	] as const) {
		const band = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.045, qh, 24), mats.crimsonLeather);
		band.position.y = qy;
		quiver.add(band);
	}
	// 5 fletched bamboo arrows peeking out the top of the quiver
	for (let i = 0; i < 5; i++) {
		const a = (i / 5) * Math.PI * 2;
		const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.18, 8), mats.wood);
		shaft.position.set(Math.cos(a) * 0.018, 0.34, Math.sin(a) * 0.018);
		quiver.add(shaft);
		// three trimmed pheasant-feather fletches round each shaft
		for (let k = 0; k < 3; k++) {
			const b = a + (k / 3) * Math.PI * 2;
			const out = new THREE.Vector3(Math.cos(b), 0, Math.sin(b));
			const root = new THREE.Vector3(Math.cos(a) * 0.018, 0.365, Math.sin(a) * 0.018).addScaledVector(out, 0.0045);
			const fletch = new THREE.Mesh(
				stripGeo({
					spine: [root, root.clone().add(new THREE.Vector3(0, 0.03, 0)), root.clone().add(new THREE.Vector3(0, 0.06, 0))],
					width: 0.011,
					face: new THREE.Vector3(-out.z, 0, out.x),
					sway: 0.002,
					segU: 2,
					segV: 6
				}),
				mats.pheasantMat
			);
			quiver.add(fletch);
		}
	}
	g.add(quiver);

	return g;
}

/** How the bow sits: deck depth under the string line, and where the stave rests and the nocks end. */
export const JUMONG_BOW = { seat: 0.13, restX: 0.3, restY: 0.14, nockX: 0.572, nockY: 0.034 };

/**
 * 13. Octagonal Bronze Bell of Hwanung (`팔주령`, Gojoseon National Treasure 146 — `obj_octogonal_bell.png`)
 *     Cast-bronze shamanic eight-pointed star rattle with mottled verdigris patina, incised concentric
 *     sunburst disc, and 8 hollow slotted spherical jingle bells at the tips.
 */
export function octagonalBell(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-paljuryeong';

	// Build smooth 8-pointed star body with concave scalloped edges between the 8 bell arms
	const star = new THREE.Shape();
	const arms = 8;
	const rOuter = 0.076;
	const rIn = 0.049;
	for (let i = 0; i < arms; i++) {
		const aMid = (i / arms) * Math.PI * 2;
		const aNext = ((i + 0.5) / arms) * Math.PI * 2;
		const a1 = ((i + 1) / arms) * Math.PI * 2;
		const p0: Pt = [Math.cos(aMid) * rOuter, Math.sin(aMid) * rOuter];
		const c: Pt = [Math.cos(aNext) * rIn, Math.sin(aNext) * rIn];
		const p1: Pt = [Math.cos(a1) * rOuter, Math.sin(a1) * rOuter];
		if (i === 0) star.moveTo(p0[0], p0[1]);
		star.quadraticCurveTo(c[0], c[1], p1[0], p1[1]);
	}
	star.closePath();

	const bodyGeo = new THREE.ExtrudeGeometry(star, {
		depth: 0.011,
		bevelEnabled: true,
		bevelThickness: 0.003,
		bevelSize: 0.0025,
		bevelSegments: 3,
		curveSegments: 16
	});
	bodyGeo.translate(0, 0, -0.0055);
	// Map planar UVs over the [-0.08, 0.08] star span so the sunburst texture aligns perfectly with the center!
	const pos = bodyGeo.attributes.position;
	const uvs = new Float32Array(pos.count * 2);
	for (let i = 0; i < pos.count; i++) {
		uvs[i * 2] = pos.getX(i) / 0.165 + 0.5;
		uvs[i * 2 + 1] = pos.getY(i) / 0.165 + 0.5;
	}
	bodyGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
	bodyGeo.computeVertexNormals();
	const body = new THREE.Mesh(bodyGeo, mats.paljuryeongMat);
	body.castShadow = true;
	g.add(body);

	// 8 hollow spherical jingle bells with bronze sound-slit collars at the 8 star points
	const bellGeo = new THREE.SphereGeometry(0.0245, 22, 16);
	const slitGeo = new THREE.BoxGeometry(0.0042, 0.022, 0.036);
	for (let i = 0; i < arms; i++) {
		const a = (i / arms) * Math.PI * 2;
		const bx = Math.cos(a) * 0.095;
		const by = Math.sin(a) * 0.095;
		const bell = new THREE.Mesh(bellGeo, mats.verdigris);
		bell.position.set(bx, by, 0);
		bell.scale.set(1.06, 1.06, 0.88);
		bell.castShadow = true;
		g.add(bell);

		// Dark sound slit carved across the outer crown of each jingle bell
		const slit = new THREE.Mesh(slitGeo, mats.lacquer);
		slit.position.set(Math.cos(a) * 0.108, Math.sin(a) * 0.108, 0);
		slit.rotation.z = a;
		g.add(slit);
	}

	// Raised rear suspension loop on the back of the rattle
	const handle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0042, 8, 20, Math.PI), mats.verdigris);
	handle.position.set(0, 0, -0.008);
	handle.rotation.x = Math.PI / 2;
	g.add(handle);

	return g;
}

/**
 * 14. Iron Helmet of Chunjiwang (`천지쇠테`, Tamla — `obj_chunji_helmet.png`)
 *     Heavy fluted dark-iron dome helm with raised central ridge crest, heavily studded brow band,
 *     curved iron cheek guards, square iron apex finial, and two sweeping copper-amber wing feathers.
 */
export function chunjiHelmet(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-chunji-helm';

	// Heavy fluted dark blue-black iron dome
	const domePts = [
		new THREE.Vector2(0.105, 0),
		new THREE.Vector2(0.108, 0.035),
		new THREE.Vector2(0.098, 0.088),
		new THREE.Vector2(0.072, 0.138),
		new THREE.Vector2(0.036, 0.168),
		new THREE.Vector2(0, 0.178)
	];
	const dome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 48), mats.bluedSteel);
	dome.scale.set(0.95, 1, 1.06);
	dome.castShadow = true;
	g.add(dome);

	// 10 raised fluted iron ribs running vertically up the dome (`obj_chunji_helmet.png`)
	for (let i = 0; i < 10; i++) {
		const a = (i / 10) * Math.PI * 2;
		const ribPts = domePts.map((v) => new THREE.Vector3(Math.sin(a) * (v.x + 0.003) * 0.95, v.y, Math.cos(a) * (v.x + 0.003) * 1.06));
		const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 18, 0.0036, 6, false), mats.darkIron);
		g.add(rib);
	}

	// Bold sculpted central brow-to-crown ridge crest
	const crest = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.085, 0.022), mats.steel);
	crest.position.set(0, 0.068, 0.104);
	crest.rotation.x = -0.34;
	g.add(crest);

	// Thick iron brow band studded with large iron rivets
	const brow = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.11, 0.028, 48), mats.darkIron);
	brow.scale.set(0.96, 1, 1.07);
	brow.position.y = 0.014;
	g.add(brow);

	const studs: THREE.Vector3[] = [];
	for (let i = 0; i < 14; i++) {
		const a = (i / 14) * Math.PI * 2;
		studs.push(new THREE.Vector3(Math.sin(a) * 0.107, 0.015, Math.cos(a) * 0.118));
	}

	// Sweeping iron cheek plates descending beside the jaw
	for (const s of [1, -1]) {
		const cheek = new THREE.Mesh(
			sheet(
				poly([
					[-0.036, 0],
					[0.036, 0],
					[0.028, -0.095],
					[-0.016, -0.082]
				]),
				0.006
			),
			mats.darkIron
		);
		cheek.position.set(s * 0.098, 0.006, 0.018);
		cheek.rotation.y = s * (Math.PI * 0.5 - 0.18);
		cheek.castShadow = true;
		g.add(cheek);
		studs.push(new THREE.Vector3(s * 0.103, -0.025, 0.038));
		studs.push(new THREE.Vector3(s * 0.102, -0.062, 0.034));
	}
	beads(g, studs, mats.steel, 0.0052);

	// Square iron apex finial block (`obj_chunji_helmet.png`)
	const finial = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.038, 0.034), mats.darkIron);
	finial.position.y = 0.196;
	g.add(finial);
	const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.012, 24), mats.steel);
	collar.position.y = 0.176;
	g.add(collar);

	// TWO DRAMATIC SWEEPING COPPER-AMBER WING FEATHERS flaring from both temples (`obj_chunji_helmet.png`)
	for (const s of [1, -1] as const) {
		for (const [k, len, tiltZ, tiltY] of [
			[0, 0.275, -s * 0.42, s * 0.18],
			[1, 0.215, -s * 0.62, s * 0.34],
			[2, 0.155, -s * 0.82, s * 0.08]
		] as const) {
			const fPts = cubicPts([0, 0], [s * 0.016, len * 0.38], [s * 0.042, len * 0.74], [s * 0.012, len], 14);
			const fMesh = new THREE.Mesh(
				sheet(
					ribbon(fPts, (t) => (0.02 - k * 0.003) * Math.sin(Math.pow(t, 0.6) * Math.PI) + 0.002),
					0.0018,
					10
				),
				mats.copperFeather
			);
			fMesh.position.set(s * 0.102, 0.024, 0.018 - k * 0.012);
			fMesh.rotation.order = 'YXZ';
			fMesh.rotation.y = tiltY;
			fMesh.rotation.z = tiltZ;
			fMesh.castShadow = true;
			g.add(fMesh);
		}
	}

	return g;
}
