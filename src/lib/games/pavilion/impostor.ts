import * as THREE from 'three';

/**
 * Far figures as cards. Each figure is pictured once, standing at rest, from eight sides into one
 * atlas; beyond a distance it is drawn as an upright card turned to the camera, showing the two
 * nearest of the eight sides blended by the angle it is seen from. Thirty gods in full are some nine
 * hundred draws and as many again for their shadows; thirty cards are one draw.
 *
 * The pictures are lit by the scene's own sun and sky with each figure turned as it stands at the
 * meeting, so a god at home looks on the card as it does in full. The atlas holds light as the scene
 * does, before tone mapping, so the card goes through the same tone and fog as everything else.
 */

const VIEWS = 8;
/** Figures side by side in one row of the atlas. */
const PER_ROW = 2;

export type Card = {
	/** Drawn this frame. */
	on: boolean;
	/** Where it stands and which way it faces now (it was pictured facing `home`). */
	x: number;
	y: number;
	z: number;
	yaw: number;
	readonly home: number;
};

export type Cards = {
	/** Picture a figure (its root, at rest) and give back the card that stands for it. */
	bake(root: THREE.Object3D, home: number): Card;
	/** Every figure pictured: let the studio go. */
	seal(): void;
	/** Each frame, after the camera has moved: place the cards that are on. */
	update(camera: THREE.Camera): void;
	/** Texture memory held, in bytes, for the report. */
	bytes: number;
	dispose(): void;
};

export type CardsOpts = {
	renderer: THREE.WebGLRenderer;
	scene: THREE.Scene;
	sun: THREE.DirectionalLight;
	hemi: THREE.HemisphereLight;
	/** How many figures, at most. */
	count: number;
	/** A side's width in pixels; it is twice as tall. */
	tile: number;
};

const VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
attribute vec4 aRect;
attribute vec3 aSize;
attribute vec3 aView;
varying vec2 vA;
varying vec2 vB;
varying float vMix;
void main() {
	if (aView.z < 0.5) {
		gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
		return;
	}
	vec3 centre = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	vec3 toCam = cameraPosition - centre;
	toCam.y = 0.0;
	toCam = normalize(toCam + vec3(1e-5, 0.0, 0.0));
	vec3 right = vec3(toCam.z, 0.0, -toCam.x);
	vec3 world = centre + right * (position.x * aSize.x) + vec3(0.0, aSize.z + position.y * aSize.y, 0.0);
	vec4 mvPosition = viewMatrix * vec4(world, 1.0);
	gl_Position = projectionMatrix * mvPosition;
	float k0 = aView.x;
	float k1 = mod(k0 + 1.0, ${VIEWS}.0);
	vec2 inTile = vec2(position.x + 0.5, position.y) * aRect.zw;
	vA = vec2(aRect.x + k0 * aRect.z, aRect.y) + inTile;
	vB = vec2(aRect.x + k1 * aRect.z, aRect.y) + inTile;
	vMix = aView.y;
	#include <fog_vertex>
}
`;

const FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D map;
varying vec2 vA;
varying vec2 vB;
varying float vMix;
void main() {
	vec4 c = mix(texture2D(map, vA), texture2D(map, vB), vMix);
	if (c.a < 0.08) discard;
	// the atlas is cleared to nothing, so its colour is already weighted by its cover
	gl_FragColor = vec4(c.rgb / c.a, c.a);
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}
`;

/** Copies a picture into its place in the atlas as it is: no tone, no colour space, half the size. */
const COPY_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;
const COPY_FRAG = /* glsl */ `
uniform sampler2D shot;
varying vec2 vUv;
void main() {
	gl_FragColor = texture2D(shot, vUv);
}
`;

export function makeCards(o: CardsOpts): Cards {
	const { renderer, scene } = o;
	const tw = o.tile;
	const th = o.tile * 2;
	const rows = Math.ceil(o.count / PER_ROW);
	const aw = tw * VIEWS * PER_ROW;
	const ah = th * rows;
	const rt = new THREE.WebGLRenderTarget(aw, ah, {
		type: THREE.HalfFloatType,
		generateMipmaps: true,
		minFilter: THREE.LinearMipmapLinearFilter,
		magFilter: THREE.LinearFilter,
		depthBuffer: false
	});
	// each side is pictured at twice the size, smoothed, then copied down into the atlas: a multisampled
	// atlas would not do, as three.js lets the multisampled buffer go after each picture is resolved
	let shot: THREE.WebGLRenderTarget | null = new THREE.WebGLRenderTarget(tw * 2, th * 2, { type: THREE.HalfFloatType, samples: 4 });
	const copyMat = new THREE.ShaderMaterial({
		uniforms: { shot: { value: shot.texture } },
		vertexShader: COPY_VERT,
		fragmentShader: COPY_FRAG,
		depthTest: false,
		depthWrite: false,
		blending: THREE.NoBlending,
		toneMapped: false
	});
	const copyGeo = new THREE.PlaneGeometry(2, 2);
	const copyScene = new THREE.Scene();
	const copyQuad = new THREE.Mesh(copyGeo, copyMat);
	copyQuad.frustumCulled = false;
	copyScene.add(copyQuad);
	const copyCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

	// the studio: the scene's sun and sky, its all-round light, and nothing else
	const studio = new THREE.Scene();
	studio.environment = scene.environment;
	studio.environmentIntensity = scene.environmentIntensity;
	const sun = new THREE.DirectionalLight(o.sun.color, o.sun.intensity);
	sun.position.copy(o.sun.position).sub(o.sun.target.position).normalize().multiplyScalar(20);
	const hemi = new THREE.HemisphereLight(o.hemi.color, o.hemi.groundColor, o.hemi.intensity);
	hemi.position.copy(o.hemi.position);
	studio.add(sun, sun.target, hemi);
	const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40);

	const was = { target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), color: renderer.getClearColor(new THREE.Color()) };
	// the atlas starts empty everywhere, so the edges of each side are nothing
	renderer.setRenderTarget(rt);
	renderer.setClearColor(0x000000, 0);
	renderer.clear(true, false, false);
	renderer.setRenderTarget(was.target);
	renderer.setClearColor(was.color, was.alpha);

	const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
	const rect = new THREE.InstancedBufferAttribute(new Float32Array(o.count * 4), 4);
	const size = new THREE.InstancedBufferAttribute(new Float32Array(o.count * 3), 3);
	const view = new THREE.InstancedBufferAttribute(new Float32Array(o.count * 3), 3);
	view.setUsage(THREE.DynamicDrawUsage);
	geo.setAttribute('aRect', rect);
	geo.setAttribute('aSize', size);
	geo.setAttribute('aView', view);
	const mat = new THREE.ShaderMaterial({
		uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]),
		vertexShader: VERT,
		fragmentShader: FRAG,
		fog: true,
		alphaToCoverage: true
	});
	mat.uniforms.map.value = rt.texture;
	const mesh = new THREE.InstancedMesh(geo, mat, o.count);
	mesh.frustumCulled = false;
	mesh.count = 0;
	scene.add(mesh);

	const seal = () => {
		if (!shot) return;
		shot.dispose();
		shot = null;
		copyGeo.dispose();
		copyMat.dispose();
		sun.dispose();
		hemi.dispose();
		studio.clear();
	};

	const cards: Card[] = [];
	const box = new THREE.Box3();
	const m4 = new THREE.Matrix4();

	return {
		bytes: Math.round(aw * ah * 8 * (4 / 3)),
		bake(root, home) {
			const i = cards.length;
			if (i >= o.count) throw new Error('cards: more figures than room');
			const parent = root.parent;
			const pos = root.position.clone();
			const rot = root.rotation.y;
			studio.add(root);
			root.position.set(0, 0, 0);
			root.rotation.y = home;
			root.updateMatrixWorld(true);
			box.setFromObject(root);
			// a frame twice as tall as wide, round enough to hold the figure from any side
			const reach = Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z) + 0.05;
			const foot = Math.min(0, box.min.y) - 0.04;
			const tall = Math.max(box.max.y + 0.06 - foot, reach * 4);
			const wide = tall / 2;
			cam.left = -wide / 2;
			cam.right = wide / 2;
			cam.bottom = foot;
			cam.top = foot + tall;
			cam.updateProjectionMatrix();
			const col0 = (i % PER_ROW) * VIEWS;
			const row = Math.floor(i / PER_ROW);
			if (!shot) throw new Error('cards: the studio is closed');
			const auto = renderer.autoClear;
			renderer.autoClear = true;
			renderer.setClearColor(0x000000, 0);
			for (let k = 0; k < VIEWS; k++) {
				const a = (k / VIEWS) * Math.PI * 2;
				cam.position.set(Math.sin(a) * 12, 0, Math.cos(a) * 12);
				cam.lookAt(0, 0, 0);
				cam.updateMatrixWorld();
				renderer.setRenderTarget(shot);
				renderer.render(studio, cam);
				rt.viewport.set((col0 + k) * tw, row * th, tw, th);
				rt.scissor.copy(rt.viewport);
				rt.scissorTest = true;
				renderer.setRenderTarget(rt);
				renderer.render(copyScene, copyCam);
			}
			rt.scissorTest = false;
			renderer.setRenderTarget(was.target);
			renderer.setClearColor(was.color, was.alpha);
			renderer.autoClear = auto;
			parent?.add(root);
			root.position.copy(pos);
			root.rotation.y = rot;
			root.updateMatrixWorld(true);

			rect.setXYZW(i, (col0 * tw) / aw, (row * th) / ah, tw / aw, th / ah);
			size.setXYZ(i, wide, tall, foot);
			rect.needsUpdate = true;
			size.needsUpdate = true;
			const card: Card = { on: false, x: pos.x, y: pos.y, z: pos.z, yaw: rot, home };
			cards.push(card);
			mesh.count = cards.length;
			return card;
		},
		seal,
		update(camera) {
			const step = (Math.PI * 2) / VIEWS;
			for (let i = 0; i < cards.length; i++) {
				const c = cards[i];
				if (!c.on) {
					view.setXYZ(i, 0, 0, 0);
					continue;
				}
				m4.makeTranslation(c.x, c.y, c.z);
				mesh.setMatrixAt(i, m4);
				// the side seen, as the figure was pictured: the camera's bearing, less how far it has turned
				let a = Math.atan2(camera.position.x - c.x, camera.position.z - c.z) - (c.yaw - c.home);
				a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
				const f = a / step;
				const k = Math.floor(f) % VIEWS;
				view.setXYZ(i, k, f - Math.floor(f), 1);
			}
			view.needsUpdate = true;
			mesh.instanceMatrix.needsUpdate = true;
		},
		dispose() {
			seal();
			mesh.removeFromParent();
			geo.dispose();
			mat.dispose();
			rt.dispose();
		}
	};
}
