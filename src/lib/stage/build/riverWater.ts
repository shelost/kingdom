import * as THREE from 'three';

/**
 * The river of the outdoor halls, open water under a clear sky. Its waves are Blender's Ocean
 * (scripts/blender/water-normals.py): a seamless 24 m tile of wind-wave slopes in red and green, the crests in blue.
 * The shader lays the tile twice in world space, at two sizes drifting two ways so it never reads as a
 * repeat; it darkens with depth from the banks (sand and weed in the shallows, deep green-blue mid
 * channel), mirrors the sky by Fresnel (dark straight down, bright at a grazing look), and lifts a
 * little white on the crests. The sun's glints come from the light itself on the low roughness.
 */
export type RiverWater = { material: THREE.MeshStandardMaterial; time: { value: number } };

const SKY_TOP = new THREE.Color('#3f7fcf');
const SKY_LOW = new THREE.Color('#b9d6ef');

let tile: THREE.Texture | null = null;
function waves(): THREE.Texture {
	if (tile) return tile;
	tile = new THREE.TextureLoader().load('/models/halls/water-normal.webp');
	tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
	tile.colorSpace = THREE.NoColorSpace;
	tile.anisotropy = 8;
	return tile;
}

/** `front` and `back` are the banks' z, metres; the water's depth tint runs from each bank inward. */
export function riverWater(front: number, back: number): RiverWater {
	const time = { value: 0 };
	const material = new THREE.MeshStandardMaterial({
		color: '#ffffff',
		roughness: 0.07,
		metalness: 0,
		normalMap: waves(),
		envMapIntensity: 0.15
	});
	material.userData.owned = true;
	material.onBeforeCompile = (sh) => {
		sh.uniforms.uTime = time;
		sh.uniforms.uBanks = { value: new THREE.Vector2(front, back) };
		sh.uniforms.uSkyTop = { value: SKY_TOP };
		sh.uniforms.uSkyLow = { value: SKY_LOW };
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vRiverW;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRiverW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
		sh.fragmentShader = sh.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>
				uniform float uTime;
				uniform vec2 uBanks;
				uniform vec3 uSkyTop;
				uniform vec3 uSkyLow;
				varying vec3 vRiverW;
				float riverCrest;`
			)
			.replace(
				'#include <color_fragment>',
				`#include <color_fragment>
				float riverD = min(vRiverW.z - uBanks.y, uBanks.x - vRiverW.z);
				float deepK = smoothstep(0.0, 14.0, riverD);
				diffuseColor.rgb = mix(vec3(0.27, 0.31, 0.2), vec3(0.035, 0.12, 0.13), smoothstep(0.0, 1.0, deepK));`
			)
			.replace(
				'#include <normal_fragment_maps>',
				`vec2 rwA = vRiverW.xz / 24.0 + vec2(0.006, 0.011) * uTime;
				vec2 rwB = mat2(0.8, -0.6, 0.6, 0.8) * vRiverW.xz / 9.0 + vec2(-0.017, 0.009) * uTime;
				vec4 wa = texture2D(normalMap, rwA);
				vec4 wb = texture2D(normalMap, rwB);
				vec2 slope = (wa.xy * 2.0 - 1.0) + (mat2(0.8, 0.6, -0.6, 0.8) * (wb.xy * 2.0 - 1.0)) * 0.6;
				riverCrest = max(wa.b, wb.b * 0.7);
				// tangent x runs with world x, tangent y with world z (the tile is laid on x and z)
				vec3 riverN = normalize(vec3(slope.x, 1.0, slope.y));
				normal = normalize((viewMatrix * vec4(riverN, 0.0)).xyz);`
			)
			.replace(
				'#include <opaque_fragment>',
				`vec3 rV = normalize(vViewPosition);
				vec3 rR = (vec4(reflect(-rV, normal), 0.0) * viewMatrix).xyz;
				float rF = 0.02 + 0.98 * pow(1.0 - clamp(dot(normal, rV), 0.0, 1.0), 5.0);
				vec3 rSky = mix(uSkyLow, uSkyTop, smoothstep(0.0, 0.55, rR.y));
				outgoingLight = mix(outgoingLight, rSky, clamp(rF, 0.0, 1.0) * 0.92);
				outgoingLight += vec3(0.5) * smoothstep(0.35, 0.95, riverCrest) * 0.25;
				#include <opaque_fragment>`
			);
	};
	material.customProgramCacheKey = () => 'hall-river';
	return { material, time };
}
