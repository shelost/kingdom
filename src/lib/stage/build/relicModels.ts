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
import { feather, featherMaterial, metalMaterial, normalFromHeight, paintCanvas, silkMaterial, stripGeo, taperedTube, windify, type SurfaceKit } from './relicSurface';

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
	/** Plain forged iron kept bright: grey, a little pitted, never blued. */
	greyIron: THREE.MeshPhysicalMaterial;
	/** A polished blade: the stone's strokes run its length. */
	blade: THREE.MeshPhysicalMaterial;
	/** Bronze from the ground: malachite green over dark metal. */
	patina: THREE.MeshPhysicalMaterial;
	/** Gilt bronze as excavated: bright gold on the high places, bronze and green in the hollows. */
	giltWorn: THREE.MeshPhysicalMaterial;
	/** High-fired grey Gaya stoneware. */
	stoneware: THREE.MeshPhysicalMaterial;
	featherRooster: THREE.MeshPhysicalMaterial;
	garnet: THREE.MeshPhysicalMaterial;
	glassBlue: THREE.MeshPhysicalMaterial;
	/** The kit the materials were made from, for pieces that chase their own relief. */
	kit: SurfaceKit;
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

/** Wood grain: long streaks of early and late wood with a knot or two, as a pale tint map and its relief. */
function woodGrain(kit: SurfaceKit): { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
	const S = 512;
	const [c, g] = paintCanvas(S, S);
	const [hc, hg] = paintCanvas(S, S);
	const rand = rng(733);
	g.fillStyle = '#ffffff';
	g.fillRect(0, 0, S, S);
	hg.fillStyle = '#808080';
	hg.fillRect(0, 0, S, S);
	for (let i = 0; i < 150; i++) {
		const x = rand() * S;
		const wv = 2 + rand() * 7;
		const ph = rand() * 6;
		const dark = rand();
		g.strokeStyle = `rgba(${60 + dark * 40}, ${36 + dark * 30}, ${20 + dark * 20}, ${0.12 + rand() * 0.3})`;
		hg.strokeStyle = `rgba(${dark < 0.5 ? 40 : 210}, ${dark < 0.5 ? 40 : 210}, ${dark < 0.5 ? 40 : 210}, ${0.15 + rand() * 0.25})`;
		g.lineWidth = hg.lineWidth = 0.8 + rand() * 2.6;
		for (const ctx of [g, hg]) {
			ctx.beginPath();
			for (let y = -S; y <= S * 2; y += 16) {
				const px = x + Math.sin(y * 0.011 + ph) * wv;
				if (y === -S) ctx.moveTo(px, y);
				else ctx.lineTo(px, y);
			}
			ctx.stroke();
			// drawn again a tile to either side, so the grain wraps
			ctx.translate(S, 0);
			ctx.stroke();
			ctx.translate(-2 * S, 0);
			ctx.stroke();
			ctx.translate(S, 0);
		}
	}
	const map = kit.own(new THREE.CanvasTexture(c));
	map.colorSpace = THREE.SRGBColorSpace;
	const normal = kit.own(new THREE.CanvasTexture(normalFromHeight(hc, 2.2, true)));
	for (const t of [map, normal]) {
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.anisotropy = 8;
	}
	return { map, normal };
}

/** Leather: a close pebble of pores and creases. */
function leatherGrain(kit: SurfaceKit): THREE.CanvasTexture {
	const S = 256;
	const [hc, hg] = paintCanvas(S, S);
	const rand = rng(911);
	hg.fillStyle = '#909090';
	hg.fillRect(0, 0, S, S);
	for (let i = 0; i < 2600; i++) {
		const x = rand() * S;
		const y = rand() * S;
		const r = 1.5 + rand() * 3.5;
		const grad = hg.createRadialGradient(x, y, 0, x, y, r);
		grad.addColorStop(0, 'rgba(235,235,235,0.55)');
		grad.addColorStop(1, 'rgba(40,40,40,0)');
		hg.fillStyle = grad;
		hg.beginPath();
		hg.arc(x, y, r, 0, Math.PI * 2);
		hg.fill();
	}
	const normal = kit.own(new THREE.CanvasTexture(normalFromHeight(hc, 2.4, true)));
	normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
	normal.repeat.set(3, 3);
	return normal;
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
	// silk is woven and it moves: satin threads, a sheen where the light skims it, and the hall's wind in whatever hangs free
	const sillaBlueSilk = silkMaterial(kit, '#255cc2', '#80b4ff', { damask: false, roughness: 0.62 });
	const copperFeather = new THREE.MeshPhysicalMaterial({
		color: '#d47436',
		roughness: 0.52,
		metalness: 0.14,
		sheen: 0.72,
		sheenColor: new THREE.Color('#ffba78'),
		sheenRoughness: 0.4,
		side: THREE.DoubleSide
	});
	const yamatoPlum = silkMaterial(kit, '#2e1b2c', '#9c5686', { damask: false, roughness: 0.76 });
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
	// wood has grain that runs one way and drinks the light; leather has pores and a dull polish on its high spots
	const grain = woodGrain(kit);
	wood.map = grain.map;
	wood.normalMap = grain.normal;
	wood.normalScale.set(0.5, 0.5);
	wood.roughness = 0.62;
	const hide = leatherGrain(kit);
	crimsonLeather.normalMap = hide;
	crimsonLeather.normalScale.set(0.55, 0.55);
	crimsonLeather.roughnessMap = kit.wornR;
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

	const greyIron = metalMaterial(kit, { color: '#8f959b', roughness: 0.46, normal: 'forged', bump: 0.55, metalness: 1, env: 1 });
	const blade = new THREE.MeshPhysicalMaterial({
		color: '#d3d7dc',
		metalness: 1,
		roughness: 0.2,
		roughnessMap: kit.wornR,
		normalMap: kit.brushedN,
		normalScale: new THREE.Vector2(0.22, 0.22),
		anisotropy: 0.7,
		anisotropyRotation: Math.PI / 2,
		envMapIntensity: 1.1,
		side: THREE.DoubleSide
	});
	const patina = new THREE.MeshPhysicalMaterial({
		map: kit.patina,
		metalness: 0.55,
		roughness: 0.62,
		roughnessMap: kit.wornR,
		normalMap: kit.forgedN,
		normalScale: new THREE.Vector2(0.6, 0.6),
		envMapIntensity: 0.8,
		side: THREE.DoubleSide
	});
	const giltWorn = new THREE.MeshPhysicalMaterial({
		map: kit.giltWorn,
		metalness: 1,
		roughness: 0.34,
		roughnessMap: kit.wornR,
		normalMap: kit.hammeredN,
		normalScale: new THREE.Vector2(0.25, 0.25),
		envMapIntensity: 1,
		side: THREE.DoubleSide
	});
	const stoneware = new THREE.MeshPhysicalMaterial({
		map: kit.stoneware.map,
		metalness: 0,
		roughness: 0.74,
		roughnessMap: kit.wornR,
		normalMap: kit.stoneware.normal,
		normalScale: new THREE.Vector2(0.55, 0.55),
		clearcoat: 0.12,
		clearcoatRoughness: 0.5,
		envMapIntensity: 0.6,
		side: THREE.DoubleSide
	});
	// a cock's sickle feathers are black with a green gloss
	const featherRooster = featherMaterial(kit.feather.rooster, { sheen: '#3fd6a8', roughness: 0.4, iridescence: 0.45 });
	featherRooster.envMapIntensity = 0.5;
	const garnet = new THREE.MeshPhysicalMaterial({ color: '#7a0c16', metalness: 0, roughness: 0.08, transmission: 0.55, thickness: 0.004, ior: 1.76, attenuationColor: new THREE.Color('#5a0008'), attenuationDistance: 0.006, envMapIntensity: 1.3 });
	const glassBlue = new THREE.MeshPhysicalMaterial({ color: '#1c3f8a', metalness: 0, roughness: 0.12, transmission: 0.4, thickness: 0.004, ior: 1.52, envMapIntensity: 1.2 });
	for (const m of [blade, patina, giltWorn, stoneware, garnet, glassBlue]) m.userData.owned = true;

	return {
		...base,
		greyIron,
		blade,
		patina,
		giltWorn,
		stoneware,
		featherRooster,
		garnet,
		glassBlue,
		kit,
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

	// Twin gauze tails (각) tied behind and left to hang: soft silk, so they lift and stream in the wind
	const gauze = silkMaterial(mats.kit, '#0c0b10', '#3a3848', { damask: false, roughness: 0.62 });
	gauze.envMapIntensity = 0.35;
	for (const s of [1, -1]) {
		const tail = new THREE.Mesh(
			stripGeo({
				spine: [
					new THREE.Vector3(s * 0.014, 0.04, -0.098),
					new THREE.Vector3(s * 0.04, 0.03, -0.118),
					new THREE.Vector3(s * 0.066, -0.01, -0.132),
					new THREE.Vector3(s * 0.08, -0.07, -0.138),
					new THREE.Vector3(s * 0.086, -0.13, -0.136)
				],
				width: (t) => 0.024 + t * 0.014,
				face: new THREE.Vector3(0, 0.2, -1),
				camber: 0.08,
				twist: s * 0.35,
				sway: 0.028,
				swayPow: 1.4,
				segU: 5,
				segV: 30,
				uv: 'metres'
			}),
			gauze
		);
		tail.castShadow = true;
		g.add(tail);
	}
	const knot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), mats.silk);
	knot.scale.set(1.6, 0.8, 0.7);
	knot.position.set(0, 0.04, -0.1);
	g.add(knot);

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
 * 12. Mulberry Bow of Jumong (`주몽의 각궁`, `obj_jumong_bow.png`)
 *     Authentic Korean composite reflex horn bow (`각궁`) in dark grained mulberry wood, crimson leather
 *     wrapped grip, taut red bowstring, flowing crimson silk ribbons at the upper nock, paired with its
 *     birch-bark & red-tooled cylindrical quiver holding fletched arrows.
 */
export function jumongBow(mats: RelicMats): THREE.Group {
	const g = jumongBowStave(mats);
	g.name = 'crown-jumong-bow';
	// Companion birch-bark & crimson-tooled quiver (`전통`) lying on the deck in front, mouth to the right
	const quiver = jumongQuiver(mats, true);
	quiver.position.set(-0.12, -JUMONG_BOW.seat + 0.056, 0.14);
	quiver.rotation.z = -Math.PI / 2;
	g.add(quiver);
	return g;
}

/** The strung bow alone, as it is carried: the same stave the relic hall shows over its quiver. */
export function jumongBowStave(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'jumong-bow-stave';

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

	return g;
}

/** The quiver of birch bark and red leather with its five arrows, built upright along +Y from its middle; `chocks` adds the two blocks it lies on in the case. */
export function jumongQuiver(mats: RelicMats, chocks = false): THREE.Group {
	const quiver = new THREE.Group();
	quiver.name = 'jumong-quiver';
	if (chocks)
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
	return quiver;
}

/** How the bow sits: deck depth under the string line, and where the stave rests and the nocks end. */
export const JUMONG_BOW = { seat: 0.13, restX: 0.3, restY: 0.14, nockX: 0.572, nockY: 0.034 };
