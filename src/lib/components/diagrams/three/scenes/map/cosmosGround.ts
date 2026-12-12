/**
 * The cosmos ground shader: one Lambert material that morphs the split world into
 * the Pangaea circle and crossfades the two paints. The uniform is all that moves
 * during the transition — the grid and both canvases stay put.
 */
import { CanvasTexture, DoubleSide, MeshLambertMaterial, Vector2 } from 'three';
import { discsAt } from '$lib/cosmos';

export type CosmosGround = {
	mat: MeshLambertMaterial;
	setSplit: (t: number) => void;
	setPangaea: (tex: CanvasTexture | null) => void;
	/** Dark theme: deepen the paint so the land reads as ground at night, not as a pale print. */
	setNight: (on: boolean) => void;
	/** World units the sea sinks under the land (the land shelf); 0 leaves the coast as it is. */
	setShelf: (h: number) => void;
};

export function cosmosGroundMaterial(): CosmosGround {
	const mat = new MeshLambertMaterial({
		transparent: true,
		alphaTest: 0.02,
		depthWrite: true,
		side: DoubleSide
	});
	const { living, dead } = discsAt(1);
	const uniforms = {
		uSplit: { value: 1 },
		uPangaea: { value: null as CanvasTexture | null },
		uMid: { value: new Vector2((living.x + dead.x) / 2, (living.y + dead.y) / 2) },
		uHalf: { value: (living.x - dead.x) / 2 },
		uRadius: { value: living.r },
		uLip: { value: 88 },
		uLipW: { value: 88 / 50 },
		uNight: { value: 0 },
		uShelf: { value: 0 }
	};
	mat.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <uv_pars_vertex>',
				`#include <uv_pars_vertex>
				attribute vec3 morphPosition;
				attribute vec3 morphNormal;
				attribute vec2 sheet;
				attribute vec2 morphSheet;
				attribute vec2 morphUv;
				attribute float shelf;
				uniform float uShelf;
				varying vec2 vSheet;
				varying vec2 vMorphUv;
				uniform float uSplit;
				uniform vec2 uMid;
				uniform float uHalf;
				uniform float uRadius;
				uniform float uLip;
				uniform float uLipW;`
			)
			.replace(
				'#include <beginnormal_vertex>',
				'vec3 objectNormal = normalize(mix(morphNormal, normal, clamp(uSplit, 0.0, 1.0)));'
			)
			.replace(
				'#include <begin_vertex>',
				`vec3 transformed = mix(morphPosition, vec3(position), clamp(uSplit, 0.0, 1.0));
				float splitNow = clamp(uSplit, 0.0, 1.0);
				vSheet = mix(morphSheet, sheet, splitNow);
				vMorphUv = morphUv;
				transformed.y -= (1.0 - shelf) * uShelf;
				float moving = smoothstep(0.0, 0.08, uSplit) * (1.0 - smoothstep(0.92, 1.0, uSplit));
				vec2 liveC = uMid + vec2(uHalf * uSplit, 0.0);
				vec2 deadC = uMid - vec2(uHalf * uSplit, 0.0);
				float sd = max(uRadius - length(vSheet - liveC), uRadius - length(vSheet - deadC));
				float lipT = clamp((uLip - max(sd, 0.0)) / uLip, 0.0, 1.0);
				/* The ground rounds over the rim's lip at rest too, so no grid cell stands proud of the wall. */
				transformed.y -= uLipW * (1.0 - cos(lipT * 1.5707963)) * max(moving, step(0.999, uSplit));`
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <uv_pars_fragment>',
				`#include <uv_pars_fragment>
				varying vec2 vSheet;
				varying vec2 vMorphUv;
				uniform float uSplit;
				uniform vec2 uMid;
				uniform float uHalf;
				uniform float uRadius;
				uniform sampler2D uPangaea;
				uniform float uNight;
				float groundHash(vec2 p) {
					p = fract(p * vec2(127.1, 311.7));
					p += dot(p, p + 34.5);
					return fract(p.x * p.y);
				}
				float groundNoise(vec2 p) {
					vec2 i = floor(p);
					vec2 f = fract(p);
					vec2 u = f * f * (3.0 - 2.0 * f);
					return mix(mix(groundHash(i), groundHash(i + vec2(1.0, 0.0)), u.x),
						mix(groundHash(i + vec2(0.0, 1.0)), groundHash(i + vec2(1.0, 1.0)), u.x), u.y);
				}`
			)
			.replace(
				'#include <map_fragment>',
				`#ifdef USE_MAP
					vec4 sampledPresent = texture2D(map, vMapUv);
					vec4 sampledPan = texture2D(uPangaea, vMorphUv);
					float presentW = smoothstep(0.0, 0.42, uSplit);
					vec4 sampledDiffuseColor = mix(sampledPan, sampledPresent, presentW);
					diffuseColor *= sampledDiffuseColor;
				#endif
				vec2 liveC = uMid + vec2(uHalf * uSplit, 0.0);
				vec2 deadC = uMid - vec2(uHalf * uSplit, 0.0);
				float sd = max(uRadius - length(vSheet - liveC), uRadius - length(vSheet - deadC));
				if (sd < (uSplit > 0.999 ? -1.0 : -28.0)) discard;
				/* Ground, not print: a fine mottle of soil, scrub and rock over the paint. */
				float mottle = groundNoise(vSheet * 0.035) * 0.55 + groundNoise(vSheet * 0.14) * 0.3 + groundNoise(vSheet * 0.5) * 0.15;
				diffuseColor.rgb *= 0.92 + 0.16 * mottle;
				/* At night the pale steppe and desert keep their hue and lose their glare. */
				diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.0 + 0.32 * uNight)) * (1.0 - 0.06 * uNight);
				diffuseColor.a *= uSplit > 0.999 ? 1.0 : smoothstep(-8.0, 16.0, sd);`
			);
	};
	mat.customProgramCacheKey = () => 'cosmos-ground-v6';
	return {
		mat,
		setSplit(t: number) {
			uniforms.uSplit.value = t;
		},
		setPangaea(tex: CanvasTexture | null) {
			uniforms.uPangaea.value = tex;
		},
		setNight(on: boolean) {
			uniforms.uNight.value = on ? 1 : 0;
		},
		setShelf(h: number) {
			uniforms.uShelf.value = h;
		}
	};
}
