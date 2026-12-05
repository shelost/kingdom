/**
 * One picture frame that slides from one picture to the next: the outgoing picture moves off
 * to the left as the incoming one follows it in, each cropped to the frame like
 * `object-fit: cover`. Unlit, like a print under glass; `dim` darkens it with the room at night.
 */
import { ShaderMaterial, Texture, Vector4 } from 'three';

export type SlideMaterial = ShaderMaterial & {
	uniforms: {
		a: { value: Texture | null };
		b: { value: Texture | null };
		cropA: { value: Vector4 };
		cropB: { value: Vector4 };
		progress: { value: number };
		dim: { value: number };
		paper: { value: number };
	};
};

/** Repeat and offset that crop a picture of `own` aspect to a frame of `aspect`. */
export function crop(t: Texture | null, aspect: number): Vector4 {
	const img = t?.image as { width: number; height: number } | undefined;
	if (!img?.width) return new Vector4(1, 1, 0, 0);
	const own = img.width / img.height;
	if (own > aspect) {
		const rx = aspect / own;
		return new Vector4(rx, 1, (1 - rx) / 2, 0);
	}
	const ry = own / aspect;
	return new Vector4(1, ry, 0, (1 - ry) / 2);
}

export function slideMaterial(): SlideMaterial {
	return new ShaderMaterial({
		uniforms: {
			a: { value: null },
			b: { value: null },
			cropA: { value: new Vector4(1, 1, 0, 0) },
			cropB: { value: new Vector4(1, 1, 0, 0) },
			progress: { value: 0 },
			dim: { value: 1 },
			/* 1 while nothing has loaded: the frame shows mat board. */
			paper: { value: 1 }
		},
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}
		`,
		fragmentShader: /* glsl */ `
			uniform sampler2D a;
			uniform sampler2D b;
			uniform vec4 cropA;
			uniform vec4 cropB;
			uniform float progress;
			uniform float dim;
			uniform float paper;
			varying vec2 vUv;
			void main() {
				float p = progress * progress * (3.0 - 2.0 * progress);
				vec4 col;
				if (vUv.x < 1.0 - p) {
					vec2 uv = vec2(vUv.x + p, vUv.y);
					col = texture2D(a, uv * cropA.xy + cropA.zw);
				} else {
					vec2 uv = vec2(vUv.x - (1.0 - p), vUv.y);
					col = texture2D(b, uv * cropB.xy + cropB.zw);
				}
				/* A thin shadow where the two prints meet. */
				float seam = 1.0 - 0.35 * smoothstep(0.012, 0.0, abs(vUv.x - (1.0 - p))) * step(0.001, p) * step(p, 0.999);
				vec3 board = vec3(0.86, 0.83, 0.77);
				gl_FragColor = vec4(mix(col.rgb * seam, board, paper) * dim, 1.0);
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`
	}) as SlideMaterial;
}
