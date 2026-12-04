import * as THREE from 'three';

/**
 * A soft glow for a beam of light: bright where the surface faces the eye and fading
 * to nothing at its edges, so a plain cylinder or tube reads as light rather than as
 * a solid rod. It can also fade along the beam's length, by its uv: `along` names the
 * uv axis that runs down the beam (a cylinder's is `y`, a tube's is `x`), and `tail`
 * is how much of that length fades out at the far end.
 */
export function glowMaterial(o: {
	color: string;
	opacity: number;
	/** Higher is a thinner bright core. */
	power?: number;
	along?: 'x' | 'y';
	/** Share of the beam at the far end (uv 1) that fades out; 0 keeps it even. */
	tail?: number;
	/** Share at the near end (uv 0) that fades in. */
	head?: number;
	additive?: boolean;
}): THREE.ShaderMaterial {
	return new THREE.ShaderMaterial({
		uniforms: {
			color: { value: new THREE.Color(o.color) },
			opacity: { value: o.opacity },
			power: { value: o.power ?? 1.6 },
			tail: { value: o.tail ?? 0 },
			head: { value: o.head ?? 0 }
		},
		vertexShader: /* glsl */ `
			varying vec3 vNormal;
			varying vec3 vView;
			varying float vAlong;
			void main() {
				vec4 mv = modelViewMatrix * vec4(position, 1.0);
				vNormal = normalize(normalMatrix * normal);
				vView = normalize(-mv.xyz);
				vAlong = ${o.along === 'x' ? 'uv.x' : 'uv.y'};
				gl_Position = projectionMatrix * mv;
			}
		`,
		fragmentShader: /* glsl */ `
			uniform vec3 color;
			uniform float opacity;
			uniform float power;
			uniform float tail;
			uniform float head;
			varying vec3 vNormal;
			varying vec3 vView;
			varying float vAlong;
			void main() {
				float face = pow(abs(dot(normalize(vNormal), normalize(vView))), power);
				float ends = 1.0;
				if (tail > 0.0) ends *= clamp((1.0 - vAlong) / tail, 0.0, 1.0);
				if (head > 0.0) ends *= clamp(vAlong / head, 0.0, 1.0);
				gl_FragColor = vec4(color, face * ends * opacity);
			}
		`,
		transparent: true,
		depthWrite: false,
		side: THREE.FrontSide,
		toneMapped: false,
		blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending
	});
}
