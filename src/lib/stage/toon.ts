/**
 * The house's manhwa look for a model from Blender (scripts/blender/toon-hero.py): cel shading in three bands and an
 * ink outline, plus a face driven by its ARKit shapes (blink, scowl, anger, speech). See
 * docs/brain/art/toon-characters.md.
 */
import * as THREE from 'three';

let ramp: THREE.DataTexture | null = null;

/** Three hard bands of light: shadow, half-light, light. */
function gradient(): THREE.DataTexture {
	if (ramp) return ramp;
	const px = new Uint8Array([150, 150, 150, 255, 212, 212, 212, 255, 255, 255, 255, 255]);
	ramp = new THREE.DataTexture(px, 3, 1, THREE.RGBAFormat);
	ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
	ramp.generateMipmaps = false;
	ramp.needsUpdate = true;
	return ramp;
}

export interface ToonOpts {
	/** Ink width in metres at the model's scale. */
	outline?: number;
	ink?: THREE.ColorRepresentation;
}

/** The ink: the mesh again, pushed out along its normals and drawn from behind in flat dark. Morphs and bones apply. */
function inkMaterial(width: number, ink: THREE.ColorRepresentation): THREE.MeshBasicMaterial {
	const m = new THREE.MeshBasicMaterial({ color: ink, side: THREE.BackSide });
	m.onBeforeCompile = (shader) => {
		shader.uniforms.uInk = { value: width };
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nuniform float uInk;')
			.replace('#include <begin_vertex>', 'vec3 transformed = vec3( position ) + normal * uInk;');
	};
	m.customProgramCacheKey = () => `ink-${width}`;
	return m;
}

/** Swap each material for a toon one (keeping its colour, picture and cut-out) and give the solid parts an ink line. */
export function toonify(root: THREE.Object3D, o: ToonOpts = {}): () => void {
	const width = o.outline ?? 0.0045;
	const ink = inkMaterial(width, o.ink ?? '#14100e');
	const made: THREE.Material[] = [ink];
	const extra: THREE.Object3D[] = [];
	const meshes: THREE.Mesh[] = [];
	root.traverse((c) => {
		if ((c as THREE.Mesh).isMesh) meshes.push(c as THREE.Mesh);
	});
	for (const m of meshes) {
		const old = m.material as THREE.MeshStandardMaterial;
		const cut = old.alphaTest > 0 || old.transparent;
		const t = new THREE.MeshToonMaterial({
			color: old.color,
			map: old.map,
			gradientMap: gradient(),
			alphaTest: cut ? Math.max(old.alphaTest, 0.5) : 0,
			// toon shading takes no light from the sky map, so each colour carries a little of itself: flat, bright
			// fields of colour, as the drawings have, not murky ones
			emissive: old.color.clone().multiplyScalar(0.32),
			emissiveMap: old.map,
			side: old.side
		});
		t.name = old.name;
		made.push(t);
		m.material = t;
		old.dispose();
		// brows and eyes are drawn by their pictures; everything solid gets a line
		if (cut) continue;
		const line = m.clone() as THREE.Mesh;
		line.material = ink;
		line.castShadow = line.receiveShadow = false;
		if (m.morphTargetInfluences) line.morphTargetInfluences = m.morphTargetInfluences;
		line.frustumCulled = m.frustumCulled;
		m.parent?.add(line);
		extra.push(line);
	}
	return () => {
		for (const x of extra) x.removeFromParent();
		for (const x of made) x.dispose();
	};
}

type Expr = Record<string, number>;

/** A few looks, as ARKit weights. */
export const FACES: Record<string, Expr> = {
	calm: { browDownLeft: 0.25, browDownRight: 0.25 },
	scowl: { browDownLeft: 0.75, browDownRight: 0.75, eyeSquintLeft: 0.35, eyeSquintRight: 0.35, mouthFrownLeft: 0.35, mouthFrownRight: 0.35, mouthPressLeft: 0.3, mouthPressRight: 0.3 },
	anger: {
		browDownLeft: 1,
		browDownRight: 1,
		noseSneerLeft: 0.7,
		noseSneerRight: 0.7,
		eyeSquintLeft: 0.6,
		eyeSquintRight: 0.6,
		jawOpen: 0.3,
		mouthStretchLeft: 0.6,
		mouthStretchRight: 0.6,
		mouthUpperUpLeft: 0.4,
		mouthUpperUpRight: 0.4
	},
	grief: { browInnerUp: 0.9, mouthFrownLeft: 0.6, mouthFrownRight: 0.6, eyeSquintLeft: 0.2, eyeSquintRight: 0.2, mouthShrugLower: 0.4 }
};

/** Drives the face shapes of every mesh under a model: an expression eased toward, a blink now and then, a mouth that can talk. */
export class Face {
	private meshes: THREE.Mesh[] = [];
	private now: Expr = {};
	private goal: Expr = FACES.calm;
	private t = 0;
	private nextBlink = 2;
	talking = false;

	constructor(root: THREE.Object3D) {
		root.traverse((c) => {
			const m = c as THREE.Mesh;
			if (m.isMesh && m.morphTargetDictionary && m.morphTargetInfluences) this.meshes.push(m);
		});
	}

	get rigged() {
		return this.meshes.length > 0;
	}

	set(name: keyof typeof FACES | Expr) {
		this.goal = typeof name === 'string' ? FACES[name] : name;
	}

	update(dt: number) {
		this.t += dt;
		const k = 1 - Math.exp(-dt * 8);
		const keys = new Set([...Object.keys(this.now), ...Object.keys(this.goal)]);
		for (const key of keys) this.now[key] = (this.now[key] ?? 0) + ((this.goal[key] ?? 0) - (this.now[key] ?? 0)) * k;
		const w: Expr = { ...this.now };
		// a blink: 0.14 s, every three to six seconds
		const since = this.t - this.nextBlink;
		if (since > 0.14) this.nextBlink = this.t + 3 + Math.random() * 3;
		else if (since > 0) {
			const b = Math.sin((since / 0.14) * Math.PI);
			w.eyeBlinkLeft = Math.max(w.eyeBlinkLeft ?? 0, b);
			w.eyeBlinkRight = Math.max(w.eyeBlinkRight ?? 0, b);
		}
		if (this.talking) {
			const s = Math.max(0, Math.sin(this.t * 13) * 0.5 + Math.sin(this.t * 7.3) * 0.5);
			w.jawOpen = Math.max(w.jawOpen ?? 0, s * 0.35);
			w.mouthFunnel = s * 0.2;
		}
		for (const m of this.meshes) {
			const dict = m.morphTargetDictionary!;
			const inf = m.morphTargetInfluences!;
			inf.fill(0);
			for (const key in w) {
				const i = dict[key];
				if (i !== undefined) inf[i] = w[key];
			}
		}
	}
}
