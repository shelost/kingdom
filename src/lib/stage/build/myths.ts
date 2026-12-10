import * as THREE from 'three';
import type { MythLayer } from './common';
import { WIND } from './relicSurface';

/**
 * The myth over a real place, behind the stage's Myth switch: the gods the chronicle sets on a
 * real mountain, drawn huge and see-through over the ground they keep. The figures are the hall
 * of dress's own, so a goddess on her mountain is the one in the hall, at the scale of the land.
 *
 * Their silk moves in the hall's wind shader, read in the figure's own metres instead of the
 * world's, so a sleeve three hundred metres long billows as a sleeve does and not as noise. The
 * whole figure leans with the gusts and floats a little, slowly, as something that size would.
 */

type Hall = typeof import('./attireHall');
type Cast = typeof import('$lib/games/cast/kits');

let kit: { hall: Hall; cast: Cast } | null = null;
let loading: Promise<void> | null = null;

/** Fetch the hall's figures and their bodies, while the site's ground is being sampled. */
export function prepareMyths(): Promise<void> {
	if (kit) return Promise.resolve();
	loading ??= Promise.all([import('./attireHall'), import('$lib/games/cast/kits'), import('./attireBody').then((m) => m.loadBodies('/models/mh/', false))])
		.then(([hall, cast]) => {
			kit = { hall, cast };
		})
		.catch((err) => {
			console.warn('stage: the myth figures did not load', err);
			loading = null;
		});
	return loading;
}

export type Giant = {
	/** A figure of the hall of dress. */
	id: string;
	x: number;
	z: number;
	/** Where the soles stand. */
	y: number;
	/** Height, metres. */
	h: number;
	/** The direction she faces, radians about the vertical (0 faces +z). */
	yaw: number;
	/** Her colour: the glow at her edges and the light about her. */
	color: string;
};

/** A soft round of light, made once. */
let haloTex: THREE.Texture | null = null;
function halo(): THREE.Texture {
	if (haloTex) return haloTex;
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	grad.addColorStop(0, 'rgba(255,255,255,0.9)');
	grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
	grad.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = grad;
	g.fillRect(0, 0, 128, 128);
	haloTex = new THREE.CanvasTexture(c);
	haloTex.colorSpace = THREE.SRGBColorSpace;
	return haloTex;
}

type Uniforms = { uGiantO: { value: THREE.Vector3 }; uGiantS: { value: number }; uGhostC: { value: THREE.Color }; uGhostA: { value: number } };

/**
 * A see-through copy of one of the figure's materials: lit as before, washed toward her colour,
 * brightest at the edges where the eye looks across the surface, clearest where it looks straight in.
 */
function ghostly(src: THREE.Material, u: Uniforms): THREE.Material {
	const m = src.clone();
	const base = src.onBeforeCompile;
	const key = src.customProgramCacheKey.call(src);
	m.transparent = true;
	m.depthWrite = true;
	m.userData.owned = true;
	const lit = (m as THREE.MeshStandardMaterial).isMeshStandardMaterial;
	m.onBeforeCompile = (shader, renderer) => {
		base.call(m, shader, renderer);
		Object.assign(shader.uniforms, u);
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nuniform vec3 uGiantO;\nuniform float uGiantS;')
			// the hall's wind, read in her own metres from her feet
			.replace('float along = dot(swayAt, windTo);', 'swayAt = (swayAt - uGiantO) / uGiantS;\n\t\tfloat along = dot(swayAt, windTo);');
		if (lit) {
			shader.fragmentShader = shader.fragmentShader
				.replace('#include <common>', '#include <common>\nuniform vec3 uGhostC;\nuniform float uGhostA;')
				.replace(
					'#include <opaque_fragment>',
					`{
	float ghostRim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 1.6);
	outgoingLight = mix(outgoingLight, uGhostC * 0.9, 0.3) + uGhostC * ghostRim * 0.9;
	diffuseColor.a *= uGhostA * (0.28 + 0.72 * ghostRim);
}
#include <opaque_fragment>`
				);
		}
	};
	m.customProgramCacheKey = () => `${key}|maiden${lit ? '' : '-flat'}`;
	if (!lit) m.opacity = 0.3;
	return m;
}

/**
 * Stand the hall's figures over a place as giants. If the figures are not fetched yet the layer
 * stands empty and they come in once they are.
 */
export function giants(list: Giant[]): MythLayer {
	const group = new THREE.Group();
	group.name = 'myth';
	/** `root` stands at her feet, `lean` tips her down the wind (which blows toward +x), `turn` faces her. */
	type One = { g: Giant; root: THREE.Group; lean: THREE.Group; turn: THREE.Group; body: THREE.Group; aura: THREE.Sprite; flat: THREE.Material[]; u: Uniforms; k: number; phase: number };
	const ones: One[] = [];
	let gone = false;

	const raise = () => {
		if (!kit || gone) return;
		const mats = kit.cast.castMats();
		list.forEach((g, i) => {
			const c = kit!.hall.castKit(g.id);
			if (!c) return;
			const fig = (c.spec.posed ?? c.spec.make)(mats);
			const box = new THREE.Box3().setFromObject(fig);
			const tall = Math.max(0.5, box.max.y - Math.min(0, box.min.y));
			const k = g.h / tall;
			const u: Uniforms = { uGiantO: { value: new THREE.Vector3(g.x, g.y, g.z) }, uGiantS: { value: k }, uGhostC: { value: new THREE.Color(g.color) }, uGhostA: { value: 0 } };
			const made = new Map<THREE.Material, THREE.Material>();
			const flat: THREE.Material[] = [];
			const own = (m: THREE.Material) => {
				let hit = made.get(m);
				if (!hit) {
					made.set(m, (hit = ghostly(m, u)));
					if (!(hit as THREE.MeshStandardMaterial).isMeshStandardMaterial) flat.push(hit);
				}
				return hit;
			};
			fig.traverse((o) => {
				o.castShadow = false;
				o.receiveShadow = false;
				o.renderOrder = 6;
				const mesh = o as THREE.Mesh;
				if (!mesh.material) return;
				mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
			});
			const body = new THREE.Group();
			body.scale.setScalar(k);
			body.add(fig);
			const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: g.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
			aura.material.userData.owned = true;
			aura.scale.set(g.h * 1.1, g.h * 1.25, 1);
			aura.position.set(0, g.h * 0.55, -g.h * 0.08);
			aura.renderOrder = 5;
			const turn = new THREE.Group();
			turn.rotation.y = g.yaw;
			turn.add(aura, body);
			const lean = new THREE.Group();
			lean.add(turn);
			const root = new THREE.Group();
			root.position.set(g.x, g.y, g.z);
			root.add(lean);
			group.add(root);
			ones.push({ g, root, lean, turn, body, aura, flat, u, k, phase: i * 1.7 });
		});
	};
	if (kit) raise();
	else void prepareMyths().then(raise);

	return {
		group,
		tick(t, _dt, wind, shown) {
			WIND.t.value = t;
			WIND.k.value = wind;
			for (const o of ones) {
				const { g, root, lean, turn, body, aura, flat, u, k, phase } = o;
				u.uGhostA.value = 0.62 * shown;
				for (const m of flat) m.opacity = 0.3 * shown;
				(aura.material as THREE.SpriteMaterial).opacity = 0.22 * shown * (0.85 + 0.15 * Math.sin(t * 0.5 + phase));
				// slow, as something this size moves: a float, a breath, a lean down the gusts, a turn of the shoulders
				const gust = 0.5 + 0.5 * Math.sin(t * 0.21 + phase) * Math.sin(t * 0.13 + phase * 0.6);
				root.position.y = g.y + Math.sin(t * 0.25 + phase) * g.h * 0.01;
				lean.rotation.z = -wind * (0.01 + 0.028 * gust);
				turn.rotation.y = g.yaw + Math.sin(t * 0.09 + phase) * 0.06;
				body.scale.setScalar(k * (1 + Math.sin(t * 0.35 + phase) * 0.004));
				u.uGiantS.value = body.scale.x;
				u.uGiantO.value.set(g.x, root.position.y, g.z);
			}
		},
		dispose() {
			gone = true;
		}
	};
}
